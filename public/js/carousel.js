/* Works carousel (home page; the page itself never scrolls), after Framer's "Focus Carousel Pro".
   - A flat row: the centre picture is large and in colour; the others are smaller, grey, and
     blur and fade the further out they are. It loops endlessly.
   - Mouse wheel / trackpad, swiping, dragging, clicking a side picture or the arrow keys move it;
     it always settles on a picture, easing with the site curve. A click sounds as each one passes.
   - The toggle switches between Case studies and Archive.
   - Opening a case study grows its picture into the centre of the screen and flies the name to the
     corners, then the project page morphs in. */
(function () {
  var root = document.querySelector('[data-fc]');
  if (!root) return;
  var stage = root.querySelector('.fc-stage');
  var titleEl = root.querySelector('[data-fc-title]');
  var subEl = root.querySelector('[data-fc-sub]');
  var tabs = [].slice.call(root.querySelectorAll('[data-fc-show]'));
  var pill = root.querySelector('.fc-toggle-pill');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var AM = window.AM;

  var set, slides, n;
  var pos = 0, offset = 0, raf = 0, active = -1, lastShown = 0, booted = false, W = 400;
  var down = false, dragged = false, offTween = null;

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

  function measure() {
    W = slides[0].offsetWidth || 400;
    stage.style.height = Math.ceil(slides[0].offsetHeight) + 'px';
    placePill();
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
  function wake() { makeCtx(); if (ctx && ctx.state !== 'running') { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); } }
  ['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart', 'touchend'].forEach(function (ev) { addEventListener(ev, wake, { passive: true, capture: true }); });
  makeCtx(); wake();
  function click() {
    if (!ctx || ctx.state !== 'running') return;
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
  var SIDE = 0.52, GAP = 0.055;
  function layout() {
    slides.forEach(function (s, i) {
      var d = wrap(i - pos), a = Math.abs(d), sg = d < 0 ? -1 : 1;
      var near = Math.min(a, 1);
      var x = sg * W * (a <= 1 ? a * (0.5 + GAP + SIDE / 2) : 0.5 + GAP + SIDE / 2 + (a - 1) * (SIDE + GAP));
      var sc = 1 - (1 - SIDE) * near;
      var op = a <= 1 ? 1 : Math.max(0, 1 - 0.13 * (a - 1)) * (a > 4 ? Math.max(0, 1 - (a - 4) / 1.5) : 1);
      var blur = Math.max(0, a - 1) * 2.5;
      s.style.transform = 'translate(-50%,-50%) translateX(' + x.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
      s.style.filter = a < 0.01 ? 'none' : 'grayscale(' + near.toFixed(2) + ') brightness(' + (1 - 0.08 * near).toFixed(3) + ')' + (blur ? ' blur(' + blur.toFixed(1) + 'px)' : '');
      s.style.opacity = op.toFixed(3);
      s.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      s.style.zIndex = String(100 - Math.round(a * 10));
      s.setAttribute('aria-hidden', a < 0.5 ? 'false' : 'true');
      s.tabIndex = a < 0.5 ? 0 : -1;
      var v = s.querySelector('video');
      if (v) {
        if (a < 0.6) {
          if (v.preload !== 'auto') v.preload = 'auto';
          if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) v.pause();
      }
    });
    var cur = mod(Math.round(pos));
    if (cur !== active) {
      active = cur;
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === cur); });
      var dir = wrap(cur - lastShown) >= 0 ? 1 : -1; lastShown = cur;
      var t = slides[cur].getAttribute('data-title'), sub = slides[cur].getAttribute('data-sub');
      if (AM && booted) { AM.morphText(titleEl, t, dir); AM.morphText(subEl, sub, dir); }
      else { titleEl.textContent = t; subEl.textContent = sub; }
      if (booted) click();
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
  function show(name) {
    if (set && set.getAttribute('data-fc-set') === name) return;
    var go = function () {
      useSet(name);
      offset = pos = 0; active = -1; lastShown = 0;
      measure(); layout();
      if (AM && !reduce) stage.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: AM.css });
    };
    if (AM && !reduce) {
      var out = stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: AM.css, fill: 'forwards' });
      out.onfinish = function () { go(); out.cancel(); };
    } else go();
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

  /* ---- Opening a case study ---- */
  var opening = false, hiddenEls = [];
  function openProject(s) {
    if (opening) return;
    opening = true;
    var href = s.getAttribute('href');
    var media = s.querySelector('.fc-media');
    var rows = [document.querySelector('.title-row:not(.bottom) > .title-style'), document.querySelector('.title-row.bottom > .title-style')];
    var dur = reduce ? 1 : 750, ease = AM ? AM.css : 'ease';
    function fixed(el, r) {
      el.setAttribute('data-fc-fly', '');
      el.style.cssText += ';position:fixed;margin:0;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;z-index:9500;pointer-events:none;';
      document.body.appendChild(el);
      return el;
    }
    // 1. the picture grows into the centre of the screen
    var mr = media.getBoundingClientRect();
    var pic = fixed(media.cloneNode(true), mr);
    var vc = pic.querySelector('video'), vo = media.querySelector('video');
    if (vc && vo) { vc.muted = true; try { vc.currentTime = vo.currentTime; } catch (_) {} var pp = vc.play(); if (pp && pp.catch) pp.catch(function () {}); }
    var H = Math.min(innerHeight * 0.72, innerWidth * 0.9 * mr.height / mr.width), Wd = H * mr.width / mr.height;
    media.style.visibility = 'hidden'; hiddenEls.push(media);
    // 2. the name flies from the caption to both corners (the bottom one upside down)
    var names = [];
    rows.forEach(function (dest, k) {
      if (!dest) return;
      var r = titleEl.getBoundingClientRect(), d = dest.getBoundingClientRect(), cs = getComputedStyle(titleEl), ds = getComputedStyle(dest);
      var el = document.createElement('div');
      el.className = 'title-style';
      el.textContent = s.getAttribute('data-title');
      fixed(el, r);
      el.style.width = 'auto'; el.style.height = 'auto'; el.style.whiteSpace = 'nowrap'; el.style.color = ds.color;
      if (k === 1) el.style.transform = 'rotate(180deg)';
      el.animate([
        { left: r.left + 'px', top: r.top + 'px', fontSize: cs.fontSize, opacity: k ? 0 : 1 },
        { left: d.left + 'px', top: d.top + 'px', fontSize: ds.fontSize, opacity: 1 }
      ], { duration: dur, easing: ease, fill: 'forwards' });
      dest.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * 0.5, easing: ease, fill: 'forwards' });
      names.push(el);
    });
    // 3. everything else steps back
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * 0.8, easing: ease, fill: 'forwards' });
    pic.animate([
      { left: mr.left + 'px', top: mr.top + 'px', width: mr.width + 'px', height: mr.height + 'px' },
      { left: (innerWidth - Wd) / 2 + 'px', top: (innerHeight - H) / 2 + 'px', width: Wd + 'px', height: H + 'px' }
    ], { duration: dur, easing: ease, fill: 'forwards' }).onfinish = function () {
      // hand over to the page-to-page morph: picture -> project's main image, names -> corner titles
      [].forEach.call(document.querySelectorAll('[style*="view-transition-name"]'), function (el) { el.style.viewTransitionName = ''; });
      [].forEach.call(document.querySelectorAll('.title-row'), function (r) { r.style.viewTransitionName = 'none'; });
      pic.style.viewTransitionName = 'am-hero';
      if (names[0]) names[0].style.viewTransitionName = 'am-title-top';
      if (names[1]) names[1].style.viewTransitionName = 'am-title-bottom';
      try { sessionStorage.setItem('am-vt', '1'); } catch (_) {}
      location.href = href;
    };
  }
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    opening = false;
    root.getAnimations().forEach(function (a) { a.cancel(); });
    [].forEach.call(document.querySelectorAll('.title-row > .title-style'), function (p) { p.getAnimations().forEach(function (a) { a.cancel(); }); });
    [].forEach.call(document.querySelectorAll('[data-fc-fly]'), function (el) { el.remove(); });
    hiddenEls.forEach(function (el) { el.style.visibility = ''; }); hiddenEls = [];
  });

  var rt = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); layout(); }, 100); });
  addEventListener('load', function () { measure(); layout(); });

  // Used by motion.js when coming back from a project: show it in the centre straight away
  window.AMCarousel = {
    indexOf: function (path) {
      if (set.getAttribute('data-fc-set') !== 'case') useSet('case');
      for (var i = 0; i < n; i++) if (slides[i].getAttribute('href') === path) return i;
      return -1;
    },
    jump: function (i) { measure(); offset = pos = i; active = -1; layout(); },
    media: function (i) { return slides[i] && slides[i].querySelector('.fc-media'); }
  };

  useSet('case');
  measure();
  layout();
  booted = true;
})();
