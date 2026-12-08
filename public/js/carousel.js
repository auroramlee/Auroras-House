/* Works carousel (the Works page is one screen; the page itself never scrolls).
   - Loops: the cards form an endless ring with projects either side of the centre.
   - Mouse wheel / trackpad, swiping (any direction), dragging, clicking a side card or the arrow
     keys turn the ring; it always settles on a card, easing with the site curve.
   - Cards flip open as they reach the centre (side-on -> 70 -> 35 -> 0deg), like the reference.
   - A click plays as each card passes the centre (from the first tap/click/key, as browsers require).
   - Opening a project grows its picture into the centre and flies its name to the corners.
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

  /* ---- Sound: a short mechanical click made in the browser (no audio file).
     Browsers keep sound muted until the visitor has clicked, tapped or pressed a key on the site, so
     the sound starts then; if they arrived by clicking on another page of the site, it can start at once. ---- */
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
  makeCtx();
  function wake() { makeCtx(); if (ctx && ctx.state !== 'running') { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); } }
  ['pointerdown', 'pointerup', 'mousedown', 'click', 'keydown', 'touchstart', 'touchend'].forEach(function (ev) { addEventListener(ev, wake, { passive: true, capture: true }); });
  wake();
  function click() {
    if (!ctx) return;
    if (ctx.state !== 'running') { wake(); if (ctx.state !== 'running') return; }
    var now = performance.now();
    if (now - lastClick < 40) return;
    lastClick = now;
    var t = ctx.currentTime;
    // crisp tick: band-passed noise burst
    var src = ctx.createBufferSource(); src.buffer = noise;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400 + Math.random() * 400; bp.Q.value = 1.2;
    var g = ctx.createGain(); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t);
    // body: a quick falling tone so it reads as a click, not a hiss
    var o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(500, t + 0.03);
    var g2 = ctx.createGain(); g2.gain.setValueAtTime(0.35, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    o.connect(g2); g2.connect(ctx.destination); o.start(t); o.stop(t + 0.05);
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
    if (i !== active) { e.preventDefault(); e.stopPropagation(); turnBy(wrap(i - active)); return; }
    var link = e.target.closest('a[href]');
    if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && link.getAttribute('href').charAt(0) === '/') {
      e.preventDefault(); e.stopPropagation();
      openProject(s, link.getAttribute('href'));
    }
  }, true);

  /* Opening a project: the picture grows into the centre of the screen while the card's name flies
     to the top-left and bottom-right corners (where the project page shows it), then the page
     changes and the picture carries on into the project's main image. */
  var opening = false, hiddenEls = [];
  function openProject(s, href) {
    if (opening) return;
    opening = true;
    var media = s.querySelector('.image-41');
    var topLabel = s.querySelector('.card-corner .title-style');
    var botLabel = s.querySelector('.card-corner-bottom .title-style');
    var topRow = document.querySelector('.title-row:not(.bottom) > .title-style');
    var botRow = document.querySelector('.title-row.bottom > .title-style');
    var dur = reduce ? 1 : 750;
    var ease = AM ? AM.css : 'ease';
    function rectOf(el) { return el.getBoundingClientRect(); }
    function fixed(el, r) {
      el.setAttribute('data-am-fly', '');
      el.style.cssText += ';position:fixed;margin:0;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;z-index:9500;pointer-events:none;';
      document.body.appendChild(el);
      return el;
    }

    // 1. The picture: a copy placed exactly over the card, then grown into the centre
    var mr = rectOf(media);
    var pic = fixed(document.createElement('div'), mr);
    pic.style.backgroundImage = media.style.backgroundImage;
    pic.style.backgroundSize = 'cover';
    pic.style.backgroundPosition = '50% 50%';
    var v = media.querySelector('video');
    if (v && v.readyState >= 2) {
      var vc = document.createElement('video');
      vc.muted = true; vc.playsInline = true; vc.loop = true; vc.autoplay = true;
      vc.src = v.currentSrc || v.src;
      vc.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
      try { vc.currentTime = v.currentTime; } catch (_) {}
      pic.appendChild(vc);
      var pp = vc.play(); if (pp && pp.catch) pp.catch(function () {});
    }
    var H = Math.min(innerHeight * 0.72, innerWidth * 0.9 * mr.height / mr.width);
    var W = H * mr.width / mr.height;
    var to = { left: (innerWidth - W) / 2, top: (innerHeight - H) / 2, width: W, height: H };
    media.style.visibility = 'hidden'; hiddenEls.push(media);

    // 2. The names: copies fly from the card's corners to the page's corner titles
    function flyName(src, dest, flipped) {
      if (!src || !dest) return null;
      var r = rectOf(src), d = rectOf(dest), cs = getComputedStyle(src), ds = getComputedStyle(dest);
      var el = document.createElement('div');
      el.textContent = src.textContent;
      el.className = 'title-style';
      fixed(el, r);
      el.style.width = 'auto'; el.style.height = 'auto';
      el.style.fontSize = cs.fontSize; el.style.lineHeight = cs.lineHeight; el.style.whiteSpace = 'nowrap';
      el.style.color = cs.color;
      el.style.transformOrigin = '50% 50%';
      if (flipped) el.style.transform = 'rotate(180deg)';
      src.style.visibility = 'hidden'; hiddenEls.push(src);
      var anim = el.animate([
        { left: r.left + 'px', top: r.top + 'px', fontSize: cs.fontSize },
        { left: d.left + 'px', top: d.top + 'px', fontSize: ds.fontSize }
      ], { duration: dur, easing: ease, fill: 'forwards' });
      return { el: el, anim: anim };
    }
    [topRow, botRow].forEach(function (p) {
      if (p) p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * 0.5, easing: ease, fill: 'forwards' });
    });
    var nameTop = flyName(topLabel, topRow, false);
    var nameBot = flyName(botLabel, botRow, true);

    // 3. Everything else steps back
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * 0.8, easing: ease, fill: 'forwards' });
    var grow = pic.animate([
      { left: mr.left + 'px', top: mr.top + 'px', width: mr.width + 'px', height: mr.height + 'px' },
      { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' }
    ], { duration: dur, easing: ease, fill: 'forwards' });
    click();

    grow.onfinish = function () {
      // Hand the pieces to the page-to-page morph: picture -> project's main image, names -> corner titles
      [].forEach.call(document.querySelectorAll('[style*="view-transition-name"]'), function (el) { el.style.viewTransitionName = ''; });
      [].forEach.call(document.querySelectorAll('.title-row'), function (r) { r.style.viewTransitionName = 'none'; });
      pic.style.viewTransitionName = 'am-hero';
      if (nameTop) nameTop.el.style.viewTransitionName = 'am-title-top';
      if (nameBot) nameBot.el.style.viewTransitionName = 'am-title-bottom';
      try { sessionStorage.setItem('am-vt', '1'); sessionStorage.setItem('am-from', location.pathname); } catch (_) {}
      location.href = href;
    };
  }
  // Coming back with the browser's back button: put the carousel back as it was
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    opening = false;
    root.getAnimations().forEach(function (a) { a.cancel(); });
    [].forEach.call(document.querySelectorAll('.title-row > .title-style'), function (p) { p.getAnimations().forEach(function (a) { a.cancel(); }); });
    [].forEach.call(document.querySelectorAll('[data-am-fly]'), function (el) { el.remove(); });
    hiddenEls.forEach(function (el) { el.style.visibility = ''; }); hiddenEls = [];
  });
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
