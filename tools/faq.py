#!/usr/bin/env python3
"""The questions page (/faq) and the About cards, from one list (QUESTIONS below).

Writes public/faq.html: every question, grouped, with the FAQ data (schema.org FAQPage) search engines and AI
tools read; answers still in [square brackets] are left out of that data until they're written. The four
questions marked `card` become the About page's flip cards (in index.html; tools/pages.py copies them to
about.html and contact.html). Run after editing, then tools/pages.py:
  python3 tools/faq.py && python3 tools/pages.py
"""
import html, json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
SITE = 'https://auroras-house.vercel.app'

# (group, question, answer, on an About card)
QUESTIONS = [
    ('About me', 'Who is Aurora Moruzzi-Lee?',
     'I’m a London-based designer, formerly at Lippincott, who creates bespoke geometric identities for small brands and personal events. '
     'My work is built on careful grids and colour theory, and it’s often printed: cards, invitations, stationery and packaging.', False),
    ('About me', 'What is your design style?',
     'Geometric and colourful, but never loud for the sake of it. Every shape is drawn on a grid and every palette is guided by colour theory, '
     'so the result feels considered, personal and joyful.', True),
    ('About me', 'Do you only work with companies?',
     'No. Alongside brands, I design identities for personal occasions: weddings, birthdays, anniversaries, dinners and other small celebrations.', False),
    ('Events', 'Can you design a visual identity for my wedding or event?',
     'Yes. I create a bespoke mark, palette and set of pieces for your day, all made to feel like one family, with a single theme running through every touchpoint.', True),
    ('Events', 'Do you design for small or intimate events?',
     'They’re my favourite. With fewer guests, each piece can be more considered, and a small run of beautifully printed cards often means more than a big production.', False),
    ('Events', 'What can you design for an event?',
     'Everything is bespoke, with one theme running through every touchpoint: invitations, save-the-dates, RSVP cards, menus, place names, '
     'table plans, signage, favours, wrapping, thank-you cards and digital invites.', False),
    ('Events', 'Do you handle the printing?',
     'It depends on the project, its scale and where it’s happening. We’ll work out the best approach together.', False),
    ('Events', 'How far ahead should I get in touch for an event?',
     'Ideally three to four months before the date, though it depends on the scale of the event.', False),
    ('Brands', 'Do you work with small businesses?',
     'Yes. I love working with small, independent brands where every touchpoint can be thought through, from the logo to the business card and the packaging.', True),
    ('Brands', 'What’s included in a brand identity?',
     'A geometric mark, a colour palette, typography, and the pieces you’ll use day to day. [To add: what else you include, e.g. cards, packaging, signage, guidelines.]', False),
    ('Working together', 'Where are you based?',
     'London, UK. I work in person across London and remotely with clients elsewhere. [To add: whether you ship printed pieces internationally.]', False),
    ('Working together', 'How much does it cost?',
     '[To add: a “from” price or what affects the cost, e.g. how many pieces and the print finishes.]', False),
    ('Working together', 'How does a project start?',
     'With a conversation. Tell me about your brand or your event, the date and roughly what you have in mind, and I’ll come back with an approach, a timeline and a quote.', True),
]

esc = html.escape


def page():
    groups, body = [], []
    for g, q, a, _ in QUESTIONS:
        if g not in groups:
            groups.append(g)
    for g in groups:
        items = ''.join('<div class="am-faq-item"><h2 class="am-faq-q">%s</h2><p class="body-style">%s</p></div>' % (esc(q), esc(a))
                        for gg, q, a, _ in QUESTIONS if gg == g)
        body.append('<section class="am-faq-group"><p class="label-style">%s</p><div class="am-faq-list">%s</div></section>' % (esc(g), items))
    data = {'@context': 'https://schema.org', '@type': 'FAQPage', 'url': SITE + '/faq',
            'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}}
                           for _, q, a, _ in QUESTIONS if '[' not in a]}
    head = open(os.path.join(ROOT, '404.html')).read()
    head = head[:head.index('<body')]
    head = head.replace('<title>Page not found | Aurora Moruzzi-Lee</title>', '<title>Questions — bespoke geometric identities for brands and events, London | Aurora Moruzzi-Lee</title>')
    head = head.replace('<meta content="This page doesn\'t exist or has moved." name="description"/><meta name="robots" content="noindex"/>',
                        '<meta content="Questions about working with Aurora Moruzzi-Lee, a London designer creating bespoke, colourful geometric identities and printed pieces for small brands, weddings and personal events." name="description"/>'
                        '<link rel="canonical" href="%s/faq"/><script type="application/ld+json">%s</script>' % (SITE, json.dumps(data, ensure_ascii=False)))
    return (head + '<body class="body"><div class="cursor-wrapper"><div class="cursor"></div></div><div class="page-wrapper am-faq">'
            '<h1 class="visually-hidden">Questions about working with Aurora Moruzzi-Lee</h1>'
            '<div class="top-bar"><div class="nav-info"><div class="nav-name-link"><div class="nav-name">AURORA MORUZZI-LEE</div></div><div class="nav-time">UK — 16:10 GMT</div></div></div>'
            '<div class="title-row"><p class="title-style">Questions</p></div><div class="title-row bottom"><p class="title-style">Questions</p></div>'
            '<main class="am-faq-main" data-bg-section="faq">%s<p class="body-style am-faq-end">Anything else? <a href="mailto:aurora03050@yahoo.co.uk?subject=From%%20your%%20site">Ask me</a>.</p></main></div>'
            '<script src="/js/site.js"></script><div id="am-ready" hidden></div></body></html>') % ''.join(body)


def cards():
    p = os.path.join(ROOT, 'index.html')
    s = open(p).read()
    li = ''.join('<li class="faq-card" tabindex="0"><div class="faq-inner"><h2 class="faq-face faq-front link-text">%s</h2><p class="faq-face faq-back">%s</p></div></li>' % (esc(q), esc(a))
                 for _, q, a, c in QUESTIONS if c)
    s = re.sub(r'(<ul class="faq-cards" aria-label="Frequently asked questions">).*?(</ul>)', lambda m: m.group(1) + li + m.group(2), s, flags=re.S)
    open(p, 'w').write(s)


if __name__ == '__main__':
    open(os.path.join(ROOT, 'faq.html'), 'w').write(page())
    cards()
    print('faq.html and the About cards written')
