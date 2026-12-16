#!/usr/bin/env python3
"""The Archive's pieces are shown at their own shape (js/carousel.js): each card in the Archive set gets its
picture's or video's width-to-height ratio as --ar (index.html; tools/pages.py copies it on).
  python3 tools/archive.py && python3 tools/pages.py
"""
import os, re, subprocess
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')

def ratio(src):
    f = os.path.join(ROOT, src.lstrip('/'))
    if f.endswith(('.mp4', '.webm')):
        w, h = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                                        '-of', 'csv=p=0', f]).decode().strip().split(',')[:2]
        return int(w) / int(h)
    w, h = Image.open(f).size
    return w / h

p = os.path.join(ROOT, 'index.html')
s = open(p).read()
a = s.index('data-fc-set="archive"')
b = s.index('</main>', a)

def card(m):
    tag, body = m.group(1), m.group(2)
    src = re.search(r'<source src="([^"]+)"', body) or re.search(r'<img src="([^"]+)"', body)
    if not src:
        return m.group(0)
    tag = re.sub(r' style="--ar:[^"]*"', '', tag)
    return tag[:-1] + ' style="--ar:%.4f">' % ratio(src.group(1)) + body

seg = re.sub(r'(<div class="fc-slide"[^>]*>)(.*?<div class="card-corner-bottom")', card, s[a:b], flags=re.S)
open(p, 'w').write(s[:a] + seg + s[b:])
print('Archive shapes written: now run tools/pages.py')
