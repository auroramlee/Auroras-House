#!/usr/bin/env python3
"""Pictures at the right size for the screen.

Every picture gets smaller copies (name-p-500.webp, -p-800 ... the same naming Webflow used), listed in its
srcset, and a `sizes` saying how wide it shows, so a phone downloads a phone-sized file.

- Main images (.hero-image) fill the screen, cropped (cover): sizes says so from the picture's shape.
- The images that grow into a project's main image when it's opened (data-hero, on Works cards and the
  next-project card) get the same list (data-hero-set / data-hero-sizes), so the browser picks the very same
  file on both pages and the picture is already there when the project page arrives.
- Videos get their first frame as a poster, shown before they load.
- Everything else: how wide it shows at each width, measured in a browser (pass the measurements file made
  by the measuring script: python3 tools/images.py measurements.json). Without it, sizes stay as they are.

Run after adding pictures, after tools/nextcards.py and before tools/pages.py:
  python3 tools/images.py [measurements.json]
"""
import re, sys, json, pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public'
WIDTHS = (500, 800, 1080, 1600, 2000, 2600, 3200)


def local(src):
    p = ROOT / src.lstrip('/')
    return p if src.startswith('/') and p.exists() else None


def variants(src):
    """[(url, width)] for a picture: its copies (made if missing) and itself, smallest first."""
    p = local(src)
    if not p or p.suffix.lower() in ('.svg', '.gif'):
        return []
    im = Image.open(p)
    w0, h0 = im.size
    base, ext = p.with_suffix(''), p.suffix
    out = []
    for w in WIDTHS:
        if w >= w0 * 0.92:
            break
        have = [base.with_name(base.name + '-p-%d%s' % (w, e)) for e in (ext, '.webp', '.png', '.jpg')]
        f = next((h for h in have if h.exists()), None)
        if not f:
            f = base.with_name(base.name + '-p-%d.webp' % w)
            c = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB').resize((w, round(h0 * w / w0)), Image.LANCZOS)
            c.save(f, 'WEBP', quality=80, method=4)
            print('  made', f.name)
        out.append(('/' + str(f.relative_to(ROOT)), w))
    out.append((src, w0))
    return out


def srcset(vs):
    return ', '.join('%s %dw' % v for v in vs)


def cover_sizes(src):
    """sizes for a picture filling the screen, cropped: as wide as the screen, or wider when the screen is
    narrower than the picture's shape (then it's as tall as the screen)."""
    w, h = Image.open(local(src)).size
    return '(max-aspect-ratio: %d/%d) calc(100vh * %d / %d), 100vw' % (w, h, w, h)


def attr(tag, name, value):
    if re.search(r'\s%s="[^"]*"' % name, tag):
        return re.sub(r'(\s%s=")[^"]*(")' % name, lambda m: m.group(1) + value + m.group(2), tag, count=1)
    return tag[:-2] + ' %s="%s"/>' % (name, value) if tag.endswith('/>') else tag[:-1] + ' %s="%s">' % (name, value)


def hero_attrs(src):
    """the data-hero-set / data-hero-sizes for an element whose data-hero is src ('' if it has no copies)."""
    vs = variants(src) if src else []
    return ' data-hero-set="%s" data-hero-sizes="%s"' % (srcset(vs), cover_sizes(src)) if len(vs) > 1 else ''


def measured_sizes(rows):
    """'(max-width: 767px) A, (max-width: 991px) B, C' from widths (as % of the screen) measured at
    390/700 (phones), 900 (tablets) and 1440/1920 (desktop)"""
    def up(v):
        return '%dvw' % min(100, max(5, -(-int(v) // 5) * 5))
    a, b, c = max(rows['390'], rows['700']), rows['900'], max(rows['1440'], rows['1920'])
    if not (a or b or c):
        return None
    if up(a) == up(b) == up(c):
        return up(a)
    if up(b) == up(c):
        return '(max-width: 767px) %s, %s' % (up(a), up(c))
    if up(a) == up(b):
        return '(max-width: 991px) %s, %s' % (up(a), up(c))
    return '(max-width: 767px) %s, (max-width: 991px) %s, %s' % (up(a), up(b), up(c))


def main():
    meas = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else {}
    for f in sorted(ROOT.glob('*.html')):
        s = f.read_text()
        name = f.stem
        imgs = list(re.finditer(r'<img\b[^>]*>', s))
        m = meas.get(name, {})
        out, last = [], 0
        for i, mt in enumerate(imgs):
            tag = mt.group(0)
            src = re.search(r'\ssrc="([^"]+)"', tag)
            new = tag
            if src and local(src.group(1)):
                src = src.group(1)
                vs = variants(src)
                if len(vs) > 1:
                    new = attr(new, 'srcset', srcset(vs))
                    if 'hero-image' in tag:
                        new = attr(new, 'sizes', cover_sizes(src))
                    elif m:
                        rows = {w: (m[w][i][2] * 100 / int(w) if i < len(m[w]) and m[w][i][1] == src else 0) for w in m}
                        z = measured_sizes(rows)
                        if z:
                            new = attr(new, 'sizes', z)
                    elif 'sizes=' not in new:
                        new = attr(new, 'sizes', '100vw')
            out.append(s[last:mt.start()] + new)
            last = mt.end()
        s = ''.join(out) + s[last:]
        # videos show their first frame (the poster) straight away, before they've loaded
        s = re.sub(r'<video\b[^>]*>', lambda mm: mm.group(0) if ' poster=' in mm.group(0) or not re.search(r'background-image:url\(&quot;([^&]+)&quot;\)', mm.group(0))
                   else mm.group(0)[:-1] + ' poster="%s">' % re.search(r'background-image:url\(&quot;([^&]+)&quot;\)', mm.group(0)).group(1), s)
        # the pictures that grow into a project's main image
        s = re.sub(r'(<a\b[^>]*?\sdata-hero="([^"]*)")((?:\sdata-hero-set="[^"]*" data-hero-sizes="[^"]*")?)',
                   lambda mm: mm.group(1) + hero_attrs(mm.group(2)), s)
        if s != f.read_text():
            f.write_text(s)
            print('updated', f.name)


if __name__ == '__main__':
    main()
