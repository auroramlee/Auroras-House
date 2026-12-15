#!/usr/bin/env python3
"""The About page's questions, from one list (QUESTIONS below): four decks of cards, one per group (written
into index.html; tools/pages.py copies them to about.html and contact.html), and the FAQ data search engines
and AI tools read (about.html's head). Answers still in [square brackets] are left out of both until written.
  python3 tools/faq.py && python3 tools/pages.py && python3 tools/faq.py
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


def data():
    """the FAQ data (schema.org FAQPage) search engines and AI tools read, in the About page's head; answers
    still in [square brackets] are left out until they're written"""
    d = {'@context': 'https://schema.org', '@type': 'FAQPage', 'url': SITE + '/about',
         'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}}
                        for _, q, a, _ in QUESTIONS if '[' not in a]}
    p = os.path.join(ROOT, 'about.html')
    s = open(p).read()
    tag = '<script type="application/ld+json" id="am-faq">%s</script>' % json.dumps(d, ensure_ascii=False)
    s = re.sub(r'<script type="application/ld\+json" id="am-faq">.*?</script>', '', s, flags=re.S)
    s = s.replace('</head>', tag + '</head>', 1)
    open(p, 'w').write(s)


def cards():
    """the About page's four cards: one deck per group, its first question showing, a small 1/n → to deal the
    next (js: About cards); every question and answer of the deck is in the page too, for search engines and
    screen readers"""
    p = os.path.join(ROOT, 'index.html')
    s = open(p).read()
    groups = []
    for g, *_ in QUESTIONS:
        if g not in groups:
            groups.append(g)
    li = ''
    for g in groups:
        qa = [(q, a) for gg, q, a, _ in QUESTIONS if gg == g and '[' not in a]
        if not qa:
            continue
        li += ('<li class="faq-card" tabindex="0" data-group="%s"><div class="faq-inner">'
               '<div class="faq-face faq-front link-text"><span class="am-deck-group">%s</span><span class="am-deck-q">%s</span></div>'
               '<p class="faq-face faq-back">%s</p></div>'
               '%s<ul class="visually-hidden am-deck">%s</ul></li>') % (
            esc(g), esc(g), esc(qa[0][0]), esc(qa[0][1]),
            '<button class="am-deck-next" type="button" aria-label="Next question: %s"><span class="am-deck-n">1/%d</span> →</button>' % (esc(g.lower()), len(qa)) if len(qa) > 1 else '',
            ''.join('<li><h2>%s</h2><p>%s</p></li>' % (esc(q), esc(a)) for q, a in qa))
    s = re.sub(r'(<ul class="faq-cards" aria-label="Frequently asked questions">).*?(</ul>(?=\s*<div class="screen-grid screen-foot">))',
               lambda m: m.group(1) + li + m.group(2), s, flags=re.S)
    open(p, 'w').write(s)


if __name__ == '__main__':
    cards()
    print('About cards written: now run tools/pages.py, then this again for the FAQ data')
    data()
