/* Aurora's House: scripts that must run before the page is drawn
   Built from small single-purpose scripts; each runs on its own, so one failing never stops the rest. */

/* ---- Logo + red loader screen set-up (runs before the page draws) ---- */
try {
(function(){var d=document,D=d.documentElement,F='6ae90a6a7c57619739682c77_Logo_center.svg',Y='#e81900',c=d.createElement('style');D.classList.add('am-ld','am-hold');var m=d.createElement('meta');m.name='theme-color';m.content='#e81900';d.head.appendChild(m);c.textContent='html.am-hold,.am-hold body{background-color:#e81900!important}html.am-ld body:before{content:"";position:fixed;inset:0;z-index:8950;background:'+Y+'}html.am-ld .title-row{visibility:hidden}.am-nl{display:block;flex:none;aspect-ratio:890/150;color:var(--_colours---grey--900);transition:color .2s}.am-nl svg{display:block;overflow:visible;width:100%;height:100%}.am-nl path{fill:currentColor!important}.am-h{position:fixed;left:0;right:0;height:calc(50vh + 1px);z-index:8950;background:'+Y+';pointer-events:none}.am-h.t{top:0}.am-h.b{bottom:0}';d.head.appendChild(c);setTimeout(function(){D.classList.remove('am-ld')},8e3);function g(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.text()})}window.AMLogo=new Promise(function(res){var t;try{t=sessionStorage.amlogo2}catch(e){}if(t)return res(t);g('/assets/'+F).then(function(t){try{sessionStorage.amlogo2=t}catch(e){}res(t)}).catch(function(){res(null)})});window.AMSvg={E:.98,mk:function(t){var w=d.createElement('div');w.innerHTML=t;var s=w.querySelector('svg');s.removeAttribute('width');s.removeAttribute('height');s.style.visibility='hidden';return s},set:function(s,v){cancelAnimationFrame(s._r);s._t=v;var k=0;(function h(){try{s.pauseAnimations();s.setCurrentTime(v)}catch(e){}if(d.readyState=='complete'&&Math.abs(s.getCurrentTime()-v)<.01){k++;s.style.visibility=''}if(k<4)s._r=requestAnimationFrame(h)})()},tw:function(s,to,cb){cancelAnimationFrame(s._r);s.style.visibility='';var f=s._t,t0=performance.now(),T=Math.abs(to-f)*1e3;(function st(n){var p=T?Math.min(1,(n-t0)/T):1;s._t=f+(to-f)*p;try{s.setCurrentTime(s._t)}catch(e){}if(p<1)s._r=requestAnimationFrame(st);else if(cb)cb()})(t0)}}})();
} catch (e) { console.error('logocore-1.9.0.js', e); }

/* ---- Motion system: one easing curve, tweens, FLIP, page-to-page morphs ---- */
try {
/* Aurora's House motion system.
   One curve for every movement: outgoing velocity 99%, incoming 66% (After Effects influence),
   i.e. cubic-bezier(.99, 0, .34, 1). Exposes window.AM for the other scripts:
     AM.ease(t)              eased progress 0..1
     AM.tween(ms, fn, done)  rAF tween using the curve
     AM.scrollTo(y, ms)      eased window scroll
     AM.flip(els, change)    FLIP: measure, change the DOM, then morph from old to new boxes
   Also runs page-to-page morphs with cross-document View Transitions where the browser supports
   them: the card you click grows into the project's hero image, and back again. */
(function () {
  var D = document.documentElement;
  var X1 = .99, Y1 = 0, X2 = .34, Y2 = 1;
  function bz(a, b, t) { var u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; }
  function ease(t) {
    if (t <= 0) return 0; if (t >= 1) return 1;
    var lo = 0, hi = 1, u = t;
    for (var i = 0; i < 24; i++) { u = (lo + hi) / 2; if (bz(X1, X2, u) < t) lo = u; else hi = u; }
    return bz(Y1, Y2, u);
  }
  var CSS = 'cubic-bezier(.99,0,.34,1)';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tween(ms, fn, done) {
    var t0 = performance.now(), id = { stop: false };
    if (reduce) ms = 1;
    (function f(n) {
      if (id.stop) return;
      var p = Math.min(1, (n - t0) / ms);
      fn(ease(p), p);
      if (p < 1) requestAnimationFrame(f); else if (done) done();
    })(t0);
    return id;
  }

  var scrollT = null;
  function scrollTo(y, ms) {
    if (scrollT) scrollT.stop = true;
    var s = window.scrollY, d = y - s;
    if (Math.abs(d) < 1) return;
    D.style.scrollBehavior = 'auto';
    scrollT = tween(ms || Math.min(1600, Math.max(700, Math.abs(d) * .6)), function (e) { window.scrollTo(0, s + d * e); });
    var cancel = function () { if (scrollT) scrollT.stop = true; off(); };
    function off() { removeEventListener('wheel', cancel); removeEventListener('touchstart', cancel); }
    addEventListener('wheel', cancel, { passive: true, once: true });
    addEventListener('touchstart', cancel, { passive: true, once: true });
  }

  // FLIP: First (measure), Last (after change), Invert, Play
  function flip(els, change, ms) {
    els = [].slice.call(els).filter(Boolean);
    var first = els.map(function (el) { return el.getBoundingClientRect(); });
    change();
    if (reduce || !Element.prototype.animate) return;
    els.forEach(function (el, i) {
      var a = first[i], b = el.getBoundingClientRect();
      if (!b.width || !b.height) return;
      var dx = a.left - b.left, dy = a.top - b.top, sx = a.width / b.width, sy = a.height / b.height;
      if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01) return;
      el.animate([
        { transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')' },
        { transformOrigin: '0 0', transform: 'none' }
      ], { duration: ms || 700, easing: CSS });
    });
  }

  // Swap text by morphing: old slides out, new slides in, in the direction of travel
  function morphText(el, text, dir) {
    if (!el || el.textContent === text) return;
    if (reduce || !el.animate) { el.textContent = text; return; }
    var y = (dir < 0 ? -1 : 1) * 0.6;
    el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(' + (-y) + 'em)', opacity: 0 }],
      { duration: 260, easing: CSS }).onfinish = function () {
      el.textContent = text;
      el.animate([{ transform: 'translateY(' + y + 'em)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 320, easing: CSS });
    };
  }

  // ---- Page-to-page morphs (cross-document View Transitions) ----
  var vt = false;
  try { vt = !reduce && 'PageRevealEvent' in window && window.CSS.supports('view-transition-name: a'); } catch (e) {}
  var KEY = 'am-vt';
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }

  // Where did we arrive from? (Navigation API where available, else the referrer)
  function fromPath() {
    try {
      var a = window.navigation && navigation.activation;
      if (a && a.from && a.from.url) { var u = new URL(a.from.url); if (u.origin === location.origin) return u.pathname; return ''; }
      if (document.referrer) { var r = new URL(document.referrer); if (r.origin === location.origin) return r.pathname; }
    } catch (e) {}
    return '';
  }
  var cameFrom = fromPath();

  // Arriving from another page of the site: skip the red curtain loader so the page morphs straight in
  // Remember which page we're leaving, so Works can tell when it's coming back from a project
  addEventListener('pagehide', function () { ss('am-left', location.pathname); });
  var backFromProject = location.pathname === '/' && ss('am-left') && ss('am-left') === ss('am-open') && !ss('am-menu');
  if (backFromProject || (vt && (ss(KEY) || (cameFrom && cameFrom !== location.pathname)))) {
    D.classList.add('am-vt');
    D.classList.remove('am-ld', 'am-hold');
  }

  function cardMedia(a) {
    var card = a.closest('.featured-card,.mini-card,.random-card,.next-project,.project-card,[data-next-project]') || a;
    return card.querySelector('.image-41,.mini-card-image,.next-project-image,img,video');
  }

  if (vt) {
    // Leaving: name the clicked card's picture so it can grow into the next page's hero
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      var u; try { u = new URL(a.href, location.href); } catch (_) { return; }
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      [].forEach.call(document.querySelectorAll('[style*="view-transition-name: am-hero"]'), function (el) { el.style.viewTransitionName = ''; });
      var m = cardMedia(a);
      if (m && m !== a) {
        [].forEach.call(document.querySelectorAll('.hero-image'), function (h) { h.style.viewTransitionName = 'none'; });
        m.style.viewTransitionName = 'am-hero';
      }
      ss(KEY, '1');
      ss('am-from', location.pathname);
    }, true);

    addEventListener('pagereveal', function (e) {
      var swipe = ss('am-swipe'); ss('am-swipe', null);
      if (!e.viewTransition) { D.classList.remove('am-vt'); ss(KEY, null); return; }
      // arrived from the corner menu: the pages swipe instead of cross-fading
      if (swipe) { D.classList.add('am-swipe'); e.viewTransition.finished.finally(function () { D.classList.remove('am-swipe'); }); }
      // (coming back to Works from a project is handled by the carousel: it plays the opening backwards)
      e.viewTransition.finished.finally(function () {
        ss(KEY, null);
        D.classList.remove('am-vt');
        [].forEach.call(document.querySelectorAll('[style*="view-transition-name"]'), function (el) { el.style.viewTransitionName = ''; });
      });
    });
  }

  window.AM = { ease: ease, css: CSS, tween: tween, scrollTo: scrollTo, flip: flip, morphText: morphText, vt: vt, reduce: reduce };
})();
} catch (e) { console.error('motion.js', e); }
