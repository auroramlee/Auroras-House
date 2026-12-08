# Aurora's House

Portfolio of Aurora Moruzzi-Lee, geometric brand identity designer, London.
A static site in `public/`, deployed by Vercel on every push to `main` (moved off Webflow in December 2026).

## Pages
- `/` the Works carousel (`index.html`). `/works` redirects here.
- `/about`, `/contact` (with the working-hours chart) and one page per project (`mars.html` …).
- `drafts/` is not published. Nokia waits there: to launch it, move `drafts/nokia.html` into `public/`
  and point the Nokia links (`#nokia-coming-soon`) at `/nokia`.

## Code
- `css/base.css` Webflow's base styles, trimmed to what the site uses.
- `css/site.css` everything added since: motion, top bar, corner menu, carousel, contact/hours.
- `js/head.js` runs before the page draws: loader set-up and the motion system (`window.AM`).
- `js/site.js` site behaviour, one commented block per feature (clock, cursor, corner menu, loader …).
- `js/carousel.js` the Works carousel (home page only).
- `js/webflow*.js`, `js/vendor/` Webflow's runtime (background videos) and third-party libraries.
- `assets/` images and videos, `fonts/` PP Mori. The Adobe Fonts kit `wzm6vjt` loads from Adobe:
  the site's domain must be on the kit's allowed list.

## Motion
Every movement uses one curve: outgoing velocity 99%, incoming 66%, `cubic-bezier(.99, 0, .34, 1)`
(`--am-ease` in CSS, `AM.ease` / `AM.css` in JS).
