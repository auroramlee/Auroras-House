/* Works carousel.
   - Loops: the cards form an endless ring, so there are always projects either side of the centre.
   - Scrolling the page turns the ring while the section is pinned (one full lap, ending where it began).
   - Dragging/swiping, clicking a side card or the arrow keys turn it further, endlessly, either way.
   - Cards flip open as they reach the centre (side-on -> 70 -> 35 -> 0deg), like the reference.
   - Only cards near the centre play their video; the rest load and play as they arrive. */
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
  var AM = window.AM;

  var pos = 0;        // shown position (eases towards target)
  var progress = 0;   // from page scroll, 0..n
  var offset = 0;     // from drag / clicks / keys, unbounded
  var raf = 0, active = -1, lastShown = 0, booted = false;
  var w = 300, step = 280, pinTop = 0;
  var down = false, dragged = false, offTween = null;

  function pad(x) { return (x < 10 ? '0' : '') + x; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mod(i) { return ((i % n) + n) % n; }
  function wrap(d) { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; }
  function target() { return progress + offset; }

  function measure() {
    w = slides[0].offsetWidth || 300;
    var h = 0;
    slides.forEach(function (s) { h = Math.max(h, s.offsetHeight); });
    stage.style.height = Math.ceil(h + 40) + 'px';
    step = clamp(innerHeight * 0.3, 180, 300);
    pin.style.height = 'calc(100vh + ' + Math.round(step * n) + 'px)';
    pinTop = pin.getBoundingClientRect().top + scrollY;
  }

  // Slot positions from the reference, in side-card widths (side cards are 2/3 of the centre card).
  // Outer cards stop just short of fully side-on so every browser still draws them.
  var XS = [0, 1.383, 2.347, 3.31], RS = [0, 35, 70, 86];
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
      var x = sg * lerp(XS, a, 0.963) * ws;
      var z = -0.667 * a * ws;
      var rot = sg * lerp(RS, a, 0);
      var sc = a >= 1 ? 2 / 3 : 1 - a / 3;
      s.style.transform = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      s.style.zIndex = String(1000 - Math.round(a * 10));
      s.style.visibility = a > 8.5 ? 'hidden' : 'visible';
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
    }
    if (Math.abs(pos) > 0.3) root.classList.add('is-moved');
  }

  function tick() {
    var t = target(), diff = t - pos;
    if (reduce || Math.abs(diff) < 0.0015) { pos = t; raf = 0; layout(); return; }
    pos += diff * 0.16;
    layout();
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  // Turn the ring by changing the offset, eased with the site curve
  function turnTo(newOffset) {
    if (offTween) offTween.stop = true;
    var from = offset, d = newOffset - from;
    if (!AM || reduce) { offset = newOffset; kick(); return; }
    offTween = AM.tween(800, function (e) { offset = from + d * e; kick(); });
  }
  function turnBy(k) { turnTo(Math.round(target()) + k - progress); }

  /* Page scroll drives the ring */
  function fromScroll() {
    pinTop = pin.getBoundingClientRect().top + scrollY;
    progress = clamp((scrollY - pinTop) / step, 0, n);
    kick();
  }
  addEventListener('scroll', fromScroll, { passive: true });

  /* Settle on the nearest card once scrolling stops */
  var snapTimer = 0, snapEnd = 0, snapping = false;
  addEventListener('scroll', function () {
    if (snapping || down) return;
    clearTimeout(snapTimer);
    snapTimer = setTimeout(function () {
      var raw = (scrollY - pinTop) / step;
      if (raw <= 0 || raw >= n) return;
      var r = Math.round(raw);
      if (Math.abs(raw - r) > 0.02) {
        snapping = true;
        if (AM && !reduce) AM.scrollTo(pinTop + r * step, 800); else scrollTo(0, pinTop + r * step);
        clearTimeout(snapEnd);
        snapEnd = setTimeout(function () { snapping = false; }, 850);
      }
    }, 180);
  }, { passive: true });

  /* Drag / swipe sideways: turns the ring endlessly */
  var sx = 0, sy = 0, lx = 0, lt = 0, vel = 0, startOff = 0;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    down = true; dragged = false; sx = lx = e.clientX; sy = e.clientY; lt = performance.now(); vel = 0; startOff = offset;
    if (offTween) offTween.stop = true;
  });
  addEventListener('pointermove', function (e) {
    if (!down) return;
    if (!dragged) {
      if (Math.abs(e.clientX - sx) < 8) return;
      if (Math.abs(e.clientY - sy) > Math.abs(e.clientX - sx)) { down = false; return; }
      dragged = true; root.classList.add('is-dragging');
    }
    var now = performance.now();
    vel = (e.clientX - lx) / Math.max(now - lt, 1); lx = e.clientX; lt = now;
    offset = startOff - (e.clientX - sx) / (w * 0.92);
    kick();
  });
  function up() {
    if (!down) return;
    down = false;
    if (dragged) {
      root.classList.remove('is-dragging');
      var flung = target() - vel * 160 / (w * 0.92);
      turnTo(Math.round(flung) - progress);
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

  /* Keyboard */
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); turnBy(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); turnBy(-1); }
  });

  var rt = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); fromScroll(); }, 100); });
  addEventListener('load', function () { measure(); fromScroll(); pos = target(); layout(); });

  // Used by motion.js when coming back from a project: show that project in the centre straight away
  window.AMCarousel = {
    indexOf: function (path) {
      for (var i = 0; i < n; i++) { var a = slides[i].querySelector('a[href]'); if (a && a.getAttribute('href') === path) return i; }
      return -1;
    },
    jump: function (i) { measure(); fromScroll(); offset = i - Math.round(progress); pos = target(); layout(); },
    media: function (i) { return slides[i] && slides[i].querySelector('.image-41'); }
  };

  measure();
  fromScroll();
  pos = target();
  layout();
  booted = true;
})();
