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
  // the rest of the family (the same in css/site.css as --am-in, --am-out, --am-inout): the symmetrical
  // in-and-out and its two exact halves (split at its middle, so played one after the other in equal times
  // they join in G2: things that turn over, like letters)
  var CURVES = { cssIn: 'cubic-bezier(.66, 0, .83, .5)', cssOut: 'cubic-bezier(.17, .5, .34, 1)' };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // a mouse or trackpad (hovering works): hover effects; without one (touch), taps instead
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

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

  // G2: wherever two pieces of a motion meet, they meet in place, in speed and in acceleration, so nothing
  // jolts at the join. AM.q5(p0, v0, a0, p1, v1, a1, T): the smooth piece (a quintic) going from p0 at speed
  // v0 and acceleration a0 to p1 at v1, a1, over T ms (speeds per ms): a function of ms.
  function q5(p0, v0, a0, p1, v1, a1, T) {
    v0 *= T; v1 *= T; a0 *= T * T; a1 *= T * T;
    var dd = p1 - p0, c3 = 10 * dd - 6 * v0 - 4 * v1 - 1.5 * a0 + .5 * a1, c4 = -15 * dd + 8 * v0 + 7 * v1 + 1.5 * a0 - a1,
      c5 = 6 * dd - 3 * v0 - 3 * v1 - .5 * a0 + .5 * a1;
    return function (ms) { var t = Math.max(0, Math.min(1, ms / T)); return p0 + t * (v0 + t * (a0 / 2 + t * (c3 + t * (c4 + t * c5)))); };
  }
  // AM.land(x0, v0, a0, x1, T): from x0, moving (v0, a0: a spring, say), into place at x1, coming to rest
  // over T ms: the click back after something has carried past
  function land(x0, v0, a0, x1, T) { return q5(x0, v0, a0, x1, 0, 0, T); }

  // The site's give: a pull out to its furthest (fast at first) and a click back into place, the two meeting
  // in G2 and the click easing out to rest. AM.give(ms, amount): how far out it is ms after it started
  // (0 when it's over).
  var PULL = 100, CLICK = 150;
  var gOut = q5(0, 0, 12 / (PULL * PULL), 1, 0, -6 / (PULL * PULL), PULL), gBack = q5(1, 0, -6 / (PULL * PULL), 0, 0, 0, CLICK);
  function give(ms, amount) {
    if (reduce || ms <= 0 || ms >= PULL + CLICK) return 0;
    return amount * (ms < PULL ? gOut(ms) : gBack(ms - PULL));
  }
  // AM.travel(ms, dur, wind, over): a whole triggered move as progress 0..1, the same shape everywhere:
  // a wind-up the other way (to -wind, over PULL), the move itself on 66/99, untouched, carrying on past its
  // place (to 1 + over), then the click back (over CLICK) easing into rest. dur is all of it. The pieces
  // join in G2: the wind-up ends turning with 66/99's own starting acceleration, and the click back starts
  // with its closing one (66/99: 6 / (3 x .66)^2 at the start, -6 / (3 x .99)^2 at the end, per its time^2).
  var EA0 = 6 / (1.98 * 1.98), EA1 = -6 / (2.97 * 2.97);
  function travel(ms, dur, wind, over) {
    if (reduce) return ms > 0 ? 1 : 0;
    var w = wind ? PULL : 0, c = over ? CLICK : 0, mid = Math.max(1, dur - w - c), span = 1 + over + wind;
    if (ms <= 0) return 0;
    if (ms < w) return q5(0, 0, 0, -wind, 0, span * EA0 / (mid * mid), w)(ms);
    ms -= w;
    if (ms < mid) return -wind + span * ease(ms / mid);
    ms -= mid;
    return ms < c ? q5(1 + over, 0, span * EA1 / (mid * mid), 1, 0, 0, c)(ms) : 1;
  }
  // AM.turn(el, to, dur, draw): turns something over (el.deg, in degrees) from wherever it is to `to`, with the
  // site's travel, calling draw(deg) each frame; part of the way round takes less time; turning it again
  // meanwhile takes over
  function turn(el, to, dur, draw) {
    var from = el.deg || 0, t0 = performance.now(), id = el.turnId = (el.turnId || 0) + 1;
    dur *= Math.max(.5, Math.abs(to - from) / 180);
    (function f(now) {
      if (id !== el.turnId) return;
      var ms = now - t0;
      el.deg = ms < dur && !reduce ? from + (to - from) * travel(ms, dur, .05, .04) : to;
      draw(el.deg);
      if (el.deg !== to) requestAnimationFrame(f);
    })(t0);
  }
  // AM.pace(kind): how long a move takes this time, as a share of its full length: the first time in a
  // visit it plays in full (1); seen before, it's quicker (.7)
  function pace(kind) {
    try { var k = 'am-seen-' + kind, seen = sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); return seen ? .7 : 1; } catch (_) { return 1; }
  }
  // AM.darkOn(colour): whether white reads better than black on a colour ('#rrggbb', 'rgb(...)' or [r, g, b])
  function darkOn(c) {
    var m = typeof c === 'string' ? (c[0] === '#' ? [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }) : c.match(/[\d.]+/g)) : c;
    if (!m || m.length < 3) return false;
    var l = [0, 1, 2].map(function (i) { var v = m[i] / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    var L = .2126 * l[0] + .7152 * l[1] + .0722 * l[2];
    return 1.05 / (L + .05) > (L + .05) / .056;
  }
  // AM.heroPic(el): the picture an element grows into a project's main image with (its data-hero), as an
  // image picking its size from the same list as the project's main image (data-hero-set / -sizes, written
  // by tools/images.py; data-hero-phone... on tall screens), so it's the very file the project page shows. Fetched (and decoded) straight away.
  function heroPic(el) {
    // (tall screens: the project's tall main image, where it has one: the same choice as its <picture>)
    var k = el && el.getAttribute('data-hero-phone') && matchMedia('(max-aspect-ratio: 4/5)').matches ? 'data-hero-phone' : 'data-hero';
    var src = el && el.getAttribute(k), im;
    if (!src) return null;
    if (el.amPic && el.amPic.k === k) return el.amPic;          // (once per element)
    im = el.amPic = new Image(); im.k = k;
    if (el.getAttribute(k + '-set')) { im.sizes = el.getAttribute(k + '-sizes') || '100vw'; im.srcset = el.getAttribute(k + '-set'); }
    im.src = src; im.alt = ''; im.decoding = 'sync';
    if (im.decode) im.decode().catch(function () {});
    return im;
  }
  // AM.ready(href, render): get a page ready in the background so opening it is quick: fetched, or with
  // render, rendered too (where the browser can). Render only a page opened by a forward move (a Works card):
  // a page rendered ahead reads the flags a click leaves (going back, the next project) before the click, and
  // would miss its animation. Once each.
  var readied = {};
  function ready(href, render) {
    try { href = new URL(href, location.href); } catch (_) { return; }
    if (href.origin !== location.origin || href.pathname === location.pathname) return;
    href = href.pathname;
    render = !!render && !!(HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'));
    if (readied[href] === 'render' || (readied[href] && !render)) return;
    readied[href] = render ? 'render' : 'fetch';
    var el;
    if (render) {
      el = document.createElement('script'); el.type = 'speculationrules';
      el.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: [href], eagerness: 'immediate' }] });
    } else { el = document.createElement('link'); el.rel = 'prefetch'; el.href = href; }
    document.head.appendChild(el);
  }
  // the pull and click as CSS curves (pressing and letting go), written out from the same pieces
  function lin(f) { for (var i = 0, o = []; i <= 24; i++) o.push(+f(i / 24).toFixed(3)); return 'linear(' + o.join(', ') + ')'; }
  var cssPull = lin(function (t) { return gOut(t * PULL); }), cssClick = lin(function (t) { return 1 - gBack(t * CLICK); });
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
  // AM.pill(bar, tabs): a toggle's dark pill, behind the tab that's chosen (aria-selected); pointing at another
  // slides it across as a preview, moving away slides it back. Returns place(tab?), to call when the choice
  // changes or the bar is resized. (Pointing only with a real pointer: on a phone a first tap would count as
  // pointing, and an iPhone then holds back the tap itself.)
  // Moving, its front end sets off first and the back end follows later, so it stretches out across the bar
  // and draws back together on the new tab, on the site curve, never leaving the bar. Caught mid-move, it
  // starts again from wherever it is.
  function pill(bar, tabs) {
    var el = bar.querySelector('.fc-toggle-pill'), run = null, T = 520, LAG = 0.32, tw = [];
    function at(L, R) { return { transform: 'translateX(' + L.toFixed(2) + 'px)', width: Math.max(R - L, 4).toFixed(2) + 'px' }; }
    function place(on) {
      var t = on || tabs.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; })[0];
      if (!t || !el || !t.offsetWidth) return;
      var L1 = t.offsetLeft, R1 = L1 + t.offsetWidth;
      if (!run && el._at === L1 + ',' + R1) return;              // (already there: nothing to do)
      el._at = L1 + ',' + R1;
      // (where it is now, mid-move or not: read from its own style, so the bar sliding or scaling with its
      // page doesn't throw it out)
      var was = !!el.style.width, cs = was && getComputedStyle(el), m = cs && cs.transform.match(/matrix\(([^)]+)\)/);
      var L0 = was ? (m ? parseFloat(m[1].split(',')[4]) : 0) : L1, R0 = was ? L0 + parseFloat(cs.width) : R1;
      if (run) { run.cancel(); run = null; }
      var end = at(L1, R1);
      el.style.transition = 'none'; el.style.transform = end.transform; el.style.width = end.width;
      clearTimeout(tw[0]); clearTimeout(tw[1]);
      function words(on, off) { tabs.forEach(function (x) { if (x === on) x.classList.add('on-pill'); else if (off === undefined || x === off) x.classList.remove('on-pill'); }); }
      if (!was || reduce || Math.abs(L1 - L0) + Math.abs(R1 - R0) < 1) { words(t); return; }
      // (each word turns white as the pill's front end reaches its middle, and dark again as the back end
      // leaves it: never white on the bar, or dark on the pill)
      var from = tabs.filter(function (x) { return x !== t && x.classList.contains('on-pill'); })[0];
      tw[0] = setTimeout(function () { words(t, null); }, T * 0.22);
      tw[1] = setTimeout(function () { if (from) from.classList.remove('on-pill'); }, T * 0.5);
      var right = L1 + R1 > L0 + R0, k = [];
      // (each end on the curve over its own stretch of the time: the front from the start, the back LAG later)
      for (var i = 0; i <= 30; i++) {
        var p = i / 30, front = ease(Math.min(1, p / (1 - LAG))), back = ease(Math.max(0, (p - LAG) / (1 - LAG)));
        var fl = right ? back : front, fr = right ? front : back;
        var f = at(L0 + (L1 - L0) * fl, R0 + (R1 - R0) * fr); f.offset = p; k.push(f);
      }
      run = el.animate(k, { duration: T, easing: 'linear' });
      run.onfinish = function () { run = null; };
    }
    if (fine) {
      tabs.forEach(function (x) { x.addEventListener('mouseenter', function () { place(x); }); });
      bar.addEventListener('mouseleave', function () { place(); });
    }
    return place;
  }
  // AM.swiped(): was the last touch a swipe (moved more than a few pixels)? Then the click it may produce
  // isn't a tap on whatever it ended over.
  var sx = 0, sy = 0, moved = false;
  addEventListener('touchstart', function (e) { var p = e.touches[0]; sx = p.clientX; sy = p.clientY; moved = false; }, { passive: true, capture: true });
  addEventListener('touchmove', function (e) { var p = e.touches[0]; if (Math.abs(p.clientX - sx) + Math.abs(p.clientY - sy) > 10) moved = true; }, { passive: true, capture: true });
  function swiped() { return moved; }
  // AM.hoverTurn(el, on, off, ok): pointing at el turns it over (on()) after a moment, so passing over doesn't
  // set things turning; moving away turns it back (off()). ok(): whether it may turn now. (Real pointers only)
  function hoverTurn(el, on, off, ok) {
    if (!fine) return;
    var t = 0;
    el.addEventListener('mouseenter', function () { clearTimeout(t); t = setTimeout(function () { if (!ok || ok()) on(); }, 140); });
    el.addEventListener('mouseleave', function () { clearTimeout(t); off(); });
  }
  // AM.keep(key, value?): something to put back as it was when you come back to this page (back, forward or a
  // reload): kept in this history entry's own state, alongside whatever else is there; no value: what was kept
  var kt = 0, kv = null;
  function keepNow() {
    clearTimeout(kt); if (!kv) return;
    try { var o = {}, cur = history.state || {}, x; for (x in cur) o[x] = cur[x]; for (x in kv) o[x] = kv[x]; history.replaceState(o, ''); } catch (_) {}
    kv = null;
  }
  function keep(k, v) {
    if (v === undefined) return (history.state || {})[k];
    (kv = kv || {})[k] = v; clearTimeout(kt); kt = setTimeout(keepNow, 250);
  }
  addEventListener('pagehide', keepNow);                       // (leaving: whatever's still waiting, now)
  // AM.play(video): play it, quietly. Where the browser won't start videos by itself (an iPhone in Low Power
  // Mode, a data saver), it waits, and every video held back starts with the visitor's first touch, click
  // or key (the one moment a browser always lets them play); until then it isn't asked again every frame.
  var held = [];
  function play(v) {
    if (!v || v._held || !v.paused) return;
    var p = v.play();
    if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError' && !v._held) { v._held = true; held.push(v); } });
  }
  function release() {
    var list = held; held = [];
    list.forEach(function (v) { v._held = false; if (v.isConnected) play(v); });
  }
  ['touchend', 'pointerup', 'keydown'].forEach(function (t) { addEventListener(t, release, { capture: true, passive: true }); });
  window.AM = { ease: ease, css: CSS, vt: vt, reduce: reduce, fine: fine, q5: q5, land: land, give: give, travel: travel, turn: turn, pace: pace, heroPic: heroPic, ready: ready, darkOn: darkOn, past: past, closeOver: closeOver, pill: pill, swiped: swiped, hoverTurn: hoverTurn, keep: keep, play: play,
    cssPull: cssPull, cssClick: cssClick, PULL: PULL, CLICK: CLICK, GIVE: PULL + CLICK, OVERLAP: .7 };
  for (var c in CURVES) AM[c] = CURVES[c];
})();
} catch (e) { console.error('head: motion', e); }
