#!/usr/bin/env python3
"""Lay out the project galleries with one rhythm.

Each gallery is a run of rows. A row holds one or two pictures/videos. Every row gets a layout from its pictures' shapes, so a page has a beat:

  full     one wide picture, the full width
  half     one wide picture, half the width        (wide pictures go round full, half, inset, half)
  inset    one wide picture, two thirds of the width
  small    one square or tall picture, a third of the width
  pair     two pictures side by side at the same height, each as wide as its shape needs (nothing cropped)

Everything narrower than the page sits against its left edge. A caption goes on the back of its picture:
the picture turns over when you point at it (tap it on a phone), and a tag in its corner, the caption's
title, says there's more on the other side (backs in the project's card colour). One even gutter between
all pictures. No picture is taller than most of the screen (the row narrows instead). On phones: full,
inset and pairs fill the width (a pair of wide pictures stacks), half ones are four fifths and small ones two
thirds, all from the left edge.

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
            back = c.select_one('.am-flip-back')                     # (a caption this tool put on a picture's back)
            if back:
                t, x = back.select_one('.caption-title'), back.select_one('.caption-text')
                cap = (t.get_text(strip=True) if t else '', x.get_text(strip=True) if x else '')
                back.decompose()
                for tag in c.select('.am-flip-tag'):
                    tag.decompose()
                c['class'] = [k for k in c.get('class', []) if k != 'am-flip']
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


def ink(c):
    """the text colour that reads on a colour (the same rule as AM.darkOn)"""
    l = [(lambda v: v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4)(int(c[i:i + 2], 16) / 255) for i in (1, 3, 5)]
    L = .2126 * l[0] + .7152 * l[1] + .0722 * l[2]
    return '#f8fbf8' if 1.05 / (L + .05) > (L + .05) / .056 else '#0f0f0f'


def build(soup, gallery, card=None):
    rows = items(gallery)
    if not rows:
        return
    gallery.clear()
    gallery['class'] = ['gallery', 'am-gal']
    if card:                                                       # (backs in the project's card colour)
        gallery['style'] = '--cap-bg:%s;--cap-ink:%s' % (card, ink(card))
    wide_turn, prev = 0, None
    for cells, cap in rows:
        ars = [round(cell_ratio(c), 3) for c in cells]
        if len(cells) >= 2:
            lay = 'pair'
        elif ars[0] >= WIDE:
            lay = ('full', 'half', 'inset', 'half')[wide_turn % 4]; wide_turn += 1
        else:
            lay = 'small'
        row = soup.new_tag('div', attrs={'class': 'am-row', 'data-l': lay, 'style': '--sum:%g' % sum(ars)})
        if len(cells) >= 2 and all(a < WIDE for a in ars):
            row['data-tall'] = ''                                  # (phones keep it side by side)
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
            if not isinstance(cap, tuple):                         # (an .am-cap this tool used to write)
                t, x = cap.select_one('.caption-title'), cap.select_one('.caption-text')
                cap = (t.get_text(strip=True) if t else '', x.get_text(strip=True) if x else '')
            # the words go on the picture's back: it turns over when you point at it (or tap it), and a tag
            # in its corner says there's something on the other side
            c = cells[0]
            c['class'] = c.get('class', []) + ['am-flip']
            c['tabindex'] = '0'
            tag = soup.new_tag('span', attrs={'class': 'am-flip-tag', 'aria-hidden': 'true'}); tag.string = cap[0] or 'About'
            c.append(tag)
            back = soup.new_tag('div', attrs={'class': 'am-flip-back'})
            for k, txt in zip(('caption-title', 'caption-text'), cap):
                if txt:
                    p = soup.new_tag('p', attrs={'class': k}); p.string = txt; back.append(p)
            c.append(back)
        prev = {'l': lay, 'cap': bool(cap)}


def main():
    for f in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
        s = open(f).read()
        if 'class="gallery' not in s:
            continue
        changed = s
        card = re.search(r'class="[^"]*\bam-deal"[^>]*--am-pc-card:(#[0-9a-fA-F]{6})', s)  # (the intro card's colour)
        card = card.group(1) if card else None
        for m in reversed(list(re.finditer(r'<div class="gallery(?: am-gal)?"(?: style="[^"]*")?>', s))):
            # the gallery's own markup (to its matching closing tag)
            depth, i = 0, m.start()
            for t in re.finditer(r'<(/?)div\b[^>]*>', s[m.start():]):
                depth += -1 if t.group(1) else 1
                if depth == 0:
                    end = m.start() + t.end(); break
            soup = BeautifulSoup(s[m.start():end], 'html.parser')
            build(soup, soup.div, card)
            changed = changed[:m.start()] + str(soup) + changed[end:]
        if changed != s:
            open(f, 'w').write(changed)
            print('laid out', os.path.basename(f))


if __name__ == '__main__':
    main()
