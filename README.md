# Aurora's House

Portfolio of Aurora Moruzzi-Lee, geometric brand identity designer, London.
A static site in `public/`, deployed by Vercel on every push to `main` (moved off Webflow in December 2026).

## Pages
- Works, About and Contact are **one page with three panels** (`index.html`): changing between them slides
  the panels while the corner menus stay put (`js/panels.js`). `/about` and `/contact` still work as
  addresses: `about.html` and `contact.html` are the same page with their own title and description.
  **After editing the page body in `index.html`, run `python3 tools/pages.py`** to copy it into
  `about.html` and `contact.html` (their `<head>` is kept).
- `/works` redirects to `/`. One page per project (`mars.html` …). Each opens with its card: a playing card
  in the Works cards' shape (4:5) with the main discipline in its corners, dealt over from its back (the
  project's Works picture). Its colours are the project's own, in `data-pairs` on `#project` (table, card),
  the first pair also written into `--am-pc-*`; a swipe sideways sweeps through them, the text's ink
  (black or white, whichever reads) sweeping in with each colour.
- Each project page ends with the next project's card, linking to it.
- `404.html` is a project page with nothing in it but the way back.

## Code
- `css/base.css` Webflow's base styles, trimmed to what the site uses.
- `css/site.css` everything added since, in numbered sections listed at the top (foundations, page
  changes, letters, top bar, corner menus, panels, Works carousel, About/Contact, project pages, phones).
- `js/head.js` runs before the page draws: the red loader, the screen height (`--am-vh`), the motion
  helpers (`window.AM`: the curve, `travel`, `give`, `past`, and `closeOver` for coming back), the shared
  bits of interaction (`AM.pill` the toggles' pill, `AM.hoverTurn` cards turning over on hover, `AM.swiped`
  telling a tap from a swipe) and the page-to-page View Transitions.
- `js/site.js` site behaviour, one commented block per feature; the contents are listed at the top.
- `js/panels.js` Works/About/Contact as panels: the menus, the back button, swiping, dragging, scrolling
  and the up/down keys change panel (sideways belongs to the page: the Works pictures, the colours).
- `js/carousel.js` the Works carousel, and opening a project from it (and coming back).
- `tools/pages.py` keeps `about.html` and `contact.html` in step with `index.html`.
- `tools/nextcards.py` puts the next project's card at the end of each project page, in the order listed
  at its top (add a new project there), and the same card's face on the back of each Works card (shown on
  hover): **run it after changing any project's card** (its text, colours or picture).
- `tools/archive.py` the Archive: each piece's shape, and the card on its back (hover) in a colour from the
  piece, with its details from `INFO` in the tool: **run it after adding a piece or filling in `INFO`**.
- `tools/colour.py` the ink (black or white) that reads on a colour, for the tools.
- `archive/` (not published) old files no longer used: Webflow's runtime, jQuery, GSAP, the web-font loader.
- `assets/` images and videos, `fonts/` PP Mori. The Adobe Fonts kit `wzm6vjt` loads from Adobe:
  the site's domain must be on the kit's allowed list.

## Questions and search
`python3 tools/faq.py && python3 tools/pages.py && python3 tools/faq.py` writes the About page's questions from
one list in the tool: four cards with a toggle between two groups (Events, Brands; four questions each; spare
questions kept in `SPARE`) and the FAQ data for search engines and AI tools. Answers still in [square brackets] are left out until written. `python3 tools/sitemap.py` writes `sitemap.xml` and `robots.txt`.
The profile data (who Aurora is, services) sits in the head of index/about/contact.

## Galleries
`python3 tools/gallery.py` lays every project gallery out as a grid of rows that fill the width: the pictures,
in order, at one height per row, each as wide as its shape needs (nothing cropped), one even gutter as fine
as the Works cards'. The number to a row goes round full width, four, two, three, so the scale swings. A
caption is a tile of its own straight after its picture, in the project's card colour. On phones rows wrap
into twos. To add a picture, put its cell straight inside the gallery and run the tool. After a layout
change, measure the sizes again (`tools/measure.py`, then `tools/images.py measurements.json`).

## Pictures
`python3 tools/images.py [measurements.json]` (after `tools/nextcards.py`, before `tools/pages.py`):
- every picture gets smaller copies (`-p-500.webp` …) in its `srcset`, with a `sizes` measured in a browser,
  so phones download phone-sized files; videos get their first frame as a poster;
- each project has a wide main image (computers, landscape screens) and a tall one (phones, portrait
  screens), picked from its own pictures with room round the subject (`HEROES` in the tool); the page gets a
  `<picture>` choosing between them;
- Works cards and next-project cards carry the same lists (`data-hero-*`), so the picture that grows into the
  main image is the very file the project page shows (`AM.heroPic` in `head.js`).
Pages (and their main images) are got ready in the background when you point at or touch a link (`AM.ready`).
While a picture loads, a grey band sweeps down its placeholder; loaded, it wipes in the way you're scrolling.

## Motion
The site curve is outgoing velocity 66%, incoming 99%: `cubic-bezier(.66, 0, .01, 1)` (`--am-ease` in
CSS, `AM.ease` / `AM.css` in JS); its family (`--am-inout` and its two exact halves `--am-in/out`, `AM.css*`) covers the
rest. Anything your finger moves follows it exactly; letting go hands over to a spring that keeps your
speed and can be caught again. Anything you trigger is one `AM.travel`: a wind-up the other way, the move
on the curve carrying a little past its place, and a click back.
- Changing panel: the panels slide, the corner menus rolling in step (`AMNav.roll`), and carry a little
  past the page before clicking back (the menus with them).
- Opening a project: the card's names close its picture to the middle, slide to the corner titles, then
  part as the project's main image opens; going back, the project page closes the same way.
- Project pages: the corner menu drops in; picking a page spins the list to it. The card is dealt.
  The next project's card opens it like a Works card (the name pops up from the closing card, slides
  across, then out to the corners); coming back plays it backwards.
- About, Contact and the project cards: swiping sideways sweeps the colours; the cards lean with your swipe.
- Letters flip (`AMFlip` in `site.js`); everything you can tap sinks a little as you press it.

The style: heavy and sharp. One axis per motion (sideways things stretch sideways only; nothing thins or
moves on a second axis). A give is a pull and a click (`AM.give` in `head.js`): an exaggerated
pull out to its furthest (~0.1s), then a click back into place (~0.15s). No bounce after it.

Every join is G2 (matched in place, speed and acceleration, `AM.q5`): the wind-up hands over to 66/99
with its own starting acceleration, the click back takes over with its closing one, and a spring caught
past its place lands from just how it was moving (`AM.land`). 66/99 itself is untouched in the middle.
Multi-stage flights overlap (each stage starts when the one before is 70% through, `AM.OVERLAP`); a move
seen before in the visit plays about 30% quicker (`AM.pace`); short hops (one page, the nearest spin, a
card caught mid-turn) are quicker than long ones.

Three rules run through all of it:
- Follow-through: motion carries on past where it's going, then clicks back (the pages, the Works cards,
  a project's names, the dealt card, the colour cards knocked on as the last colour lands).
- Anticipation: a motion you trigger (not one you drag) starts with a small wind-up the other way: the
  page's contents dip, the Works row nudges back, a project's names pull apart, the drop menu's name
  lifts, the menu spin dips, cards tip back before turning over.
- Continuity: nothing pops in. The clock's places slide in from their own edge, pictures are wiped in by
  their placeholder pulling away, shapes morph into shapes.
- Turning over: cards show more on hover (a tap on phones) with one turn throughout: Works cards (the
  project's card), Archive pieces (their details), About's questions (the answer) and Contact's clock (the
  email, click to copy).
