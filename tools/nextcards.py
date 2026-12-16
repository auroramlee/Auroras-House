"""Put the next project's card at the end of each project page.

Each project page ends with the next project's intro card (its colours, swiped through like the intro's, its
Works picture on the back, dealt as you reach it), linking to it, in place of a "Next" link. The order is ORDER below; projects without a page yet are skipped. Run after changing any project's card:

    python3 tools/nextcards.py
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from images import hero_attrs, hero_for  # (the same picture list as the project's main image)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
# the order of the projects (each page's next card is the one after it; after the last, the first)
ORDER = [
    ('Burst', 'burst'),
    ('Caterpilla', 'caterpilla-com'),
    ('Form', 'form'),
    ('House of Joy', 'hoj'),
    ('Jellyfied', 'jellyfied'),
    ('Kiri', 'kiri'),
    ('Lintara', 'lintara'),
    ('Logofolio', 'logofolio'),
    ('Mars', 'mars'),
    ('Mothers', 'mothers'),
    ('Nokia', 'nokia'),
    ('OCA', 'oca'),
    ('Regen', 'regen'),
    ('RIDC', 'ride'),
    ('Sabic', 'sabic'),
    ('Shroomlab', 'shroomlab'),
    ('Tuffnut', 'tuffnut'),
    ('Veillio', 'veillio'),
]
order = [(name, slug) for name, slug in ORDER if os.path.exists(os.path.join(ROOT, slug + '.html'))]

def card(slug):
    """The intro card of a project page: (attributes for its table, the card's own markup)."""
    s = open(os.path.join(ROOT, slug + '.html')).read()
    table = re.search(r'<div id="project" data-bg-section="project" class="project am-deal" data-pairs=\'([^\']*)\' style="([^"]*)">', s)
    a = s.index('<div class="am-pcard">', table.end())
    b = re.compile(r'<div [^>]*id="identity"').search(s, a).start()
    # its main image: a picture, or a video's poster (Logofolio has none: the card opens onto its colour)
    hero = re.search(r'<img[^>]* class="hero-image[^"]*" src="([^"]+)"', s) or re.search(r'data-poster-url="([^"]+)"[^>]*class="hero-image', s)
    return table.group(1), table.group(2), s[a:b - len('</div>')], hero.group(1) if hero else ''   # (the table's closing tag stays behind)

def lum(h):
    r, g, b = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def ink(h):
    """Near-white or near-black, whichever reads on h (the same rule as js/site.js)."""
    L = lum(h)
    return '#f8fbf8' if 1.05 / (L + 0.05) > (L + 0.05) / 0.056 else '#0f0f0f'

# Each intro card's back: the project's own Works picture (its card's poster or picture, from index.html),
# and its video where it has one.
# Where a Works video starts on a blank frame, the back shows a frame from later on (BACKS).
BACKS = {
    'jellyfied': '/assets/6af1e6bb43638c08d6e32fe0_jellyfied_rating_v004_card.jpg',
    'veillio': '/assets/6af5d12039d0afc87223b930_viellio_card_v003_card.jpg',
}
works = open(os.path.join(ROOT, 'index.html')).read()
for name, slug in order:
    sl = re.search(r'<a class="fc-slide"[^>]*href="/%s"[^>]*>(.*?)</a>' % re.escape(slug), works, re.S)
    pic = BACKS.get(slug) or (sl and re.search(r'(/assets/[^"\')\s]+\.(?:jpg|webp|png))', sl.group(1)).group(1))
    if not pic:
        continue
    p = os.path.join(ROOT, slug + '.html')
    s = open(p).read()
    # (and where the Works card is a video, the same video, playing while the back faces you: js)
    vid = sl and re.search(r'<video\b.*?</video>', sl.group(1), re.S)
    vid = vid.group(0).replace('<video ', '<video class="am-fill" ', 1) if vid else ''
    vid = re.sub(r'poster="[^"]*"', 'poster="%s"' % pic, vid)
    s = re.sub(r'<div class="am-pcard-back" aria-hidden="true" style="background-image:url\(\'[^\']*\'\)">(?:<video\b.*?</video>)?</div>',
               lambda m: '<div class="am-pcard-back" aria-hidden="true" style="background-image:url(\'%s\')">%s</div>' % (pic, vid), s, count=1, flags=re.S)
    open(p, 'w').write(s)

START, END = '<!-- next card -->', '<!-- /next card -->'
for i, (name, slug) in enumerate(order):
    nname, nslug = order[(i + 1) % len(order)]
    pairs, style, markup, hero = card(nslug)
    wide, tall = hero_for(nslug)
    hero = wide or hero
    markup = markup.replace('<div class="am-pcard">', '<div class="am-pcard"><p class="am-next-label"><span>Next project:</span> %s</p>' % nname, 1)
    style += ';--am-pc-tink:%s' % ink(json.loads(pairs)[0][0])
    block = ('%s<a href="/%s" class="am-deal am-deal-next" data-bg-section="next-card" data-hero="%s"%s data-pairs=\'%s\' style="%s" aria-label="Next project: %s">%s</a>%s'
             % (START, nslug, hero, hero_attrs(hero, tall), pairs, style, nname, markup, END))
    p = os.path.join(ROOT, slug + '.html')
    s = open(p).read()
    if START in s:
        s = re.sub(re.escape(START) + '.*?' + re.escape(END), lambda m: block, s, flags=re.S)
    else:                                                  # first time: in place of the old "Next" link
        old = re.search(r'<div class="section-block"><div class="content-frame"><a data-next-project="1"[^>]*>.*?</a></div></div>', s)
        s = s[:old.start()] + block + s[old.end():]
    open(p, 'w').write(s)
    print('%-14s -> %s' % (slug, nslug))

# Works: each project's card turns over on hover (js/carousel.js) to the face of its intro card, in its
# first colours: the picture and that face, together in .fc-card
p = os.path.join(ROOT, 'index.html')
s = open(p).read()
for name, slug in order:
    pairs, style, markup, hero = card(slug)
    face = re.search(r'<div class="am-pcard-face">(.*?)</div><div class="am-pcard-back"', markup, re.S).group(1)
    tone = '--am-pc-card:%s;--am-pc-ink:%s' % (json.loads(pairs)[0][1], ink(json.loads(pairs)[0][1]))
    back = '<div class="am-pcard-face fc-back" aria-hidden="true" style="%s">%s</div>' % (tone, face)
    sl = re.search(r'<a class="fc-slide"[^>]*href="/%s"[^>]*>(.*?)</a>' % re.escape(slug), s, re.S)
    if not sl:
        continue
    body = sl.group(1)
    media = re.search(r'<div class="fc-media"[^>]*>.*?</div>', body, re.S).group(0)
    body2 = re.sub(r'(?:<div class="fc-card">)?' + re.escape(media) + r'(?:<div class="am-pcard-face fc-back".*?</div></div>)?',
                   lambda m: '<div class="fc-card">%s%s</div>' % (media, back), body, count=1, flags=re.S)
    s = s[:sl.start(1)] + body2 + s[sl.end(1):]
open(p, 'w').write(s)
print('Works backs written: now run tools/pages.py')
