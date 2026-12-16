/* Works, About and Contact: one page, three panels
   ------------------------------------------------------------------------------------------------
   The three pages are panels of one page (public/index.html; about.html and contact.html are the same
   page with their own titles: see tools/pages.py). Changing page slides one panel out and the next in,
   while the corner menus, the top bar and (between About and Contact) the email/CV/Instagram list stay
   put; the menu rolls to the new page's order in step. The address and the browser's back button follow.

   Ways to change page:
   - pick a page in a corner menu, or press the up/down arrow keys: what's on the page dips (the wind-up),
     then the pages slide in 0.65s with the site easing;
   - swipe, drag with the mouse or scroll, up or down, anywhere: the pages follow exactly, round and round
     (Works, About, Contact, Works...); let go and they carry on at your speed and settle on a page. Catch
     them while they're moving and they stop under your finger. Sideways stays with the page itself;
   - the browser's back and forward buttons.
   As they land, the pages carry on a little past the way they went, then click back into place.

   Uses: AMNav.roll / set (js/site.js: corner menus), AMColours (js/site.js), AM (js/head.js). */
(function () {
  var d = document, H = d.documentElement;
  if (!H.classList.contains('page-panels')) return;

  var ORDER = ['works', 'about', 'contact'];                  // the menus' order: one loop
  var panels = {};
  [].forEach.call(d.querySelectorAll('.panel'), function (p) { panels[p.dataset.panel] = p; });
  var links = d.querySelector('.contact-links');
  var current = H.dataset.panel in panels ? H.dataset.panel : 'works';
  var D = 650;                                                // a page picked from the menus: ms
  function nav(page) { if (window.AMNav) AMNav.set(panels[page].dataset.path); }

  function byPath(path) {
    path = (path || '/').replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1');
    for (var k in panels) if (panels[k].dataset.path === path) return k;
    return null;
  }

  // the page's colour behind everything (and in the browser's own bars): the panel's own background
  var painted = '';
  function paintPage(name) {
    painted = name;
    var c = getComputedStyle(H).backgroundColor;
    for (var el = panels[name].querySelector('main') || panels[name]; el && el !== H; el = el.parentElement) {
      var b = getComputedStyle(el).backgroundColor;
      if (b && b !== 'transparent' && !/,\s*0\)$/.test(b)) { c = b; break; }
    }
    H.style.backgroundColor = d.body.style.backgroundColor = c;
    var m = d.querySelector('meta[name="theme-color"]'); if (m) m.content = c;
  }

  function show(name) {
    current = name; H.dataset.panel = name;
    for (var k in panels) { panels[k].classList.toggle('is-current', k === name); panels[k].style.translate = ''; }
    if (links) links.style.translate = '';
    paintPage(name);
    dispatchEvent(new Event('resize'));                       // (the panel now showing measures itself again)
  }

  // One step from the current page to the next one up: set(p) puts it at any point (0 = not started,
  // 1 = there), the corner menus rolling with it; end(arrived) tidies up on either page.
  function Change(to) {
    var from = current, h = innerHeight;
    var shared = from !== 'works' && to !== 'works';          // About <-> Contact: the email/CV list stays put
    var roll = window.AMNav ? AMNav.roll(1, 1) : null, out = false;
    H.classList.add('am-panels-moving');
    panels[to].classList.add('is-moving');
    return {
      to: to,
      set: function (p) {
        var y = -p * h;
        panels[from].style.translate = '0 ' + y + 'px';
        panels[to].style.translate = '0 ' + (y + h) + 'px';
        if (links && !shared) links.style.translate = '0 ' + (from === 'works' ? y + h : y) + 'px';
        if (roll) roll.set(p);
        // carried past the page (p beyond 0..1): the corner menus go with the pages, exactly, so they never
        // slide over what's on the page
        var o = p - Math.max(0, Math.min(1, p));
        if (o || out) { rows(-o * h); out = !!o; }
      },
      end: function (arrived) {
        if (roll) roll.done();
        H.classList.remove('am-panels-moving');
        panels[to].classList.remove('is-moving');
        if (arrived) { nav(to); show(to); } else show(from);
      }
    };
  }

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

  window.AMTap = haptic;                                      // (the Works pictures' click into place uses it too)

  // ---- where the pages are ----
  // The pages are one loop. X is where you are, in pages from where the movement began (1 = the next page
  // fully showing, 1.5 = half way to the one after). Everything below moves X: your finger exactly, a
  // spring when you let go (or scroll), the site curve when you pick from a menu. Each page passed gives a tap.
  var X = 0, start = current, seg = null, base = 0, anim = null;
  function at(k) { return ORDER[((ORDER.indexOf(start) + k) % ORDER.length + ORDER.length) % ORDER.length]; }
  function begin() { start = current; X = 0; base = 0; seg = null; }
  // keep: the pages are carrying on a little past where they're landing: stay with this step (its p goes
  // a little past 0 or 1) rather than start the next one
  function render(x, keep) {
    var b = Math.floor(x);
    if (keep && seg && x > base - 0.25 && x < base + 1.25) b = base;
    var f = x - b;
    if (!seg || b !== base) {
      if (seg) { seg.end(false); haptic(); }
      base = b;
      var page = at(b);
      if (page !== current) { nav(page); show(page); }
      seg = Change(at(b + 1));
      // the page about to come in is still wholly off the screen: About and Contact take new colours now
      var coming = f < 0.5 ? at(b + 1) : at(b);
      if (window.AMColours && AMColours[coming]) AMColours[coming]();
    }
    seg.set(f);
    var vis = f > 0.5 ? at(b + 1) : at(b);                     // the bars take the colour of what you mostly see
    if (vis !== painted) paintPage(vis);
  }
  function stop() { if (anim) { anim.stop = true; anim = null; } }
  // landed on a page (X a whole number): tidy up and update the address
  function land() {
    var page = at(Math.round(X));
    if (seg) { seg.end(page === seg.to); seg = null; }            // (tidied straight onto the page it landed on)
    if (page !== current) { nav(page); show(page); }
    if (page !== start) {
      if (!(history.state && history.state.panel === page)) history.pushState({ panel: page }, '', panels[page].dataset.path);
      d.title = panels[page].dataset.title;
    }
    start = page; X = 0; base = 0;
  }
  // Landing: the pages carry on a little past the page the way they were going (more the faster, OV),
  // then at their furthest turn and click back into place, easing into rest (AM.land: G2 from the spring),
  // with a tap. One rebound, the same as everything else, and gentler than opening a project.
  var OV = { base: 0.025, perSpeed: 0.006, max: 0.05, turn: 0.08, back: 180, pick: 0.025 };
  function back(me, target, now) {
    var k = Math.min(1, (now - me.back.t0) / OV.back);
    X = me.back.f(now - me.back.t0);
    if (k < 1) return false;
    X = target; render(X, true); anim = null; land(); haptic(); return true;
  }
  // a spring from X to a page, starting at speed v (pages per second): never slower than your finger was going
  function springTo(target, v) {
    stop();
    var dir = Math.sign(target - X) || Math.sign(v);
    var over = AM.reduce || (Math.abs(target - X) < 0.02 && Math.abs(v) < 0.3) ? 0 : dir * Math.min(OV.max, OV.base + OV.perSpeed * Math.abs(v));
    var aim = target + over, me = anim = { stop: false, target: target }, K = 210, C = 2 * Math.sqrt(K), last = 0;
    (function f(now) {
      if (me.stop) return;
      var dt = last ? Math.min(0.032, (now - last) / 1000) : 0.016; last = now;
      if (!me.back) {
        for (var n = 4, h = dt / n; n--;) { v += (K * (aim - X) - C * v) * h; X += v * h; }
        var past = over && (X - target) * dir > 0;
        if (past && (v * dir < OV.turn || (aim - X) * dir < 0.0015))   // at its furthest: back, joining in G2
          me.back = { f: AM.land(X, v / 1000, (K * (aim - X) - C * v) / 1e6, target, OV.back), t0: now };
        else if (!over && Math.abs(target - X) < 0.0008 && Math.abs(v) < 0.05) { X = target; render(X, true); anim = null; land(); return; }
      }
      if (me.back && back(me, target, now)) return;
      render(X, Math.abs(target - X) < 0.3); requestAnimationFrame(f);
    })(performance.now());
  }
  // a page picked (menus, keys, the back button): first a little wind-up the other way (anticipation: what's
  // on the page and the corner menus dip a few pixels, unless the pages are already moving), then the site
  // curve, carrying a little past (AM.travel), and the click back
  var DIP = 0.015;
  function tweenTo(target) {
    var moving = !!anim;
    stop();
    var me = anim = { stop: false, target: target, page: current }, from = X, dir = Math.sign(target - from);
    var wind = moving || AM.reduce ? 0 : AM.PULL, over = AM.reduce || !dir ? 0 : OV.pick / Math.abs(target - from);
    // (one page along is quicker than two, and quicker again once seen this visit)
    var hop = Math.min(2, Math.max(1, Math.abs(target - from))), dur = D * AM.pace('page') * (0.7 + 0.15 * hop);
    var t0 = performance.now(), dip = dir * DIP * innerHeight, ALL = dur + (over ? AM.CLICK : 0);
    (function f(now) {
      if (me.stop) { if (wind && !me.wound) { windUp(me.page, 0); rows(0); } return; }
      var ms = now - t0;
      if (ms >= wind) X = from + (target - from) * AM.travel(ms - wind, ALL, 0, over);
      if (wind && !me.wound) {                                 // (pages going up: things dip down first)
        var g = AM.give(ms, dip); windUp(me.page, g); rows(g); me.wound = ms >= AM.GIVE;
      }
      if (ms < wind + ALL) { render(X, Math.abs(target - X) < 0.3); requestAnimationFrame(f); }
      else { X = target; render(X, true); anim = null; land(); haptic(); }
    })(t0);
  }
  // what moves in the wind-up: what's on the page, not the page itself (that would show a strip of white
  // at its edge)
  var FOLLOW = {
    works: '.fc-toggle, .fc-stage',
    about: '.am-faq-toggle, .faq-card, .screen-about .screen-copy',
    contact: '.tz-wrap, .screen-contact .contact-text'
  };
  function windUp(page, y) {
    [].forEach.call(panels[page].querySelectorAll(FOLLOW[page] || ''), function (el) {
      if (el.matches('.fc-toggle')) el.style.translate = y ? '0 ' + y.toFixed(2) + 'px' : '';
      else el.style.transform = y ? 'translateY(' + y.toFixed(2) + 'px)' : '';
    });
  }
  // The corner menus move with what's on the page (y: px down the screen), in the wind-up and when the
  // pages carry past, as one block with the reel's window so nothing jumps; the bottom corner is turned
  // upside down, so it's moved the other way to go the same way on the screen
  function rows(y) {
    [].forEach.call(d.querySelectorAll('.title-row > .title-style, .title-row > .am-menu, .title-row > .am-turn-window'), function (el) {
      var v = el.parentNode.classList.contains('bottom') ? -y : y;
      el.style.translate = v ? '0 ' + v.toFixed(2) + 'px' : '';
    });
  }

  // to a page by its path (the menus, the back button): the short way round, from where the pages are
  // heading if they're already moving
  // (the panel goes into this history entry's state alongside what's kept there: the Works position, the
  // About group: AM.keep)
  function withPanel(p) { var o = {}, cur = history.state || {}; for (var x in cur) o[x] = cur[x]; o.panel = p; return o; }
  function go(path, push) {
    var to = byPath(path);
    if (!to) return;
    if (!anim) begin();
    var b = anim ? anim.target : Math.round(X);
    var s = (ORDER.indexOf(to) - ORDER.indexOf(at(b)) + ORDER.length) % ORDER.length;
    if (!s && !anim) return;
    if (push === false) history.replaceState(withPanel(to), '', panels[to].dataset.path);
    else history.pushState({ panel: to }, '', panels[to].dataset.path);
    d.title = panels[to].dataset.title;
    tweenTo(b + (s <= ORDER.length / 2 ? s : s - ORDER.length));   // forwards from below; back from above
  }
  // one page on (1) or back (-1)
  function turn(f) {
    var from = anim ? at(anim.target) : current;
    go(panels[ORDER[(ORDER.indexOf(from) + (f > 0 ? 1 : ORDER.length - 1)) % ORDER.length]].dataset.path);
  }

  // ---- the back and forward buttons ----
  history.replaceState(withPanel(current), '');
  addEventListener('popstate', function (e) {
    var to = (e.state && e.state.panel) || byPath(location.pathname);
    if (to && to !== current) go(panels[to].dataset.path, false);
  });

  // ---- the finger (and dragging with the mouse) ----
  // Up and down moves the pages; sideways belongs to the page (the Works pictures, the colours). Let go
  // and the spring carries on at your speed to the page on that side of half way; touch again while it's
  // moving and you catch it where it is.
  var id = null, axis = '', x0 = 0, y0 = 0, X0 = 0, samples = [], blockUntil = 0;
  function pos(e) { var p = e.touches ? e.touches[0] : e; return p && [p.clientX, p.clientY]; }
  function down(e) {
    if (e.button) return;
    var p = pos(e); if (!p) return;
    id = e.touches ? 'touch' : 'mouse'; axis = ''; x0 = p[0]; y0 = p[1];
    if (anim) { stop(); axis = 'y'; X0 = X; }                 // caught while moving: it's yours at once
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
      axis = 'y'; stop(); begin(); X0 = 0;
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
    if (was !== 'y') return;
    e.stopImmediatePropagation();
    blockUntil = performance.now() + 350;                     // the click this release makes doesn't open anything
    var a = samples[0], b = samples[samples.length - 1], dt = (b[0] - a[0]) / 1000;
    var v = dt > 0.008 && performance.now() - b[0] < 80 ? (a[1] - b[1]) / innerHeight / dt : 0;   // pages per second
    // where it would come to rest at that speed, then the page on that side of half way; a flick always
    // goes the way you flicked
    var proj = X + v * 0.22, lo = Math.floor(X), t = proj - lo >= 0.5 ? lo + 1 : lo;
    if (Math.abs(v) > 0.35 && Math.sign(v) !== Math.sign(t - X) && Math.abs(t - X) > 0.001) t = v > 0 ? Math.ceil(X) : Math.floor(X);
    springTo(t, v);
  }
  addEventListener('touchstart', down, { capture: true, passive: true });
  addEventListener('touchmove', move, { capture: true, passive: false });
  addEventListener('touchend', up, { capture: true });
  addEventListener('touchcancel', up, { capture: true });
  addEventListener('mousedown', down, { capture: true });
  addEventListener('mousemove', move, { capture: true });
  addEventListener('mouseup', up, { capture: true });
  addEventListener('pointermove', function (e) { if (axis === 'y') e.stopImmediatePropagation(); }, { capture: true });
  addEventListener('click', function (e) { if (performance.now() < blockUntil) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });

  // ---- scrolling (mouse wheel, trackpad) ----
  // One scroll is one page: the pages move with it straight away and, as soon as it has gone a little way
  // (or when it stops, however small it was), carry on to the next page. The rest of that scroll (a
  // trackpad keeps sending it after you lift off) is ignored; a new scroll, even while the pages are still
  // moving, goes on to the page after. Which way a scroll goes is decided over its first few pixels;
  // sideways scrolls are left to the page. A mouse wheel turns in notches: a notch goes to the next page
  // with the same travel as the arrow keys, rather than jumping a step and then setting off.
  var g = null, gIdle = 0, GAP = 160, COMMIT = 40, MIN = 6;
  function startScroll(gg) {
    gg.started = true;
    if (anim) { gg.base = anim.target; stop(); } else { begin(); gg.base = 0; }
    gg.x0 = X;
  }
  function endScroll(gg) {
    if (g === gg) g = null;
    if (!gg.axis && gg.ay > gg.ax && Math.abs(gg.early) >= MIN && !(id && axis === 'y')) { startScroll(gg); gg.sum = gg.early; }   // a tiny one, all up or down
    if (!gg.started || gg.done) return;
    if (Math.abs(gg.sum) >= MIN) commit(gg); else springTo(gg.base, 0);
  }
  function commit(gg) {
    gg.done = true;
    var dir = gg.sum > 0 ? 1 : -1, a = gg.s[0], b = gg.s[gg.s.length - 1], v = 0;
    if (a && b && b[0] > a[0]) { var sum = 0; gg.s.forEach(function (x) { sum += x[1]; }); v = sum / (innerHeight * 0.35) / ((b[0] - a[0]) / 1000); }
    springTo(gg.base + dir, dir * Math.min(4, Math.max(0, v * dir)));
  }
  addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;                                     // (pinch to zoom)
    var dy = e.deltaY, dx = e.deltaX, now = performance.now();
    if (e.deltaMode === 1) { dy *= 32; dx *= 32; } else if (e.deltaMode === 2) { dy *= innerHeight; dx *= innerWidth; }
    if (!g || now - g.last > GAP) g = { axis: '', sum: 0, s: [], started: false, done: false, base: 0, x0: 0, ax: 0, ay: 0, early: 0,
      steps: e.deltaMode !== 0 || (Math.abs(dy) >= 50 && dy === Math.round(dy)) };   // (a mouse wheel's notches, not a trackpad)
    var gg = g; gg.last = now;
    if (gg.steps && Math.abs(dy) > Math.abs(dx)) {            // a notch: the next page, travelling there as a key does
      e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
      if (!gg.done && !(id && axis === 'y')) { gg.done = true; turn(dy > 0 ? 1 : -1); }
      return;
    }
    clearTimeout(gIdle); gIdle = setTimeout(function () { endScroll(gg); }, GAP);
    if (!gg.axis) {
      gg.ax += Math.abs(dx); gg.ay += Math.abs(dy); gg.early += dy;
      if (gg.ax + gg.ay < 20 && Math.abs(dy) < 40 && Math.abs(dx) < 40) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); return; }
      gg.axis = gg.ay >= gg.ax * 0.8 ? 'y' : 'x';              // (up and down wins a near tie)
      if (gg.axis === 'y') dy = gg.early;                      // (counting what came before it was decided)
    }
    if (gg.axis === 'x') {                                     // a sideways scroll: the page's, all of it
      if (Math.abs(dy) > Math.abs(dx)) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
      return;
    }
    e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
    if ((id && axis === 'y') || gg.done) return;               // (dragging already; or this scroll's run-on)
    if (!gg.started) startScroll(gg);
    gg.sum += dy; gg.s.push([now, dy]); while (gg.s.length > 2 && now - gg.s[0][0] > 100) gg.s.shift();
    X = gg.x0 + Math.max(-1, Math.min(1, gg.sum / (innerHeight * 0.35)));
    render(X);
    if (Math.abs(gg.sum) >= COMMIT) commit(gg);
  }, { capture: true, passive: false });

  // ---- keys: up/down (and Page Up/Down) change page; left/right are the Works pictures' ----
  addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) return;
    var k = e.key, f = k === 'ArrowDown' || k === 'PageDown' ? 1 : k === 'ArrowUp' || k === 'PageUp' ? -1 : 0;
    if (!f) return;
    e.preventDefault(); e.stopImmediatePropagation();
    turn(f);
  }, { capture: true });

  show(current);
  window.AMPanels = { go: go };
})();
