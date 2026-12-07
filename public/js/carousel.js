/* Depth carousel for Selected Works.
   The section pins while you scroll: scrolling down moves through the cards, centre card in focus,
   cards flip open as they reach the centre; the screen edges are softly blurred.
   Drag or swipe sideways also works; clicking a side card brings it to the centre. */
(function () {
  var root = document.querySelector('[data-dbc]');
  var pin = document.querySelector('[data-dbc-pin]');
  if (!root || !pin) return;
  var stage = root.querySelector('.dbc-stage');
  var slides = [].slice.call(stage.children);
  var n = slides.length;
  var titleEl = root.querySelector('[data-dbc-title]');
  var numEl = root.querySelector('[data-dbc-num]');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pos = 0, target = 0, raf = 0, active = -1, w = 300, step = 280, pinTop = 0;
  var down = false, dragged = false, lastShown = 0, booted = false;

  function pad(x) { return (x < 10 ? '0' : '') + x; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function measure() {
    w = slides[0].offsetWidth || 300;
    var h = 0;
    slides.forEach(function (s) { h = Math.max(h, s.offsetHeight); });
    stage.style.height = Math.ceil(h + 40) + 'px';
    step = clamp(innerHeight * 0.3, 180, 300);
    pin.style.height = 'calc(100vh + ' + Math.round(step * (n - 1)) + 'px)';
    pinTop = pin.getBoundingClientRect().top + scrollY;
  }

  // Slot positions taken from the reference: side cards are 2/3 the size of the centre card and
  // flip open as they arrive: 90deg (side-on) beyond 3 slots, then 70, 35, 0 in the centre.
  var XS = [0, 1.383, 2.347, 3.31], RS = [0, 35, 70, 90];
  function lerp(arr, a, tailStep) {
    if (a >= arr.length - 1) return arr[arr.length - 1] + (a - (arr.length - 1)) * tailStep;
    var i = Math.floor(a), f = a - i;
    return arr[i] + (arr[i + 1] - arr[i]) * f;
  }

  function layout() {
    var ws = w * 2 / 3;
    stage.style.perspective = Math.round(ws * 1.833) + 'px';
    slides.forEach(function (s, i) {
      var d = i - pos, a = Math.abs(d), sg = d < 0 ? -1 : 1;
      var x = sg * lerp(XS, a, 0.963) * ws;
      var z = -0.667 * a * ws;
      var rot = sg * lerp(RS, a, 0);
      var sc = a >= 1 ? 2 / 3 : 1 - a / 3;
      var hide = a > 9;
      s.style.transform = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      s.style.zIndex = String(1000 - Math.round(a * 10));
      s.style.visibility = hide ? 'hidden' : 'visible';
      s.setAttribute('aria-hidden', a < 0.5 ? 'false' : 'true');
      var v = s.querySelector('video');
      if (v) {
        if (a < 1.6) { if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
        else if (!v.paused) v.pause();
      }
    });
    var cur = clamp(Math.round(pos), 0, n - 1);
    if (cur !== active) {
      active = cur;
      slides.forEach(function (s, i) {
        s.classList.toggle('is-active', i === cur);
        [].forEach.call(s.querySelectorAll('a,[role=link]'), function (el) { el.tabIndex = i === cur ? 0 : -1; });
      });
      var dir = cur > lastShown ? 1 : -1; lastShown = cur;
      if (titleEl) { if (window.AM && booted) AM.morphText(titleEl, slides[cur].getAttribute('data-title'), dir); else titleEl.textContent = slides[cur].getAttribute('data-title'); }
      if (numEl) numEl.textContent = pad(cur + 1) + ' / ' + pad(n);
    }
    if (pos > 0.3) root.classList.add('is-moved');
  }

  function tick() {
    var diff = target - pos;
    if (reduce || Math.abs(diff) < 0.0015) { pos = target; raf = 0; layout(); return; }
    pos += diff * 0.16;
    layout();
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  /* Page scroll drives the carousel */
  function fromScroll() { pinTop = pin.getBoundingClientRect().top + scrollY; target = clamp((scrollY - pinTop) / step, 0, n - 1); kick(); }
  addEventListener('scroll', fromScroll, { passive: true });

  /* Gentle snap to the nearest card once scrolling stops */
  var snapTimer = 0, snapEnd = 0, snapping = false;
  function scrollToCard(i, smooth) {
    var y = pinTop + clamp(i, 0, n - 1) * step;
    snapping = true;
    if (smooth && !reduce && window.AM) AM.scrollTo(y, 900);
    else scrollTo({ top: y, behavior: smooth && !reduce ? 'smooth' : 'auto' });
    clearTimeout(snapEnd);
    snapEnd = setTimeout(function () { snapping = false; }, 950);
  }
  addEventListener('scroll', function () {
    if (snapping || down) return;
    clearTimeout(snapTimer);
    snapTimer = setTimeout(function () {
      var raw = (scrollY - pinTop) / step;
      if (raw <= 0 || raw >= n - 1) return;
      var r = Math.round(raw);
      if (Math.abs(raw - r) > 0.02) scrollToCard(r, true);
    }, 180);
  }, { passive: true });

  /* Drag / swipe sideways: moves the page scroll, so everything stays in step */
  var sx = 0, sy = 0, lx = 0, lt = 0, vel = 0;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    down = true; dragged = false; sx = lx = e.clientX; sy = e.clientY; lt = performance.now(); vel = 0;
  });
  addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - lx;
    if (!dragged) {
      if (Math.abs(e.clientX - sx) < 8) return;
      if (Math.abs(e.clientY - sy) > Math.abs(e.clientX - sx)) { down = false; return; }
      dragged = true; root.classList.add('is-dragging');
    }
    var now = performance.now();
    vel = dx / Math.max(now - lt, 1); lx = e.clientX; lt = now;
    scrollTo(0, scrollY - dx / (w * 0.92) * step);
  });
  function up() {
    if (!down) return;
    down = false;
    if (dragged) {
      root.classList.remove('is-dragging');
      var raw = (scrollY - pinTop) / step - vel * 160 / (w * 0.92);
      scrollToCard(Math.round(raw), true);
    }
  }
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);

  /* Clicks: a side card comes to the centre; only the centre card opens its project */
  stage.addEventListener('click', function (e) {
    if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; return; }
    var s = e.target.closest('.dbc-slide');
    if (!s) return;
    var i = slides.indexOf(s);
    if (i !== active) { e.preventDefault(); e.stopPropagation(); scrollToCard(i, true); }
  }, true);
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* Keyboard */
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); scrollToCard(active + 1, true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); scrollToCard(active - 1, true); }
  });

  var rt = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); fromScroll(); }, 100); });
  addEventListener('load', function () { measure(); fromScroll(); pos = target; layout(); });
  window.AMCarousel = {
    indexOf: function (path) {
      for (var i = 0; i < n; i++) { var a = slides[i].querySelector('a[href]'); if (a && a.getAttribute('href') === path) return i; }
      return -1;
    },
    jump: function (i) { measure(); var y = pinTop + clamp(i, 0, n - 1) * step; scrollTo(0, y); fromScroll(); pos = target; layout(); },
    media: function (i) { return slides[i] && slides[i].querySelector('.image-41'); }
  };
  measure();
  fromScroll();
  pos = target;
  layout();
  booted = true;
})();
