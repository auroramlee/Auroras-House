/* Works carousel (the Works panel), after Framer's "Focus Carousel Pro".
   - A flat row that loops: the centre picture is large, the others smaller, all fully there until they
     slide off the screen.
   - Scrolling or swiping sideways, dragging, clicking a side picture or the left/right arrow keys move it
     (up and down changes page: js/panels.js). Your finger moves it exactly; everything else is a spring
     that keeps its speed if interrupted, settling on a picture (a click or key winds up first: the row
     pulls back, then goes). A click sounds as each one locks in.
   - Each picture carries its name above it and, upside down, below it.
   - The toggle switches between Case studies and Archive: the cards flip over, from the middle outwards.
   - Opening a case study: the names close the picture to the middle, slide across to the corner titles,
     then part to the corners as the project's main image opens to the full screen (flyProject). Coming
     back plays it in reverse, with the project page itself as the window that closes.
   - The pictures stretch sideways the way they move and tilt as if pushing against the air (the fan), and
     click back as they land (strain). */
(function () {
  var root = document.querySelector('[data-fc]');
  if (!root) return;
  var stage = root.querySelector('.fc-stage');
  var tabs = [].slice.call(root.querySelectorAll('[data-fc-show]'));
  var pill = root.querySelector('.fc-toggle-pill');
  var AM = window.AM, reduce = AM.reduce;

  var set, slides, n;
  var pos = 0, offset = 0, raf = 0, prevPos = 0, clickedAt = 0, active = -1, booted = false, W = 400;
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
  // The pill sits behind the option that's showing; pointing at the other option slides it across
  // (a preview: moving away slides it back, clicking keeps it there). The words on the pill are white.
  function placePill(on) {
    var t = on || tabs.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; })[0];
    if (!t || !pill) return;
    pill.style.width = t.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + t.offsetLeft + 'px)';
    tabs.forEach(function (x) { x.classList.toggle('on-pill', x === t); });
  }
  // (pointing only where there's a real pointer: on a phone a first tap would count as pointing, and an iPhone
  // then holds back the tap itself)
  if (AM.fine) tabs.forEach(function (x) { x.addEventListener('mouseenter', function () { placePill(x); }); });
  var toggleBar = root.querySelector('.fc-toggle');
  if (toggleBar) toggleBar.addEventListener('mouseleave', function () { placePill(); });

  function measure() {
    // (a card's width, from a probe: the centre card may be opened out to its own shape)
    var pr = root._probe || (root._probe = root.appendChild(document.createElement('i')));
    pr.style.cssText = 'position:absolute;visibility:hidden;width:var(--fc-w);height:0';
    W = pr.offsetWidth || 400;
    placePill();
  }

  // Get the centre project's page ready in the background, so opening it is instant (and its main image)
  var heroed = {};
  function ready(href) {
    if (!href) return;
    AM.ready(href, true);
    var s = slides.filter(function (x) { return x.getAttribute('href') === href; })[0];
    if (s && !heroed[href]) { heroed[href] = 1; AM.heroPic(s); }
  }

  /* ---- Sound: the shared click (site.js, window.AMClick) ---- */
  function click() { if (window.AMClick) AMClick(); }

  /* ---- Layout (sizes from the reference, in centre-picture widths) ---- */
  var SIDE = 0.52, GAP = 0.015;   // cards sit close together
  // Archive: a piece opens out to its own shape as it comes into the centre (as wide as the picture is, at
  // the card's height, up to the screen's width), pushing its neighbours aside; it's a card again as it
  // leaves. grow(s): how much wider than a card it is at full size, in card widths
  function grow(s) {
    if (set.getAttribute('data-fc-set') !== 'archive') return 0;
    var m = s._gm || (s._gm = s.querySelector('.fc-media img, .fc-media video'));
    var r = m && (m.naturalWidth ? m.naturalWidth / m.naturalHeight : m.videoWidth ? m.videoWidth / m.videoHeight : 0);
    if (!r) return 0;
    var most = (innerWidth - 24) / W;                          // (a margin's width each side)
    return Math.max(0, Math.min(r * 1.25, most) - 1);
  }
  // (once a piece's picture has loaded its shape is known: lay out again)
  [].forEach.call(root.querySelectorAll('[data-fc-set="archive"] .fc-media img, [data-fc-set="archive"] .fc-media video'), function (m) {
    m.addEventListener(m.tagName === 'IMG' ? 'load' : 'loadedmetadata', function () { if (set && set.getAttribute('data-fc-set') === 'archive') layout(); });
  });
  function layout() {
    // the two cards either side of the centre point open out by how close each is to it
    var i0 = Math.floor(pos), f = pos - i0, s0 = slides[mod(i0)], s1 = slides[mod(i0 + 1)];
    var e0 = grow(s0) * (1 - f), e1 = grow(s1) * f, A = (e0 + e1) / 2;
    slides.forEach(function (s, i) {
      var d = wrap(i - pos), a = Math.abs(d), sg = d < 0 ? -1 : 1;
      var near = Math.min(a, 1);
      var x = sg * W * (a <= 1 ? a * (0.5 + GAP + SIDE / 2) : 0.5 + GAP + SIDE / 2 + (a - 1) * (SIDE + GAP));
      var e = s === s0 ? e0 : s === s1 ? e1 : 0;
      if (A || s._ge) {
        x += W * (s === s0 ? -A * f : s === s1 ? A * (1 - f) : d < 0 ? -A * f - e0 / 2 : A * (1 - f) + e1 / 2);
        if (e || s._ge) {
          s._ge = e;
          s.style.width = e ? 'calc(var(--fc-w) * ' + (1 + e).toFixed(4) + ')' : '';
          var m = s.querySelector('.fc-media'); if (m) m.style.aspectRatio = e ? ((1 + e) / 1.25).toFixed(4) : '';
        }
      }
      var sc = 1 - (1 - SIDE) * near;
      // no fading or blurring towards the edges: a card is fully there until it has slid off the screen
      s.style.transform = 'translate(-50%,-50%) translateX(' + x.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
      var op = Math.abs(x) - W * sc / 2 < innerWidth / 2 + 40 ? 1 : 0;
      s.style.filter = 'none';
      s.style.opacity = op;
      s.style.visibility = op ? 'visible' : 'hidden';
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
      clearTimeout(readyT);
      readyT = setTimeout(function () { if (slides[active] && slides[active].tagName === 'A') ready(slides[active].getAttribute('href')); }, 400);
    }
  }

  // the pictures follow `offset` exactly (your finger, or a spring); only the mouse wheel, which comes in
  // steps, is smoothed a little
  var smooth = false;
  function tick() {
    var diff = offset - pos;
    if (!stRaf && !reduce && Math.abs(diff) >= 0.0015) { lastPos = pos; lastT = 0; stRaf = requestAnimationFrame(strain); }
    if (reduce || Math.abs(diff) < 0.0015) { pos = offset; raf = 0; layout(); return; }
    pos = smooth ? pos + diff * 0.3 : offset;
    layout();
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  // The fan: moving, each picture tilts as it cuts through the air, its leading edge towards you and its
  // trailing edge back (around its upright middle only), more the faster it goes; it eases and clicks flat
  // with the stretch.
  // Stretch, sideways only: moving, a picture's leading edge reaches out the way it's going (the trailing
  // edge stays put), more the faster it goes, up to 6%; let go, it eases off as it slows; as it's caught
  // as it turns back from just past its place (springTo), the rest clicks back
  // to its shape from just how it was moving, easing into rest (AM.land), no bounce. (Only the pictures: the
  // names stay as they are.)
  // st: how far the edge reaches, as a share of the width; + right, - left
  var ST = { max: 0.06, per: 0.011, k: 420, back: 180, fan: -200, depth: 900 };   // (fan: degrees of tilt per unit of stretch: 12deg at most; - leading edge towards you)
  var st = 0, stv = 0, stRaf = 0, lastPos = 0, lastT = 0, speed = 0, shown = '', landed = false, snap = null, hold = 0, sta = 0;
  function strain(now) {
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
    var inst = (pos - lastPos) / dt; lastPos = pos;
    speed += (inst - speed) * Math.min(1, dt * 25);            // cards a second (smoothed: the wheel comes in steps)
    var moving = !landed && Math.abs(speed) > 0.3;
    if (moving) {                                              // following the speed, firmly (no wobble)
      if (snap) { snap = null; hold = 0; }
      var raw = Math.max(-ST.max, Math.min(ST.max, -speed * ST.per));   // (pos going up: the pictures go left)
      // held at its furthest while still going the same way (as it slows it doesn't shrink back: it clicks back on landing)
      // (let go and slowing, it eases off gradually rather than dropping with the speed; dragging: just your speed)
      if (!down && Math.sign(raw) === Math.sign(hold) && Math.abs(raw) < Math.abs(hold)) hold += (raw - hold) * Math.min(1, dt * 5); else hold = raw;
      var target = hold;
      for (var n = Math.ceil(dt / 0.008), h = dt / n; n--;) { sta = ST.k * (target - st) - 2 * Math.sqrt(ST.k) * stv; stv += sta * h; st += stv * h; }
    } else if (st) {                                           // landed: click back (G2: from just how it was moving)
      if (!snap) snap = { f: AM.land(st, stv / 1000, sta / 1e6, 0, ST.back), t0: now };
      var k = (now - snap.t0) / ST.back;
      st = k >= 1 ? 0 : snap.f(now - snap.t0); stv = 0;
      if (!st) { snap = null; speed = 0; hold = 0; }
    }
    // drawn as one transform about the picture's centre: shifted by half the stretch (so the trailing edge
    // stays put), tilted (the fan), stretched
    var a = Math.abs(st), val = '';
    if (a > 0.0004) {
      var w = (slides[0] && slides[0]._m && slides[0]._m.offsetWidth) || W;
      val = 'perspective(' + ST.depth + 'px) translateX(' + (st * w / 2).toFixed(2) + 'px) rotateY(' + (st * ST.fan).toFixed(2) + 'deg) scaleX(' + (1 + a).toFixed(4) + ')';
    }
    if (val !== shown) {
      shown = val;
      slides.forEach(function (sl) { var m = sl._m || (sl._m = sl.querySelector('.fc-media')); if (m) m.style.transform = val; });
    }
    stRaf = st || moving ? requestAnimationFrame(strain) : 0;
  }
  // Every movement that isn't your finger is a spring: it starts at once, and if it's interrupted (another
  // click, a key, a swipe) the next movement carries on from the speed it had, rather than starting again.
  // the cards' speed while a spring moves them (cards per second), and where to; OVER: how far past its
  // place a picture carries (in pictures: base, more per card a second of speed, at most max), the speed
  // under which it turns back (cards a second), and how long the click back takes (ms)
  var sv = 0, goal = 0, OVER = { base: 0.06, perSpeed: 0.02, max: 0.16, turn: 0.7, back: 180 };
  function springTo(target, v, K) {
    if (offTween) offTween.stop = true;
    smooth = false; landed = false;
    if (reduce) { offset = target; kick(); return; }
    // It carries on a little past its place the way it was going (more the faster it went), then at its
    // furthest turns and clicks back into place, gathering speed and stopping dead (one rebound, no second);
    // its stretch clicks back with it, and on phones you feel a tap as it stops.
    var dir = Math.sign(target - offset) || Math.sign(v);
    var over = Math.abs(target - offset) < 0.02 && Math.abs(v) < 0.3 ? 0 : dir * Math.min(OVER.max, OVER.base + OVER.perSpeed * Math.abs(v));
    var aim = target + over, C = 2 * Math.sqrt(K), last = 0, me = offTween = { stop: false };
    sv = v; goal = target;
    (function frame(now) {
      if (me.stop) return;
      var dt = last ? Math.min(0.033, (now - last) / 1000) : 0.016; last = now;
      if (!me.back) {
        for (var n = 3, h = dt / n; n--;) { sv += (K * (aim - offset) - C * sv) * h; offset += sv * h; }
        var past = over && (offset - target) * dir > 0;
        if (past && (sv * dir < OVER.turn || (aim - offset) * dir < 0.008)) {   // at its furthest: back, joining in G2
          me.back = { f: AM.land(offset, sv / 1000, (K * (aim - offset) - C * sv) / 1e6, target, OVER.back), t0: now }; landed = true;
        }
        else if (!over && Math.abs(target - offset) < 0.0015 && Math.abs(sv) < 0.02) { offset = target; sv = 0; kick(); if (offTween === me) offTween = null; return; }
      }
      if (me.back) {
        var k = Math.min(1, (now - me.back.t0) / OVER.back);
        offset = me.back.f(now - me.back.t0); sv = 0;
        if (k >= 1) { offset = target; kick(); if (offTween === me) offTween = null; if (window.AMTap) AMTap(); return; }
      }
      kick(); requestAnimationFrame(frame);
    })(performance.now());
  }
  function turnTo(t) { springTo(t, offTween && !offTween.stop ? sv : 0, 150); }
  // A click on a side picture or an arrow key: if the pictures are still, first a little wind-up the other
  // way (anticipation: the row nudges back a few pixels), then off they go
  var DIP = 22, windT = 0;
  function turnBy(k) {
    var moving = offTween && !offTween.stop, t = (moving ? goal : Math.round(offset)) + k;
    if (windT) { windT.extra = (windT.extra || 0) + k; return; }   // (another click during the wind-up: further)
    if (moving || reduce || !k) { turnTo(t); return; }
    var dir = k > 0 ? 1 : -1, t0 = performance.now(), me = windT = {};   // (pictures going left: a nudge right)
    (function f(now) {
      if (windT !== me) return;
      var ms = now - t0, off = AM.give(ms, dir * DIP);         // the pull, then the click back as they go
      if (ms >= AM.PULL && !me.go) { me.go = true; turnTo(t + (me.extra || 0)); }
      stage.style.translate = off ? off.toFixed(2) + 'px 0' : '';
      if (ms < AM.GIVE) requestAnimationFrame(f); else windT = 0;
    })(t0);
  }
  // Letting go of a swipe: the cards carry on at the speed of your finger and slow down to the card they
  // would naturally stop on (a quick flick goes further and faster; a slow drag just settles).
  function fling(v) { springTo(Math.round(offset + v * 0.3), v, 115); }   // v: cards per second

  /* ---- Case studies / Archive ---- */
  // keyframes for a quarter turn; wind: first tip back a little the other way (anticipation)
  function quarter(tf, from, to, wind) {
    var k = [{ transform: tf + ' perspective(2400px) rotateY(' + from + 'deg)' }];
    if (wind) k.push({ offset: 0.15, transform: tf + ' perspective(2400px) rotateY(' + (from - (to - from) * 0.12) + 'deg)' });
    k.push({ transform: tf + ' perspective(2400px) rotateY(' + to + 'deg)' });
    return k;
  }
  // The cards' posters sit behind their videos; once a video is playing, take the poster away so it
  // can't show as a dark hairline round the edge (e.g. Jellyfied's poster is navy, its video white)
  [].forEach.call(root.querySelectorAll('.fc-media video'), function (v) {
    v.addEventListener('playing', function () { v.parentNode.style.backgroundImage = 'none'; }, { once: true });
  });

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

  // Switching between Case studies and Archive: the cards flip over, from the middle outwards, the other
  // set's cards on their backs; speeding into the turn and out of it, so no time is spent edge-on.
  var flipping = false;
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
  // the centre card flips first, then the pair either side of it, then the next pair... each a beat apart
  var STEP = 80;
  function flipTo(name) {
    var F = reduce || !AM ? 1 : 260;
    var IN = AM.cssIn, OUT = AM.cssOut;
    function seen() { return slides.filter(function (s) { return s.style.visibility !== 'hidden'; }); }
    function dist(s) { return Math.min(4, Math.abs(wrap(slides.indexOf(s) - pos))); }
    root.classList.add('is-flipping');
    // the cards on screen now, and where each one sits (0 = centre, 1 = next to it, ...)
    var oldSet = set, out = seen().map(function (s) { return [s, dist(s)]; });
    // lay out the other set straight away, but keep the current one showing on top of it
    useSet(name);
    offset = pos = prevPos = clickedAt = 0; active = -1;
    measure(); layout();
    oldSet.hidden = false;
    var inn = seen().map(function (s) { return [s, dist(s)]; });
    var left = inn.length;
    // each place flips on its own: the old card turns away, and the instant it is edge-on the new
    // card in the same place turns in, from the middle outwards
    out.forEach(function (p) {
      var s = p[0], d = reduce ? 0 : p[1] * STEP;
      // once it's edge-on its job is done
      s.animate(quarter(s.style.transform, 0, 90, true), { duration: F * 1.2, delay: d, easing: IN, fill: 'forwards' })
        .onfinish = function () { s.classList.add('fc-wait'); };
    });
    inn.forEach(function (p) {
      var s = p[0], d = (reduce ? 0 : p[1] * STEP) + F;
      // waiting edge-on for its turn, a card stays out of sight
      s.classList.add('fc-wait'); setTimeout(function () { s.classList.remove('fc-wait'); }, d);
      var an = s.animate(quarter(s.style.transform, -90, 0), { duration: F * 1.2, delay: d, easing: OUT, fill: 'backwards' });
      an.onfinish = function () { if (--left === 0) finish(); };
    });
    if (!inn.length) setTimeout(finish, F * 2);
    function finish() {
      oldSet.hidden = true;
      out.forEach(function (p) { p[0].classList.remove('fc-wait'); p[0].getAnimations().forEach(function (x) { x.cancel(); }); });
      flipping = false; root.classList.remove('is-flipping');
    }
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-fc-show')); }); });

  /* ---- Input ---- */
  var wheelTimer = 0, wheelLast = 0, wheelSteps = false;
  // (Works is a panel of one page with About and Contact: the carousel only listens while it's showing)
  var H = document.documentElement;
  function showing() { return !H.classList.contains('page-panels') || (H.dataset.panel === 'works' && !H.classList.contains('am-panels-moving')); }
  addEventListener('wheel', function (e) {
    if (e.ctrlKey || !showing()) return;
    e.preventDefault();
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;     // up and down changes page (js/panels.js)
    var d = e.deltaX;
    if (e.deltaMode === 1) d *= 32; else if (e.deltaMode === 2) d *= innerHeight;
    // (a mouse wheel's notches: each one the next picture, travelling there as a click on it does)
    var now = performance.now(), fresh = now - wheelLast > 160;
    wheelLast = now;
    if (fresh) wheelSteps = e.deltaMode !== 0 || (Math.abs(d) >= 50 && d === Math.round(d));
    if (wheelSteps) { turnBy(d > 0 ? 1 : -1); return; }
    if (offTween) offTween.stop = true;
    smooth = true; landed = false;
    offset += Math.max(-0.6, Math.min(0.6, d / 160));
    kick();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () { turnTo(Math.round(offset)); }, 140);
  }, { passive: false });

  var sx = 0, sy = 0, lx = 0, ly = 0, lt = 0, vel = 0, startOff = 0, axis = '';
  // a drag can start anywhere on the page (the white around and under the cards too), except on the
  // toggle, the menus and other links outside the cards
  document.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || !showing()) return;
    if (!stage.contains(e.target) && e.target.closest && e.target.closest('a, button, .title-row, .fc-toggle, .top-bar')) return;
    down = true; dragged = false; axis = ''; sx = lx = e.clientX; sy = ly = e.clientY; lt = performance.now(); vel = 0; startOff = offset;
    if (offTween) offTween.stop = true;             // (caught while moving: it stops under your finger)
    smooth = false; landed = false;
  });
  addEventListener('pointermove', function (e) {
    if (!down) return;
    var mx = e.clientX - sx, my = e.clientY - sy;
    if (!dragged) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      if (Math.abs(my) > Math.abs(mx)) { down = false; return; }   // up and down changes page (js/panels.js)
      dragged = true; axis = 'x'; root.classList.add('is-dragging'); unturn(root.querySelector('.fc-slide.is-turned'));
    }
    var now = performance.now();
    vel = (axis === 'x' ? e.clientX - lx : e.clientY - ly) / Math.max(now - lt, 1); lx = e.clientX; ly = e.clientY; lt = now;
    offset = startOff - (axis === 'x' ? mx : my) / (W * (SIDE + GAP));
    kick();
  });
  function up() {
    if (!down) return;
    down = false;
    if (dragged) { root.classList.remove('is-dragging'); fling(-vel * 1000 / (W * (SIDE + GAP))); }
    else if (Math.abs(offset - Math.round(offset)) > 0.001) turnTo(Math.round(offset));   // caught and let go: settle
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
    if (!showing()) return;
    if (e.target.closest && e.target.closest('input,textarea,[role=tab]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); turnBy(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); turnBy(-1); }
  });

  /* ---- Opening a case study ---- three moves, one after the other:
     1. Closing: the card's two names (above and, upside down, below the picture) come straight in to the
        middle, the picture's mask closing with them, until they meet. Nothing moves sideways.
     2. Across: once they've met, the names slide sideways (and grow) to line up with the corner titles.
     3. Opening: they part, up and down, to the top-left and bottom-right corners, and the project's main
        image opens between them to the full screen. As each name reaches the corner title (and its menu),
        it pushes it off the screen.
     Then the project page takes over underneath, already in exactly the same place.
     Coming back from that project plays the very same animation in reverse. */
  var opening = false, hiddenEls = [], pushed = [], flight = null;
  function heroRect() {
    var p = document.createElement('div');
    p.className = 'am-hero-probe';
    document.body.appendChild(p);
    var r = p.getBoundingClientRect();
    p.remove();
    return r;
  }
  // Pointing at a project's card turns it over to the face of its intro card (CSS: .is-turned), after a
  // moment, so passing over cards doesn't set them all turning; not while dragging
  function unturn(s, now) {
    var c = s && s.querySelector('.fc-card');
    if (!c || !s.classList.contains('is-turned')) return;
    if (now) { c.style.transition = 'none'; s.classList.remove('is-turned'); void c.offsetWidth; c.style.transition = ''; }
    else s.classList.remove('is-turned');
  }
  if (AM.fine) [].forEach.call(root.querySelectorAll('.fc-slide'), function (s) {
    if (!s.querySelector('.fc-card')) return;
    var t = 0;
    s.addEventListener('mouseenter', function () {
      clearTimeout(t);
      t = setTimeout(function () { if (!root.classList.contains('is-dragging') && !opening) s.classList.add('is-turned'); }, 140);
    });
    s.addEventListener('mouseleave', function () { clearTimeout(t); unturn(s); });
  });

  function flyProject(s, back) {
    if (opening) return;
    opening = true;
    unturn(s, true);                                           // (the picture flies, so it's face up at once)
    var href = s.getAttribute('href');
    var media = s.querySelector('.fc-media');
    var labels = [s.querySelector('.card-corner .title-style'), s.querySelector('.card-corner-bottom .title-style')];
    var rowEls = [document.querySelector('.title-row:not(.bottom)'), document.querySelector('.title-row.bottom')];
    var rows = rowEls.map(function (r) { return r && r.querySelector(':scope > .title-style'); });
    // three stages, each starting as the one before it is 70% through (AM.OVERLAP), so it never waits on a
    // tail; quicker once you've opened a project this visit (AM.pace)
    var pc = AM.pace('project'), P1 = reduce ? 1 : 420 * pc, P2 = reduce ? 1 : 520 * pc, P3 = reduce ? 1 : 820 * pc;
    var S2 = P1 * AM.OVERLAP, S3 = S2 + P2 * AM.OVERLAP, ALL = S3 + P3, ease = AM.css;
    // the others sliding away and the toggle fading (during the closing), as animations that can run backwards
    function run(el, kf, dur, delay) {
      var o = { duration: dur, delay: back ? ALL - dur - (delay || 0) : (delay || 0), easing: ease, fill: 'both' };
      if (back) o.direction = 'reverse';
      return el.animate(kf, o);
    }
    function fixed(el, r, z) {
      el.setAttribute('data-fc-fly', '');
      el.style.cssText += ';position:fixed;margin:0;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;z-index:' + z + ';pointer-events:none;';
      document.body.appendChild(el);
      return el;
    }
    function hide(el) { el.style.visibility = 'hidden'; hiddenEls.push(el); }
    function lerp(a, b, t) { return a + (b - a) * t; }

    slides.forEach(function (o) {
      if (o === s) return;
      var dir = wrap(slides.indexOf(o) - slides.indexOf(s)) < 0 ? -1 : 1;
      run(o, [{ transform: o.style.transform }, { transform: o.style.transform + ' translateX(' + (dir * innerWidth * 1.6) + 'px)' }], P1, 0);
    });
    var toggle = root.querySelector('.fc-toggle');
    if (toggle) run(toggle, [{ opacity: 1 }, { opacity: 0 }], P1 * 0.6, 0);

    // the card's picture, closing
    var mr = media.getBoundingClientRect();
    var card = fixed(media.cloneNode(true), mr, 9500);
    card.style.aspectRatio = 'auto'; card.style.visibility = 'visible'; card.style.transform = '';
    var vc = card.querySelector('video'), vo = media.querySelector('video');
    if (vc && vo) { vc.muted = true; try { vc.currentTime = vo.currentTime; } catch (_) {} var pp = vc.play(); if (pp && pp.catch) pp.catch(function () {}); }
    hide(media);
    // the project's main image, full screen, opening (it becomes the project page's)
    var hr = heroRect(), pic = AM.heroPic(s);
    var box = fixed(document.createElement('div'), hr, 9500);
    box.style.background = 'var(--_colours---grey--900)';
    if (pic) { pic.className = 'am-fill'; box.appendChild(pic); }
    var cy = mr.top + mr.height / 2;                            // where the names meet

    // the names: typographically identical to the corner titles they turn into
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
      el.style.fontFamily = ds.fontFamily; el.style.fontWeight = ds.fontWeight; el.style.letterSpacing = ds.letterSpacing; el.style.textTransform = ds.textTransform; el.style.lineHeight = ds.lineHeight;
      if (k) el.style.transform = 'rotate(180deg) translate(-100%,-100%)';
      hide(lab);
      el.style.fontSize = ds.fontSize; var h1 = el.offsetHeight;    // (its height at the corner size)
      return { el: el, r: r, d: d, fs0: parseFloat(ls.fontSize) * scale, fs1: parseFloat(ds.fontSize), h1: h1 };
    });
    // the corner titles and their menus, to be pushed off as the names reach them
    // (measured round everything showing in it: the open menu reaches outside the row's own box)
    var rowR = rowEls.map(function (r) {
      if (!r) return null;
      var b = r.getBoundingClientRect(), o = { top: b.top, bottom: b.bottom };
      [].forEach.call(r.querySelectorAll('*'), function (c) { var q = c.getBoundingClientRect(); if (q.height && q.bottom > 0 && q.top < innerHeight) { o.top = Math.min(o.top, q.top); o.bottom = Math.max(o.bottom, q.bottom); } });
      return o;
    });
    rowEls.forEach(function (r) { if (r) { pushed.push(r); r.style.setProperty('z-index', '9550', 'important'); } });   // (above the image, below the names, while they're pushed)
    var gap = names[0] ? mr.top - names[0].r.bottom : 6;

    // everything at time t (0..1 of the whole thing)
    function draw(t) {
      var ms = t * ALL;
      // Each stage is one AM.travel, the site's shape (played backwards coming back, so in and out match):
      // 1. closing: the names pull apart a touch first (wind-up), then meet
      // 2. across: they carry on a little past their corners, then click back
      // 3. out to the corners: a dip back towards the middle, then off, pushing the corner titles ahead,
      //    a little past the corner and a click back into it
      var T = AM.travel, e1 = T(ms, P1, 0.14, 0), e2s = T(ms - S2, P2, 0, 0), e2 = T(ms - S2, P2, 0, OX), e3 = T(ms - S3, P3, 0.05, OY);
      // 1. the mask closes to the middle
      var mt = lerp(mr.top, cy, e1), mb = lerp(mr.bottom, cy, e1);
      card.style.clipPath = 'inset(' + (mt - mr.top) + 'px 0 ' + (mr.bottom - mb) + 'px 0)';
      card.style.visibility = e1 >= 1 ? 'hidden' : 'visible';
      var edges = [cy, cy];                                      // 3. where the main image's opening is: just behind each name
      names.forEach(function (n, k) {
        if (!n) return;
        var el = n.el, g = gap * (1 - e1);
        el.style.fontSize = lerp(n.fs0, n.fs1, e2s) + 'px';
        var w = el.offsetWidth, h = el.offsetHeight;
        // 2. across: the top name's left edge to the corner title's; the bottom name's right edge to its corner's
        var c2 = Math.min(1, e2), c3 = Math.min(1, e3);
        var left = k ? lerp(n.r.right, n.d.right, c2) - w + past(e2, OX, n.d.right - n.r.right, innerWidth - n.d.right)
                     : lerp(n.r.left, n.d.left, c2) - past(e2, OX, n.r.left - n.d.left, n.d.left);
        var top;
        if (ms <= S3) top = k ? mb + g : mt - g - h;               // riding the mask's edges, then side by side at the middle
        else top = k ? lerp(cy, n.d.top, c3) + past(e3, OY, n.d.top - cy, innerHeight - n.d.top - h)
                     : lerp(cy - h, n.d.top, c3) - past(e3, OY, cy - h - n.d.top, n.d.top);
        el.style.left = left + 'px'; el.style.top = top + 'px';
        // the opening follows the name's inner edge, and right at the end runs on out to the screen's edge
        if (e3 > 0) { var tail = Math.pow(Math.min(1, e3), 8); edges[k] = k ? lerp(top, hr.bottom, tail) : lerp(top + h, hr.top, tail); }
        // the corner title (and its menu) is pushed ahead of the name, and on off the screen
        var row = rowEls[k], rr = rowR[k];
        if (row && rr) {
          var y = 0;
          if (!k) { var reach = rr.bottom - top; if (reach > 0) y = -reach * (rr.bottom + 12) / Math.max(1, rr.bottom - n.d.top); }
          else { var reach2 = (top + h) - rr.top; if (reach2 > 0) y = reach2 * (innerHeight - rr.top + 12) / Math.max(1, n.d.bottom - rr.top); }
          row.style.translate = y ? '0 ' + y.toFixed(2) + 'px' : '';
        }
      });
      if (!names[0]) edges[0] = lerp(cy, hr.top, e3);
      if (!names[1]) edges[1] = lerp(cy, hr.bottom, e3);
      box.style.clipPath = 'inset(' + Math.max(0, edges[0] - hr.top) + 'px 0 ' + Math.max(0, hr.bottom - edges[1]) + 'px 0)';
      box.style.visibility = e3 > 0 ? 'visible' : 'hidden';
    }
    // how far a name carries on past its place (e over 1): the overshoot's own shape, but never further than
    // the room it has before the screen's edge (room, less a few pixels), so it never goes off the screen
    var OX = 0.06, OY = 0.05;
    var past = AM.past;
    // where the opening's top and bottom edges are at time t, as a window onto the whole screen
    // (coming back, the project page itself closes like this: see 'pagereveal' below)
    function edgesAt(t) {
      var e3 = AM.travel(t * ALL - S3, P3, 0.05, OY), tail = Math.pow(Math.max(0, Math.min(1, e3)), 8), out = [cy, cy];
      if (e3 <= 0) return out;
      names.forEach(function (n, k) {
        if (!n) { out[k] = k ? lerp(cy, innerHeight, e3) : lerp(cy, 0, e3); return; }
        var c3 = Math.min(1, e3);
        var top = k ? lerp(cy, n.d.top, c3) + past(e3, OY, n.d.top - cy, innerHeight - n.d.top - n.h1)
                    : lerp(cy - n.h1, n.d.top, c3) - past(e3, OY, cy - n.h1 - n.d.top, n.d.top);
        out[k] = k ? lerp(top, innerHeight, tail) : lerp(top + n.h1, 0, tail);
      });
      return out;
    }
    draw(back ? 1 : 0);

    var t0 = performance.now();
    flight = { back: back, t0: t0, ALL: ALL, box: box, edgesAt: edgesAt };
    (function frame(now) {
      if (!opening) return;
      var k = Math.min(1, (now - t0) / ALL);
      draw(back ? 1 - k : k);
      if (k < 1) { requestAnimationFrame(frame); return; }
      if (back) { settle(); return; }                          // back on Works: hand the carousel its own pieces again
      // hand over to the page-to-page morph: image -> project's main image, names -> corner titles
      [].forEach.call(document.querySelectorAll('[style*="view-transition-name"]'), function (el) { el.style.viewTransitionName = ''; });
      [].forEach.call(document.querySelectorAll('.title-row'), function (r) { r.style.viewTransitionName = 'none'; });
      box.style.viewTransitionName = 'am-hero';
      if (names[0]) names[0].el.style.viewTransitionName = 'am-title-top';
      if (names[1]) names[1].el.style.viewTransitionName = 'am-title-bottom';
      try { sessionStorage.setItem('am-vt', '1'); sessionStorage.setItem('am-open', href); } catch (_) {}
      document.documentElement.classList.add('am-back');
      location.href = href;
    })(t0);
  }
  function openProject(s) { flyProject(s, false); }
  // put everything back as it was before a project was opened
  function settle() {
    root.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    [].forEach.call(document.querySelectorAll('.title-row > .title-style'), function (p) { p.getAnimations().forEach(function (a) { a.cancel(); }); });
    [].forEach.call(document.querySelectorAll('[data-fc-fly]'), function (el) { el.remove(); });
    hiddenEls.forEach(function (el) { el.style.visibility = ''; }); hiddenEls = [];
    [].forEach.call(document.querySelectorAll('.title-row'), function (r) { r.style.viewTransitionName = ''; });
    pushed.forEach(function (r) { r.style.translate = ''; r.style.removeProperty('z-index'); }); pushed = [];
    document.documentElement.classList.remove('am-back');
    opening = false; flight = null;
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
  // Coming back: the project page, just as you left it (scrolled to wherever you were), is the window
  // that closes, in place of the main image. The browser hands over a picture of it as the page changes
  // (a view transition): that picture is cut to the opening's edges as they close. Without view
  // transitions the main image does it instead.
  addEventListener('pagereveal', function (e) { if (backing && e.viewTransition) AM.closeOver(e.viewTransition, flight && flight.back ? flight : null); });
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

  useSet('case');
  measure();
  layout();
  var backTo = leftFor();
  if (backTo) { backing = true; comeBack(backTo); }
  booted = true;
})();
