/* Works carousel (home page; the page itself never scrolls), after Framer's "Focus Carousel Pro".
   - A flat row: the centre picture is large and in colour; the others are smaller, grey, and
     blur and fade the further out they are. It loops endlessly.
   - Mouse wheel / trackpad, swiping, dragging, clicking a side picture or the arrow keys move it;
     it always settles on a picture, easing with the site curve. A click sounds as each one passes.
   - Each picture carries its name in the card corners: top-left and, upside down, bottom-right.
   - The toggle switches between Case studies and Archive.
   - Opening a case study: the others slide apart, the names travel to the corners, the project's
     main image opens inside the card and grows into the project page's opening image. */
(function () {
  var root = document.querySelector('[data-fc]');
  if (!root) return;
  var stage = root.querySelector('.fc-stage');
  var tabs = [].slice.call(root.querySelectorAll('[data-fc-show]'));
  var pill = root.querySelector('.fc-toggle-pill');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var AM = window.AM;

  var set, slides, n;
  var pos = 0, offset = 0, raf = 0, prevPos = 0, clickedAt = 0, active = -1, lastShown = 0, booted = false, W = 400;
  var down = false, dragged = false, offTween = null, readyT = 0;

  function mod(i) { return ((i % n) + n) % n; }
  function wrap(d) { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; }

  function useSet(name) {
    [].forEach.call(root.querySelectorAll('[data-fc-set]'), function (s) { s.hidden = s.getAttribute('data-fc-set') !== name; });
    set = root.querySelector('[data-fc-set="' + name + '"]');
    slides = [].slice.call(set.children);
    n = slides.length;
    tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-fc-show') === name ? 'true' : 'false'); });
    placePill();
  }
  function placePill() {
    var t = tabs.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; })[0];
    if (!t || !pill) return;
    pill.style.width = t.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + t.offsetLeft + 'px)';
  }

  var toggleEl = root.querySelector('.fc-toggle');
  // where a line of text sits (its baseline), measured on screen
  function baseline(el) {
    var i = document.createElement('i');
    i.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    el.appendChild(i);
    var y = i.getBoundingClientRect().bottom;
    i.remove();
    return y;
  }
  function measure() {
    W = slides[0].offsetWidth || parseFloat(getComputedStyle(slides[0]).width) || 400;
    placePill();
    // the toggle's words sit on the same baseline as the name in the top bar
    var nm = document.querySelector('.nav-name'), tb = tabs[0];
    if (nm && tb && toggleEl && nm.offsetHeight) {
      var cur = parseFloat(toggleEl.style.top) || toggleEl.getBoundingClientRect().top;
      var y = baseline(nm) - (baseline(tb) - cur);
      toggleEl.style.top = Math.round(y * 2) / 2 + 'px';
    }
  }

  // Get the centre project's page ready in the background, so opening it is instant
  var readied = {};
  function ready(href) {
    if (!href || readied[href]) return;
    readied[href] = 1;
    if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
      var sr = document.createElement('script');
      sr.type = 'speculationrules';
      sr.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: [href], eagerness: 'eager' }] });
      document.head.appendChild(sr);
    } else {
      var l = document.createElement('link'); l.rel = 'prefetch'; l.href = href; document.head.appendChild(l);
    }
    var hero = slides.filter(function (x) { return x.getAttribute('href') === href; })[0];
    hero = hero && hero.getAttribute('data-hero');
    if (hero) { var im = new Image(); im.src = hero; }
  }

  /* ---- Sound: a short mechanical click made in the browser (no audio file). Browsers keep sound
     muted until the first click, tap or key press on the site; it starts from then. ---- */
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, noise = null, lastClick = 0;
  function makeCtx() {
    if (ctx || !AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    var len = Math.floor(ctx.sampleRate * 0.04);
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    var ch = noise.getChannelData(0);
    for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 5);
  }
  /* The sound switches on with the visitor's first click, tap or key press (browsers only let a
     page make sound after one; scrolling alone doesn't count), and they can pause the sound again when the tab is
     hidden or the page is restored from the back button. So: try to wake the sound on every
     kind of input, wake it again when the page comes back, and if it is asleep when a click is
     due, wake it and play that click as soon as it is awake instead of dropping it. */
  function wake() {
    if (ctx && ctx.state === 'closed') ctx = null;
    makeCtx();
    if (ctx && ctx.state !== 'running') { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); return p; }
  }
  ['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart', 'touchend', 'wheel', 'mousemove'].forEach(function (ev) { addEventListener(ev, wake, { passive: true, capture: true }); });
  addEventListener('pageshow', wake);
  addEventListener('focus', wake);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
  makeCtx(); wake();
  function click() {
    if (!ctx) return;
    if (ctx.state !== 'running') {
      var p = wake();
      if (p && p.then) p.then(function () { if (ctx && ctx.state === 'running') play(); }, function () {});
      return;
    }
    play();
  }
  function play() {
    var now = performance.now();
    if (now - lastClick < 40) return;
    lastClick = now;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noise;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400 + Math.random() * 400; bp.Q.value = 1.2;
    var g = ctx.createGain(); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t);
    var o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(500, t + 0.03);
    var g2 = ctx.createGain(); g2.gain.setValueAtTime(0.35, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    o.connect(g2); g2.connect(ctx.destination); o.start(t); o.stop(t + 0.05);
  }

  /* ---- Layout (sizes from the reference, in centre-picture widths) ---- */
  var SIDE = 0.52, GAP = 0.015;   // cards sit close together
  function layout() {
    slides.forEach(function (s, i) {
      var d = wrap(i - pos), a = Math.abs(d), sg = d < 0 ? -1 : 1;
      var near = Math.min(a, 1);
      var x = sg * W * (a <= 1 ? a * (0.5 + GAP + SIDE / 2) : 0.5 + GAP + SIDE / 2 + (a - 1) * (SIDE + GAP));
      var sc = 1 - (1 - SIDE) * near;
      var op = a <= 1 ? 1 : Math.max(0, 1 - 0.13 * (a - 1)) * (a > 4 ? Math.max(0, 1 - (a - 4) / 1.5) : 1);
      var blur = Math.max(0, a - 1) * 2.5;
      s.style.transform = 'translate(-50%,-50%) translateX(' + x.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
      s.style.filter = blur ? 'blur(' + blur.toFixed(1) + 'px)' : 'none';
      s.style.opacity = op.toFixed(3);
      s.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      s.style.zIndex = String(100 - Math.round(a * 10));
      s.setAttribute('aria-hidden', a < 0.5 ? 'false' : 'true');
      s.tabIndex = a < 0.5 ? 0 : -1;
      var v = s.querySelector('video');
      if (v) {
        if (op > 0.05) { // every picture on screen keeps moving
          if (v.preload !== 'auto') v.preload = 'auto';
          if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) v.pause();
      }
    });
    // The click: when a card locks into the centre (or as it passes through the centre on a fast scroll)
    var k = Math.round(pos), hit = null;
    if (Math.abs(pos - k) < 0.012) hit = k;
    else if (Math.floor(prevPos) !== Math.floor(pos)) hit = pos > prevPos ? Math.floor(pos) : Math.ceil(pos);
    if (hit !== null && hit !== clickedAt) { clickedAt = hit; if (booted) click(); }
    prevPos = pos;
    var cur = mod(Math.round(pos));
    if (cur !== active) {
      active = cur;
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === cur); });
      lastShown = cur;
      clearTimeout(readyT);
      readyT = setTimeout(function () { if (slides[active] && slides[active].tagName === 'A') ready(slides[active].getAttribute('href')); }, 400);
    }
  }

  function tick() {
    var diff = offset - pos;
    if (reduce || Math.abs(diff) < 0.0015) { pos = offset; raf = 0; layout(); return; }
    pos += diff * 0.18;
    layout();
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }
  function turnTo(t) {
    if (offTween) offTween.stop = true;
    var from = offset, d = t - from;
    if (!AM || reduce || Math.abs(d) < 0.001) { offset = t; kick(); return; }
    offTween = AM.tween(Math.min(1100, 600 + Math.abs(d) * 120), function (e) { offset = from + d * e; kick(); });
  }
  function turnBy(k) { turnTo(Math.round(offset) + k); }

  /* ---- Case studies / Archive ---- */
  // Switching between Case studies and Archive: the cards flip over, from the middle outwards,
  // and the other set's cards are on their backs
  var flipping = false;
  // keyframes for a quarter turn. The centre cards pick up a little motion blur as they turn
  // edge-on (where they move fastest) and lose it as they settle; it's a plain CSS blur, which
  // the graphics card handles, so the flip stays smooth even with every video playing
  function quarter(tf, base, from, to, inward) {
    var blurred = base === 'none' || !base;
    var a = { transform: tf + ' perspective(2400px) rotateY(' + from + 'deg)' };
    var z = { transform: tf + ' perspective(2400px) rotateY(' + to + 'deg)' };
    if (blurred) { a.filter = 'blur(' + (inward ? 4 : 0) + 'px)'; z.filter = 'blur(' + (inward ? 0 : 4) + 'px)'; }
    return [a, z];
  }
  // Before flipping, make sure the pictures about to turn in are loaded, so the flip never stalls
  // halfway. (Usually they already are; if not, a small flipping square shows while they load.)
  function mediaReady(setEl, limit) {
    var kids = [].slice.call(setEl.children), m = kids.length, jobs = [];
    kids.forEach(function (s, k) {
      if (Math.min(k, m - k) > 5) return; // only the ones that will be on screen
      var media = s.querySelector('.fc-media');
      if (!media) return;
      var img = media.querySelector('img');
      if (img) jobs.push(img.decode ? img.decode().catch(function () {}) : Promise.resolve());
      var bg = (media.style.backgroundImage || '').match(/url\(["']?([^"')]+)/);
      if (bg) { var im = new Image(); im.src = bg[1]; jobs.push(im.decode ? im.decode().catch(function () {}) : Promise.resolve()); }
      var v = media.querySelector('video');
      if (v && v.readyState < 2) {
        if (v.preload !== 'auto') { v.preload = 'auto'; try { v.load(); } catch (_) {} }
        jobs.push(new Promise(function (res) { v.addEventListener('loadeddata', res, { once: true }); v.addEventListener('error', res, { once: true }); }));
      }
    });
    return Promise.race([Promise.all(jobs), new Promise(function (res) { setTimeout(res, limit); })]);
  }
  var spinner = document.createElement('span');
  spinner.className = 'fc-loading'; spinner.setAttribute('aria-hidden', 'true');
  root.appendChild(spinner);
  // get the other set ready in the background once the page has settled
  addEventListener('load', function () {
    setTimeout(function () {
      [].forEach.call(root.querySelectorAll('[data-fc-set]'), function (st) { if (st !== set) mediaReady(st, 4000); });
    }, 1500);
  });

  // Switching between Case studies and Archive: the cards flip over, from the middle outwards,
  // and the other set's cards are on their backs
  var flipping = false;
  // Sideways motion blur for the flip: an SVG blur that only smears along x (CSS blur smears every way)
  var MB = [0, 2, 5, 9];
  (function () {
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    var defs = document.createElementNS(ns, 'defs');
    MB.forEach(function (d, k) {
      if (!k) return;
      var f = document.createElementNS(ns, 'filter'); f.id = 'am-mb' + k;
      f.setAttribute('x', '-20%'); f.setAttribute('width', '140%');
      var g = document.createElementNS(ns, 'feGaussianBlur'); g.setAttribute('in', 'SourceGraphic'); g.setAttribute('stdDeviation', d + ' 0');
      f.appendChild(g); defs.appendChild(f);
    });
    svg.appendChild(defs); document.body.appendChild(svg);
  })();
  // keyframes for a quarter turn; the blur builds up as the card turns edge-on (fastest) and clears as it settles
  function quarter(tf, base, from, to, inward) {
    var steps = [0, 1, 2, 3], kf = [];
    steps.forEach(function (k) {
      var p = k / 3, ang = from + (to - from) * p;
      var level = Math.round((inward ? 1 - p : p) * 3);
      kf.push({ offset: p, transform: tf + ' perspective(2400px) rotateY(' + ang + 'deg)', filter: (base === 'none' ? '' : base + ' ') + (level ? 'url(#am-mb' + level + ')' : 'blur(0px)') });
    });
    return kf;
  }
  // Switching between Case studies and Archive: the cards flip over, from the middle outwards.
  // Speeding into the turn and out of it, so no time is spent with the cards edge-on.
  function show(name) {
    if (flipping || (set && set.getAttribute('data-fc-set') === name)) return;
    flipping = true;
    var next = root.querySelector('[data-fc-set="' + name + '"]');
    tabs.forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-fc-show') === name ? 'true' : 'false'); });
    placePill();
    var slow = setTimeout(function () { root.classList.add('is-loading'); }, 120);
    mediaReady(next, 2500).then(function () {
      clearTimeout(slow); root.classList.remove('is-loading');
      requestAnimationFrame(function () { flipTo(name); });
    });
  }
  function flipTo(name) {
    var F = reduce || !AM ? 1 : 260;
    var IN = 'cubic-bezier(.66,0,1,1)', OUT = 'cubic-bezier(0,0,.34,1)';
    function seen() { return slides.filter(function (s) { return s.style.visibility !== 'hidden'; }); }
    function dist(s) { return Math.min(4, Math.abs(wrap(slides.indexOf(s) - pos))); }
    root.classList.add('is-flipping');
    // the cards on screen now, and where each one sits (0 = centre, 1 = next to it, ...)
    var oldSet = set, out = seen().map(function (s) { return [s, dist(s)]; });
    // lay out the other set straight away, but keep the current one showing on top of it
    useSet(name);
    offset = pos = prevPos = clickedAt = 0; active = -1; lastShown = 0;
    measure(); layout();
    oldSet.hidden = false;
    var inn = seen().map(function (s) { return [s, dist(s)]; });
    var left = inn.length;
    // each place flips on its own: the old card turns away, and the instant it is edge-on the new
    // card in the same place turns in, from the middle outwards
    out.forEach(function (p) {
      var s = p[0], d = reduce ? 0 : p[1] * 30;
      s.animate(quarter(s.style.transform, s.style.filter || 'none', 0, 90, false), { duration: F, delay: d, easing: IN, fill: 'forwards' });
    });
    inn.forEach(function (p) {
      var s = p[0], d = (reduce ? 0 : p[1] * 30) + F;
      var an = s.animate(quarter(s.style.transform, s.style.filter || 'none', -90, 0, true), { duration: F * 1.4, delay: d, easing: OUT, fill: 'backwards' });
      an.onfinish = function () { if (--left === 0) finish(); };
    });
    if (!inn.length) setTimeout(finish, F * 2);
    function finish() {
      oldSet.hidden = true;
      out.forEach(function (p) { p[0].getAnimations().forEach(function (x) { x.cancel(); }); });
      flipping = false; root.classList.remove('is-flipping');
    }
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-fc-show')); }); });

  /* ---- Input ---- */
  var wheelTimer = 0;
  addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;
    e.preventDefault();
    var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (e.deltaMode === 1) d *= 32; else if (e.deltaMode === 2) d *= innerHeight;
    if (offTween) offTween.stop = true;
    offset += Math.max(-0.6, Math.min(0.6, d / 160));
    kick();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () { turnTo(Math.round(offset)); }, 140);
  }, { passive: false });

  var sx = 0, sy = 0, lx = 0, ly = 0, lt = 0, vel = 0, startOff = 0, axis = '';
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    down = true; dragged = false; axis = ''; sx = lx = e.clientX; sy = ly = e.clientY; lt = performance.now(); vel = 0; startOff = offset;
    if (offTween) offTween.stop = true;
  });
  addEventListener('pointermove', function (e) {
    if (!down) return;
    var mx = e.clientX - sx, my = e.clientY - sy;
    if (!dragged) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      dragged = true; axis = Math.abs(mx) >= Math.abs(my) ? 'x' : 'y'; root.classList.add('is-dragging');
    }
    var now = performance.now();
    vel = (axis === 'x' ? e.clientX - lx : e.clientY - ly) / Math.max(now - lt, 1); lx = e.clientX; ly = e.clientY; lt = now;
    offset = startOff - (axis === 'x' ? mx : my) / (W * (SIDE + GAP));
    kick();
  });
  function up() {
    if (!down) return;
    down = false;
    if (dragged) { root.classList.remove('is-dragging'); turnTo(Math.round(offset - vel * 160 / (W * (SIDE + GAP)))); }
  }
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);

  stage.addEventListener('click', function (e) {
    if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; return; }
    var s = e.target.closest('.fc-slide');
    if (!s) return;
    var i = slides.indexOf(s);
    if (i !== active) { e.preventDefault(); e.stopPropagation(); turnBy(wrap(i - active)); return; }
    if (s.tagName === 'A' && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault(); e.stopPropagation();
      openProject(s);
    }
  }, true);
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

  addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input,textarea,[role=tab]')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); turnBy(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); turnBy(-1); }
  });

  /* ---- Opening a case study ---- everything moves together, in two steps:
     1. Across (x): the other pictures slide off the sides, the card's names slide sideways to the
        corners' x positions, and the project's main image opens from a strip in the middle while
        the box widens to the full width of the screen.
     2. Up/down (y): the names move into the corners and the box grows to the full height.
     Then the project page takes over underneath, already in exactly the same place. */
  var opening = false, hiddenEls = [];
  function heroRect() {
    var p = document.createElement('div');
    p.className = 'am-hero-probe';
    document.body.appendChild(p);
    var r = p.getBoundingClientRect();
    p.remove();
    return r;
  }
  /* ---- Opening a case study ---- everything moves together, in two steps:
     1. Across (x): the other pictures slide off the sides, the card's names slide sideways to the
        corners' x positions, and the project's main image opens from a strip in the middle while
        the box widens to the full width of the screen.
     2. Up/down (y): the names move into the corners and the box grows to the full height.
     Then the project page takes over underneath, already in exactly the same place.
     Coming back from that project plays the very same animation in reverse. */
  function flyProject(s, back) {
    if (opening) return;
    opening = true;
    var href = s.getAttribute('href');
    var media = s.querySelector('.fc-media');
    var labels = [s.querySelector('.card-corner .title-style'), s.querySelector('.card-corner-bottom .title-style')];
    var rows = [document.querySelector('.title-row:not(.bottom) > .title-style'), document.querySelector('.title-row.bottom > .title-style')];
    var T = reduce ? 1 : 700, ALL = 2 * T, ease = AM ? AM.css : 'ease';
    var anims = [];
    // one helper for both directions: going back, each piece runs backwards and at the mirrored time
    function run(el, kf, dur, delay, opts) {
      var o = { duration: dur, delay: back ? ALL - dur - (delay || 0) : (delay || 0), easing: (opts && opts.easing) || ease, fill: 'both' };
      if (back) o.direction = 'reverse';
      var an = el.animate(kf, o); anims.push(an); return an;
    }
    function fixed(el, r, z) {
      el.setAttribute('data-fc-fly', '');
      el.style.cssText += ';position:fixed;margin:0;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;z-index:' + z + ';pointer-events:none;';
      document.body.appendChild(el);
      return el;
    }
    function hide(el) { el.style.visibility = 'hidden'; hiddenEls.push(el); }

    // the others slide apart, off the screen (step 1)
    slides.forEach(function (o) {
      if (o === s) return;
      var dir = wrap(slides.indexOf(o) - slides.indexOf(s)) < 0 ? -1 : 1;
      run(o, [{ transform: o.style.transform }, { transform: o.style.transform + ' translateX(' + (dir * innerWidth * 1.6) + 'px)' }], T, 0);
    });
    var toggle = root.querySelector('.fc-toggle');
    if (toggle) run(toggle, [{ opacity: 1 }, { opacity: 0 }], T * 0.5, 0);

    // the box: the card's picture, with the project's main image opening inside it
    var mr = media.getBoundingClientRect();
    var box = fixed(document.createElement('div'), mr, 9500);
    box.style.overflow = 'hidden';
    var card = media.cloneNode(true);
    card.style.cssText += ';position:absolute;inset:0;width:100%;height:100%;aspect-ratio:auto;visibility:visible;';
    var vc = card.querySelector('video'), vo = media.querySelector('video');
    if (vc && vo) { vc.muted = true; try { vc.currentTime = vo.currentTime; } catch (_) {} var pp = vc.play(); if (pp && pp.catch) pp.catch(function () {}); }
    box.appendChild(card);
    hide(media);
    var heroSrc = s.getAttribute('data-hero');
    if (heroSrc) {
      var img = document.createElement('div');
      img.style.cssText = 'position:absolute;inset:0;background:var(--_colours---grey--900) url("' + heroSrc + '") center / cover no-repeat;clip-path:inset(0 50% 0 50%);';
      box.appendChild(img);
      run(img, [{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)' }], T, 0);
      var pre = new Image(); pre.src = heroSrc;
    }
    var hr = heroRect();
    var grow = run(box, [
      { left: mr.left + 'px', top: mr.top + 'px', width: mr.width + 'px', height: mr.height + 'px', easing: ease, offset: 0 },
      { left: hr.left + 'px', top: mr.top + 'px', width: hr.width + 'px', height: mr.height + 'px', easing: ease, offset: 0.5 },
      { left: hr.left + 'px', top: hr.top + 'px', width: hr.width + 'px', height: hr.height + 'px', offset: 1 }
    ], ALL, 0, { easing: 'linear' });

    // the names travel between the card and the corners; they stay above the picture all the way
    var names = labels.map(function (lab, k) {
      var dest = rows[k];
      if (!lab || !dest) return null;
      var r = lab.getBoundingClientRect(), d = dest.getBoundingClientRect(), ds = getComputedStyle(dest), ls = getComputedStyle(lab);
      var scale = r.width / (lab.offsetWidth || r.width) || 1;
      var el = document.createElement('div');
      el.className = 'title-style';
      el.textContent = lab.textContent;
      fixed(el, { left: r.left, top: r.top, width: 0, height: 0 }, 9600);
      el.style.width = 'auto'; el.style.height = 'auto'; el.style.whiteSpace = 'nowrap';
      el.style.color = ds.color; el.style.transformOrigin = '0 0';
      // typographically identical to the corner title it turns into
      el.style.fontFamily = ds.fontFamily; el.style.fontWeight = ds.fontWeight; el.style.letterSpacing = ds.letterSpacing; el.style.textTransform = ds.textTransform; el.style.lineHeight = ds.lineHeight;
      hide(lab);
      var fromFs = parseFloat(ls.fontSize) * scale + 'px';
      el.style.fontSize = fromFs;
      var flip = k ? 'rotate(180deg) translate(-100%,-100%)' : 'none';
      var endLeft = k ? d.right - el.offsetWidth * parseFloat(ds.fontSize) / parseFloat(fromFs) : d.left;
      // across first (x), then up or down (y)
      run(el, [
        { left: r.left + 'px', top: r.top + 'px', fontSize: fromFs, transform: flip, easing: ease, offset: 0 },
        { left: endLeft + 'px', top: r.top + 'px', fontSize: fromFs, transform: flip, easing: ease, offset: 0.5 },
        { left: endLeft + 'px', top: d.top + 'px', fontSize: ds.fontSize, transform: flip, offset: 1 }
      ], ALL, 0, { easing: 'linear' });
      run(dest, [{ opacity: 1 }, { opacity: 0 }], T * 0.4, 0);
      return el;
    });

    if (back) {
      // finished coming back: hand the carousel its own pieces again
      grow.onfinish = function () { settle(); };
      return;
    }
    grow.onfinish = function () {
      // hand over to the page-to-page morph: box -> project's main image, names -> corner titles
      [].forEach.call(document.querySelectorAll('[style*="view-transition-name"]'), function (el) { el.style.viewTransitionName = ''; });
      [].forEach.call(document.querySelectorAll('.title-row'), function (r) { r.style.viewTransitionName = 'none'; });
      box.style.viewTransitionName = 'am-hero';
      if (names[0]) names[0].style.viewTransitionName = 'am-title-top';
      if (names[1]) names[1].style.viewTransitionName = 'am-title-bottom';
      try { sessionStorage.setItem('am-vt', '1'); sessionStorage.setItem('am-open', href); } catch (_) {}
      document.documentElement.classList.add('am-back');
      location.href = href;
    };
  }
  function openProject(s) { flyProject(s, false); }
  // put everything back as it was before a project was opened
  function settle() {
    root.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    [].forEach.call(document.querySelectorAll('.title-row > .title-style'), function (p) { p.getAnimations().forEach(function (a) { a.cancel(); }); });
    [].forEach.call(document.querySelectorAll('[data-fc-fly]'), function (el) { el.remove(); });
    hiddenEls.forEach(function (el) { el.style.visibility = ''; }); hiddenEls = [];
    [].forEach.call(document.querySelectorAll('.title-row'), function (r) { r.style.viewTransitionName = ''; });
    document.documentElement.classList.remove('am-back');
    opening = false;
  }
  // Coming back from a project that was opened here: play the opening backwards
  function comeBack(path) {
    var i = -1;
    if (set.getAttribute('data-fc-set') !== 'case') useSet('case');
    for (var k = 0; k < n; k++) if (slides[k].getAttribute('href') === path) i = k;
    if (i < 0) return false;
    offset = pos = prevPos = clickedAt = i; active = -1; measure(); layout();
    flyProject(slides[i], true);
    return true;
  }
  function leftFor() {
    try {
      var left = sessionStorage.getItem('am-left'), opened = sessionStorage.getItem('am-open');
      sessionStorage.removeItem('am-left');
      if (left && left === opened && !sessionStorage.getItem('am-menu')) return left;
      sessionStorage.removeItem('am-menu');
    } catch (_) {}
    return '';
  }
  var backing = false;
  // the page switch itself shouldn't cross-fade: the screen already looks exactly like the project
  addEventListener('pagereveal', function (e) { if (backing && e.viewTransition) { try { e.viewTransition.skipTransition(); } catch (_) {} } });
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    var wasOpen = opening;
    settle();
    var p = leftFor();
    if (wasOpen && p) { backing = true; comeBack(p); }
  });

  var rt = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); layout(); }, 100); });
  addEventListener('load', function () { measure(); layout(); setTimeout(measure, 1250); setTimeout(measure, 3050); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(measure, 80); });

  // Used by motion.js when coming back from a project: show it in the centre straight away
  window.AMCarousel = {
    indexOf: function (path) {
      if (set.getAttribute('data-fc-set') !== 'case') useSet('case');
      for (var i = 0; i < n; i++) if (slides[i].getAttribute('href') === path) return i;
      return -1;
    },
    jump: function (i) { measure(); offset = pos = prevPos = clickedAt = i; active = -1; layout(); },
    media: function (i) { return slides[i] && slides[i].querySelector('.fc-media'); },
    back: function (path) { return comeBack(path); }
  };

  useSet('case');
  measure();
  layout();
  var backTo = leftFor();
  if (backTo) { backing = true; comeBack(backTo); }
  booted = true;
})();
