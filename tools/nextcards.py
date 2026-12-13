"""Put the next project's card at the end of each project page.

Each project page ends with the next project's intro card (its colours, swiped through like the intro's, its
Works picture on the back, dealt as you reach it), linking to it, in place of a "Next" link. The order is window.AMProjects in js/site.js;
projects without a page (Nokia, still in drafts/) are skipped. Run after changing any project's card:

    python3 tools/nextcards.py
"""
import json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
site = open(os.path.join(ROOT, 'js', 'site.js')).read()
order = re.findall(r'\["([^"]+)", "/([^"]+)"\]', site[site.index('window.AMProjects'):site.index('window.AMTop')])
order = [(name, slug) for name, slug in order if os.path.exists(os.path.join(ROOT, slug + '.html'))]

def card(slug):
    """The intro card of a project page: (attributes for its table, the card's own markup)."""
    s = open(os.path.join(ROOT, slug + '.html')).read()
    table = re.search(r'<div id="project" data-bg-section="project" class="project am-deal" data-pairs=\'([^\']*)\' style="([^"]*)">', s)
    a = s.index('<div class="am-pcard">', table.end())
    b = s.index('<div id="identity"', a)
    return table.group(1), table.group(2), s[a:b - len('</div>')]   # (the table's closing tag stays behind)

START, END = '<!-- next card -->', '<!-- /next card -->'
for i, (name, slug) in enumerate(order):
    nname, nslug = order[(i + 1) % len(order)]
    pairs, style, markup = card(nslug)
    markup = markup.replace('<dl class="am-pcard-tags">', '<dl class="am-pcard-tags"><div><dt>Next</dt><dd>%s</dd></div>' % nname, 1)
    block = ('%s<a href="/%s" class="am-deal am-deal-next" data-bg-section="next-card" data-pairs=\'%s\' style="%s" aria-label="Next project: %s">%s</a>%s'
             % (START, nslug, pairs, style, nname, markup, END))
    p = os.path.join(ROOT, slug + '.html')
    s = open(p).read()
    if START in s:
        s = re.sub(re.escape(START) + '.*?' + re.escape(END), lambda m: block, s, flags=re.S)
    else:                                                  # first time: in place of the old "Next" link
        old = re.search(r'<div class="section-block"><div class="content-frame"><a data-next-project="1"[^>]*>.*?</a></div></div>', s)
        s = s[:old.start()] + block + s[old.end():]
    open(p, 'w').write(s)
    print('%-14s -> %s' % (slug, nslug))
