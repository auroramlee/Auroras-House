/* Works carousel (the Works page is one screen; the page itself never scrolls).
   - Loops: the cards form an endless ring with projects either side of the centre.
   - Mouse wheel / trackpad, swiping (any direction), dragging, clicking a side card or the arrow
     keys turn the ring; it always settles on a card, easing with the site curve.
   - Cards flip open as they reach the centre (side-on -> 70 -> 35 -> 0deg), like the reference.
   - A soft click plays as each card passes the centre (from the first tap/click/key, as browsers require).
   - Only cards near the centre play their video. */
(function () {
  var root = document.querySelector('[data-dbc]');
  if (!root) return;
  var stage = root.querySelector('.dbc-stage');
  var slides = [].slice.call(stage.children);
  var n = slides.length;
  var titleEl = root.querySelector('[data-dbc-title]');
  var numEl = root.querySelector('[data-dbc-num]');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var AM = window.AM;

  var pos = 0, offset = 0, raf = 0, active = -1, lastShown = 0, booted = false, w = 300;
  var down = false, dragged = false, offTween = null;

  function pad(x) { return (x < 10 ? '0' : '') + x; }
  function mod(i) { return ((i % n) + n) % n; }
  function wrap(d) { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; }

  function measure() {
    w = slides[0].offsetWidth || 300;
    var h = 0;
    slides.forEach(function (s) { h = Math.max(h, s.offsetHeight); });
    stage.style.height = Math.ceil(h + 40) + 'px';
  }

  /* ---- Sound: a short, soft mechanical click made in the browser (no audio file).
     Always on; browsers only allow sound after the first click/tap/key on the page. ---- */
  var ctx = null, noise = null, lastClick = 0;
  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    var len = Math.floor(ctx.sampleRate * 0.03);
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    var ch = noise.getChannelData(0);
    for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { addEventListener(ev, unlock, { passive: true }); });
  function click() {
    if (!ctx) return;
    var now = performance.now();
    if (now - lastClick < 45) return;
    lastClick = now;
    if (ctx.state === 'suspended') ctx.resume();
    var t = ctx.currentTime, vol = 0.16;
    var src = ctx.createBufferSource(); src.buffer = noise;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200 + Math.random() * 500; bp.Q.value = 1.6;
    var g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t);
    var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.02);
    var g2 = ctx.createGain(); g2.gain.setValueAtTime(vol * 0.35, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    o.connect(g2); g2.connect(ctx.destination); o.start(t); o.stop(t + 0.03);
  }

  /* ---- Every card shows its still straight away (the video's poster frame), so a card is never
     blank while its video loads or when it's paused off to the side ---- */
  slides.forEach(function (s) {
    var box = s.querySelector('.image-41'), bv = s.querySelector('[data-poster-url]');
    if (box && bv) {
      box.style.backgroundImage = 'url("' + bv.getAttribute('data-poster-url') + '")';
      box.style.backgroundSize = 'cover';
      box.style.backgroundPosition = '50% 50%';
    }
    [].forEach.call(s.querySelectorAll('img[loading="lazy"]'), function (im) { im.loading = 'eager'; });
  });

  /* ---- Layout: slot positions from the reference, in side-card widths ---- */
  var XS = [0, 1.383, 2.347, 3.31], RS = [0, 35, 70, 86]; // past slot 3: +1.1 per card
  function lerp(arr, a, tailStep) {
    if (a >= arr.length - 1) return arr[arr.length - 1] + (a - (arr.length - 1)) * tailStep;
    var i = Math.floor(a), f = a - i;
    return arr[i] + (arr[i + 1] - arr[i]) * f;
  }

  function layout() {
    var ws = w * 2 / 3;
    stage.style.perspective = Math.round(ws * 1.833) + 'px';
    slides.forEach(function (s, i) {
      var d = wrap(i - pos), a = Math.abs(d), sg = d < 0 ? -1 : 1;
      var x = sg * lerp(XS, a, 1.1) * ws;
      var z = -0.667 * Math.min(a, 3) * ws; // beyond 3 slots cards stop receding and slide off-screen
      var rot = sg * lerp(RS, a, 0);
      var sc = a >= 1 ? 2 / 3 : 1 - a / 3;
      s.style.transform = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      s.style.zIndex = String(1000 - Math.round(a * 10));
      s.style.visibility = a > 9.6 ? 'hidden' : 'visible'; // only the card wrapping round the back, far off-screen
      s.setAttribute('aria-hidden', a < 0.5 ? 'false' : 'true');
      var v = s.querySelector('video');
      if (v) {
        if (a < 1.6) {
          if (v.preload !== 'auto') v.preload = 'auto';
          if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) v.pause();
      }
    });
    var cur = mod(Math.round(pos));
    if (cur !== active) {
      active = cur;
      slides.forEach(function (s, i) {
        s.classList.toggle('is-active', i === cur);
        [].forEach.call(s.querySelectorAll('a,[role=link]'), function (el) { el.tabIndex = i === cur ? 0 : -1; });
      });
      var title = slides[cur].getAttribute('data-title');
      var dir = wrap(cur - lastShown) >= 0 ? 1 : -1; lastShown = cur;
      if (titleEl) { if (AM && booted) AM.morphText(titleEl, title, dir); else titleEl.textContent = title; }
      if (numEl) numEl.textContent = pad(cur + 1) + ' / ' + pad(n);
      if (booted) click();
    }
    if (Math.abs(pos) > 0.3) root.classList.add('is-moved');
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

  /* Wheel / trackpad (either direction) */
  var wheelTimer = 0;
  addEventListener('wheel', function (e) {
    if (e.ctrlKey) return; // pinch-zoom
    e.preventDefault();
    var dx = e.deltaX, dy = e.deltaY;
    var d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (e.deltaMode === 1) d *= 32; else if (e.deltaMode === 2) d *= innerHeight;
    if (offTween) offTween.stop = true;
    offset += Math.max(-0.6, Math.min(0.6, d / 160));
    kick();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () { turnTo(Math.round(offset)); }, 140);
  }, { passive: false });

  /* Drag / swipe in any direction */
  var sx = 0, sy = 0, lx = 0, ly = 0, lt = 0, vel = 0, startOff = 0, axis = '';
  root.addEventListener('pointerdown', function (e) {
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
    var now = performance.now(), dt = Math.max(now - lt, 1);
    var mv = axis === 'x' ? e.clientX - lx : e.clientY - ly;
    vel = mv / dt; lx = e.clientX; ly = e.clientY; lt = now;
    offset = startOff - (axis === 'x' ? mx : my) / (w * 0.92);
    kick();
  });
  function up() {
    if (!down) return;
    down = false;
    if (dragged) {
      root.classList.remove('is-dragging');
      turnTo(Math.round(offset - vel * 160 / (w * 0.92)));
    }
  }
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);

  /* Clicks: a side card turns to the centre; only the centre card opens its project */
  stage.addEventListener('click', function (e) {
    if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; return; }
    var s = e.target.closest('.dbc-slide');
    if (!s) return;
    var i = slides.indexOf(s);
    if (i !== active) { e.preventDefault(); e.stopPropagation(); turnBy(wrap(i - active)); }
  }, true);
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* Keyboard, anywhere on the page */
  addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); turnBy(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); turnBy(-1); }
  });

  var rt = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); layout(); }, 100); });
  addEventListener('load', function () { measure(); layout(); });

  // Used by motion.js when coming back from a project: show that project in the centre straight away
  window.AMCarousel = {
    indexOf: function (path) {
      for (var i = 0; i < n; i++) { var a = slides[i].querySelector('a[href]'); if (a && a.getAttribute('href') === path) return i; }
      return -1;
    },
    jump: function (i) { measure(); offset = pos = i; layout(); },
    media: function (i) { return slides[i] && slides[i].querySelector('.image-41'); }
  };

  measure();
  layout();
  booted = true;
})();
