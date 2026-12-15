#!/usr/bin/env python3
"""robots.txt and sitemap.xml for search engines: every page except the 404, with its last change from git.
Run after adding or removing a page:  python3 tools/sitemap.py"""
import glob, os, subprocess
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
SITE = 'https://auroras-house.vercel.app'
urls = []
for f in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
    name = os.path.basename(f)[:-5]
    if name == '404':
        continue
    day = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', f], capture_output=True, text=True).stdout.strip()
    urls.append('<url><loc>%s/%s</loc>%s</url>' % (SITE, '' if name == 'index' else name, '<lastmod>%s</lastmod>' % day if day else ''))
open(os.path.join(ROOT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s\n</urlset>\n' % '\n'.join(urls))
open(os.path.join(ROOT, 'robots.txt'), 'w').write('User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n' % SITE)
print(len(urls), 'pages in sitemap.xml')
