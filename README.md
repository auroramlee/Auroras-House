# Aurora's House

Portfolio of Aurora Moruzzi-Lee, geometric brand identity designer, London.
A static site in `public/`, deployed by Vercel on every push to `main` (moved off Webflow in December 2026).

## Pages
- Works, About and Contact are **one page with three panels** (`index.html`): changing between them slides
  the panels while the corner menus stay put (`js/panels.js`). `/about` and `/contact` still work as
  addresses: `about.html` and `contact.html` are the same page with their own title and description.
  **After editing the page body in `index.html`, run `python3 tools/pages.py`** to copy it into
  `about.html` and `contact.html` (their `<head>` is kept).
- `/works` redirects to `/`. One page per project (`mars.html` …).
- `drafts/` is not published. Nokia waits there: to launch it, move `drafts/nokia.html` into `public/`
  and point the Nokia links (`#nokia-coming-soon`) at `/nokia`.

## Code
- `css/base.css` Webflow's base styles, trimmed to what the site uses.
- `css/site.css` everything added since: motion and flips, top bar, corner menu, carousel, About/Contact.
- `js/head.js` runs before the page draws: loader set-up and the motion system (`window.AM`).
- `js/site.js` site behaviour, one commented block per feature; the contents are listed at the top.
- `js/panels.js` Works/About/Contact as panels: the menus, back button and swiping up or down change panel (sideways belongs to the page: the Works pictures, the About/Contact colours).
- `js/carousel.js` the Works carousel.
- `tools/pages.py` keeps `about.html` and `contact.html` in step with `index.html`.
- `archive/` (not published) Webflow's old runtime, jQuery and the web-font loader, no longer used.
- `assets/` images and videos, `fonts/` PP Mori. The Adobe Fonts kit `wzm6vjt` loads from Adobe:
  the site's domain must be on the kit's allowed list.

## Motion
Every movement uses one curve: outgoing velocity 99%, incoming 66%, `cubic-bezier(.99, 0, .34, 1)`
(`--am-ease` in CSS, `AM.ease` / `AM.css` in JS).
The signature movement is the flip: cards flip (Case studies / Archive), letters flip on hover and
in the menu (`AMFlip` in `site.js`), and the panels slide when you change page, with the menu rolling in step.
