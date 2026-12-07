/* Depth carousel for Selected Works: centre card in focus, neighbours turned, smaller and blurred.
   Drag, trackpad/shift-wheel, arrow keys, buttons, or click a side card. Loops. */
(function () {
  var root = document.querySelector('[data-dbc]');
  if (!root) return;
  var stage = root.querySelector('.dbc-stage');
  var slides = [].slice.call(stage.children);
  var n = slides.length;
  var titleEl = root.querySelector('[data-dbc-title]');
  var numEl = root.querySelector('[data-dbc-num]');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pos = 0, target = 0, raf = 0, active = -1, w = 300;

  function wrap(d) { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; }
  function pad(x) { return (x < 10 ? '0' : '') + x; }

  function measure() {
    w = slides[0].offsetWidth || 300;
    var h = 0;
    slides.forEach(function (s) { h = Math.max(h, s.offsetHeight); });
    stage.style.height = Math.ceil(h + 24) + 'px';
  }

  function layout() {
    slides.forEach(function (s, i) {
      var d = wrap(i - pos), a = Math.abs(d), sg = d < 0 ? -1 : 1;
      var x = sg * w * (1.02 * Math.min(a, 1) + 0.46 * Math.max(a - 1, 0));
      var rot = -sg * Math.min(a, 1) * 28;
      var z = -Math.min(a, 4) * 140;
      var sc = 1 - Math.min(a, 4) * 0.08;
      var blur = a < 0.02 ? 0 : Math.min(a, 4) * 3;
      var op = a > 4.5 ? 0 : a > 3.5 ? 4.5 - a : 1;
      s.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      s.style.filter = blur ? 'blur(' + blur.toFixed(1) + 'px)' : 'none';
      s.style.opacity = op.toFixed(2);
      s.style.zIndex = String(1000 - Math.round(a * 10));
      s.style.visibility = a > 4.5 ? 'hidden' : 'visible';
      s.setAttribute('aria-hidden', a < 0.5 ? 'false' : 'true');
      var v = s.querySelector('video');
      if (v) {
        if (a < 1.6) { if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
        else if (!v.paused) v.pause();
      }
    });
    var cur = ((Math.round(pos) % n) + n) % n;
    if (cur !== active) {
      active = cur;
      slides.forEach(function (s, i) {
        s.classList.toggle('is-active', i === cur);
        [].forEach.call(s.querySelectorAll('a,[role=link]'), function (el) { el.tabIndex = i === cur ? 0 : -1; });
      });
      if (titleEl) titleEl.textContent = slides[cur].getAttribute('data-title');
      if (numEl) numEl.textContent = pad(cur + 1) + ' / ' + pad(n);
    }
  }

  function tick() {
    var diff = target - pos;
    if (reduce || Math.abs(diff) < 0.001) { pos = target; raf = 0; layout(); return; }
    pos += diff * 0.14;
    layout();
    raf = requestAnimationFrame(tick);
  }
  function go(t) { target = t; if (!raf) raf = requestAnimationFrame(tick); }
  function step(k) { go(Math.round(target) + k); }

  /* Drag */
  var down = false, dragged = false, sx = 0, sp = 0, lx = 0, lt = 0, vel = 0;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    down = true; dragged = false; sx = lx = e.clientX; sp = pos; lt = performance.now(); vel = 0;
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - sx;
    if (!dragged && Math.abs(dx) > 6) {
      dragged = true; root.classList.add('is-dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    }
    if (!dragged) return;
    var now = performance.now(), dt = Math.max(now - lt, 1);
    vel = (e.clientX - lx) / dt; lx = e.clientX; lt = now;
    target = pos = sp - dx / (w * 0.92);
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    layout();
  });
  function up() {
    if (!down) return;
    down = false;
    if (dragged) {
      root.classList.remove('is-dragging');
      go(Math.round(pos - vel * 180 / (w * 0.92)));
    }
  }
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  /* Clicks: a side card comes to the front; only the front card opens its project */
  stage.addEventListener('click', function (e) {
    if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; return; }
    var s = e.target.closest('.dbc-slide');
    if (!s) return;
    var i = slides.indexOf(s);
    if (i !== active) { e.preventDefault(); e.stopPropagation(); go(Math.round(target) + wrap(i - Math.round(target))); }
  }, true);
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* Horizontal trackpad / shift+wheel */
  var wheelTimer = 0;
  stage.addEventListener('wheel', function (e) {
    var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!dx) return;
    e.preventDefault();
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    target = pos = pos + dx / (w * 1.6);
    layout();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () { go(Math.round(pos)); }, 120);
  }, { passive: false });

  /* Keys and buttons */
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  var prev = root.querySelector('[data-dbc-prev]'), next = root.querySelector('[data-dbc-next]');
  if (prev) prev.addEventListener('click', function () { step(-1); });
  if (next) next.addEventListener('click', function () { step(1); });

  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); layout(); }, 100); });
  window.addEventListener('load', function () { measure(); layout(); });
  measure();
  layout();
})();
