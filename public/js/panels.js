/* Works, About and Contact: one page, three panels
   ------------------------------------------------------------------------------------------------
   The three pages are panels of one page (public/index.html; about.html and contact.html are the same
   page with their own titles: see tools/pages.py). Changing page slides one panel out and the next in,
   while the corner menus, the top bar and (between About and Contact) the email/CV/Instagram list stay
   put; the menu rolls to the new page's order in step. The address and the browser's back button follow.

   Ways to change page:
   - pick a page in a corner menu (the panels slide in 0.9s, with the site easing);
   - hold anywhere until you feel a tap, then move your thumb: up turns on to the next page, down back, a
     page for every short movement, round and round like a dial; let go and it settles on the nearest;
   - the browser's back and forward buttons.

   Uses: AMNav.roll / set / here (js/site.js: nav), AM.ease (js/head.js). */
(function () {
  var d = document, H = d.documentElement;
  if (!H.classList.contains('page-panels')) return;

  var ORDER = ['works', 'about', 'contact'];                  // the menus' order
  var panels = {};
  [].forEach.call(d.querySelectorAll('.panel'), function (p) { panels[p.dataset.panel] = p; });
  var links = d.querySelector('.contact-links');
  var current = H.dataset.panel in panels ? H.dataset.panel : 'works';
  var D = 900, HOLD = 380;
  var ease = function (t) { return window.AM ? AM.ease(t) : t; };
  var moving = null;                                          // the change in progress, if any

  function byPath(path) {
    path = (path || '/').replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1');
    for (var k in panels) if (panels[k].dataset.path === path) return k;
    return null;
  }
  // how many places along the menu a page is from the current one (1 = next)
  function steps(to) { return (ORDER.indexOf(to) - ORDER.indexOf(current) + ORDER.length) % ORDER.length; }

  // the page's colour behind everything: the panel's own background
  function colourOf(name) {
    for (var el = panels[name].querySelector('main') || panels[name]; el && el !== H; el = el.parentElement) {
      var c = getComputedStyle(el).backgroundColor;
      if (c && c !== 'transparent' && !/,\s*0\)$/.test(c)) return c;
    }
    return getComputedStyle(H).backgroundColor;
  }
  function paintPage(name) {
    var c = colourOf(name);
    H.style.backgroundColor = d.body.style.backgroundColor = c; H.style.setProperty('--am-page', c);
    var m = d.querySelector('meta[name="theme-color"]'); if (m) m.content = c;
  }

  function show(name) {
    current = name; H.dataset.panel = name;
    for (var k in panels) { panels[k].classList.toggle('is-current', k === name); panels[k].style.translate = ''; panels[k].style.transition = ''; }
    if (links) { links.style.translate = ''; links.style.transition = ''; }
    paintPage(name);
    dispatchEvent(new Event('resize'));                       // (the panel now showing measures itself again)
  }

  // A change from the current page to another, set to any point p (0 = not started, 1 = there).
  // dir: 1 = the new page comes up from below, -1 = down from above.
  function Change(to, dir, s) {
    var from = current, h = innerHeight;
    var shared = from !== 'works' && to !== 'works';          // About <-> Contact: the list stays put
    var roll = window.AMNav ? AMNav.roll(s, dir) : null;
    H.classList.add('am-panels-moving');
    panels[to].classList.add('is-moving');
    return {
      to: to, dir: dir,
      set: function (p) {
        var y = -dir * p * h;
        panels[from].style.translate = '0 ' + y + 'px';
        panels[to].style.translate = '0 ' + (y + dir * h) + 'px';
        if (links && !shared) links.style.translate = '0 ' + (from === 'works' ? y + dir * h : y) + 'px';
        if (roll) roll.set(p);
      },
      end: function (arrived) {
        if (roll) roll.done();
        H.classList.remove('am-panels-moving');
        panels[to].classList.remove('is-moving');
        if (arrived) {
          if (window.AMNav) AMNav.set(panels[to].dataset.path);
          show(to);
        } else show(from);
      }
    };
  }

  // animate a change from where it is (p0) to arrived (1) or back (0)
  function run(c, p0, p1, ms, done) {
    var t0 = performance.now();
    (function f(now) {
      // (from rest: the site easing; carrying on from a drag: slowing down from the finger's speed)
      var k = Math.min(1, (now - t0) / ms), e = p0 === 0 && p1 === 1 ? ease(k) : 1 - Math.pow(1 - k, 3);
      c.set(p0 + (p1 - p0) * e);
      if (k < 1) requestAnimationFrame(f); else { c.end(p1 === 1); moving = null; if (done) done(); }
    })(t0);
  }

  // change page: by path (from the menus, or the back button)
  function go(path, s, push) {
    var to = byPath(path);
    if (!to || to === current || moving) return;
    s = s || steps(to);
    var dir = s <= ORDER.length / 2 ? 1 : -1;                 // forwards comes up from below; back, down
    moving = Change(to, dir, s);
    if (push !== false) history.pushState({ panel: to }, '', panels[to].dataset.path);
    d.title = panels[to].dataset.title;
    run(moving, 0, 1, D);
  }

  // ---- the back and forward buttons ----
  history.replaceState({ panel: current }, '');
  addEventListener('popstate', function (e) {
    var to = (e.state && e.state.panel) || byPath(location.pathname);
    if (to && to !== current) go(panels[to].dataset.path, steps(to), false);
  });

  // ---- hold and swipe ----
  // a tap you can feel: vibrate where phones allow it; on iPhone, flicking a hidden switch gives one
  var sw = null;
  function haptic() {
    if (navigator.vibrate) { navigator.vibrate(10); return; }
    try {
      if (!sw) {
        sw = d.createElement('label'); sw.setAttribute('aria-hidden', 'true');
        sw.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none';
        sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; d.body.appendChild(sw);
      }
      sw.click();
    } catch (_) {}
  }
  // While held, the thumb turns the pages like a dial: every STEP px is a whole page, and you can keep going
  // round all three. The pages follow your thumb (smoothed a touch); each page you pass gives a tap.
  // Let go and it settles on the nearest page (a flick carries it on to the next).
  var STEP = 90;
  var timer = 0, held = false, id = null, x0 = 0, y0 = 0, ly = 0, lt = 0, v = 0, blockUntil = 0;
  var X = 0, shown = 0, seg = null, base = 0, raf = 0, start = '';
  function at(k) { return ORDER[((ORDER.indexOf(start) + k) % ORDER.length + ORDER.length) % ORDER.length]; }
  // show position x (in pages from where you started: 1.5 = half way from the next page to the one after)
  function render(x) {
    var b = Math.floor(x), f = x - b;
    if (!seg || b !== base) {
      if (seg) { seg.end(false); haptic(); }
      base = b;
      var page = at(b);
      if (page !== current) { if (window.AMNav) AMNav.set(panels[page].dataset.path); show(page); }
      seg = Change(at(b + 1), 1, 1);                       // from this page towards the next one
    }
    seg.set(f);
  }
  function loop() {
    shown += (X - shown) * 0.35;
    if (Math.abs(X - shown) < 0.001) shown = X;
    render(shown);
    raf = shown === X ? 0 : requestAnimationFrame(loop);
  }
  function pos(e) { var p = e.touches ? e.touches[0] : e; return p && [p.clientX, p.clientY]; }
  function down(e) {
    if (e.button || moving) return;
    var p = pos(e); if (!p) return;
    x0 = p[0]; y0 = ly = p[1]; v = 0; lt = performance.now(); held = false; id = e.touches ? 'touch' : 'mouse';
    clearTimeout(timer);
    timer = setTimeout(function () {                         // held still long enough: picked up
      held = true; H.classList.add('am-held'); haptic();
      start = current; X = shown = 0; base = 0; seg = null;
    }, HOLD);
  }
  function move(e) {
    if (!id) return;
    var p = pos(e); if (!p) return;
    if (!held) { if (Math.abs(p[0] - x0) + Math.abs(p[1] - y0) > 8) { clearTimeout(timer); id = null; } return; }   // a normal swipe: the page's
    e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();                                              // ours now
    var now = performance.now();
    v = 0.7 * v + 0.3 * (ly - p[1]) / STEP / Math.max(1, now - lt) * 1000;   // pages per second (+ = thumb up)
    ly = p[1]; lt = now;
    X = (y0 - p[1]) / STEP;                                  // thumb up: on to the next page (from below)
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function up(e) {
    clearTimeout(timer);
    if (!held) { id = null; return; }
    e.stopImmediatePropagation();
    held = false; id = null; H.classList.remove('am-held');
    blockUntil = performance.now() + 400;                    // the click this release makes doesn't open or turn anything
    cancelAnimationFrame(raf); raf = 0;
    if (!seg) return;
    // settle on the nearest page (a flick carries on to the next one)
    var target = Math.round(shown + Math.max(-0.6, Math.min(0.6, v * 0.12)));
    var from = shown, t0 = performance.now(), ms = 320 + 120 * Math.min(1, Math.abs(target - from));
    moving = true;
    (function f(now) {
      var k = Math.min(1, (now - t0) / ms), e2 = 1 - Math.pow(1 - k, 3);
      shown = from + (target - from) * e2; render(shown);
      if (k < 1) { requestAnimationFrame(f); return; }
      seg.end(false); seg = null; moving = null;
      var page = at(target);
      if (page !== current) { if (window.AMNav) AMNav.set(panels[page].dataset.path); show(page); }
      if (page !== start) { history.pushState({ panel: page }, '', panels[page].dataset.path); d.title = panels[page].dataset.title; }
    })(t0);
  }
  addEventListener('touchstart', down, { capture: true, passive: true });
  addEventListener('touchmove', move, { capture: true, passive: false });
  addEventListener('touchend', up, { capture: true });
  addEventListener('touchcancel', up, { capture: true });
  addEventListener('mousedown', down, { capture: true });
  addEventListener('mousemove', move, { capture: true });
  addEventListener('mouseup', up, { capture: true });
  addEventListener('pointermove', function (e) { if (held) e.stopImmediatePropagation(); }, { capture: true });
  addEventListener('click', function (e) { if (performance.now() < blockUntil) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });
  addEventListener('contextmenu', function (e) { if (held || id) e.preventDefault(); }, { capture: true });   // (no long-press menu)

  // Safari (iPhone, iOS 26) tints its top and bottom bars from what's pinned to the very edges of the screen,
  // not from the page's declared colour: a thin strip in the page's colour along each edge keeps them matching
  ['top', 'bottom'].forEach(function (side) { var e = d.createElement('div'); e.className = 'am-edge am-edge-' + side; e.setAttribute('aria-hidden', 'true'); d.body.appendChild(e); });

  show(current);
  window.AMPanels = { go: function (path, s) { go(path, s); }, current: function () { return current; } };
})();
