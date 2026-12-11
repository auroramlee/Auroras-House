/* Works, About and Contact: one page, three panels
   ------------------------------------------------------------------------------------------------
   The three pages are panels of one page (public/index.html; about.html and contact.html are the same
   page with their own titles: see tools/pages.py). Changing page slides one panel out and the next in,
   while the corner menus, the top bar and (between About and Contact) the email/CV/Instagram list stay
   put; the menu rolls to the new page's order in step. The address and the browser's back button follow.

   Ways to change page:
   - pick a page in a corner menu (the panels slide in 0.65s, with the site easing);
   - swipe (or drag with the mouse, or scroll, or press the up/down arrow keys) up or down anywhere: the pages follow your finger exactly, round and
     round (Works, About, Contact, Works...); let go and they carry on at your speed and settle on a page.
     Catch them while they're moving and they stop under your finger. Sideways stays with the page itself;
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
  var D = 650;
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

  var go;                                                     // change page by path (below)

  // ---- the back and forward buttons ----
  history.replaceState({ panel: current }, '');
  addEventListener('popstate', function (e) {
    var to = (e.state && e.state.panel) || byPath(location.pathname);
    if (to && to !== current) go(panels[to].dataset.path, steps(to), false);
  });

  // ---- swiping up and down ----
  // a tap you can feel: vibrate where phones allow it; on iPhone, flicking a hidden switch gives one
  var sw = null;
  function haptic() {
    if (navigator.vibrate) { navigator.vibrate(8); return; }
    try {
      if (!sw) {
        sw = d.createElement('label'); sw.setAttribute('aria-hidden', 'true');
        sw.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none';
        sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; d.body.appendChild(sw);
      }
      sw.click();
    } catch (_) {}
  }

  // The pages are one loop you move through with your thumb. X is where you are, in pages from where the
  // movement began (1 = the next page fully showing, 1.5 = half way to the one after). Dragging moves X
  // exactly with your finger (a screen's height is a page); let go and a spring carries on at your speed
  // and settles on a page; touch again while it's moving and you catch it where it is.
  var X = 0, start = current, seg = null, base = 0, anim = null, blockUntil = 0;
  function at(k) { return ORDER[((ORDER.indexOf(start) + k) % ORDER.length + ORDER.length) % ORDER.length]; }
  function render(x) {
    var b = Math.floor(x), f = x - b;
    if (!seg || b !== base) {
      if (seg) { seg.end(false); haptic(); }                  // a page passed: a tap
      base = b;
      var page = at(b);
      if (page !== current) { if (window.AMNav) AMNav.set(panels[page].dataset.path); show(page); }
      seg = Change(at(b + 1), 1, 1);                           // from this page towards the next one
    }
    seg.set(f);
    var vis = f > 0.5 ? at(b + 1) : at(b);                     // the browser's bars take the colour of what you mostly see
    if (vis !== painted) paintPage(vis);
  }
  var painted = '';
  var paint0 = paintPage; paintPage = function (name) { painted = name; paint0(name); };

  function stop() { if (anim) { anim.stop = true; anim = null; } }
  // land on page X (a whole number): tidy up and update the address
  function land() {
    if (seg) { seg.end(false); seg = null; }
    var page = at(Math.round(X));
    if (page !== current) { if (window.AMNav) AMNav.set(panels[page].dataset.path); show(page); }
    if (page !== start) {
      if (!(history.state && history.state.panel === page)) history.pushState({ panel: page }, '', panels[page].dataset.path);
      d.title = panels[page].dataset.title;
    }
    start = page; X = 0; base = 0; moving = null;
  }
  // a spring from where X is to target, starting at speed v (pages per second): never slower than your
  // finger was going, no bounce past the page
  function springTo(target, v) {
    stop();
    var me = anim = { stop: false, target: target }, K = 210, C = 2 * Math.sqrt(K), last = 0;
    moving = me;
    (function f(now) {
      if (me.stop) return;
      var dt = last ? Math.min(0.032, (now - last) / 1000) : 0.016; last = now;
      for (var n = 4, h = dt / n; n--;) { v += (K * (target - X) - C * v) * h; X += v * h; }
      if ((target - X) * (target - X + v * 0.001) < 0 && Math.abs(v) > 0) { X = target; v = 0; }   // (never overshoot)
      if (Math.abs(target - X) < 0.0008 && Math.abs(v) < 0.05) { X = target; render(X); anim = null; land(); return; }
      render(X); requestAnimationFrame(f);
    })(performance.now());
  }
  // a page picked from the menus (or the back button): the same movement, with the site curve
  function tweenTo(target, ms) {
    stop();
    var me = anim = { stop: false, target: target }, from = X, t0 = performance.now();
    moving = me;
    (function f(now) {
      if (me.stop) return;
      var k = Math.min(1, (now - t0) / ms);
      X = from + (target - from) * ease(k); render(X);
      if (k < 1) requestAnimationFrame(f); else { anim = null; land(); }
    })(t0);
  }
  go = function (path, s, push) {
    var to = byPath(path);
    if (!to) return;
    if (!anim) { start = current; X = 0; base = 0; seg = null; }
    var b = anim ? anim.target : Math.round(X), here = at(b);  // (where it's heading, if it's already moving)
    s = (ORDER.indexOf(to) - ORDER.indexOf(here) + ORDER.length) % ORDER.length;
    if (!s && !anim) return;
    var t = b + (s <= ORDER.length / 2 ? s : s - ORDER.length);   // forwards from below; back from above
    if (push === false) history.replaceState({ panel: to }, '', panels[to].dataset.path);
    else history.pushState({ panel: to }, '', panels[to].dataset.path);
    d.title = panels[to].dataset.title;
    tweenTo(t, D);
  };

  // the finger: up and down moves the pages; sideways belongs to the page (the Works pictures, the colours)
  var id = null, axis = '', x0 = 0, y0 = 0, X0 = 0, samples = [];
  function pos(e) { var p = e.touches ? e.touches[0] : e; return p && [p.clientX, p.clientY]; }
  function down(e) {
    if (e.button) return;
    var p = pos(e); if (!p) return;
    id = e.touches ? 'touch' : 'mouse'; axis = ''; x0 = p[0]; y0 = p[1];
    if (anim) { stop(); axis = 'y'; X0 = X; moving = true; }  // caught while moving: it's yours at once
    samples = [[performance.now(), p[1]]];
  }
  function move(e) {
    // (these pages never scroll: keep the browser from starting a scroll of its own before we know which way)
    if (e.touches && e.touches.length === 1 && e.cancelable) e.preventDefault();
    if (!id || (id === 'touch') !== !!e.touches) return;
    var p = pos(e); if (!p) return;
    if (!axis) {
      var dx = Math.abs(p[0] - x0), dy = Math.abs(p[1] - y0);
      if (dx < 7 && dy < 7) return;
      if (dx >= dy) { id = null; return; }                    // sideways: not ours
      axis = 'y'; stop(); X0 = 0; start = current; X = 0; base = 0; seg = null; moving = true;
      y0 += p[1] > y0 ? 7 : -7;                                // (less the few pixels it took to tell which way)
    }
    e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
    var now = performance.now();
    samples.push([now, p[1]]); while (samples.length > 2 && now - samples[0][0] > 90) samples.shift();
    X = X0 + (y0 - p[1]) / innerHeight;                        // thumb up: the next page comes up from below
    render(X);
  }
  function up(e) {
    if (!id) return;
    var was = axis; id = null; axis = '';
    if (was !== 'y') { if (moving === true) moving = null; return; }
    e.stopImmediatePropagation();
    blockUntil = performance.now() + 350;                     // the click this release makes doesn't open anything
    var a = samples[0], b = samples[samples.length - 1], dt = (b[0] - a[0]) / 1000;
    var v = dt > 0.008 && performance.now() - b[0] < 80 ? (a[1] - b[1]) / innerHeight / dt : 0;   // pages per second
    // where it would come to rest if it carried on at that speed, then the page on that side of half way
    var proj = X + v * 0.22, lo = Math.floor(X), t = proj - lo >= 0.5 ? lo + 1 : lo;
    if (Math.abs(v) > 0.35 && Math.sign(v) !== Math.sign(t - X) && Math.abs(t - X) > 0.001) t = v > 0 ? Math.ceil(X) : Math.floor(X);   // a flick always goes the way you flicked
    springTo(t, v);
  }
  // ---- scrolling (mouse wheel, trackpad) and keys: the same as the finger ----
  // Up and down changes page; sideways is left to the page (the Works pictures, the colours).
  // A trackpad drags the pages with your fingers, up to one page, then settles; a mouse wheel's click
  // turns one page. After a page lands, the scroll's own run-on (a trackpad keeps sending it after you
  // lift off) is ignored, so one movement is one page.
  // one page on (1) or back (-1) from where the pages are, or are heading (so a quick second one goes on)
  function turn(f) {
    var from = anim ? at(anim.target) : current;
    go(panels[ORDER[(ORDER.indexOf(from) + (f > 0 ? 1 : ORDER.length - 1)) % ORDER.length]].dataset.path);
  }
  var wLock = 0, wOn = false, wIdle = 0, wBase = 0, wS = [];
  function quietAfter(ms) { wLock = performance.now() + ms; }
  addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;                                     // (pinch to zoom)
    var dy = e.deltaY, dx = e.deltaX;
    if (Math.abs(dx) >= Math.abs(dy)) return;                  // sideways: the page's
    e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
    if (e.deltaMode === 1) dy *= 32; else if (e.deltaMode === 2) dy *= innerHeight;
    var now = performance.now();
    if (!wOn && now < wLock) { quietAfter(160); return; }      // the tail of the last one
    if (id && axis === 'y') return;                            // (a finger or the mouse is already dragging)
    var notch = !wOn && (e.deltaMode !== 0 || (Math.abs(dy) >= 50 && dy === Math.round(dy)));
    if (notch) {                                               // a mouse wheel: one click, one page
      turn(dy > 0 ? 1 : -1); quietAfter(D + 120); return;
    }
    if (!wOn) {                                                // a trackpad: pick the pages up
      wOn = true; wS = [];
      if (anim) stop(); else { start = current; X = 0; base = 0; seg = null; }
      wBase = Math.round(X); moving = true;
    }
    wS.push([now, dy]); while (wS.length > 1 && now - wS[0][0] > 100) wS.shift();
    X = Math.max(wBase - 1, Math.min(wBase + 1, X + dy / innerHeight));
    render(X);
    clearTimeout(wIdle);
    wIdle = setTimeout(function () {                           // fingers (and their run-on) stopped: settle
      wOn = false;
      var sum = 0; wS.forEach(function (s) { sum += s[1]; });
      var v = wS.length > 1 ? sum / innerHeight / Math.max(0.016, (wS[wS.length - 1][0] - wS[0][0]) / 1000) : 0;
      var off = X - wBase, t = Math.abs(off) > 0.2 || Math.abs(v) > 1.2 ? wBase + (off >= 0 ? 1 : -1) : wBase;
      if (Math.abs(off) < 0.001) t = wBase;
      springTo(t, 0);
      quietAfter(500);
    }, 90);
  }, { capture: true, passive: false });
  addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) return;
    var k = e.key, f = k === 'ArrowDown' || k === 'PageDown' ? 1 : k === 'ArrowUp' || k === 'PageUp' ? -1 : 0;
    if (!f) return;
    e.preventDefault(); e.stopImmediatePropagation();
    turn(f);
  }, { capture: true });

  addEventListener('touchstart', down, { capture: true, passive: true });
  addEventListener('touchmove', move, { capture: true, passive: false });
  addEventListener('touchend', up, { capture: true });
  addEventListener('touchcancel', up, { capture: true });
  addEventListener('mousedown', down, { capture: true });
  addEventListener('mousemove', move, { capture: true });
  addEventListener('mouseup', up, { capture: true });
  addEventListener('pointermove', function (e) { if (axis === 'y') e.stopImmediatePropagation(); }, { capture: true });
  addEventListener('click', function (e) { if (performance.now() < blockUntil) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });

  show(current);
  window.AMPanels = { go: function (path, s) { go(path, s); }, current: function () { return current; } };
})();
