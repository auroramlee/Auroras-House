#!/usr/bin/env python3
"""Lay out the project galleries with one rhythm.

Each gallery is a grid of rows that fill the width: the pictures, in order, are grouped into rows at the same
height, each as wide as its shape needs (nothing cropped). The number to a row goes round RHYTHM, so the
scale swings from a picture the full width to four small ones, two halves and thirds. One even
gutter between all pictures. On phones each row wraps into twos (ones where two would come out too short).

A caption is a tile of its own in the grid, straight after its picture (and always in the same row), in the
project's card colour.

Run after editing a gallery (it reads its own output: to add a picture, put its cell
straight inside the gallery where it goes; to caption one, put an .am-cap tile straight after it), then measure the sizes again for tools/images.py:
  python3 tools/gallery.py
"""
import re, glob, os, subprocess
from bs4 import BeautifulSoup
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
RHYTHM = (1, 4, 2, 3)           # pictures to a row, in turn: full width, small, halves, thirds
WIDE = 1.3                      # a picture at least this wide can have the full width
ALONE = 2.2                     # a picture this wide always has a row to itself
CAPTION = 0.8                   # a caption tile's shape
CAPTION_ALONE = 2                # its shape on a phone when it has the width to itself
SHORTEST = 3.8                  # a row of three or four stops before it's wider than this for its height
PHONE_PAIR = 2.4                # on phones, two side by side if together they're no wider than this for their height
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
    """width / height of a cell's picture or video"""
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


def words(el):
    """(title, text) of a caption"""
    t, x = el.select_one('.caption-title'), el.select_one('.caption-text')
    return (t.get_text(strip=True) if t else '', x.get_text(strip=True) if x else '')


def pictures(gallery):
    """[(cell, caption or None)] in order: the pictures of a gallery this tool laid out, each with the words of
    the caption tile after it (a gallery not yet laid out: put its pictures straight inside it)"""
    out = []
    for el in gallery.find_all(recursive=False):
        for c in (el.find_all(recursive=False) if 'am-row' in el.get('class', []) else [el]):
            if 'am-cap' in c.get('class', []):
                if out:
                    out[-1] = (out[-1][0], words(c))
                continue
            back = c.select_one('.am-flip-back')                     # (captions this tool once put on backs)
            if back:
                out.append((c, words(back)))
                back.decompose()
                for tag in c.select('.am-flip-tag'):
                    tag.decompose()
                c['class'] = [k for k in c.get('class', []) if k != 'am-flip']
                c.attrs.pop('tabindex', None)
                continue
            out.append((c, None))
    return out


def ink(c):
    """the text colour that reads on a colour (the same rule as AM.darkOn)"""
    l = [(lambda v: v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4)(int(c[i:i + 2], 16) / 255) for i in (1, 3, 5)]
    L = .2126 * l[0] + .7152 * l[1] + .0722 * l[2]
    return '#f8fbf8' if 1.05 / (L + .05) > (L + .05) / .056 else '#0f0f0f'


def group(ars, tiles=()):
    """split pictures (their shapes, in order) into rows that fill the width, the number to a row going round
    RHYTHM so the scale swings: one alone (a wide one, the full width), then four small, then two (about half
    each), then three (stopping short of a row too thin to see). A picture too tall to have the width to itself takes the next count instead; a very
    wide one always has a row to itself; a leftover goes in with the row before"""
    rows, i, k = [], 0, 0
    while i < len(ars):
        n = RHYTHM[k % len(RHYTHM)]; k += 1
        if ars[i] >= ALONE:
            n = 1
        elif n == 1 and ars[i] < WIDE:
            n = RHYTHM[k % len(RHYTHM)]; k += 1
        r = [i]
        while (len(r) < n and i + len(r) < len(ars) and ars[i + len(r)] < ALONE
               and (n == 2 or sum(ars[j] for j in r) + ars[i + len(r)] <= SHORTEST)):
            r.append(i + len(r))
        rows.append(r); i += len(r)
    for k in range(len(rows) - 1):                                 # (a caption tile stays with its picture)
        if rows[k + 1][0] in tiles:
            rows[k].append(rows[k + 1].pop(0))
    rows = [r for r in rows if r]
    if len(rows) > 1 and len(rows[-1]) == 1 and ars[rows[-1][0]] < WIDE and len(rows[-2]) < 4 and ars[rows[-2][0]] < ALONE:
        last = rows.pop(); rows[-1] += last
    return rows


def build(soup, gallery, card=None):
    found = pictures(gallery)
    if not found:
        return
    gallery.clear()
    gallery['class'] = ['gallery', 'am-gal']
    if card:                                                       # (caption tiles in the project's card colour)
        gallery['style'] = '--cap-bg:%s;--cap-ink:%s' % (card, ink(card))
    # every picture in order, its caption (if it has one) a tile of its own straight after it
    cells, tiles = [], set()
    for c, cap in found:
        cells.append(c)
        if cap:
            t = soup.new_tag('div', attrs={'class': 'am-cap', 'data-ar': '%g' % CAPTION})
            for k, txt in zip(('caption-title', 'caption-text'), cap):
                if txt:
                    p = soup.new_tag('p', attrs={'class': k}); p.string = txt; t.append(p)
            tiles.add(len(cells)); cells.append(t)
    ars = [CAPTION if i in tiles else round(cell_ratio(c), 3) for i, c in enumerate(cells)]
    for c, a in zip(cells, ars):
        c['data-ar'] = '%g' % a
        c['style'] = '--ar:%g' % a
    for r in group(ars, tiles):
        row = soup.new_tag('div', attrs={'class': 'am-row'})
        # on phones the row wraps into twos (or ones, where two would come out too short): each picture's
        # phone width (--pw), so each pair fills the width at one height
        k = 0
        while k < len(r):
            two = r[k:k + 2] if k + 1 < len(r) and ars[r[k]] + ars[r[k + 1]] <= PHONE_PAIR else r[k:k + 1]
            s2 = sum(ars[i] for i in two)
            for i in two:
                cells[i]['style'] = re.sub(r';?--p(w|ar):[^;]*', '', cells[i]['style']) + ';--pw:calc((100%% - %d * var(--g)) * %g)' % (len(two) - 1, round(ars[i] / s2, 4))
                if i in tiles and len(two) == 1:
                    cells[i]['style'] += ';--par:%g' % CAPTION_ALONE       # (a caption on its own: a band, not a tall block)
            k += len(two)
        for i in r:
            row.append(cells[i])
        gallery.append(row)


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
