#!/usr/bin/env python3
"""Works, About and Contact are one page with three panels (see js/panels.js).

public/index.html holds the page. about.html and contact.html are the same page with their own <head>
(title, description and so on, for search engines and link previews) and their own panel showing first.

After changing anything in index.html's <body>, run:  python3 tools/pages.py
It copies the body across to about.html and contact.html (their <head> stays as it is).
"""
import re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public'
src = (ROOT / 'index.html').read_text()
body = src[src.index('<body'):]
for name, panel in (('about', 'about'), ('contact', 'contact')):
    f = ROOT / (name + '.html')
    page = f.read_text()
    head = page[:page.index('<body')]
    head = re.sub(r'data-panel="[^"]*"', 'data-panel="%s"' % panel, head, count=1)
    f.write_text(head + body)
    print('updated', f.name)
