/* Works, About and Contact: one page, three panels
   ------------------------------------------------------------------------------------------------
   The three pages are panels of one page (public/index.html; about.html and contact.html are the same
   page with their own titles: see tools/pages.py). Changing page slides one panel out and the next in,
   while the corner menus, the top bar and (between About and Contact) the email/CV/Instagram list stay
   put; the menu rolls to the new page's order in step. The address and the browser's back button follow.

   Ways to change page:
   - pick a page in a corner menu, or press the up/down arrow keys: the panels dip (the wind-up), then slide
     in 0.65s with the site easing;
   - swipe, drag with the mouse or scroll, up or down, anywhere: the pages follow exactly, round and round
     (Works, About, Contact, Works...); let go and they carry on at your speed and settle on a page. Catch
     them while they're moving and they stop under your finger. Sideways stays with the page itself;
   - the browser's back and forward buttons.
   As a page arrives, its contents carry on the way the pages went, then click back (follow-through).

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
  var ease = function (t) { return window.AM ? AM.ease(t) : t; };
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
    H.style.backgroundColor = d.body.style.backgroundColor = c; H.style.setProperty('--am-page', c);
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
    var roll = window.AMNav ? AMNav.roll(1, 1) : null;
    H.classList.add('am-panels-moving');
    panels[to].classList.add('is-moving');
    return {
      set: function (p) {
        var y = -p * h;
        panels[from].style.translate = '0 ' + y + 'px';
        panels[to].style.translate = '0 ' + (y + h) + 'px';
        if (links && !shared) links.style.translate = '0 ' + (from === 'works' ? y + h : y) + 'px';
        if (roll) roll.set(p);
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
  function render(x) {
    var b = Math.floor(x), f = x - b;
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
    if (seg) { seg.end(false); seg = null; }
    var page = at(Math.round(X));
    if (page !== current) { nav(page); show(page); }
    if (page !== start) {
      if (!(history.state && history.state.panel === page)) history.pushState({ panel: page }, '', panels[page].dataset.path);
      d.title = panels[page].dataset.title;
    }
    start = page; X = 0; base = 0;
  }
  // a spring from X to a page, starting at speed v (pages per second): never slower than your finger was
  // going, and no bounce past the page
  function springTo(target, v) {
    stop();
    var me = anim = { stop: false, target: target }, K = 210, C = 2 * Math.sqrt(K), last = 0;
    (function f(now) {
      if (me.stop) return;
      var dt = last ? Math.min(0.032, (now - last) / 1000) : 0.016; last = now;
      for (var n = 4, h = dt / n; n--;) { v += (K * (target - X) - C * v) * h; X += v * h; }
      nearLand(me, target, v);
      if ((target - X) * (target - X + v * 0.001) < 0) { X = target; v = 0; }
      if (Math.abs(target - X) < 0.0008 && Math.abs(v) < 0.05) { X = target; render(X); anim = null; land(); return; }
      render(X); requestAnimationFrame(f);
    })(performance.now());
  }
  // a page picked (menus, keys, the back button): first a little wind-up the other way (anticipation: the
  // panels as a whole dip a few pixels, unless they're already moving), then the site curve
  var box = d.querySelector('.panels'), DIP = 0.015;
  function tweenTo(target) {
    var moving = !!anim;
    stop();
    var me = anim = { stop: false, target: target, page: current }, from = X, dir = Math.sign(target - from);
    var wind = moving || AM.reduce || !box ? 0 : AM.PULL;
    var t0 = performance.now(), lastX = X, lastT = t0, dip = dir * DIP * innerHeight;
    (function f(now) {
      if (me.stop) { if (wind && !me.wound) { windUp(me.page, 0); rows(0); } return; }
      var ms = now - t0, off = wind ? AM.give(ms, dip) : 0;   // pages going up: what's on this one dips down, clicking back as they set off
      if (ms >= wind) X = from + (target - from) * ease(Math.min(1, (ms - wind) / D));
      if (wind && !me.wound) windUp(me.page, off);
      if (wind && !me.wound) { rows(AM.give(ms, dir * MENU * lineH())); me.wound = ms >= AM.GIVE; }   // the corner menus wind up with them
      var v = (X - lastX) / Math.max(0.001, (now - lastT) / 1000); lastX = X; lastT = now;
      render(X);
      if (ms >= wind) nearLand(me, target, v);
      if (ms < wind + D) requestAnimationFrame(f); else { anim = null; land(); }
    })(t0);
  }
  // the wind-up moves what's on the page, not the page itself (that would show a strip of white at its edge)
  function windUp(page, y) {
    [].forEach.call(panels[page].querySelectorAll(FOLLOW[page] || ''), function (el) {
      if (el.matches('.fc-toggle')) el.style.translate = y ? '0 ' + y.toFixed(2) + 'px' : '';
      else el.style.transform = y ? 'translateY(' + y.toFixed(2) + 'px)' : '';
    });
  }
  // ---- follow-through ----
  // As a page arrives, what's on it is carried on the way the pages were going (a pull, more the faster
  // they came), then clicks back into place, each thing a hair after the one before. Up and down only.
  var FOLLOW = {
    works: '.fc-toggle, .fc-stage',
    about: '.faq-card, .screen-about .screen-copy',
    contact: '.tz-wrap, .screen-contact .contact-text'
  };
  var FT = { px: 7, perSpeed: 2, max: 13, stagger: 22 };   // (gentler than opening a project: this is just moving about)
  // The corner menus do the same, as their reel reaches its place: on a little past (MENU lines, more the
  // faster, up to MENU_MAX), then the click back; and a page picked from them winds them up first (tweenTo).
  // They move as one block, the reel's window with them, so nothing jumps as the reel hands back.
  var MENU = 0.15, MENU_MAX = 0.25;
  function lineH() { var t = d.querySelector('.title-row > .title-style'); return t ? t.offsetHeight : 24; }
  function rows(y) {
    [].forEach.call(d.querySelectorAll('.title-row > .title-style, .title-row > .am-menu, .title-row > .am-turn-window'), function (el) {
      el.style.translate = y ? '0 ' + y.toFixed(2) + 'px' : '';
    });
  }
  var fol = [], folRaf = 0;
  function menus(dir, speed) {
    if (AM.reduce) return;
    fol = fol.filter(function (x) { return !x.rows; });
    fol.push({ rows: true, amp: -dir * Math.min(MENU_MAX, MENU + Math.abs(speed) * 0.025) * lineH(), t0: performance.now() });
    tick();
  }
  function follow(page, dir, speed) {
    if (AM.reduce) return;
    var amp = -dir * Math.min(FT.max, FT.px + Math.abs(speed) * FT.perSpeed);   // thumb up, pages up: things carry on up
    var now = performance.now();
    [].forEach.call(panels[page].querySelectorAll(FOLLOW[page] || ''), function (el, i) {
      fol = fol.filter(function (x) { return x.el !== el; });
      fol.push({ el: el, amp: amp, t0: now + i * FT.stagger, prop: el.matches('.fc-toggle') ? 'translate' : 'transform' });
    });
    tick();
  }
  function tick() {
    if (!folRaf) folRaf = requestAnimationFrame(function step(t) {
      fol = fol.filter(function (f) {
        var ms = t - f.t0, y = AM.give(ms, f.amp);
        if (f.rows) { rows(y); return ms < AM.GIVE; }
        f.el.style[f.prop] = !y ? '' : f.prop === 'translate' ? '0 ' + y.toFixed(2) + 'px' : 'translateY(' + y.toFixed(2) + 'px)';
        return ms < AM.GIVE;
      });
      folRaf = fol.length ? requestAnimationFrame(step) : 0;
    });
  }
  // called each frame of a movement: just before the pages land, hand the movement on
  function nearLand(me, target, v) {
    if (!me.menus && Math.abs(target - X) < 0.012) { me.menus = true; menus(Math.sign(target - X) || Math.sign(v), v); }   // (the menus: right at the end)
    if (me.followed || Math.abs(target - X) > 0.06) return;
    me.followed = true;
    var dir = Math.sign(target - X) || Math.sign(v);
    if (dir) follow(at(Math.round(target)), dir, v);
  }

  // to a page by its path (the menus, the back button): the short way round, from where the pages are
  // heading if they're already moving
  function go(path, push) {
    var to = byPath(path);
    if (!to) return;
    if (!anim) begin();
    var b = anim ? anim.target : Math.round(X);
    var s = (ORDER.indexOf(to) - ORDER.indexOf(at(b)) + ORDER.length) % ORDER.length;
    if (!s && !anim) return;
    if (push === false) history.replaceState({ panel: to }, '', panels[to].dataset.path);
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
  history.replaceState({ panel: current }, '');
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
  // sideways scrolls are left to the page.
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
    if (!g || now - g.last > GAP) g = { axis: '', sum: 0, s: [], started: false, done: false, base: 0, x0: 0, ax: 0, ay: 0, early: 0 };
    var gg = g; gg.last = now;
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
  window.AMPanels = { go: function (path) { go(path); }, current: function () { return current; } };
})();
