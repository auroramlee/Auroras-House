#!/usr/bin/env python3
"""The Archive (index.html; tools/pages.py copies it on):
- each piece is shown at its own shape (js/carousel.js): its picture's or video's width-to-height ratio, --ar;
- pointing at a piece turns it over (as the case studies do) to a card about it, in a colour taken from the
  piece itself: what it is in the corner, a line about it, and its details (INFO below).
  python3 tools/archive.py && python3 tools/pages.py
"""
import html, os, re, subprocess
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
esc = html.escape

# (title, what it is): a line about it, and its details. Fill these in; a piece not listed shows its
# title and what it is.
INFO = {
    # ('Gucci Quest', 'Notebook cover'): ('A line about it.', [('Client', 'Gucci'), ('Year', '2024'), ('Medium', 'Print')]),
}

def path(src):
    return os.path.join(ROOT, src.lstrip('/'))

def frame(src):
    f = path(src)
    if f.endswith(('.mp4', '.webm')):
        out = '/tmp/am-archive-frame.png'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '1', '-i', f, '-frames:v', '1', out], check=True)
        return Image.open(out).convert('RGB')
    return Image.open(f).convert('RGB')

def colour(im):
    """the piece's own colour: of its main colours, the boldest one that covers a fair part of it"""
    q = im.resize((120, int(120 * im.height / im.width) or 1)).quantize(8).convert('RGB')
    counts = sorted(q.getcolors(), reverse=True)
    total = sum(c for c, _ in counts)
    def bold(rgb):
        mx, mn = max(rgb) / 255, min(rgb) / 255
        return (mx - mn) * (0.4 + mx)
    pick = max([x for x in counts if x[0] > total * 0.04] or counts[:1], key=lambda x: bold(x[1]))[1]
    return '#%02x%02x%02x' % pick

def ink(h):
    r, g, b = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    L = 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    return '#f8fbf8' if 1.05 / (L + 0.05) > (L + 0.05) / 0.056 else '#0f0f0f'

p = os.path.join(ROOT, 'index.html')
s = open(p).read()
a = s.index('data-fc-set="archive"')
b = s.index('</main>', a)

def card(m):
    tag, body = m.group(1), m.group(2)
    src = re.search(r'<source src="([^"]+)"', body) or re.search(r'<img src="([^"]+)"', body)
    if not src:
        return m.group(0)
    im = frame(src.group(1))
    if src.group(1).endswith('.mp4'):
        r = float(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                                           '-of', 'csv=p=0', path(src.group(1))]).decode().strip().split(',')[0]) / im.width * im.width / im.height
    else:
        r = im.width / im.height
    tag = re.sub(r' style="[^"]*"', '', tag)
    tag = tag[:-1] + ' style="--ar:%.4f">' % r
    title, what = re.search(r'data-title="([^"]*)"', tag).group(1), re.search(r'data-sub="([^"]*)"', tag).group(1)
    line, tags = INFO.get((html.unescape(title), html.unescape(what)), ('', []))
    tags = [('Project', html.unescape(title)), ('Piece', html.unescape(what))] + list(tags) if not any(k == 'Project' for k, _ in tags) else tags
    c = colour(im)
    back = ('<div class="am-pcard-face fc-back" aria-hidden="true" style="--am-pc-card:%s;--am-pc-ink:%s">'
            '<p class="am-pcard-corner">%s</p><p class="am-pcard-line">%s</p><dl class="am-pcard-tags">%s</dl>'
            '<p class="am-pcard-corner is-bottom" aria-hidden="true">%s</p></div>') % (
        c, ink(c), what, esc(line), ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % (esc(k), esc(v)) for k, v in tags), what)
    media = re.search(r'<div class="fc-media"[^>]*>.*?</div>', body, re.S).group(0)
    body = re.sub(r'(?:<div class="fc-card">)?' + re.escape(media) + r'(?:<div class="am-pcard-face fc-back".*?</div></div>)?',
                  lambda _: '<div class="fc-card">%s%s</div>' % (media, back), body, count=1, flags=re.S)
    return tag + body

seg = re.sub(r'(<div class="fc-slide"[^>]*>)(.*?<div class="card-corner-bottom")', card, s[a:b], flags=re.S)
open(p, 'w').write(s[:a] + seg + s[b:])
print('Archive written: now run tools/pages.py')
