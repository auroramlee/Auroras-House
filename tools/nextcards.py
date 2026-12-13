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
    ('Gucci Quest', 'gucciquest'),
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
    b = s.index('<div id="identity"', a)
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
