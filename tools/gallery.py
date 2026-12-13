#!/usr/bin/env python3
"""Lay out the project galleries with one rhythm.

Each gallery is a run of rows. A row holds one or two pictures/videos; a caption goes under the row it
belongs to. Every row gets a layout from its pictures' shapes, alternating so a page has a beat:

  full     one wide picture, the full width
  inset    one wide picture, set in (two thirds)
  half     one wide picture, half the width, to one side (half-l / half-r): wide pictures go round
           full, half-l, inset, half-r
  small    one square or tall picture, a third of the width, alternating left and right (small-l / small-r)
  pair     two pictures side by side at the same height, each as wide as its shape needs (nothing cropped)

No picture is taller than most of the screen (the row narrows instead). Spacing comes in three steps: rows
in a run sit a gutter apart, a set-in or half one gets a middle space round it, and the start of a new
group (after a caption, round a small one) a wide space.
On phones: full and inset fill the width, half ones are four fifths (alternating sides), small ones are two thirds wide (alternating sides), and a pair
stays side by side only if both are square or tall.

Run after editing a gallery (it reads its own output too), then measure the sizes again for tools/images.py:
  python3 tools/gallery.py
"""
import re, glob, os, subprocess
from bs4 import BeautifulSoup
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
WIDE = 1.3                      # wider than this: a wide picture
_dims = {}


def ratio(url):
    """width / height of a picture or video file"""
    p = os.path.join(ROOT, url.lstrip('/'))
    if p not in _dims:
        try:
            if p.endswith(('.mp4', '.webm')):
                o = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', p],
                                   capture_output=True, text=True).stdout.strip().split(',')
                _dims[p] = int(o[0]) / int(o[1])
            else:
                w, h = Image.open(p).size
                _dims[p] = w / h
        except Exception:
            _dims[p] = None
    return _dims[p]


def cell_ratio(c):
    if c.has_attr('data-ar'):
        return float(c['data-ar'])
    cls = ' '.join(c.get('class', []))
    if 'video-cell' in cls:
        r = ratio(c.get('data-video-urls', '').split(',')[0])
        m = re.search(r'ratio-(\d+)x(\d+)', cls)
        return r or (int(m.group(1)) / int(m.group(2)) if m else 0.8)
    dv = (c.get('data-video') or '').strip()
    img = c.find('img')
    return ratio(dv) if dv else (ratio(img['src']) if img and img.get('src') else None) or 1.5


def items(gallery):
    """[(cells, caption)] from a gallery, as Webflow left it or as this tool left it"""
    out = []
    for el in gallery.find_all(recursive=False):
        cls = el.get('class', [])
        if 'am-cap' in cls:
            if out:
                out[-1][1] = el
            continue
        kids = el.find_all(recursive=False) if ('gallery-row' in cls or 'am-row' in cls) else [el]
        cells, cap = [], None
        for c in kids:
            if '4ed0900e' in ' '.join(c.get('class', [])):          # a caption cell (Webflow): its words
                t, x = c.select_one('.caption-title'), c.select_one('.caption-text')
                if (t and t.get_text(strip=True)) or (x and x.get_text(strip=True)):
                    cap = (t.get_text(strip=True) if t else '', x.get_text(strip=True) if x else '')
                continue
            cells.append(c)
        if cells:
            out.append([cells, cap])
        elif cap and out:
            out[-1][1] = cap
    return out


def build(soup, gallery):
    rows = items(gallery)
    if not rows:
        return
    gallery.clear()
    gallery['class'] = ['gallery', 'am-gal']
    wide_turn, small_turn, prev = 0, 0, None
    for cells, cap in rows:
        ars = [round(cell_ratio(c), 3) for c in cells]
        if len(cells) >= 2:
            lay = 'pair'
        elif ars[0] >= WIDE:
            lay = ('full', 'half-l', 'inset', 'half-r')[wide_turn % 4]; wide_turn += 1
        else:
            lay = ('small-l', 'small-r')[small_turn % 2]; small_turn += 1
        row = soup.new_tag('div', attrs={'class': 'am-row', 'data-l': lay, 'style': '--sum:%g' % sum(ars)})
        if len(cells) >= 2 and all(a < WIDE for a in ars):
            row['data-tall'] = ''                                  # (phones keep it side by side)
        if prev is not None:
            if prev['cap'] or lay.startswith('small') or prev['l'].startswith('small'):
                row['data-gap'] = 'wide'                           # (a new group: after words, round a small one)
            elif lay not in ('full', 'pair') or prev['l'] not in ('full', 'pair'):
                row['data-gap'] = 'mid'                            # (round a set-in one)
        for c, a in zip(cells, ars):
            c['class'] = [k for k in c.get('class', []) if not k.startswith('w-variant-')]
            c['data-ar'] = '%g' % a
            c['style'] = re.sub(r'(^|;)\s*--ar:[^;]*', '', c.get('style', '')).strip(';') + (';' if c.get('style') else '') + '--ar:%g' % a
            c['style'] = c['style'].lstrip(';')
            for img in c.find_all('img'):
                img['class'] = [k for k in img.get('class', []) if not k.startswith('w-variant-')]
            empty = c.select_one('.gallery-cell-caption')
            if empty and not empty.get_text(strip=True):
                empty.decompose()
            row.append(c)
        gallery.append(row)
        if cap:
            if isinstance(cap, tuple):
                el = soup.new_tag('div', attrs={'class': 'am-cap'})
                for k, txt in zip(('caption-title', 'caption-text'), cap):
                    if txt:
                        p = soup.new_tag('p', attrs={'class': k}); p.string = txt; el.append(p)
                cap = el
            cap['data-l'] = lay
            gallery.append(cap)
        prev = {'l': lay, 'cap': bool(cap)}


def main():
    for f in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
        s = open(f).read()
        if 'class="gallery' not in s:
            continue
        changed = s
        for m in reversed(list(re.finditer(r'<div class="gallery(?: am-gal)?">', s))):
            # the gallery's own markup (to its matching closing tag)
            depth, i = 0, m.start()
            for t in re.finditer(r'<(/?)div\b[^>]*>', s[m.start():]):
                depth += -1 if t.group(1) else 1
                if depth == 0:
                    end = m.start() + t.end(); break
            soup = BeautifulSoup(s[m.start():end], 'html.parser')
            build(soup, soup.div)
            changed = changed[:m.start()] + str(soup) + changed[end:]
        if changed != s:
            open(f, 'w').write(changed)
            print('laid out', os.path.basename(f))


if __name__ == '__main__':
    main()
