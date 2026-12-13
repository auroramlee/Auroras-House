/* Aurora's House: scripts that must run before the page is drawn
   Built from small single-purpose scripts; each runs on its own, so one failing never stops the rest. */

/* ---- The red loader (runs before the page draws) ---- */
try {
(function () {
  // the red loader: the page starts under red (styles: css/site.css, "the red loader"); js/site.js lifts it
  var D = document.documentElement, m = document.createElement('meta');
  D.classList.add('am-ld', 'am-hold');
  m.name = 'theme-color'; m.content = '#e81900'; document.head.appendChild(m);
  setTimeout(function () { D.classList.remove('am-ld'); }, 8e3);   // (never stuck under it)
})();
} catch (e) { console.error('head: loader and transitions', e); }

/* ---- The screen's height, measured once ----
   --am-vh is 1% of the screen's height when the page opened, in pixels. Things on scrolling pages sized by
   the screen (a project's main image, its card) use it instead of vh/svh: on phones the browser's bars
   sliding away as you scroll can change those, resizing everything above you, so the page jumps. It's
   measured again only when the width changes (turning the phone), not when the bars come and go. */
try {
(function () {
  var D = document.documentElement, w = 0;
  function set() { if (innerWidth === w) return; w = innerWidth; D.style.setProperty('--am-vh', (innerHeight / 100).toFixed(3) + 'px'); }
  set(); addEventListener('resize', set);
})();
} catch (e) { console.error('head: screen height', e); }

/* ---- Motion: one easing curve, and page-to-page morphs ---- */
try {
/* One curve for the site's movements: outgoing velocity 66%, incoming 99% (After Effects influence),
   i.e. cubic-bezier(.66, 0, .01, 1). Exposes window.AM: AM.ease(t) (eased progress 0..1), AM.css (the
   curve for CSS and Web Animations), AM.vt (cross-document View Transitions work here), AM.reduce.
   Also runs page-to-page morphs with those View Transitions: the card you click grows into the project's
   main image, the menus' swipe, and coming back. */
(function () {
  var D = document.documentElement;
  var X1 = .66, X2 = .01;
  function bz(a, b, t) { var u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; }
  function ease(t) {
    if (t <= 0) return 0; if (t >= 1) return 1;
    var lo = 0, hi = 1, u = t;
    for (var i = 0; i < 24; i++) { u = (lo + hi) / 2; if (bz(X1, X2, u) < t) lo = u; else hi = u; }
    return bz(0, 1, u);
  }
  var CSS = 'cubic-bezier(.66, 0, .01, 1)';
  // the rest of the family (the same in css/site.css as --am-in, --am-out, --am-inout, --am-pull, --am-click):
  // a symmetrical in-and-out and its two halves (things that turn over: letters, the little loader), and
  // the pull and click of AM.give as CSS curves (pressing and letting go)
  var CURVES = { cssIn: 'cubic-bezier(.66, 0, 1, 1)', cssOut: 'cubic-bezier(0, 0, .34, 1)', 
    cssPull: 'cubic-bezier(.5, 1, .89, 1)', cssClick: 'cubic-bezier(.32, 0, .67, 0)' };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Page-to-page morphs (cross-document View Transitions) ----
  var vt = false;
  try { vt = !reduce && 'PageRevealEvent' in window && window.CSS.supports('view-transition-name: a'); } catch (e) {}
  var KEY = 'am-vt';
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }

  // Where did we arrive from? (Navigation API where available, else the referrer)
  function fromPath() {
    try {
      var a = window.navigation && navigation.activation;
      if (a && a.from && a.from.url) { var u = new URL(a.from.url); if (u.origin === location.origin) return u.pathname; return ''; }
      if (document.referrer) { var r = new URL(document.referrer); if (r.origin === location.origin) return r.pathname; }
    } catch (e) {}
    return '';
  }
  var cameFrom = fromPath();

  // Arriving from another page of the site: skip the red curtain loader so the page morphs straight in
  // Remember which page we're leaving, so Works can tell when it's coming back from a project
  addEventListener('pagehide', function () { ss('am-left', location.pathname); });
  var backFromProject = location.pathname === '/' && ss('am-left') && ss('am-left') === ss('am-open') && !ss('am-menu');
  // (or back on a project from the next one, opened from its card: js/site.js, project card, plays it backwards)
  var backFromNext = ss('am-next-from') === location.pathname && ss('am-left') && ss('am-left') === ss('am-next');
  if (backFromNext) backFromProject = true;
  if (backFromProject || (vt && (ss(KEY) || (cameFrom && cameFrom !== location.pathname)))) {
    D.classList.add('am-vt');
    D.classList.remove('am-ld', 'am-hold');
  }

  // what grows into the next page's main image: the next project's card, or a link's own picture
  function cardMedia(a) {
    return a.classList.contains('am-deal-next') ? a.querySelector('.am-pcard') : a.querySelector('img,video');
  }

  if (vt) {
    // Leaving: name the clicked card's picture so it can grow into the next page's hero
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      var u; try { u = new URL(a.href, location.href); } catch (_) { return; }
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      [].forEach.call(document.querySelectorAll('[style*="view-transition-name: am-hero"]'), function (el) { el.style.viewTransitionName = ''; });
      var m = cardMedia(a);
      if (m && m !== a) {
        [].forEach.call(document.querySelectorAll('.hero-image'), function (h) { h.style.viewTransitionName = 'none'; });
        m.style.viewTransitionName = 'am-hero';
      }
      ss(KEY, '1');
      ss('am-from', location.pathname);
    }, true);

    // Leaving a project for Works, About or Contact (the back button, or the corner menu): the main image
    // stays part of the page, so it leaves with it (going back, the whole page is the window that closes:
    // js/carousel.js; from the menu, the page swipes away). On its own it would linger and fade out on top
    // of the page arriving.
    addEventListener('pageswap', function (e) {
      if (!e.viewTransition) return;
      try {
        var to = e.activation && e.activation.entry && new URL(e.activation.entry.url);
        // back to the project this one was opened from by its next card: this whole page is the window
        // that closes there, so its main image and corner titles stay part of it
        if (to && ss('am-next') === location.pathname && ss('am-next-from') === to.pathname.replace(/\.html$/, '')) {
          [].forEach.call(document.querySelectorAll('.hero-image,[style*="am-hero"],.title-row'), function (el) { el.style.viewTransitionName = 'none'; });
          return;
        }
        if (!to || !/^\/(about|contact)?(\.html)?$|^\/index(\.html)?$/.test(to.pathname)) return;
        [].forEach.call(document.querySelectorAll('.hero-image,[style*="am-hero"]'), function (el) { el.style.viewTransitionName = 'none'; });
      } catch (_) {}
    });

    addEventListener('pagereveal', function (e) {
      var swipe = ss('am-swipe'); ss('am-swipe', null);
      if (!e.viewTransition) { D.classList.remove('am-vt'); ss(KEY, null); return; }
      // arrived from the corner menu: the pages swipe instead of cross-fading
      if (swipe) { D.classList.add('am-swipe'); e.viewTransition.finished.finally(function () { D.classList.remove('am-swipe'); }); }
      // (coming back to Works from a project is handled by the carousel: it plays the opening backwards)
      e.viewTransition.finished.finally(function () {
        ss(KEY, null);
        D.classList.remove('am-vt');
        [].forEach.call(document.querySelectorAll('[style*="view-transition-name"]'), function (el) { el.style.viewTransitionName = ''; });
      });
    });
  }

  // The site's give: a pull (quick, easing out to its furthest) and a click back (accelerating into place
  // and stopping dead: heavy and sharp, no bounce). AM.pull(t) / AM.click(t): 0..1 over each part's time.
  // AM.give(ms, amount): the whole thing, ms after it started: how far out it is (0 when it's over).
  var PULL = 100, CLICK = 150;
  function pull(t) { t = Math.max(0, Math.min(1, t)); return 1 - (1 - t) * (1 - t); }
  function click(t) { t = Math.max(0, Math.min(1, t)); return t * t * t; }
  function give(ms, amount) {
    if (reduce || ms <= 0 || ms >= PULL + CLICK) return 0;
    return amount * (ms < PULL ? pull(ms / PULL) : 1 - click((ms - PULL) / CLICK));
  }
  // AM.travel(ms, dur, wind, over): a whole triggered move as progress 0..1, the same shape everywhere:
  // a wind-up the other way (to -wind, over PULL), the move itself on the site curve carrying on past its
  // place (to 1 + over), then the click back (over CLICK), stopping dead. dur is all of it, start to end.
  // CUT: where the move hands over to the click back when it carries past, as a fraction of the curve's
  // time. 1 = the whole of 66/99, its long slow end included (a brief hang at the furthest point before the
  // click); below 1 cuts that end off (0.8 is about where it's 97% there) for a sharper turn.
  var CUT = 1;
  function travel(ms, dur, wind, over) {
    if (reduce) return ms > 0 ? 1 : 0;
    var w = wind ? PULL : 0, c = over ? CLICK : 0, mid = Math.max(1, dur - w - c), cut = over ? CUT : 1;
    if (ms <= 0) return 0;
    if (ms < w) return -wind * pull(ms / w);
    ms -= w;
    var span = 1 + over + wind;
    if (ms < mid) return -wind + span * ease(cut * ms / mid) / ease(cut);
    var top = 1 + over;                                        // its furthest
    ms -= mid;
    return ms < c ? top + (1 - top) * click(ms / c) : 1;
  }
  // AM.past(e, over, dist, room): how far something travelling dist carries on past its place while its
  // progress e is over 1 (an AM.travel with that over): the overshoot's own shape, but never further than
  // the room it has (less a few pixels), so a name never goes off the screen
  function past(e, over, dist, room) { return e <= 1 ? 0 : (e - 1) / over * Math.max(0, Math.min(over * Math.abs(dist), room - 4)); }
  // AM.closeOver(viewTransition, flight): coming back to a page whose opening plays backwards (Works from a
  // project, a project from its next one): the page being left, as the browser hands over a picture of it,
  // is the window that closes, cut to the opening's edges (flight.edgesAt) as they close; flight.box, the
  // image that would otherwise do it, is hidden meanwhile. No flight: no morph.
  function closeOver(vt, f) {
    if (!f) { try { vt.skipTransition(); } catch (_) {} return; }
    D.classList.add('am-closing');
    f.box.style.display = 'none';
    [].forEach.call(document.querySelectorAll('.title-row'), function (r) { r.style.viewTransitionName = 'none'; });   // (pulled back in live)
    vt.ready.then(function () {
      var kf = [];
      for (var i = 0; i <= 48; i++) { var k = i / 48, ed = f.edgesAt(1 - k); kf.push({ offset: k, clipPath: 'inset(' + Math.max(0, ed[0]).toFixed(1) + 'px 0 ' + Math.max(0, innerHeight - ed[1]).toFixed(1) + 'px 0)' }); }
      var an = D.animate(kf, { duration: f.ALL, easing: 'linear', fill: 'both', pseudoElement: '::view-transition-old(root)' });
      an.currentTime = Math.max(0, performance.now() - f.t0);
    }, function () {});
    vt.finished.finally(function () { D.classList.remove('am-closing'); });
  }
  window.AM = { ease: ease, css: CSS, vt: vt, reduce: reduce, pull: pull, click: click, give: give, travel: travel, past: past, closeOver: closeOver, PULL: PULL, CLICK: CLICK, GIVE: PULL + CLICK };
  for (var c in CURVES) AM[c] = CURVES[c];
})();
} catch (e) { console.error('head: motion', e); }
