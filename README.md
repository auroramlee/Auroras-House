# Aurora's House

Portfolio site of Aurora Moruzzi-Lee, geometric brand identity designer, London.

A static site in `public/`, deployed by Vercel on every push to `main`.
Moved off Webflow in December 2026: `tools/mirror.py` copied the published Webflow site,
`tools/build.py` turned that copy into `public/` (all images, videos, fonts and scripts are self-hosted).

- `public/` is now the source of truth; `tools/build.py` was a one-off and would overwrite edits.
- Pages: `public/<page>.html`, served without `.html` (`/mars`, `/oca` …)
- Images and videos: `public/assets/`
- Works page (`/works`): scroll-driven depth carousel, `public/js/carousel.js` + `public/css/works.css`. Home additions: `public/css/home.css`.
- Styles: `public/css/`; scripts: `public/js/`; fonts (PP Mori): `public/fonts/`
- Drafts: `drafts/` isn't published. Nokia waits there; to launch it, move `drafts/nokia.html` into `public/` and point the Nokia links at `/nokia`.
- Adobe Fonts kit `wzm6vjt` still loads from Adobe: the site's domain must be on the kit's allowed list.
