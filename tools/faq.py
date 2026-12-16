#!/usr/bin/env python3
"""The About page's questions, from one list (QUESTIONS below): four cards with a toggle between two groups (written
into index.html; tools/pages.py copies them to about.html and contact.html), and the FAQ data search engines
and AI tools read (about.html's head). Answers still in [square brackets] are left out of both until written.
  python3 tools/faq.py && python3 tools/pages.py && python3 tools/faq.py
"""
import html, json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
SITE = 'https://auroras-house.vercel.app'

# The About cards: a toggle between two groups, four questions each; card n shows the nth question of
# the group that's chosen. (group, question, answer)
GROUPS = ('Events', 'Brands')
QUESTIONS = [
    ('Events', 'Can you design a visual identity for my wedding or event?',
     'Yes. I create a bespoke mark, palette and set of pieces for your day, all made to feel like one family, with a single theme running through every touchpoint.'),
    ('Events', 'What can you design for an event?',
     'Everything is bespoke, with one theme running through every touchpoint: invitations, save-the-dates, RSVP cards, menus, place names, '
     'table plans, signage, favours, wrapping, thank-you cards and digital invites.'),
    ('Events', 'Do you handle the printing?',
     'It depends on the project, its scale and where it’s happening. We’ll work out the best approach together.'),
    ('Events', 'How far ahead should I get in touch for an event?',
     'Ideally three to four months before the date, though it depends on the scale of the event.'),
    ('Brands', 'Who is Aurora Moruzzi-Lee?',
     'I’m a London-based designer, formerly at Lippincott, who creates bespoke geometric identities for small brands and personal events. '
     'My work is built on careful grids and colour theory, and it’s often printed: cards, invitations, stationery and packaging.'),
    ('Brands', 'What is your design style?',
     'Geometric and colourful, but never loud for the sake of it. Every shape is drawn on a grid and every palette is guided by colour theory, '
     'so the result feels considered, personal and joyful.'),
    ('Brands', 'Do you work with small businesses?',
     'Yes. I love working with small, independent brands where every touchpoint can be thought through, from the logo to the business card and the packaging.'),
    ('Brands', 'Where are you based?',
     'London, UK. I work in person across London and remotely with clients elsewhere.'),
]
# Not on the page for now (kept here to swap in):
SPARE = [
    ('Do you only work with companies?',
     'No. Alongside brands, I design identities for personal occasions: weddings, birthdays, anniversaries, dinners and other small celebrations.'),
    ('Do you design for small or intimate events?',
     'They’re my favourite. With fewer guests, each piece can be more considered, and a small run of beautifully printed cards often means more than a big production.'),
    ('What’s included in a brand identity?',
     'A geometric mark, a colour palette, typography, and the pieces you’ll use day to day. [To add: what else you include, e.g. cards, packaging, signage, guidelines.]'),
    ('How much does it cost?',
     '[To add: a “from” price or what affects the cost, e.g. how many pieces and the print finishes.]'),
    ('How does a project start?',
     'With a conversation. Tell me about your brand or your event, the date and roughly what you have in mind, and I’ll come back with an approach, a timeline and a quote.'),
]

esc = html.escape


def data():
    """the FAQ data (schema.org FAQPage) search engines and AI tools read, in the About page's head; answers
    still in [square brackets] are left out until they're written"""
    d = {'@context': 'https://schema.org', '@type': 'FAQPage', 'url': SITE + '/about',
         'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}}
                        for _, q, a in QUESTIONS if '[' not in a]}
    p = os.path.join(ROOT, 'about.html')
    s = open(p).read()
    tag = '<script type="application/ld+json" id="am-faq">%s</script>' % json.dumps(d, ensure_ascii=False)
    s = re.sub(r'<script type="application/ld\+json" id="am-faq">.*?</script>', '', s, flags=re.S)
    s = s.replace('</head>', tag + '</head>', 1)
    open(p, 'w').write(s)


def cards():
    """the About page's toggle (the same as Works') and its four cards, showing the first group; every
    question and answer of both groups is in the page too, for search engines and screen readers
    (js: About cards swaps them over)"""
    p = os.path.join(ROOT, 'index.html')
    s = open(p).read()
    by = {g: [(q, a) for gg, q, a in QUESTIONS if gg == g] for g in GROUPS}
    n = len(by[GROUPS[0]])
    tg = ('<div class="fc-toggle am-faq-toggle" role="tablist" aria-label="Questions about">'
          '<span class="fc-toggle-pill" aria-hidden="true"></span>%s</div>') % ''.join(
        '<button type="button" role="tab" aria-selected="%s" data-faq-show="%s">%s</button>' % (
            'true' if i == 0 else 'false', esc(g), esc(g)) for i, g in enumerate(GROUPS))
    li = ''
    for i in range(n):
        q, a = by[GROUPS[0]][i]
        li += ('<li class="faq-card" tabindex="0" data-slot="%d"><div class="faq-inner">'
               '<div class="faq-face faq-front link-text"><span class="am-deck-q">%s</span></div>'
               '<p class="faq-face faq-back">%s</p></div><ul class="visually-hidden am-deck">%s</ul></li>') % (
            i, esc(q), esc(a),
            ''.join('<li data-group="%s"><h2>%s</h2><p>%s</p></li>' % (esc(g), esc(by[g][i][0]), esc(by[g][i][1])) for g in GROUPS))
    # (the toggle sits in the panel itself, beside the page, so it stays put in its corner like Works')
    s = re.sub(r'<div class="fc-toggle am-faq-toggle".*?</div>', '', s, flags=re.S)
    s = re.sub(r'(<section class="panel" data-panel="about"[^>]*>)', lambda m: m.group(1) + tg, s, count=1)
    s = re.sub(r'(<ul class="faq-cards" aria-label="Frequently asked questions">).*?(</ul>(?=\s*<div class="screen-grid screen-foot">))',
               lambda m: m.group(1) + li + m.group(2), s, flags=re.S)
    open(p, 'w').write(s)


if __name__ == '__main__':
    cards()
    print('About cards written: now run tools/pages.py, then this again for the FAQ data')
    data()
