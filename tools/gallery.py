#!/usr/bin/env python3
"""Lay out the project galleries with one rhythm.

Each gallery is a grid of rows that fill the width: the pictures, in order, are grouped into rows of one to
four at the same height, each as wide as its shape needs (nothing cropped). So tall and square pictures
come out small, up to four to a row, and wide ones larger; a very wide picture has a row to itself. One even
gutter between all pictures. On phones each row wraps into twos (ones where two would come out too short).

A caption goes on the back of its picture: the picture turns over when you point at it (tap it on a phone),
and a tag in its corner, the caption's title, says there's more on the other side (backs in the project's
card colour).

Run after editing a gallery (it reads its own output: to add a picture, put its cell
straight inside the gallery where it goes; to caption one, give it a back as the others have), then measure the sizes again for tools/images.py:
  python3 tools/gallery.py
"""
import re, glob, os, subprocess
from bs4 import BeautifulSoup
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
TARGET = 3.4                    # a row is about this many times as wide as it is tall (up to four to a row)
ALONE = 2.2                     # a picture this wide has a row to itself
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
    """[(cell, caption or None)] in order: the pictures of a gallery this tool laid out, their captions taken
    off their backs (a gallery not yet laid out: put its pictures straight inside it)"""
    out = []
    for el in gallery.find_all(recursive=False):
        for c in (el.find_all(recursive=False) if 'am-row' in el.get('class', []) else [el]):
            back, cap = c.select_one('.am-flip-back'), None
            if back:
                cap = words(back)
                back.decompose()
                for tag in c.select('.am-flip-tag'):
                    tag.decompose()
                c['class'] = [k for k in c.get('class', []) if k != 'am-flip']
            out.append((c, cap))
    return out


def ink(c):
    """the text colour that reads on a colour (the same rule as AM.darkOn)"""
    l = [(lambda v: v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4)(int(c[i:i + 2], 16) / 255) for i in (1, 3, 5)]
    L = .2126 * l[0] + .7152 * l[1] + .0722 * l[2]
    return '#f8fbf8' if 1.05 / (L + .05) > (L + .05) / .056 else '#0f0f0f'


def group(ars):
    """split pictures (their shapes, in order) into rows that fill the width: each row about TARGET wide for
    its height, at most four, a very wide picture alone; a leftover goes in with the row before"""
    rows, cur = [], []
    for i, a in enumerate(ars):
        if a >= ALONE and not cur:
            rows.append([i]); continue
        if cur and (len(cur) == 4 or a >= ALONE or sum(ars[j] for j in cur) + a > TARGET * 1.3):
            rows.append(cur); cur = []
            if a >= ALONE:
                rows.append([i]); continue
        cur.append(i)
        if sum(ars[j] for j in cur) >= TARGET:
            rows.append(cur); cur = []
    if cur:
        if len(cur) == 1 and rows and len(rows[-1]) < 4 and ars[rows[-1][0]] < ALONE:
            rows[-1] += cur
        else:
            rows.append(cur)
    return rows


def build(soup, gallery, card=None):
    found = pictures(gallery)
    if not found:
        return
    gallery.clear()
    gallery['class'] = ['gallery', 'am-gal']
    if card:                                                       # (backs in the project's card colour)
        gallery['style'] = '--cap-bg:%s;--cap-ink:%s' % (card, ink(card))
    cells, caps = [c for c, _ in found], [cap for _, cap in found]
    ars = [round(cell_ratio(c), 3) for c in cells]
    for c, a, cap in zip(cells, ars, caps):
        c['data-ar'] = '%g' % a
        c['style'] = '--ar:%g' % a
        if cap:
            # the words go on the picture's back: it turns over when you point at it (or tap it), and a tag
            # in its corner says there's something on the other side
            c['class'] = c.get('class', []) + ['am-flip']
            c['tabindex'] = '0'
            tag = soup.new_tag('span', attrs={'class': 'am-flip-tag', 'aria-hidden': 'true'}); tag.string = cap[0] or 'About'
            c.append(tag)
            back = soup.new_tag('div', attrs={'class': 'am-flip-back'})
            for k, txt in zip(('caption-title', 'caption-text'), cap):
                if txt:
                    p = soup.new_tag('p', attrs={'class': k}); p.string = txt; back.append(p)
            c.append(back)
    for r in group(ars):
        row = soup.new_tag('div', attrs={'class': 'am-row'})
        # on phones the row wraps into twos (or ones, where two would come out too short): each picture's
        # phone width (--pw), so each pair fills the width at one height
        k = 0
        while k < len(r):
            two = r[k:k + 2] if k + 1 < len(r) and ars[r[k]] + ars[r[k + 1]] <= PHONE_PAIR else r[k:k + 1]
            s2 = sum(ars[i] for i in two)
            for i in two:
                cells[i]['style'] = re.sub(r';?--pw:[^;]*', '', cells[i]['style']) + ';--pw:calc((100%% - %d * var(--g)) * %g)' % (len(two) - 1, round(ars[i] / s2, 4))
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
