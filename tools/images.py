#!/usr/bin/env python3
"""Pictures at the right size for the screen.

Every picture gets smaller copies (name-p-500.webp, -p-800 ... the same naming Webflow used), listed in its
srcset, and a `sizes` saying how wide it shows, so a phone downloads a phone-sized file.

- Main images (.hero-image) fill the screen, cropped (cover): sizes says so from the picture's shape. Each
  project can have two (HEROES below): a wide one for computers and landscape screens, and a tall one for
  phones and portrait screens (PHONE), each with room round its subject so resizing doesn't crop it; the
  page gets a <picture> choosing between them.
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
PHONE = '(max-aspect-ratio: 4/5)'        # (the same in js/head.js, AM.heroPic)
# project: (main image on wide screens, main image on tall screens), picked from the project's own pictures
HEROES = {
    'burst': ('/assets/6b04367417757a8009e5bbf4_bird_purple_lounge.jpg', '/assets/6b0444e68eb82a3117854232_deer_bedroom.jpg'),
    'caterpilla-com': ('/assets/6ae78455322a48c7c2aa4969_MM_Magazine_MZ-C-07.webp', '/assets/6ae78455322a48c7c2aa48fb_ipad3.webp'),
    'form': ('/assets/6ae78455322a48c7c2aa4875_grid.webp', '/assets/6ae78455322a48c7c2aa486e_2x3-portrait-canvas-mockup-hanging-on-wall-front-view.webp'),
    'gucciquest': ('/assets/6ae78455322a48c7c2aa4684_image-152.webp', '/assets/6ae78455322a48c7c2aa468d_gucci-poster-chair-1.webp'),
    'hoj': ('/assets/6ae78455322a48c7c2aa49df_Mockup_busstop.webp', '/assets/6ae78455322a48c7c2aa49a4_leaflet.webp'),
    'jellyfied': ('/assets/6ae78455322a48c7c2aa4634_publicscreen3-1.webp', '/assets/6ae78455322a48c7c2aa46bf_archway.webp'),
    'kiri': ('/assets/6ae78455322a48c7c2aa49e8_MM_Laptop_LT-CAF2-02.webp', '/assets/6ae78455322a48c7c2aa49d5_Red_alone_v002.webp'),
    'mars': ('/assets/6ae78455322a48c7c2aa4821_MM_Billboard_BB-LDN-04.webp', '/assets/6ae78455322a48c7c2aa481d_jumbotron.webp'),
    'mothers': ('/assets/6ae78455322a48c7c2aa468c_114.webp', '/assets/6ae78455322a48c7c2aa48ea_Free-T-Shirt-on-Street-Mockup.webp'),
    'nokia': ('/assets/6ae78455322a48c7c2aa4a03_Conference_stage_01.webp', '/assets/6afb2fd60c77e11b27a99ed4_ID009_Module_S1_Light_Blue.png'),
    'oca': ('/assets/6ae78455322a48c7c2aa483c_OCA_IdentityUpdate_IS_240605-01.webp', '/assets/6ae78455322a48c7c2aa4842_oca-tshirt.webp'),
    'regen': ('/assets/6ae78455322a48c7c2aa490e_Bendito_Mockup-N-Free-T_Shirt.webp', '/assets/6ae78455322a48c7c2aa4910_MM_Bag_BG-H-09.webp'),
}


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


def hero_attrs(src, phone=None):
    """the data-hero-set / data-hero-sizes for an element whose data-hero is src ('' if it has no copies),
    and the tall screens' picture (data-hero-phone, -phone-set, -phone-sizes) where there is one"""
    vs = variants(src) if src else []
    out = ' data-hero-set="%s" data-hero-sizes="%s"' % (srcset(vs), cover_sizes(src)) if len(vs) > 1 else ''
    if phone:
        out += ' data-hero-phone="%s" data-hero-phone-set="%s" data-hero-phone-sizes="%s"' % (phone, srcset(variants(phone)), cover_sizes(phone))
    return out


def hero_for(slug):
    """(wide, tall) main images of a project, from HEROES"""
    return HEROES.get(slug, (None, None))


def set_hero(s, slug):
    """the project's main image as a <picture>: the wide one (the <img>, which keeps its own attributes) and
    a <source> with the tall one for tall screens"""
    wide, tall = hero_for(slug)
    if not wide:
        return s
    m = re.search(r'<picture class="hero-picture">(.*?)</picture>', s, re.S) or re.search(r'<img\b[^>]*class="hero-image[^"]*"[^>]*>', s)
    if not m:
        return s
    img = re.search(r'<img\b[^>]*>', m.group(0)).group(0)
    img = attr(img, 'src', wide)
    img = attr(img, 'srcset', srcset(variants(wide)))
    img = attr(img, 'sizes', cover_sizes(wide))
    src = '<source media="%s" srcset="%s" sizes="%s"/>' % (PHONE, srcset(variants(tall)), cover_sizes(tall))
    return s[:m.start()] + '<picture class="hero-picture">' + src + img + '</picture>' + s[m.end():]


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
        s = set_hero(s, name)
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
        def link(mm):
            slug = re.search(r'href="/([^"#?]*)"', mm.group(0))
            wide, tall = hero_for(slug.group(1) if slug else '')
            return mm.group(1) + '"%s"' % (wide or mm.group(2)) + hero_attrs(wide or mm.group(2), tall)
        s = re.sub(r'(<a\b[^>]*?\sdata-hero=)"([^"]*)"(?:\sdata-hero-set="[^"]*" data-hero-sizes="[^"]*")?(?:\sdata-hero-phone="[^"]*" data-hero-phone-set="[^"]*" data-hero-phone-sizes="[^"]*")?', link, s)
        if s != f.read_text():
            f.write_text(s)
            print('updated', f.name)


if __name__ == '__main__':
    main()
