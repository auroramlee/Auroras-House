/* Aurora's House: site behaviour
   Built from small single-purpose scripts; each runs on its own, so one failing never stops the rest.

   Contents (search for the name)
     Live UK clock ........... the time in the top bar
     Custom cursor ........... the red dot
     Page background ......... the page colour follows the section on screen (project pages)
     Corner titles ........... kept on top, light on dark
     Project list ............ the order of the projects
     Top bar layering ........ links above the page, prefetch on hover
     Smooth scrolling ........ in-page links (project pages)
     Gallery videos .......... play only when on screen
     Red curtain loader ...... first visit
     Shorten / Line up ....... corner titles vs the top bar
     Grey placeholder ........ while pictures load
     Corner menus ............ always open on Works/About/Contact (roll); drop and spin on projects
     Flips ................... letters flipping (AMFlip), the peek hover
     Contact clock ........... the places round the clock panel; pointing in: the place it's that time
     About and Contact colours  scrolling / swiping sideways changes the colours
     About cards ............. the question cards
     Pressing ................ everything you can tap sinks as you press it
     Sound ................... the click (AMClick)
   Works/About/Contact changing panel: js/panels.js. The Works carousel: js/carousel.js. */

/* ---- Live UK clock in the top bar ---- */
try {
  (function() {
    function now() {
      var d = new Date();
      var t = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/London',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(d);
      var z = 'GMT';
      try {
        var p = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Europe/London',
          timeZoneName: 'short'
        }).formatToParts(d);
        for (var i = 0; i < p.length; i++) {
          if (p[i].type === 'timeZoneName') {
            z = p[i].value;
          }
        }
      } catch (e) {}
      if (z === 'GMT+1') {
        z = 'BST';
      }
      return 'UK — ' + t + ' ' + z;
    }

    function targets() {
      var out = [];
      var all = document.querySelectorAll('.top-bar *');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.children.length === 0 && /^\s*UK\s*—/.test(el.textContent)) {
          out.push(el);
        }
      }
      return out;
    }
    var els = [];

    function tick() {
      var s = now();
      for (var i = 0; i < els.length; i++) {
        if (window.AMFlip && els[i].querySelector('.am-ch')) AMFlip.to(els[i], s);
        else els[i].textContent = s;
      }
    }

    function start() {
      els = targets();
      if (!els.length) {
        return;
      }
      tick();
      var ms = 60000 - (Date.now() % 60000);
      setTimeout(function() {
        tick();
        setInterval(tick, 60000);
      }, ms);
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  })();
} catch (e) {
  console.error('Live UK clock', e);
}


/* ---- Custom cursor: the red dot follows the pointer (white over red), and grows over links ---- */
try {
(function () {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var d = document, cur, x = -100, y = -100, cx = -100, cy = -100, raf = 0, tgt = null, seen = false;
  function bgOf(el) { var m = getComputedStyle(el).backgroundColor.match(/rgba?\(([^)]+)\)/); if (!m) return 0; var p = m[1].split(',').map(parseFloat); return p.length > 3 && !p[3] ? 0 : p; }
  function look() {
    var els = d.elementsFromPoint(x, y), red = false;
    for (var i = 0; i < els.length; i++) { if (els[i].closest('.cursor-wrapper')) continue; var p = bgOf(els[i]); if (p) { red = p[0] > 170 && p[1] < 90 && p[2] < 90; break; } }
    cur.classList.toggle('cur-red', red);
    cur.classList.toggle('cur-hover', !!(tgt && tgt.closest && tgt.closest('a,button,[role="link"],.title-row')));
  }
  function frame() {
    // a touch of easing so the dot glides rather than jitters
    cx += (x - cx) * 0.45; cy += (y - cy) * 0.45;
    cur.style.transform = 'translate(' + (cx - cur.offsetWidth / 2).toFixed(1) + 'px,' + (cy - cur.offsetHeight / 2).toFixed(1) + 'px)';
    raf = (Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1) ? requestAnimationFrame(frame) : 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function start() {
    cur = d.querySelector('.cursor'); if (!cur) return;
    d.addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY; tgt = e.target;
      if (!seen) { seen = true; cx = x; cy = y; cur.classList.add('on'); }
      kick(); look();
    }, { passive: true });
    d.addEventListener('mouseover', function (e) { tgt = e.target; if (seen) look(); }, { passive: true });
    d.documentElement.addEventListener('mouseleave', function () { cur.classList.remove('on'); seen = false; });
    // changing page: the dot stays exactly where it is (it's kept out of the page swipe in the CSS, and the
    // next page puts it back at the same spot before the pointer has even moved)
    addEventListener('pagehide', function () { try { if (seen) sessionStorage.setItem('am-cursor', x + ',' + y); } catch (_) {} });
    try {
      var at = (sessionStorage.getItem('am-cursor') || '').split(',').map(Number); sessionStorage.removeItem('am-cursor');
      if (at.length === 2 && !isNaN(at[0])) { x = cx = at[0]; y = cy = at[1]; seen = true; cur.classList.add('on'); frame(); }
    } catch (_) {}
    addEventListener('scroll', function () { if (seen) { tgt = d.elementFromPoint(x, y); look(); } }, { passive: true });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();
} catch (e) { console.error('Custom cursor', e); }

/* ---- Page background follows the section on screen ---- */
try {
  (function() {
    var H = document.documentElement,
      B = document.body,
      meta, secs = [],
      cur;

    function colour(el) {
      while (el && el !== H) {
        var c = getComputedStyle(el).backgroundColor;
        if (c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c)) return c;
        el = el.parentElement;
      }
      return null;
    }

    function at(y) {
      for (var i = 0; i < secs.length; i++) {
        var r = secs[i].getBoundingClientRect();
        if (r.top <= y && r.bottom > y) return secs[i];
      }
      return null;
    }

    function load() {
      secs = [].slice.call(document.querySelectorAll('[data-bg-section]')).filter(function(s) {
        return s.offsetHeight;
      });
    }

    function pick() {
      if (!secs.length) return;
      var end = H.scrollHeight - innerHeight - 2,
        el = scrollY <= 0 ? secs[0] : scrollY >= end ? secs[secs.length - 1] : at(innerHeight / 2);
      var c = el && colour(el);
      if (c && c !== cur) {
        cur = c;
        H.style.backgroundColor = B.style.backgroundColor = c;
        meta.content = c;
      }
    }

    function go() {
      if (H.classList.contains('page-panels')) return;
      load();
      meta = document.querySelector('meta[name="theme-color"]') || document.head.appendChild(Object.assign(document.createElement('meta'), {
        name: 'theme-color'
      }));
      H.style.transition = B.style.transition = 'background-color .4s ease';
      pick();
      addEventListener('scroll', pick, {
        passive: true
      });
      addEventListener('resize', function() {
        load();
        cur = null;
        pick();
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  })();
} catch (e) {
  console.error('Page background', e);
}

/* ---- Corner titles: keep on top, light text on dark sections ---- */
try {
  (function() {
    var d = document;
    var R = [].slice.call(d.querySelectorAll('.title-row'));
    R.forEach(function(r) {
      d.body.appendChild(r)
    });
    var SK = '.top-bar,.title-row,.cursor-wrapper';

    function bg(el) {
      var b = el.getBoundingClientRect(),
        L = d.elementsFromPoint(Math.min(innerWidth - 2, Math.max(1, b.left + b.width / 2)), Math.min(innerHeight - 2, Math.max(1, b.top + b.height / 2)));
      for (var i = 0; i < L.length; i++) {
        var e = L[i];
        if (e.closest(SK)) continue;
        for (; e && e !== d.documentElement; e = e.parentElement) {
          var m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
          if (m && !(m.length > 3 && +m[3] < .5)) return m
        }
      }
      var f = [d.body, d.documentElement].map(function(x) {
        return getComputedStyle(x).backgroundColor.match(/[\d.]+/g)
      }).filter(function(m) {
        return m && !(m.length > 3 && +m[3] < .5)
      })[0];
      return f || null
    }
    /* (a colour still fading in, or none yet as the page arrives, never counts as dark: it used to read as
       black for a moment, turning the titles white) */
    function dark(m) {                                         // (white reads better than black on it)
      if (!m || red(m)) return false;
      var l = [0, 1, 2].map(function(i) { var v = m[i] / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
      var L = .2126 * l[0] + .7152 * l[1] + .0722 * l[2];
      return 1.05 / (L + .05) > (L + .05) / .056;
    }

    function red(m) {
      return m && +m[0] > 170 && +m[1] < 90 && +m[2] < 90
    }
    var q = 0;

    function up() {
      q = 0;
      var E = R.concat([].slice.call(d.querySelectorAll('.top-bar .nav-info>*')));
      E.forEach(function(e) {
        e.classList.toggle('on-dark', dark(bg(e)))
      })
    }

    function sch() {
      if (!q) q = requestAnimationFrame(up)
    }
    addEventListener('scroll', sch, {
      passive: true
    });
    addEventListener('resize', sch);
    addEventListener('load', sch);
    setTimeout(sch, 600);
    sch();
    window.AMTone = sch; // (and when a page's colour changes under them: js Colours)
    // Phones: when the browser's bar slides away, some browsers leave things fixed to the bottom of the
    // screen where they were, short of the new bottom. A probe fixed to the bottom shows where that is; the
    // gap between it and the bottom of what you can see (window.visualViewport) moves the bottom title down.
    // Where the browser moves fixed things itself, the gap is nothing.
    if (window.visualViewport) {
      var probe = d.createElement('div'), vv = visualViewport, gq = 0, gap = 0;
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:0;pointer-events:none;visibility:hidden';
      d.body.appendChild(probe);
      var fit = function () {
        gq = 0;
        var g = Math.round(Math.max(0, vv.offsetTop + vv.height - probe.getBoundingClientRect().top));
        if (g > 200) g = 0;                                    // (a keyboard or pinch-zoom: leave it)
        if (g !== gap) { gap = g; d.documentElement.style.setProperty('--am-vv-gap', g + 'px'); }
      };
      var q2 = function () { if (!gq) gq = requestAnimationFrame(fit); };
      vv.addEventListener('resize', q2); vv.addEventListener('scroll', q2); addEventListener('scroll', q2, { passive: true });
      fit();
    }
    if (matchMedia('(hover:hover)').matches) R.forEach(function(r) {
      r.addEventListener('mouseenter', function() {
        var m = bg(r);
        r.classList.add(red(m) ? 'lh-white' : 'lh-red')
      });
      r.addEventListener('mouseleave', function() {
        r.classList.remove('lh-white', 'lh-red')
      })
    });
  })();
} catch (e) {
  console.error('Corner titles', e);
}

/* ---- Project list: the order of the projects (tools/nextcards.py reads it for each page's next card) ---- */
try {
  window.AMProjects = [
    ["Burst", "/burst"],
    ["Caterpilla", "/caterpilla-com"],
    ["Form", "/form"],
    ["Gucci Quest", "/gucciquest"],
    ["House of Joy", "/hoj"],
    ["Jellyfied", "/jellyfied"],
    ["Kiri", "/kiri"],
    ["Lintara", "/lintara"],
    ["Logofolio", "/logofolio"],
    ["Mars", "/mars"],
    ["Mothers", "/mothers"],
    ["Nokia", "/nokia"],
    ["OCA", "/oca"],
    ["Regen", "/regen"],
    ["RIDC", "/ride"],
    ["Sabic", "/sabic"],
    ["Shroomlab", "/shroomlab"],
    ["Tuffnut", "/tuffnut"],
    ["Veillio", "/veillio"]
  ];
} catch (e) {
  console.error('Project list', e);
}

/* ---- Top bar layering (no fill behind it) ---- */
try {
  (function() {
    function go() {
      [].forEach.call(document.querySelectorAll('a,button,[role="link"],[role="button"],[data-scroll-to]'), function(el) {
        if (el.closest('.top-bar,.title-row')) return;
        var c = getComputedStyle(el);
        if (c.position === 'static') el.style.position = 'relative';
        if (c.zIndex === 'auto') el.style.zIndex = '600';
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  })();
  document.addEventListener('mouseover', function(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.dataset.pf) return;
    a.dataset.pf = 1;
    var u = new URL(a.href, location.href);
    if (u.origin != location.origin || u.pathname == location.pathname) return;
    var k = document.createElement('link');
    k.rel = 'prefetch';
    k.href = u.pathname;
    document.head.appendChild(k)
  }, {
    passive: true
  });
  document.addEventListener('click', function(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || a.closest('.am-menu') && document.documentElement.classList.contains('page-panels')) return;
    var u = new URL(a.href, location.href);
    if (u.origin == location.origin && u.pathname != location.pathname) {
      var m = document.querySelector('meta[name=theme-color]');
      if (m) m.content = '#e81900'
    }
  });
} catch (e) {
  console.error('Top bar layering', e);
}

/* ---- Smooth scrolling to #sections ---- */
try {
  (function() {
    var H = document.documentElement,
      raf = 0;

    function ez(t) {
      return AM.ease(t)
    }

    function stop() {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0
      }
    }

    function to(y) {
      stop();
      var s = scrollY,
        d = y - s;
      if (Math.abs(d) < 2) return;
      var dur = Math.min(2400, Math.max(1000, Math.abs(d) * .7)),
        t0 = performance.now();
      H.style.scrollBehavior = 'auto';
      (function f(n) {
        var t = Math.min(1, (n - t0) / dur);
        scrollTo(0, s + d * ez(t));
        raf = t < 1 ? requestAnimationFrame(f) : 0
      })(t0);
    }

    function top(el) {
      return el.getBoundingClientRect().top + scrollY
    }

    function dest(el) {
      var v = el.getAttribute('data-scroll-to');
      if (v) {
        if (v === 'top') return 0;
        if (v === 'bottom') return H.scrollHeight - innerHeight;
        var q = document.querySelector(v);
        return q ? top(q) : null
      }
      var h = el.getAttribute('href');
      if (!h || h.indexOf('#') < 0) return null;
      var u;
      try {
        u = new URL(h, location.href)
      } catch (e) {
        return null
      }
      if (u.origin !== location.origin || u.pathname.replace(/\/+$/, '') !== location.pathname.replace(/\/+$/, '')) return null;
      if (!u.hash || u.hash === '#') return 0;
      var t = document.getElementById(decodeURIComponent(u.hash.slice(1)));
      return t ? top(t) - 48 : null
    }
    addEventListener('click', function(e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var el = e.target.closest && e.target.closest('[data-scroll-to],a[href*="#"]');
      if (!el) return;
      var y = dest(el);
      if (y == null) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      to(Math.max(0, Math.min(y, H.scrollHeight - innerHeight)));
    }, true);
    ['wheel', 'touchstart', 'keydown'].forEach(function(k) {
      addEventListener(k, stop, {
        passive: true
      })
    });
  })();
} catch (e) {
  console.error('Smooth scrolling', e);
}

/* ---- Project gallery videos play only when on screen ---- */
try {
  (function() {
    var d = document,
      io = 'IntersectionObserver' in window ? new IntersectionObserver(function(es) {
        es.forEach(function(e) {
          var v = e.target;
          if (e.isIntersecting) {
            var p = v.play();
            p && p.catch && p.catch(function() {})
          } else v.pause()
        })
      }, {
        rootMargin: '200px'
      }) : null;

    function snap(r, L) {
      function A(x) {
        return Math.abs(Math.log(r / x[0]))
      }
      var b = L[0];
      L.forEach(function(x) {
        if (A(x) < A(b)) b = x
      });
      return b
    }

    function fit(c, v) {
      var r = v.videoWidth / v.videoHeight;
      if (!r) return;
      var row = c.parentElement,
        n = row ? [].filter.call(row.children, function(e) {
          return e.classList.contains('gallery-cell') && getComputedStyle(e).display != 'none'
        }).length : 2;
      if (n != 1) return;
      var b = snap(r, [
        [16 / 9, '16 / 9', 'w'],
        [1.5, '3 / 2', 'w'],
        [4 / 3, '4 / 3', 'w'],
        [2, '2 / 1', 'w'],
        [1, '1 / 1', 'c'],
        [.8, '4 / 5', 'p']
      ]);
      c.style.aspectRatio = b[1];
      c.setAttribute('data-span', b[2])
    }

    function init() {
      d.querySelectorAll('[data-video]').forEach(function(c) {
        var u = (c.getAttribute('data-video') || '').trim();
        if (!u || c.querySelector('video')) return;
        var img = c.querySelector('img'),
          v = d.createElement('video');
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.setAttribute('playsinline', '');
        v.preload = 'metadata';
        v.src = u;
        if (img) {
          v.className = img.className.replace(/\bam-\w+/g, '');
          var s = img.currentSrc || img.src;
          if (s) v.poster = s
        }
        v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
        c.insertBefore(v, c.firstChild);
        if (img) img.style.visibility = 'hidden';
        v.addEventListener('loadedmetadata', function() {
          fit(c, v)
        });
        io ? io.observe(v) : (v.autoplay = true, v.play())
      })
    }
    d.readyState == 'loading' ? d.addEventListener('DOMContentLoaded', init) : init();
  })();
} catch (e) {
  console.error('Gallery videos', e);
}

/* ---- Red curtain loader (first arrival / browsers without morphs) ---- */
try {
  (function() {
    var d = document,
      D = d.documentElement,
      T = d.createElement('div'),
      B = d.createElement('div'),
      raf = 0,
      go = 0,
      V = 0,
      Z = T.style,
      Y = B.style;
    T.className = 'am-h t';
    B.className = 'am-h b';
    d.body.appendChild(T);
    d.body.appendChild(B);

    function R() {
      return [].slice.call(d.querySelectorAll('.title-row'))
    }

    function ez(t) {
      return window.AM ? AM.ease(t) : (t < .5 ? 4 * t * t * t : (t = 1 - t, 1 - 4 * t * t * t))
    }

    function ty(x) {
      return 'translateY(' + x + 'px)'
    }

    function H(v) {
      V = v;
      Z.display = Y.display = '';
      var x = v * (T.offsetHeight + 4);
      Z.transform = ty(-x);
      Y.transform = ty(x);
      if (v >= 1) Z.display = Y.display = 'none';
      return x
    }

    function P(x, k, o) {
      var h = T.offsetHeight;
      R().forEach(function(e) {
        var s = e.style;
        if (x === null) {
          s.transform = s.clipPath = '';
          return
        }
        s.transform = (e.classList.contains('bottom') ? 'rotate(180deg) ' : '') + ty(Math.max(0, h - e.offsetHeight - x) + k + (o || 0));
        s.clipPath = 'inset(0 0 ' + k + 'px 0)'
      })
    }

    function run(ms, f, cb) {
      cancelAnimationFrame(raf);
      var t0 = performance.now();
      (function s(n) {
        var p = Math.min(1, (n - t0) / ms);
        f(ez(p));
        if (p < 1) raf = requestAnimationFrame(s);
        else if (cb) cb()
      })(t0)
    }
    var rh = 60;

    function init() {
      Z.zIndex = Y.zIndex = '';
      H(0);
      P(0, rh)
    }

    function skip() {
      H(1);
      P(null);
      go = 1;
      D.classList.remove('am-hold', 'am-ld')
    }
    if (D.classList.contains('am-vt')) skip();
    else if (d.prerendering) {
      init();
      go = 1;
      d.addEventListener('prerenderingchange', function() {
        var f;
        try {
          f = sessionStorage.getItem('am-vt')
        } catch (e) {}
        if (f && window.AM && AM.vt) {
          D.classList.add('am-vt');
          skip()
        } else {
          go = 0;
          open()
        }
      }, {
        once: true
      })
    } else init();
    D.classList.remove('am-ld');

    function gate(cb) {
      cb()
    }
    // the same travel as everywhere else (AM.travel): f gets how far along (0..1, a little past it or before it)
    function trav(ms, wind, over, f, cb) {
      cancelAnimationFrame(raf);
      var t0 = performance.now(),
        A = window.AM;
      (function s(n) {
        var t = n - t0;
        f(A ? A.travel(t, ms, wind, over) : ez(Math.min(1, t / ms)), n);
        if (t < ms) raf = requestAnimationFrame(s);
        else if (cb) cb()
      })(t0)
    }
    // the names rise into the corners, carrying a little past and clicking back; then a wind-up (the names
    // nudged back towards the middle; the curtains stay put, so no white shows at the edges) before they open, and as each name reaches its corner it carries
    // on a touch past the edge and clicks back (AM.give), like the pages' menus
    var hit = 0,
      OV = -10;

    function lift(x, n) {
      var r = R()[0],
        y = r ? T.offsetHeight - r.offsetHeight - x : 1;
      if (!hit && y <= 0) hit = n;
      return hit && window.AM ? AM.give(n - hit, OV) : 0
    }

    function open() {
      if (go) return;
      go = 1;
      setTimeout(function() {
        trav(550, 0, 0.15, function(p) {
          P(0, rh * (1 - p))
        }, function() {
          setTimeout(function() {
            gate(function() {
              hit = 0;
              trav(1400, 0.03, 0, function(p, n) {
                var x = p * (T.offsetHeight + 4);
                H(Math.max(0, p));
                P(x, 0, lift(x, n))
              }, function() {
                P(null);
                D.classList.remove('am-hold');
                dispatchEvent(new Event('resize'))
              })
            })
          }, 150)
        })
      }, 100)
    }
    d.fonts && d.fonts.ready.then(open);
    setTimeout(open, 1500);
    d.addEventListener('click', function(e) {
      if (window.AM && AM.vt) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || (a.target && a.target != '_self')) return;
      var u = new URL(a.href, location.href);
      if (u.origin != location.origin || (u.pathname == location.pathname && u.search == location.search)) return;
      e.preventDefault();
      Z.zIndex = Y.zIndex = 9550;
      D.classList.add('am-hold');
      var v = V;
      run(800 * v || 1, function(p) {
        H(v * (1 - p))
      }, function() {
        location.href = u.href
      })
    });
    addEventListener('pageshow', function(e) {
      if (e.persisted) {
        if ((window.AM && AM.vt) || D.classList.contains('am-back')) {
          H(1);
          P(null);
          D.classList.remove('am-hold', 'am-ld');
          return
        }
        init();
        go = 0;
        open()
      }
    });
  })();
} catch (e) {
  console.error('Red curtain loader', e);
}

/* ---- Shorten corner titles if they would collide with the top bar ---- */
try {
  (function() {
    function leaf(re) {
      var r = null;
      [].some.call(document.querySelectorAll('body *'), function(e) {
        if (!e.children.length && !e.closest('.title-row') && re.test(e.textContent)) {
          r = e;
          return true
        }
      });
      return r
    }
    var nav = [];

    function fit() {
      if (!nav.length) nav = [leaf(/aurora\s+moruzzi/i), leaf(/\b(GMT|BST)\b/)].filter(Boolean);
      var ps = [];
      [].forEach.call(document.querySelectorAll('.title-row p'), function(p) {
        if (!p.dataset.full) p.dataset.full = p.textContent.trim();
        if (p.textContent !== p.dataset.full) {
          p.textContent = p.dataset.full;
          p.removeAttribute('data-am-split')
        }
        ps.push(p)
      });
      if (!ps.length || !nav.length) return;
      var hit = ps.some(function(p) {
        var a = p.getBoundingClientRect();
        return nav.some(function(n) {
          var b = n.getBoundingClientRect();
          return a.left < b.right + 24 && a.right > b.left - 24 && a.top < b.bottom + 4 && a.bottom > b.top - 4
        })
      });
      if (hit) ps.forEach(function(p) {
        p.textContent = ({
          'House of Joy': 'HoJ'
        })[p.dataset.full] || p.dataset.full.slice(0, 3);
        p.removeAttribute('data-am-split')
      })
    }
    var t;

    function q() {
      clearTimeout(t);
      t = setTimeout(fit, 60)
    }

    function go() {
      fit();
      setTimeout(fit, 400);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      addEventListener('resize', q)
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  })();
} catch (e) {
  console.error('Shorten corner titles', e);
}

/* ---- Line the top bar text up with the corner titles ---- */
try {
  (function() {
    var d = document;

    function bl(e) {
      var x = [].filter.call(e.childNodes, function(c) {
        return c.nodeType == 3 && c.textContent.trim()
      })[0];
      if (!x) return e.getBoundingClientRect().bottom;
      var w = d.createElement('span'),
        i = d.createElement('i');
      i.style.cssText = 'display:inline-block;width:0;height:0';
      e.replaceChild(w, x);
      w.appendChild(x);
      w.appendChild(i);
      var y = i.getBoundingClientRect().bottom;
      e.replaceChild(x, w);
      return y
    }

    function lf(r) {
      return [].filter.call(r.querySelectorAll('*'), function(e) {
        return !e.children.length && e.textContent.trim()
      })[0]
    }

    function al() {
      var b = d.querySelector('.top-bar'),
        n = b && b.querySelector('.nav-info'),
        t = d.querySelector('.title-row:not(.bottom) p');
      if (!n || !t) return;
      var w = innerWidth > 767,
        bt = b.getBoundingClientRect().top,
        T = bl(t) - t.closest('.title-row').getBoundingClientRect().top;
      n.style.transform = '';
      n.style.marginTop = '';
      (w ? [].slice.call(n.children) : [n]).forEach(function(e) {
        e.style.transform = '';
        var l = lf(e);
        if (l) e.style.transform = 'translateY(' + (T - (bl(l) - bt)).toFixed(2) + 'px)'
      });
    }
    var k;

    function sc() {
      clearTimeout(k);
      k = setTimeout(al, 60)
    }
    addEventListener('resize', sc);
    addEventListener('load', function() {
      al();
      setTimeout(al, 1200);
      setTimeout(al, 3000)
    });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(al);
    d.readyState == 'loading' ? d.addEventListener('DOMContentLoaded', al) : al()
  })();
} catch (e) {
  console.error('Line up the top bar', e);
}

/* ---- Grey placeholder while images load ----
   A pulsing grey cover sits over each picture until it has loaded, then pulls away top to bottom, wiping the
   picture in. (A cover, not a clip on the picture itself: a clipped picture counts as hidden, and the
   browser wouldn't load it.) */
try {
  (function() {
    var d = document;

    function vis(e) {
      return e && getComputedStyle(e).display != 'none'
    }

    function hold(box, m) {
      if (!box || !vis(m) || box.classList.contains('am-sk')) return;
      if (getComputedStyle(box).position == 'static') box.style.position = 'relative';
      box.classList.add('am-sk');
      var done = 0;

      function show() {
        if (done) return;
        done = 1;
        requestAnimationFrame(function() {
          box.classList.add('am-shown');
          setTimeout(function() {
            box.classList.remove('am-sk', 'am-shown')
          }, 800)
        })
      }
      if (m.tagName == 'VIDEO') {
        if (m.readyState >= 2) show();
        else {
          m.addEventListener('loadeddata', show);
          m.addEventListener('error', show)
        }
        return
      }

      function ok() {
        (m.decode ? m.decode() : Promise.resolve()).then(show, show)
      }
      if (m.complete && m.naturalWidth) show();
      else {
        m.addEventListener('load', ok);
        m.addEventListener('error', show)
      }
    }

    function go() {
      [].forEach.call(d.querySelectorAll('.gallery-cell img'), function(i) {
        var c = i.closest('.gallery-cell'),
          b = c || i.parentElement,
          v = c && c.querySelector('video');
        hold(b, v && vis(v) ? v : i)
      })
    }
    d.readyState == 'loading' ? d.addEventListener('DOMContentLoaded', go) : go()
  })();
} catch (e) {
  console.error('Grey placeholder', e);
}

/* ---- Corner menus ----
   The page title sits in the top-left corner and, upside down, in the bottom-right. Each has a menu of the
   pages, always in the order Works, About, Contact, carrying on round from the page you're on.
   - Works, About, Contact (one page of three panels: js/panels.js): the menus are always open. Changing
     panel rolls them like a reel (roll), in step with the panels.
   - Project pages: a click on either title drops both menus in from off the screen, pushing the project's
     name to the bottom of the list (drop); a click anywhere else sends them back up. Picking a page spins
     the list to it (spin), then the page changes with its menu already in place. */
try {
(function () {
  var d = document, H = d.documentElement;
  var PAGES = [['Works', '/'], ['About', '/about'], ['Contact', '/contact']];
  var PANEL = { works: '/', about: '/about', contact: '/contact' };
  var shell = H.classList.contains('page-panels');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var E = function (t) { return window.AM ? AM.ease(t) : t; };
  var at, LIST;
  // the page showing, and the pages listed under its title (carrying on round from it)
  function setHere(path) {
    at = -1; PAGES.forEach(function (p, i) { if (p[1] === path) at = i; });
    LIST = at < 0 ? PAGES.slice() : PAGES.slice(at + 1).concat(PAGES.slice(0, at));
  }
  setHere(shell ? PANEL[H.dataset.panel] || '/' : null);
  function titleOf(row) { return row.querySelector(':scope > p, :scope > .title-style'); }
  // where an element sits down its corner, to the fraction of a pixel (the bottom corner is upside down)
  function lineOf(row) {
    var flip = row.classList.contains('bottom'), rr = row.getBoundingClientRect();
    return function (el) { var b = el.getBoundingClientRect(); return flip ? rr.bottom - b.bottom : b.top - rr.top; };
  }

  // Changing panel: the titles and lists now read from the new page (the roll has just shown exactly this)
  function setPage(path) {
    setHere(path);
    [].forEach.call(d.querySelectorAll('.title-row'), function (row) {
      var title = titleOf(row);
      if (title) { title.textContent = title.dataset.full = PAGES[at][0]; title.removeAttribute('data-am-split'); }
      [].forEach.call(row.querySelectorAll('.am-menu-link'), function (a, i) {
        a.href = LIST[i][1]; a.textContent = LIST[i][0]; a.setAttribute('aria-label', LIST[i][0]); a.removeAttribute('data-am-split');
        if (window.AMFlip) AMFlip.split(a);
      });
    });
  }

  // ---- the menus ----
  var drops = [];
  function anyOpen() { return drops.some(function (x) { return x.isOpen(); }); }
  function dropAll(on) { if (on) prefetch(); drops.forEach(function (x) { x.to(on ? 1 : 0); }); }
  var fetched = false;
  function prefetch() {                                        // (opening a menu fetches the pages ahead)
    if (fetched) return; fetched = true;
    PAGES.forEach(function (p) { var l = d.createElement('link'); l.rel = 'prefetch'; l.href = p[1]; d.head.appendChild(l); });
  }

  function build(row) {
    var title = titleOf(row);
    if (!title || row.querySelector('.am-menu')) return;
    row.setAttribute('aria-label', 'Menu'); row.tabIndex = 0;
    var menu = d.createElement('nav');
    menu.className = 'am-menu'; menu.setAttribute('aria-label', 'Pages');
    LIST.forEach(function (p, i) {
      var a = d.createElement('a');
      a.href = p[1]; a.className = 'am-menu-link title-style'; a.textContent = p[0];
      a.style.setProperty('--i', i); a.style.setProperty('--r', LIST.length - 1 - i);
      menu.appendChild(a);
    });
    row.appendChild(menu);
    if (shell && at > -1) title.textContent = title.dataset.full = PAGES[at][0];

    // even spacing: the gap from the title to the first page equals the gap between pages
    function place() {
      var gap = Math.round(title.offsetHeight * 0.3);
      menu.style.top = (title.offsetTop + title.offsetHeight) + 'px';
      menu.style.paddingTop = menu.style.gap = gap + 'px';
      menu.style.left = (title.offsetLeft - 24) + 'px';
      menu.style.paddingLeft = menu.style.paddingRight = '24px';
    }
    place();
    addEventListener('resize', place);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(place);

    menu.addEventListener('click', function (e) {
      var link = e.target.closest('.am-menu-link');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); e.stopPropagation();
      if (shell) { if (window.AMPanels) AMPanels.go(link.getAttribute('href')); }
      else go(link);
    }, true);

    if (shell) {
      // Always open. (On a first visit the curtain opens and the titles slide in first; then the pages flip
      // in. Arriving from a project's spin they're simply there already.)
      row.classList.add('is-pinned');
      row.addEventListener('click', function (e) { if (!e.target.closest('.am-menu-link')) { e.preventDefault(); e.stopPropagation(); } }, true);
      var spun = null; try { spun = sessionStorage.getItem('am-spun'); sessionStorage.removeItem('am-spun'); } catch (_) {}
      if (spun) { row.classList.add('am-instant'); setTimeout(function () { row.classList.remove('am-instant'); }, 1200); }
      var open = function () { place(); row.classList.add('is-open'); };
      if (!H.classList.contains('am-hold')) open();
      else new MutationObserver(function (_, o) { if (!H.classList.contains('am-hold')) { o.disconnect(); open(); } }).observe(H, { attributes: true, attributeFilter: ['class'] });
      return;
    }

    // Project pages: the drop. Shut, the pages wait off the screen, where opening the project pushed them;
    // open, they sit in the title's place and the name is pushed down to the line below the last of them.
    // u: 0 shut .. 1 open; the name is pushed by the last page, so it moves only once that reaches it.
    row.classList.add('am-drop');
    var u = 0, tw = null, G = null;
    function geo() {
      menu.style.translate = title.style.translate = '';
      var links = [].slice.call(menu.children), n = links.length, mt = menu.offsetTop;
      var ys = links.map(function (a) { return mt + a.offsetTop; }), ty = title.offsetTop;
      return { n: n, ys: ys, ty: ty, pitch: n > 1 ? (ys[n - 1] - ys[0]) / (n - 1) : ys[0] - ty,
        open: ty - ys[0], shut: -16 - ys[n - 1] - links[n - 1].offsetHeight };
    }
    function apply() {
      if (!G) G = geo();
      var m = G.shut + (G.open - G.shut) * u, push = Math.max(0, G.ys[G.n - 1] + m + G.pitch - G.ty);
      menu.style.translate = '0 ' + m.toFixed(2) + 'px';
      title.style.translate = push > 0.01 ? '0 ' + push.toFixed(2) + 'px' : '';
    }
    // opening or shutting, from still: first a little wind-up the other way (anticipation): opening, the
    // name lifts a touch before the list drops onto it; shutting, the list sinks a touch before going up
    function to(target) {
      row.classList.toggle('is-open', target === 1);
      var moving = tw && !tw.stop;
      if (tw) tw.stop = true;
      var from = u, ms = reduce ? 1 : 700 * Math.abs(target - from) + 1, t0 = performance.now(), me = tw = { stop: false };
      var wind = moving || reduce || Math.abs(target - from) < 0.5 ? 0 : AM.PULL;
      (function f(now) {
        if (me.stop) return;
        var t = now - t0, w = AM.pull(t / wind);
        if (t < wind) {
          if (target === 1) { apply(); title.style.translate = '0 ' + AM.give(t, -9).toFixed(2) + 'px'; }
          else { u = 1 + 0.09 * w; apply(); }
          requestAnimationFrame(f); return;
        }
        if (wind && !me.from) { me.from = true; from = u; }
        // (opening from shut, the list carries on a touch past open, pushing the name, then clicks back)
        var over = target === 1 && from < 0.5 && !reduce ? 0.08 : 0, k = Math.min(1, (t - wind) / (ms + (over ? AM.CLICK : 0)));
        u = from + (target - from) * (over ? AM.travel(t - wind, ms + AM.CLICK, 0, over) : E(k)); apply();
        if (target === 1 && wind && !title.style.translate) {     // (the lift clicks back as the list sets off)
          var lift = AM.give(t, -9);
          if (lift) title.style.translate = '0 ' + lift.toFixed(2) + 'px';
        }
        if (k < 1) requestAnimationFrame(f);
      })(t0);
    }
    apply();
    addEventListener('resize', function () { G = null; apply(); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { G = null; apply(); });
    addEventListener('pageshow', function (e) {                // back to this page: the list put away again
      if (!e.persisted) return;
      row.classList.remove('is-spinning', 'is-open');
      [].forEach.call(row.querySelectorAll('.am-spin'), function (w) { w.remove(); });
      if (tw) tw.stop = true; u = 0; G = null; apply();
    });

    // The spin: the list as one column of words, seen through a window that ends under the last line. It
    // winds up (pulled down a little), then is flung round, carrying on a little past, and clicks back dead (one rebound): the project's name rises over the top and off, the pages roll round, and it lands with the
    // page you picked on top and the pages after it below: exactly that page's own menu, to the fraction of a
    // pixel. A tick sounds as each page reaches the top; once the name has gone, the window closes up from
    // four lines to three.
    function spin(label, done) {
      if (tw) tw.stop = true;
      u = 1; G = null; apply();
      var n = G.n, pitch = G.pitch, names = LIST.map(function (p) { return p[0]; }), k = names.indexOf(label);
      if (k < 0 || reduce) { done(); return; }
      var target = n + 1 + k, seq = names.concat([title.textContent.trim()]);
      for (var i = 0; seq.length < target + n; i++) seq.push(names[i % n]);
      // every word's place: the first ones where the open list shows them, the last ones exactly on the
      // lines of this page's title and menu at rest (where the next page draws its own)
      menu.style.translate = title.style.translate = '';
      var line = lineOf(row), lines = [title].concat([].slice.call(menu.children)).map(line);
      var rr = row.getBoundingClientRect(), tr = title.getBoundingClientRect();
      var left = row.classList.contains('bottom') ? rr.right - tr.right : tr.left - rr.left;
      apply();
      var win = d.createElement('span'), col = d.createElement('span');
      win.className = 'am-spin'; win.setAttribute('aria-hidden', 'true'); col.className = 'am-spin-col';
      win.style.height = (G.ty + n * pitch + title.offsetHeight + 2) + 'px';
      seq.forEach(function (w, i) {
        var el = d.createElement('span'), top;
        if (i < n) top = lines[i + 1] - lines[1] + lines[0];
        else if (i === n) top = lines[n] - lines[1] + lines[0] + pitch;
        else if (i >= target) top = lines[i - target] + target * pitch;
        else top = lines[0] + i * pitch;
        el.className = 'title-style am-turn'; el.textContent = w;
        el.style.left = left + 'px'; el.style.top = top + 'px';
        col.appendChild(el);
      });
      win.appendChild(col); row.appendChild(win);
      row.classList.add('is-spinning');
      // the whole spin as one travel: wound up a third of a line the wrong way, flung round, carried a third
      // of a line past, then clicked back onto the page's own lines
      var y = 0, v = 0, DUR = 900, WIND = 0.3 / target, OVER = 0.3 / target, t0 = performance.now(), last = t0, ticks = 0, passed = 0;
      var loud = row === drops[0].row;                         // (one tick for both corners)
      (function f(now) {
        var ms = now - t0, y0 = y;
        y = target * AM.travel(ms, DUR, WIND, OVER);
        v = (y - y0) / Math.max(0.001, (now - last) / 1000); last = now;
        var shut = Math.max(0, Math.min(1, (y - n) / (target - n)));
        col.style.translate = '0 ' + (-y * pitch).toFixed(2) + 'px';
        // (the mask gives way exactly as far as the words carry past their lines, at the top as they overshoot
        // and at the bottom in the wind-up, so the bounce is never cropped)
        var past = Math.max(0, y - target) * pitch, back = Math.max(0, -y) * pitch;
        win.style.clipPath = 'inset(' + (G.ty - 3 - past).toFixed(2) + 'px -100vw ' + (shut * pitch - back).toFixed(2) + 'px -100vw)';
        var top = Math.floor(y + 0.5);
        if (top > passed && top <= target) { passed = top; ticks++; if (loud && window.AMClick) AMClick(0.28 + 0.1 * Math.min(1, Math.abs(v) / 12), 1 + ticks * 0.035); }
        if (ms >= DUR) { col.style.translate = '0 ' + (-target * pitch).toFixed(2) + 'px'; if (loud && window.AMTap) AMTap(); done(); return; }
        requestAnimationFrame(f);
      })(t0);
    }
    drops.push({ row: row, to: to, spin: spin, isOpen: function () { return row.classList.contains('is-open'); } });

    row.addEventListener('click', function (e) {
      if (e.target.closest('.am-menu-link')) return;
      e.preventDefault(); e.stopPropagation();
      dropAll(!anyOpen());
    }, true);
    row.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') dropAll(false);
      if ((e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); dropAll(!anyOpen()); }
    });
  }

  // Picking a page on a project page: both lists spin to it (the page loading behind the spin), then the
  // page changes; it swipes in with its menus already in place (js/head.js: am-swipe)
  var switching = false;
  addEventListener('pageshow', function (e) { if (e.persisted) switching = false; });
  function go(link) {
    if (switching) return;
    switching = true;
    var label = link.getAttribute('aria-label') || link.textContent.trim(), left = drops.length;
    try { sessionStorage.setItem('am-menu', '1'); sessionStorage.setItem('am-swipe', '1'); sessionStorage.setItem('am-spun', '1'); } catch (_) {}
    [].forEach.call(d.querySelectorAll('.title-row'), function (r) { r.classList.remove('lh-red', 'lh-white'); });
    if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
      var sr = d.createElement('script'); sr.type = 'speculationrules';
      sr.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: [link.href], eagerness: 'immediate' }] });
      d.head.appendChild(sr);
    }
    drops.forEach(function (x) { x.spin(label, function () { if (--left === 0) location.href = link.href; }); });
  }
  // a click anywhere else puts a project's menus away
  d.addEventListener('click', function (e) { if (anyOpen() && !(e.target.closest && e.target.closest('.title-row'))) dropAll(false); }, true);

  // ---- the roll (changing panel) ----
  // Where the capital letters sit in a title's line: the window the words pass through is cut to exactly
  // that band, so the word leaving and the word arriving touch as they pass, with no gap between them
  var capCv = null;
  function capBand(title, cs) {
    try {
      capCv = capCv || d.createElement('canvas').getContext('2d');
      capCv.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var m = capCv.measureText('H'), a = m.fontBoundingBoxAscent, dsc = m.fontBoundingBoxDescent, ch = m.actualBoundingBoxAscent;
      var lh = parseFloat(cs.lineHeight) || title.offsetHeight, padTop = parseFloat(cs.paddingTop) || 0;
      if (!a || !ch) throw 0;
      return { off: padTop + (lh - (a + dsc)) / 2 + a - ch - 1, h: ch + 2 };
    } catch (_) { return { off: 0, h: title.offsetHeight }; }
  }
  // The reel: a corner's title and pages as one column of words (written out twice, so it can go round),
  // seen through one window the height of the menu. It moves s lines up (going back: down) in one piece,
  // each word ending exactly on its line of the new menu.
  function reel(row, s, dir) {
    var title = titleOf(row), menu = row.querySelector('.am-menu');
    if (!title || !menu) return null;
    var stack = [title.textContent.trim()].concat([].map.call(menu.children, function (a) { return a.getAttribute('aria-label') || a.textContent.trim(); }));
    var n = stack.length, cs = getComputedStyle(title), band = capBand(title, cs);
    var tops = [title].concat([].slice.call(menu.children)).map(lineOf(row));
    var pitch = n > 1 ? (tops[n - 1] - tops[0]) / (n - 1) : title.offsetHeight;
    var w = d.createElement('span'), col = d.createElement('span'), anims = [];
    w.className = 'am-turn-window'; w.setAttribute('aria-hidden', 'true'); col.className = 'am-turn-reel';
    w.style.cssText = 'left:' + title.offsetLeft + 'px;top:' + (tops[0] + band.off) + 'px;height:' + (tops[n - 1] - tops[0] + band.h) + 'px;color:' + cs.color;
    var a = dir !== -1 ? 0 : -n * pitch;
    for (var k = 0; k < 2 * n; k++) {
      var word = d.createElement('span'), y = tops[k % n] - tops[0] - band.off + Math.floor(k / n) * n * pitch;
      var end = k >= s && k < s + n ? tops[k - s] - tops[0] - band.off : y - s * pitch;
      word.className = 'title-style am-turn'; word.textContent = stack[k % n];
      word.style.lineHeight = cs.lineHeight; word.style.top = y + 'px';
      col.appendChild(word);
      anims.push(word.animate([{ transform: 'translateY(' + a + 'px)' }, { transform: 'translateY(' + (end - y) + 'px)' }], { duration: 1000, easing: 'linear', fill: 'both' }));
    }
    w.appendChild(col); row.appendChild(w);
    row.classList.add('is-turning');
    anims.forEach(function (x) { x.pause(); x.currentTime = 0; });
    return { set: function (p) { anims.forEach(function (x) { x.currentTime = p * 1000; }); }, done: function () { w.remove(); row.classList.remove('is-turning'); } };
  }
  // the reels of both corners, driven by the panels: set(p) puts them p of the way (0..1); done() clears up
  function roll(s, dir) {
    var reels = [].map.call(d.querySelectorAll('.title-row'), function (row) { return reel(row, s, dir); }).filter(Boolean);
    return {
      set: function (p) { p = Math.max(0, Math.min(1, p)); reels.forEach(function (r) { r.set(p); }); },
      done: function () { reels.forEach(function (r) { r.done(); }); }
    };
  }

  function init() {
    [].forEach.call(d.querySelectorAll('.title-row'), build);
    window.AMNav = { roll: roll, set: setPage };
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (e) { console.error('Corner menus', e); }


/* ---- Flips: letters turn over like a split-flap board ----
   The site's motion is the flip: cards flip, and so do letters. Text that should flip is split into
   one span per letter (.am-ch, numbered --c). Menu pages flip in letter by letter, links and buttons
   flip their letters on hover, the clock flips only the digits that change, and AMFlip.to() flips
   any split text over to new words. */
try {
(function () {
  var d = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Split an element's words into one span per letter. Works through nested markup (a label with an
  // arrow next to it, say), leaving icons alone. Links and buttons keep their name for screen readers.
  function split(el) {
    if (!el || el.hasAttribute('data-am-split')) return el;
    var c = 0, interactive = el.matches('a,button') || !!el.closest('a,button');
    var host = el.closest('a,button') || el;
    if (interactive && !host.getAttribute('aria-label')) host.setAttribute('aria-label', host.textContent.replace(/\s+/g, ' ').trim());
    var walker = d.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      return n.nodeValue.trim() && !(n.parentNode.closest && n.parentNode.closest('svg,.am-w')) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } });
    var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var f = d.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { f.appendChild(d.createTextNode(' ')); return; }
        var w = d.createElement('span'); w.className = 'am-w';
        if (interactive) w.setAttribute('aria-hidden', 'true');
        for (var i = 0; i < part.length; i++) {
          var s = d.createElement('span'); s.className = 'am-ch'; s.textContent = part[i]; s.style.setProperty('--c', c++);
          w.appendChild(s);
        }
        f.appendChild(w);
      });
      node.parentNode.replaceChild(f, node);
    });
    el.setAttribute('data-am-split', '');
    kern(el);
    el.style.setProperty('--n', c);
    el.classList.add('am-split');
    return el;
  }
  // Splitting a word into one box per letter loses the font's kerning (the small adjustments between
  // particular pairs, like "AV"), which made the same title look differently spaced on different pages.
  // Measure each pair's kerning with the same font and put it back as a margin.
  var kctx = null;
  function kern(el) {
    var cs = chars(el); if (cs.length < 2) return;
    var st = getComputedStyle(cs[0]);
    kctx = kctx || d.createElement('canvas').getContext('2d');
    kctx.font = st.fontStyle + ' ' + st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily;
    if ('fontKerning' in kctx) kctx.fontKerning = 'normal';
    var up = st.textTransform === 'uppercase';
    function w(s) { return kctx.measureText(up ? s.toUpperCase() : s).width; }
    for (var i = 0; i < cs.length - 1; i++) {
      var a = cs[i].textContent, b = cs[i + 1].textContent;
      cs[i].style.marginRight = (cs[i].parentNode === cs[i + 1].parentNode ? (w(a + b) - w(a) - w(b)).toFixed(2) : 0) + 'px';
    }
  }
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { [].forEach.call(d.querySelectorAll('[data-am-split]'), kern); });
  function chars(el) { return [].slice.call(el.querySelectorAll('.am-ch')); }
  // flip every letter over once (a full turn), starting from the left
  function spin(el) {
    if (reduce) return;
    split(el);
    chars(el).forEach(function (s, i) {
      s.getAnimations().forEach(function (a) { a.cancel(); });
      s.style.removeProperty('color');
      s.animate([{ transform: 'perspective(600px) rotateX(0deg)' }, { transform: 'perspective(600px) rotateX(-360deg)' }],
        { duration: 520, delay: i * 22, easing: AM.css });
    });
  }
  // flip the text over to new words: only the letters that change turn
  function to(el, text) {
    var cs = chars(el);
    if (cs.length !== text.replace(/\s+/g, '').length || reduce) {
      el.classList.remove('am-split'); el.removeAttribute('data-am-split'); el.textContent = text; split(el); return;
    }
    var k = 0;
    text.split('').forEach(function (ch) {
      if (/\s/.test(ch)) return;
      var s = cs[k++];
      if (s.textContent === ch) return;
      var a = s.animate([{ transform: 'perspective(600px) rotateX(0deg)' }, { transform: 'perspective(600px) rotateX(90deg)' }], { duration: 160, delay: (k - 1) * 30, easing: AM.cssIn, fill: 'forwards' });
      a.onfinish = function () {
        s.textContent = ch; a.cancel();
        s.animate([{ transform: 'perspective(600px) rotateX(-90deg)' }, { transform: 'perspective(600px) rotateX(0deg)' }], { duration: 260, easing: AM.cssOut });
      };
    });
    el.setAttribute('aria-label', text.trim());
  }
  window.AMFlip = { split: split, spin: spin, to: to };

  /* ONE HOVER, everywhere. Anything you can click that's made of words (links, buttons, the corner
     titles and their menus, labels, the email, the toggle) does the same thing when you point at it:
     its letters flip over once, and it turns red (white where the background is red).
     Pictures (the carousel cards) are left alone, and so is anything not clickable. */
  var HOVER = 'a[href], button, .title-row > .title-style';
  function bgAt(el) {
    var r = el.getBoundingClientRect(), els = d.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    for (var i = 0; i < els.length; i++) {
      var e = els[i]; if (el.contains(e) || e.closest('.cursor-wrapper')) continue;
      var m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g); if (m && !(m.length > 3 && +m[3] === 0)) return m;
    }
    return getComputedStyle(d.documentElement).backgroundColor.match(/[\d.]+/g);
  }
  function onRed(el) { var m = bgAt(el); return m && +m[0] > 170 && +m[1] < 90 && +m[2] < 90; }
  function target(node) {
    var el = node && node.closest && node.closest(HOVER);
    if (!el) return null;
    if (el.closest('.fc-slide, .am-deal-next') || el.querySelector('img,video')) return null;   // pictures, cards
    if (el.closest('.fc-toggle')) return null;                                     // the toggle: its pill slides to whatever you point at instead
    if (el.classList.contains('am-menu-link') && !el.closest('.is-open')) return null;
    return el;
  }
  /* PEEK: the hover is like lifting a card to peek at its other side. The colour (red, or white on
     red backgrounds) slides across the word from the side the pointer came in, stays while you're on
     it, and slides on out the side you leave by, so it follows your hand in one continuous movement.
     The corner titles are the two corners of one card: point at one and its upside-down twin peeks
     too, mirrored, like a real card's indices. (The sliding colour is a three-band gradient clipped to
     the text: base | colour | base, slid from the right band through the colour to the left one.) */
  var lastX = null, moveDX = 0;
  d.addEventListener('mousemove', function (e) { if (lastX !== null) moveDX = e.clientX - lastX; lastX = e.clientX; }, { passive: true });
  function flipped(el) { return !!el.closest('.title-row.bottom, .card-corner-bottom'); } // drawn upside down
  function prep(el, base, hover) {
    el.style.setProperty('--pka', base); el.style.setProperty('--pkb', hover);
    var cs = chars(el);
    if (cs.length) {
      var first = cs[0], last = cs[cs.length - 1], w = last.offsetLeft + last.offsetWidth - first.offsetLeft;
      el.style.setProperty('--pkw', w + 'px');
      cs.forEach(function (c) { c.style.setProperty('--x', (c.offsetLeft - (cs[0].offsetLeft)) + 'px'); });
    }
    el.classList.add('am-peek');
  }
  // The slide animates background-position directly (on each letter for split words): animating a
  // custom property instead left Chrome skipping repaints, so menu pages kept their old colour.
  function pos(el, l, v) {
    if (l === el) return (v * 100) + '% 0';
    var w = parseFloat(el.style.getPropertyValue('--pkw')) || 0, x = parseFloat(l.style.getPropertyValue('--x')) || 0;
    return (-(v * 2 * w) - x) + 'px 0';
  }
  function layers(el) { var cs = chars(el); return cs.length ? cs : [el]; }
  function now(el) {
    var a = (el._pk || [])[0];
    if (!a || !el._pkFrom && el._pkFrom !== 0) return el._pkAt == null ? 1 : el._pkAt;
    var p = a.effect.getComputedTiming().progress; if (p == null) p = 1;
    return el._pkFrom + (el._pkTo - el._pkFrom) * p;
  }
  function slide(el, from, to, done) {
    (el._pk || []).forEach(function (a) { a.cancel(); });
    var opts = { duration: reduce ? 1 : 320, easing: AM.css, fill: 'forwards' };
    el._pkFrom = from; el._pkTo = to; el._pkAt = to;
    el._pk = layers(el).map(function (l) { return l.animate([{ backgroundPosition: pos(el, l, from) }, { backgroundPosition: pos(el, l, to) }], opts); });
    if (done) el._pk[0].onfinish = done;
  }
  // dir: +1 = the pointer is travelling rightwards (on screen)
  function peekIn(el, dir) {
    if (flipped(el)) dir = -dir;
    var going = el.classList.contains('am-peek'), from = going ? now(el) : (dir > 0 ? 1 : 0);
    if (!going) prep(el, getComputedStyle(el).color, onRed(el) ? 'rgb(248, 251, 248)' : 'rgb(232, 25, 0)');
    el._pkOn = true;
    slide(el, from, 0.5);
  }
  function peekOut(el, dir) {
    if (!el.classList.contains('am-peek')) return;
    if (flipped(el)) dir = -dir;
    el._pkOn = false;
    slide(el, now(el), dir > 0 ? 0 : 1, function () {
      if (el._pkOn) return;
      (el._pk || []).forEach(function (a) { a.cancel(); });
      el.classList.remove('am-peek', 'lh-red', 'lh-white'); el._pkFrom = el._pkTo = el._pkAt = null; el._pk = [];
      ['--pka', '--pkb', '--pkw'].forEach(function (k) { el.style.removeProperty(k); });
    });
  }
  function twin(el) {
    if (!el.matches('.title-row > .title-style')) return null;
    var row = el.closest('.title-row'), other = d.querySelector(row.classList.contains('bottom') ? '.title-row:not(.bottom) > .title-style' : '.title-row.bottom > .title-style');
    return other && other !== el ? other : null;
  }
  function dirFor(e, el) {
    if (Math.abs(moveDX) > 0.5) return moveDX > 0 ? 1 : -1;
    var r = el.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? 1 : -1;
  }
  var current = null;
  function leave(dir) {
    if (!current) return;
    var el = current; current = null;
    dir = dir || (moveDX >= 0 ? 1 : -1);
    peekOut(el, dir);
    var tw = twin(el); if (tw) peekOut(tw, dir);
  }
  function init() {
    // pre-split the words that animate before anyone points at them (menus, the toggle)
    [].forEach.call(d.querySelectorAll('.am-menu-link, .fc-toggle button'), split);
    // the clock: split so its digits can flip as the minutes change
    [].forEach.call(d.querySelectorAll('.top-bar *'), function (el) { if (!el.children.length && /^\s*UK\s*—/.test(el.textContent)) split(el); });
    if (!matchMedia('(hover: hover)').matches) return;
    d.addEventListener('mouseover', function (e) {
      var el = target(e.target);
      if (el === current) return;
      var dir = dirFor(e, el || d.body);
      leave(dir);
      if (!el) return;
      current = el;
      peekIn(el, dir);
      var tw = twin(el); if (tw) peekIn(tw, dir);
      // icons beside the words (arrows) take the colour too
      if (!el.closest('.title-row') || el.closest('.am-menu')) el.classList.add(onRed(el) ? 'lh-white' : 'lh-red');
    }, { passive: true });
    d.addEventListener('mouseleave', function () { leave(); });
    addEventListener('scroll', function () { if (current && !current.matches(':hover')) leave(); }, { passive: true });
    // switching Case studies / Archive: both labels flip as the pill moves
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.fc-toggle button');
      if (b && b.getAttribute('aria-selected') !== 'true') { leave(); [].forEach.call(b.parentNode.querySelectorAll('button'), spin); }
    }, true);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (e) { console.error('Flips', e); }

/* ---- Contact: the clock panel (a rectangle; it began as a square) ----
   Each place sits on the edge of the square where its local time points: midnight at the top centre,
   going round clockwise once a day. Its label turns to follow that edge (upright along the top, on
   its side down the right, upside down along the bottom, on its side up the left), with the time on
   the outside and the place on the inside. Labels that would overlap on the same edge step inwards. */
try {
(function () {
  var d = document;
  function parts(tz, now) {
    var o = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false, timeZoneName: 'short' })
      .formatToParts(now).forEach(function (x) { o[x.type] = x.value; });
    return { h: (+o.hour) % 24, m: +o.minute, zone: o.timeZoneName };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function place(sq) {
    if (sq._emerging && !sq.classList.contains('is-ready')) return;   // (coming out from the centre: leave them be)
    // works for any rectangle, not just a square
    var now = new Date(), W = sq.clientWidth, H = sq.clientHeight, hw = W / 2, hh = H / 2, inset = Math.max(10, Math.min(W, H) * 0.035), gap = Math.max(6, Math.min(W, H) * 0.02);
    var labels = [].slice.call(sq.querySelectorAll('.tz-label:not(.tz-cursor)')), placed = [];
    labels.forEach(function (el) {
      var p = parts(el.getAttribute('data-tz'), now), mins = p.h * 60 + p.m;
      var time = el.querySelector('.tz-time'), city = el.querySelector('.tz-city');
      var txt = pad(p.h) + ':' + pad(p.m);
      if (time.textContent !== txt && time.getAttribute('aria-label') !== txt) { if (window.AMFlip && time.querySelector('.am-ch')) AMFlip.to(time, txt); else time.textContent = txt; }
      if (el.hasAttribute('data-home') && city.textContent !== p.zone) city.textContent = p.zone;
      // where the time points: angle from the top, clockwise; then out to the edge of the square
      var a = mins / 1440 * Math.PI * 2, dx = Math.sin(a), dy = -Math.cos(a);
      var k = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
      var x = hw + dx * k, y = hh + dy * k, edge;
      if (Math.abs(dy) * hw >= Math.abs(dx) * hh) edge = dy < 0 ? 'top' : 'bottom'; else edge = dx > 0 ? 'right' : 'left';
      var w = el.offsetWidth, ht = el.offsetHeight;
      // keep the label on its edge, clear of the corners
      var horiz = edge === 'top' || edge === 'bottom', along = horiz ? x : y, lo = inset + w / 2, hi = (horiz ? W : H) - inset - w / 2;
      along = Math.min(hi, Math.max(lo, along));
      // step inwards if it would overlap a label already on this edge
      var depth = inset;
      placed.forEach(function (q) { if (q.edge === edge && Math.abs(q.along - along) < (q.w + w) / 2 + 4 && q.depth + q.ht + gap > depth) depth = Math.max(depth, q.depth + q.ht + gap); });
      placed.push({ edge: edge, along: along, w: w, ht: ht, depth: depth });
      // position the label's top-left corner, then turn it so its top faces the edge
      var L, T, R;
      if (edge === 'top') { L = along - w / 2; T = depth; R = 0; }
      else if (edge === 'right') { L = W - depth; T = along - w / 2; R = 90; }
      else if (edge === 'bottom') { L = along + w / 2; T = H - depth; R = 180; }
      else { L = depth; T = along + w / 2; R = -90; }
      el.style.left = L + 'px'; el.style.top = T + 'px'; el.style.transform = 'rotate(' + R + 'deg)';
      el.setAttribute('aria-label', city.textContent + ' ' + txt);
    });
    if (!sq.classList.contains('is-ready')) emerge(sq);
  }
  // The first time the panel is on screen, the places come out from its centre to their edges (rather than
  // simply appearing there), one after another
  function emerge(sq) {
    var H = d.documentElement;
    if (sq._emerging || !sq.clientWidth || (H.classList.contains('page-panels') && H.dataset.panel !== 'contact')) return;
    if (H.classList.contains('am-hold')) {                     // (still behind the loading curtain: wait for it to open)
      if (!sq._waiting) { sq._waiting = true; new MutationObserver(function (_, o) { if (!H.classList.contains('am-hold')) { o.disconnect(); setTimeout(function () { place(sq); }, 250); } }).observe(H, { attributes: true, attributeFilter: ['class'] }); }
      return;
    }
    sq._emerging = true;
    var labels = [].slice.call(sq.querySelectorAll('.tz-label:not(.tz-cursor)')), to = labels.map(function (el) { return [el.style.left, el.style.top, el.style.transform]; });
    var cx = sq.clientWidth / 2, cy = sq.clientHeight / 2;
    labels.forEach(function (el) { el.style.left = (cx - el.offsetWidth / 2) + 'px'; el.style.top = (cy - el.offsetHeight / 2) + 'px'; el.style.transform = 'none'; });
    sq.offsetWidth;                                            // (start them there: drawn there for a frame first,
    requestAnimationFrame(function () { requestAnimationFrame(function () {   // as the panel may only just be showing)
      sq.classList.add('is-ready');
      labels.forEach(function (el, i) { el.style.transitionDelay = (i * 0.035) + 's'; el.style.left = to[i][0]; el.style.top = to[i][1]; el.style.transform = to[i][2]; });
      setTimeout(function () { labels.forEach(function (el) { el.style.transitionDelay = ''; }); }, 1200);
    }); });
  }
  function init() {
    var sq = d.querySelector('[data-tz-square]');
    if (!sq) return;
    [].forEach.call(sq.querySelectorAll('.tz-time'), function (t) { t.textContent = '00:00'; });
    place(sq);
    // split the times so their digits flip as the minutes change
    setTimeout(function () { if (window.AMFlip) [].forEach.call(sq.querySelectorAll('.tz-time'), AMFlip.split); place(sq); }, 50);
    var ms = 60000 - (Date.now() % 60000);
    setTimeout(function () { place(sq); setInterval(function () { place(sq); }, 60000); }, ms + 50);
    var rt; addEventListener('resize', function () { if (!sq.classList.contains('is-ready')) place(sq); clearTimeout(rt); rt = setTimeout(function () { place(sq); }, 80); });
    // and whenever the panel itself changes size (it can settle after the page has loaded), so no place is
    // left where the panel's edge used to be
    if (window.ResizeObserver) { var lw = 0, lh = 0; new ResizeObserver(function () { if (sq.clientWidth === lw && sq.clientHeight === lh) return; lw = sq.clientWidth; lh = sq.clientHeight; place(sq); }).observe(sq); }
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { place(sq); });
  }

  /* Pointing into the panel: the place where it's the time you're pointing at. The panel is a 24-hour
     clock face (midnight at the top, round clockwise), so the angle from its centre to the cursor is a
     time of day; a label follows the cursor with the place in the world where it is about that time now,
     and its real local time. (Only with a mouse or trackpad.) */
  var WORLD = [
    ['Pago Pago', 'Pacific/Pago_Pago'], ['Honolulu', 'Pacific/Honolulu'], ['Anchorage', 'America/Anchorage'],
    ['Los Angeles', 'America/Los_Angeles'], ['Denver', 'America/Denver'], ['Mexico City', 'America/Mexico_City'],
    ['New York', 'America/New_York'], ['Halifax', 'America/Halifax'], ["St John's", 'America/St_Johns'],
    ['São Paulo', 'America/Sao_Paulo'], ['South Georgia', 'Atlantic/South_Georgia'], ['Azores', 'Atlantic/Azores'],
    ['Reykjavík', 'Atlantic/Reykjavik'], ['London', 'Europe/London'], ['Paris', 'Europe/Paris'], ['Lagos', 'Africa/Lagos'],
    ['Cairo', 'Africa/Cairo'], ['Athens', 'Europe/Athens'], ['Istanbul', 'Europe/Istanbul'], ['Nairobi', 'Africa/Nairobi'],
    ['Tehran', 'Asia/Tehran'], ['Dubai', 'Asia/Dubai'], ['Kabul', 'Asia/Kabul'], ['Karachi', 'Asia/Karachi'],
    ['Mumbai', 'Asia/Kolkata'], ['Kathmandu', 'Asia/Kathmandu'], ['Dhaka', 'Asia/Dhaka'], ['Yangon', 'Asia/Yangon'],
    ['Bangkok', 'Asia/Bangkok'], ['Singapore', 'Asia/Singapore'], ['Hong Kong', 'Asia/Hong_Kong'], ['Tokyo', 'Asia/Tokyo'],
    ['Adelaide', 'Australia/Adelaide'], ['Sydney', 'Australia/Sydney'], ['Nouméa', 'Pacific/Noumea'],
    ['Auckland', 'Pacific/Auckland'], ['Tonga', 'Pacific/Tongatapu'], ['Kiritimati', 'Pacific/Kiritimati']
  ];
  function pointer(sq) {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var tip = d.createElement('div'); tip.className = 'tz-label tz-cursor'; tip.setAttribute('aria-hidden', 'true');
    tip.innerHTML = '<span class="tz-time"></span><span class="tz-city"></span>';
    sq.appendChild(tip);
    var time = tip.querySelector('.tz-time'), city = tip.querySelector('.tz-city'), shown = '', cache = null, cacheAt = 0;
    function now() {                                   // every place's minutes past midnight now (worked out once a few seconds)
      var t = Date.now();
      if (!cache || t - cacheAt > 5000) { var n = new Date(t); cache = WORLD.map(function (w) { var p = parts(w[1], n); return [w[0], p.h * 60 + p.m]; }); cacheAt = t; }
      return cache;
    }
    sq.addEventListener('mousemove', function (e) {
      var r = sq.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var a = Math.atan2(x - r.width / 2, -(y - r.height / 2)); if (a < 0) a += Math.PI * 2;
      var want = a / (Math.PI * 2) * 1440, best = null, bd = 1e9;
      now().forEach(function (c) { var dd = Math.abs(c[1] - want); dd = Math.min(dd, 1440 - dd); if (dd < bd) { bd = dd; best = c; } });
      var txt = pad(Math.floor(best[1] / 60)) + ':' + pad(best[1] % 60);
      if (best[0] !== shown) {
        shown = best[0]; city.textContent = best[0];
        if (window.AMFlip && time.querySelector('.am-ch')) AMFlip.to(time, txt); else time.textContent = txt;
      }
      // beside the cursor, on whichever side has room
      var w = tip.offsetWidth, h = tip.offsetHeight, L = x + 16, T = y + 14;
      if (L + w > r.width - 8) L = x - 16 - w;
      if (T + h > r.height - 8) T = y - 14 - h;
      tip.style.left = L + 'px'; tip.style.top = T + 'px';
      tip.style.transformOrigin = (L < x ? '100%' : '0%') + ' ' + (T < y ? '100%' : '0%');   // (it grows out of the cursor)
      tip.classList.add('is-on');
    });
    sq.addEventListener('mouseleave', function () { tip.classList.remove('is-on'); });
    setTimeout(function () { if (window.AMFlip) { time.textContent = '00:00'; AMFlip.split(time); shown = ''; } }, 60);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { var sq = d.querySelector('[data-tz-square]'); if (sq) pointer(sq); });
  else { var sq0 = d.querySelector('[data-tz-square]'); if (sq0) pointer(sq0); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (e) { console.error('Contact clock', e); }

/* ---- About and Contact: scrolling changes the colours ----
   These pages never scroll, so scrolling or swiping sideways sweeps in new colour pairs from Sanzo Wada's
   "A Dictionary of Colour Combinations": the lighter colour for the page, the stronger one for the
   Contact clock panel or the four About cards, which follow the page a beat behind, left to right.
   - The colour edges move with your scroll, like dragging them; let go and they carry on with the speed
     you gave them, a spring taking each to the far edge, where it lands with a click (higher through a run).
   - On a phone, a short slow drag that wouldn't reach half way slides back; a flick brings more after it.
   - The cards lean the way you're swiping, as one block (rows and columns stay lined up): most at the
     start, easing off as the swipe slows; the last colour landing knocks them on a little, then they click
     back once.
   - Going back past the colours you started on, the cards stretch like a rubber band and spring back.
   - Each visit starts on a different random pair (coming back to the page too). Only pairs where the dark
     text stays easy to read on both. */
try {
(function () {
  var d = document, H = d.documentElement;
  var PAIRS = [
    ['#fbe6a0', '#f15a30'],   // 115 Naples Yellow / Peach Red
    ['#ffefae', '#0093a5'],   // 99  Pale Lemon Yellow / Cerulean Blue
    ['#b5decc', '#099197'],   // 74  Turquoise Green / Green Blue
    ['#fbe6a0', '#f27291'],   // 14  Naples Yellow / Spinel Red
    ['#f5ecc2', '#a7d4e4'],   // 72  Sulphur Yellow / Pale King's Blue
    ['#ffefae', '#bb7125'],   // 3   Pale Lemon Yellow / Raw Sienna
    ['#ffefae', '#afd472'],   // 111 Pale Lemon Yellow / Yellow Green
    ['#fdd4bd', '#f8ed43'],   // 45  Seashell Pink / Lemon Yellow
    ['#b4cdc2', '#f37420'],   // 7   Glaucous Green / Orange
    ['#e0b3b6', '#719470'],   // 105 Cameo Pink / Chromium Green
    ['#b5decc', '#c19f2c'],   // 36  Turquoise Green / Sulphine Yellow
    ['#f8b6ba', '#b2b73e'],   // 87  Corinthian Pink / Citron Yellow
    ['#ffefae', '#a1a39a'],   // 76  Pale Lemon Yellow / Warm Gray
    ['#f58e84', '#00978d']    // 92  Coral Red / Benzol Green
  ];
  var STEP = 110;              // scroll (px) between one colour and the next
  var SPAN = 520;              // scroll (px) that drags a colour all the way across
  // Following the scroll; then, once you let go, a spring aimed a little past the edge (OVER), so a colour
  // reaches it still moving and stops dead there, landing, instead of creeping the last few per cent in
  var FOLLOW = 40, SPRING = 95, DAMP = 18, OVER = 0.15;
  // The cards: they lean with the colours passing through them, as hard as the colours are going, so most
  // at the start of a swipe (when your swipe is strongest) and less as it slows; when the last colour lands
  // they're knocked on a little the way it was going (squashed sideways), then click back into place
  // (AM.pull / AM.click: heavy and sharp, no bounce). No wind-up: you're dragging them.
  // swing: how hard you're swiping right now (each bit of scroll adds to it, and it dies away in ~0.2s)
  var PUSH = { k: 300, max: 24, gain: 0.3, fade: 5 };
  // ...stretched sideways a little with it (never up and down)
  var STRETCH = { max: 0.05, k: 420 };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function init() {
    [].forEach.call(d.querySelectorAll('.am-deal[data-pairs]'), function (pc, i) {   // a project's card, and the next project's
      setup(pc, 'card' + i, [[pc.querySelector('.am-pcard-face')]], null,
        { pairs: JSON.parse(pc.dataset.pairs), ink: [].slice.call(pc.querySelectorAll('.am-pcard-corner, .am-pcard-line, .am-pcard-tags dt, .am-pcard-tags dd')) });
    });
    var sq = d.querySelector('.screen-contact [data-tz-square]'), cards = d.querySelectorAll('.screen-about .faq-card');
    if (sq) setup(d.querySelector('.screen-contact'), 'contact', [[sq]], ['#fff59e', '#e81900']);
    if (cards.length) setup(d.querySelector('.screen-about'), 'about',
      [].map.call(cards, function (c) { return [].slice.call(c.querySelectorAll('.faq-face')); }), null);   // About: only Wada's pairs
  }
  // (About and Contact are panels of one page: each one only takes the scroll while it's the one showing)
  // opt (a project's card): pairs = its own colours; ink = the text on the card, which takes the right ink
  // for each colour inside the same moving edge; the colours stay on the card's section (not the page),
  // and it only takes a swipe while it's on the screen
  function setup(page, name, panels, start, opt) {
    opt = opt || {};
    var seen = !opt.ink;
    if (opt.ink) new IntersectionObserver(function (es) { seen = es[0].intersectionRatio > 0.4; }, { threshold: [0, 0.4, 1] }).observe(page);
    function showing() { return seen && (H.dataset.panel || name) === name && !H.classList.contains('am-panels-moving') && !H.classList.contains('am-hold'); }
    var pairs = opt.pairs || (start ? [start] : []).concat(PAIRS), N = pairs.length;

    // a layer: the page, or one card / the panel. faces[0] is what you see; a card's back gets the colour
    // only once a sweep is done (repainting a hidden back every frame makes Chrome flash it through)
    function layer(faces, k, lag) { return { faces: faces, box: faces[0].closest('.faq-card, .am-pcard') || faces[0], k: k, lag: lag, base: '', sweeps: [] }; }
    var P = layer([page], 0, 0);
    var CARDS = panels.map(function (f, i) { return layer(f, 1, 0.06 + i * 0.07); });
    var ALL = [P].concat(CARDS);
    if (opt.ink) {
      // each bit of text gets a background the size of the card, placed where the card's is, so the edges
      // line up across all of them (the upside-down corner: mirrored)
      var face = CARDS[0].faces[0];
      CARDS[0].ink = opt.ink.map(function (el) { return { el: el, flip: el.classList.contains('is-bottom') }; });
      var place = function () {
        var W = face.offsetWidth, Ht = face.offsetHeight;
        CARDS[0].ink.forEach(function (t) {
          var x = 0, y = 0, e = t.el;
          while (e && e !== face) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
          if (t.flip) { x = W - x - t.el.offsetWidth; y = Ht - y - t.el.offsetHeight; }
          t.el.style.backgroundSize = W + 'px ' + Ht + 'px';
          t.el.style.backgroundPosition = -x + 'px ' + -y + 'px';
        });
      };
      place(); addEventListener('resize', place); if (d.fonts) d.fonts.ready.then(place);
      page.classList.add('am-inked');
    }

    var at = opt.pairs ? 0 : Math.floor(Math.random() * N);   // which pair is showing (a random one each visit; a project starts on its first)
    var count = 0;                            // how far along from where the visit started
    var acc = 0, lastIn = 0, raf = 0, lastT = 0;
    var streak = 0, lastLand = 0, band = 0, bandV = 0, swing = 0;
    // the cards move as one (so the rows and columns stay lined up): one lean, one stretch, one knock
    var S = { p: 0, pv: 0, st: 0, sv: 0, slam: null };

    function sweep(L, flip, colour) {
      return L.sweeps.map(function (s) {
        var w = (Math.max(0, Math.min(1, s.x)) * 100).toFixed(3) + '%';
        return 'linear-gradient(' + ((s.dir > 0) !== flip ? 'to left' : 'to right') + ', ' + colour(s.c) + ' ' + w + ', transparent ' + w + ')';
      }).reverse().join(',') || 'none';
    }
    function same(c) { return c; }
    function paint(L) {
      L.faces[0].style.backgroundImage = sweep(L, false, same);
      L.faces.forEach(function (f, j) { if (!j || !L.sweeps.length) f.style.backgroundColor = L.base; });
      if (L.ink) {                                             // the text: the same edges, in each colour's ink
        var a = sweep(L, false, ink), b = sweep(L, true, ink), c = ink(L.base);
        L.ink.forEach(function (t) { t.el.style.backgroundImage = t.flip ? b : a; t.el.style.backgroundColor = c; });
      }
    }
    // the ink that reads on a colour: near-black, or near-white on a dark one
    var INK = {};
    function ink(c) {
      if (!INK[c]) {
        var l = [1, 3, 5].map(function (i) { var v = parseInt(c.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        var L = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
        INK[c] = 1.05 / (L + 0.05) > (L + 0.05) / 0.056 ? '#f8fbf8' : '#0f0f0f';
      }
      return INK[c];
    }
    function setBase(L, c) {
      L.base = c;
      if (L === P && opt.ink) page.style.setProperty('--am-pc-tink', ink(c));   // (anything on the table reads too)
      if (L === P && showing()) { if (opt.ink) { if (window.AMTone) AMTone(); } else pageColour(c); }
    }
    // the page's colour, under everything and in the browser's own bars (Safari tints them from this)
    function pageColour(c) { H.style.backgroundColor = d.body.style.backgroundColor = c; H.style.setProperty('--am-page', c); var m = d.querySelector('meta[name="theme-color"]'); if (m) m.content = c; }
    ALL.forEach(function (L) { setBase(L, pairs[at][L.k]); paint(L); });

    // a new pair starts sweeping in (each layer a beat after the one before, each sweep a little different)
    function go(dir) {
      count += dir; at = (at + dir + N) % N;
      var now = performance.now();
      ALL.forEach(function (L) {
        var c = pairs[at][L.k];
        if (reduce) { setBase(L, c); L.sweeps = []; paint(L); return; }
        L.sweeps.push({ id: count, c: c, dir: dir, t0: now + (L.lag + (L.lag ? Math.random() * 0.04 : 0)) * 1000,
          x: 0, tx: 0, v: 0, goal: 1, m: 0.85 + Math.random() * 0.3, k: 0.85 + Math.random() * 0.3, peak: 0 });
      });
    }

    function land(L, s, now) {
      if (now - lastLand > 900) streak = 0;
      lastLand = now; streak++;
      if (window.AMClick) AMClick((0.35 + 0.65 * Math.min(1, s.peak / 4)) * (L === P ? 0.55 : 0.3), 1 + Math.min(streak - 1, 14) * 0.045);
    }

    // Once you let go, the four cards' colours move together: one spring (a "group" per colour) carries
    // each from wherever it has got to, so they all reach the edge, and land, in the same moment
    var groups = {};
    function group(s) {
      var g = groups[s.id];
      if (!g) g = groups[s.id] = { p: 0, pv: Math.max(0, s.v * (s.goal ? 1 : -1)) / Math.max(0.15, s.goal ? 1 - s.x : s.x), goal: s.goal };
      return g;
    }
    function stepGroups(now, dt) {
      if (now - lastIn < 90) { groups = {}; return; }          // scrolling again: they follow you again
      for (var id in groups) {
        var g = groups[id];
        if (g.p >= 1) { if (g.done) delete groups[id]; else g.done = true; continue; }   // (landed last frame: done)
        g.pv += (SPRING * (1 + OVER - g.p) - DAMP * g.pv) * dt; g.p += g.pv * dt;
      }
    }

    function step(L, now, dt) {
      var held = now - lastIn < 90, keep = [], landed = null;
      L.sweeps.forEach(function (s) {
        if (held) s.x0 = null;
        if (L !== P && !held && (s.x0 != null || now >= s.t0 || groups[s.id])) {   // a card, let go: with the others
          var g = group(s);
          if (s.x0 == null) s.x0 = s.x;
          var nx = s.x0 + ((g.goal ? 1 : 0) - s.x0) * Math.min(g.p, 1 + OVER);
          s.v = dt ? (nx - s.x) / dt : 0; s.x = nx; s.tx = s.x;
          if (g.p >= 1) s.x = g.goal ? 1 : 0;                  // (all of them, this very frame)
        } else if (now < s.t0) { keep.push(s); return; }
        else if (held || s.tx - s.x > 0.005) {                 // following your scroll
          var fx = s.x + (s.tx - s.x) * (1 - Math.exp(-dt * FOLLOW));
          s.v = dt ? (fx - s.x) / dt : 0; s.x = fx;
        } else {                                               // let go: momentum, and a spring to its goal
          s.v += (SPRING * s.k * ((s.goal ? 1 + OVER : -OVER) - s.x) - DAMP * s.v) * dt;
          s.x += s.v * dt; s.tx = s.x;
        }
        s.peak = Math.max(s.peak, Math.abs(s.v));
        if (!s.goal) { if (s.x > 0) keep.push(s); return; }    // slid back out: gone
        if (s.x >= 1) { s.hit = Math.abs(s.v); setBase(L, s.c); keep = []; land(L, s, now); landed = s; return; }   // landed: covers all under it
        keep.push(s);
      });
      L.sweeps = keep;
      paint(L);
      // the last colour through a card lands: it knocks the card on a little the way it was going (harder the
      // faster it came; less than the start of the swipe), and the card then clicks back to its place, once
      if (landed && L !== P && CARDS.every(function (C) { return !C.sweeps.length; })) {
        var f = Math.min(1, landed.hit / 2);                   // (as hard as it hit)
        S.slam = { t0: now, from: S.p, amp: -landed.dir * (5 + 6 * f), from2: S.st, sq: -(0.02 + 0.02 * f) };
        S.pv = S.sv = 0;
      }
    }

    // the cards: leaning with the colours moving through them, and stretched by the rubber band
    function move(dt, now) {
      if (now - lastIn > 90) { bandV += (-260 * band - 22 * bandV) * dt; band += bandV * dt; } else bandV = 0;
      if (Math.abs(band) < 0.3 && Math.abs(bandV) < 1) band = bandV = 0;
      swing *= Math.exp(-dt * PUSH.fade); if (Math.abs(swing) < 0.05) swing = 0;
      var moving = CARDS.some(function (C) { return C.sweeps.length; });
      if (S.slam && !moving) {
        // landed: knocked on the way the colour was going (the pull, squashed sideways), then the click back
        var ms = now - S.slam.t0, P1 = AM.PULL, P2 = AM.CLICK;
        if (ms < P1) { var e = AM.pull(ms / P1); S.p = S.slam.from + S.slam.amp * e; S.st = S.slam.from2 + (S.slam.sq - S.slam.from2) * e; }
        else if (ms < P1 + P2) { var c = 1 - AM.click((ms - P1) / P2); S.p = (S.slam.from + S.slam.amp) * c; S.st = S.slam.sq * c; }
        else { S.p = S.pv = S.st = S.sv = 0; S.slam = null; }
      } else {
        if (moving) S.slam = null;
        // the lean follows your swipe: strongest as it sets the colours going, easing off as it slows
        // (and back, if a colour slid out instead of landing): firmly, no wobble
        var target = moving ? Math.max(-PUSH.max, Math.min(PUSH.max, swing)) : 0;
        var stT = moving ? STRETCH.max * Math.abs(swing) / PUSH.max : 0;
        for (var n = Math.ceil(dt / 0.008), h = dt / n; n--;) {   // small steps, so it's the same at any frame rate
          S.pv += (PUSH.k * (target - S.p) - 2 * Math.sqrt(PUSH.k) * S.pv) * h; S.p += S.pv * h;
          S.sv += (STRETCH.k * (stT - S.st) - 2 * Math.sqrt(STRETCH.k) * S.sv) * h; S.st += S.sv * h;
        }
        if (!target && Math.abs(S.p) < 0.05 && Math.abs(S.pv) < 0.5) S.p = S.pv = 0;
        if (!stT && Math.abs(S.st) < 0.0004 && Math.abs(S.sv) < 0.005) S.st = S.sv = 0;
      }
      var x = band + S.p, tr = Math.abs(x) > 0.05 ? x.toFixed(2) + 'px 0' : '', sc = Math.abs(S.st) > 0.0004 ? (1 + S.st).toFixed(4) + ' 1' : '';
      CARDS.forEach(function (C) { C.box.style.translate = tr; C.box.style.scale = sc; });   // (sideways only)
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
      stepGroups(now, dt);
      ALL.forEach(function (L) { step(L, now, dt); });
      move(dt, now);
      var busy = band || bandV || swing || S.p || S.pv || S.st || S.sv || S.slam || ALL.some(function (L) { return L.sweeps.length; });
      if (busy) raf = requestAnimationFrame(frame); else raf = lastT = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    // a new pair for the next visit: js/panels.js calls this while the page is off the screen, just before
    // it comes in, so each time you come to About or Contact it has different colours
    function fresh() {
      var k = at, tries = 0;                                   // (a pair that looks different: not the same page colour)
      if (N > 1) do { k = Math.floor(Math.random() * N); } while ((k === at || pairs[k][0] === pairs[at][0]) && ++tries < 50);
      at = k; count = 0; acc = 0; band = bandV = swing = 0; S.p = S.pv = S.st = S.sv = 0; S.slam = null;
      ALL.forEach(function (L) { L.sweeps = []; setBase(L, pairs[at][L.k]); paint(L); if (L !== P) L.box.style.translate = L.box.style.scale = ''; });
    }
    window.AMColours = window.AMColours || {}; window.AMColours[name] = fresh;

    // scrolling (or a finger) moves things along
    function push(dy, touch) {
      if (!dy || !showing()) return;
      if (!touch) dy = Math.max(-160, Math.min(160, dy));
      var now = performance.now(), dir = dy > 0 ? 1 : -1;
      if (dir < 0 && count <= 0) {                             // nothing before the start: rubber band
        lastIn = now; band = Math.min(70, band + Math.abs(dy) * 0.28 * (1 - band / 80)); kick(); return;
      }
      if (acc && (acc > 0) !== (dy > 0)) acc = 0;              // changed direction: count afresh
      if (!acc && now - lastIn > 250) go(dir);                 // the start of a scroll brings a colour at once
      lastIn = now;
      swing = Math.max(-PUSH.max, Math.min(PUSH.max, swing - dir * Math.abs(dy) * PUSH.gain * (touch ? 0.6 : 1)));
      acc += dy;
      var gap = touch ? STEP * 2 : STEP;                       // a finger brings fewer, each dragged further
      while (Math.abs(acc) >= gap && !(dir < 0 && count <= 0)) { acc -= dir * gap; go(dir); }
      // drag what's moving this way (only sweeps that have started, so the cards stay one after another;
      // heavier ones move a little less)
      ALL.forEach(function (L) { L.sweeps.forEach(function (s) {
        if (s.dir === dir && now >= s.t0) s.tx = Math.min(1.02, s.tx + Math.abs(dy) / SPAN / s.m);
      }); });
      kick();
    }

    addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) push(e.deltaX); }, { passive: true });   // (up and down changes page)

    // Phones: a swipe sideways anywhere drags the colours (about half the screen's width ≈ one colour across);
    // up and down changes page (js/panels.js). Letting go works like Works: the colour carries on at your
    // finger's speed, and where it would naturally stop decides what happens.
    var fx = null, fy = null, ft = 0, fv = 0, fa = '';
    function span() { return Math.max(160, innerWidth * 0.45); }
    d.addEventListener('touchstart', function (e) { if (!showing()) return; var p = e.touches[0]; fx = p.clientX; fy = p.clientY; ft = performance.now(); fv = 0; fa = ''; }, { passive: true, capture: true });
    d.addEventListener('touchmove', function (e) {
      if (fy === null) return;
      var p = e.touches[0], dx = fx - p.clientX, dy = fy - p.clientY, now = performance.now();
      if (!fa) {                                               // which way: decided once, after a few pixels
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
        if (Math.abs(dy) > Math.abs(dx)) { fx = fy = null; return; }
        fa = 'x'; fx = p.clientX; ft = now; return;            // (start from here, so nothing jumps)
      }
      if (e.cancelable) e.preventDefault();
      fv = dx / Math.max(8, now - ft);                         // px per ms; left = forwards
      fx = p.clientX; fy = p.clientY; ft = now;
      push(dx * SPAN / span(), true);
    }, { passive: false, capture: true });
    d.addEventListener('touchend', function () {
      if (fy === null || !fa) { fx = fy = null; return; }
      fx = fy = null; lastIn = 0;
      var sp = performance.now() - ft > 120 ? 0 : fv * 1000 / span();   // screens per second (0 if it had stopped)
      var lead = null;
      P.sweeps.forEach(function (s) { if (s.id === count && (!lead || s.x > lead.x)) lead = s; });
      if (!lead) { kick(); return; }
      var v = sp * lead.dir, proj = lead.x + v * 0.32;
      if (proj >= 0.5 || lead.x >= 0.5) {                       // it goes: a strong flick brings more after it
        ALL.forEach(function (L) { L.sweeps.forEach(function (s) { if (s.dir === lead.dir) { s.goal = 1; s.tx = s.x; if (v > 0) s.v = Math.max(s.v, v * 0.95); } }); });
        for (var k = 1; k <= Math.min(3, Math.round(proj) - 1); k++) {
          go(lead.dir);
          ALL.forEach(function (L) { L.sweeps.forEach(function (s) { if (s.id === count) s.v = v * (1 - k * 0.18); }); });
        }
      } else {                                                 // it slides back out, and the page is where it was
        ALL.forEach(function (L) { L.sweeps.forEach(function (s) { if (s.id === count) { s.goal = 0; s.tx = s.x; s.v = Math.min(0, v); } }); });
        count -= lead.dir; at = (at - lead.dir + N) % N;
      }
      kick();
    }, { passive: true, capture: true });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (e) { console.error('Colours', e); }

/* ---- About: question cards ----
   Hover or keyboard focus turns a card over (CSS). On touch screens a tap turns it and turns the others back;
   a click or tap anywhere else turns them all back. */
try {
(function () {
  var d = document;
  function init() {
    var cards = [].slice.call(d.querySelectorAll('.faq-card'));
    // was the last touch a swipe? (then the click it may produce doesn't turn a card)
    var sx = 0, sy = 0, swiped = false;
    d.addEventListener('touchstart', function (e) { var p = e.touches[0]; sx = p.clientX; sy = p.clientY; swiped = false; }, { passive: true, capture: true });
    d.addEventListener('touchmove', function (e) { var p = e.touches[0]; if (Math.abs(p.clientX - sx) + Math.abs(p.clientY - sy) > 10) swiped = true; }, { passive: true, capture: true });
    cards.forEach(function (c) {
      c.addEventListener('click', function () {
        if (!matchMedia('(hover: none)').matches || swiped) return;   // a swipe that ends on a card isn't a tap
        var on = !c.classList.contains('is-flipped');
        cards.forEach(function (o) { o.classList.remove('is-flipped'); });
        c.classList.toggle('is-flipped', on);
      });
    });
    // a click or tap anywhere that isn't a card turns any turned card back
    d.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.faq-card')) return;
      cards.forEach(function (o) { o.classList.remove('is-flipped'); });
      if (d.activeElement && d.activeElement.classList && d.activeElement.classList.contains('faq-card')) d.activeElement.blur();
    });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (e) { console.error('About cards', e); }

/* ---- Pressing: everything you can tap answers the moment your finger (or the mouse button) goes down ----
   It sinks a little (text links, which can't shrink, dim instead) and comes back as you let go. Moving
   off it (a swipe that started on it) lets it go too. */
try {
(function () {
  var SEL = 'a[href], button, [role=tab], .faq-card, .fc-slide';
  var on = null, x0 = 0, y0 = 0, a = null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  function press(e) {
    if (e.button) return;
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || el.closest('.cursor-wrapper')) return;
    release();
    var inline = getComputedStyle(el).display === 'inline', big = el.offsetWidth > 240;
    on = el; x0 = e.clientX; y0 = e.clientY;
    a = el.animate(inline ? [{ opacity: 1 }, { opacity: 0.45 }] : [{ scale: '1' }, { scale: big ? '0.985' : '0.95' }],
      { duration: AM.PULL, easing: AM.cssPull, fill: 'forwards' });
    a.am = inline;
  }
  function release() {
    if (!on) return;
    var el = on, prev = a; on = null; a = null;
    var from = prev.effect.getKeyframes()[1];
    var back = el.animate(prev.am ? [{ opacity: from.opacity }, { opacity: 1 }] : [{ scale: from.scale }, { scale: '1' }],
      { duration: AM.CLICK, easing: AM.cssClick });
    prev.cancel();
    back.onfinish = function () { back.cancel(); };
  }
  addEventListener('pointerdown', press, { capture: true, passive: true });
  addEventListener('pointermove', function (e) { if (on && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 8) release(); }, { capture: true, passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (t) { addEventListener(t, release, { capture: true, passive: true }); });
  addEventListener('touchmove', function (e) { var p = e.touches[0]; if (on && p && Math.abs(p.clientX - x0) + Math.abs(p.clientY - y0) > 8) release(); }, { capture: true, passive: true });
})();
} catch (e) { console.error('Pressing', e); }

/* ---- Sound: a short mechanical click made in the browser (no audio file), shared as window.AMClick(vol, pitch)
   (Works: a card locking into the centre; About/Contact: a colour landing). Browsers keep sound off until
   the first click, tap or key press on the site. ---- */
try {
(function () {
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
  // vol 0..1; pitch 1 = normal, higher = a higher click (About/Contact raise it through a run of landings)
  function click(vol, pitch) {
    vol = vol == null ? 1 : Math.max(0.15, Math.min(1, vol));
    if (!ctx) return;
    if (ctx.state !== 'running') {
      var p = wake();
      if (p && p.then) p.then(function () { if (ctx && ctx.state === 'running') play(vol, pitch); }, function () {});
      return;
    }
    play(vol, pitch);
  }
  function play(vol, pitch) {
    vol = vol || 1; pitch = pitch || 1;
    var now = performance.now();
    if (now - lastClick < 40) return;
    lastClick = now;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noise;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = (2400 + Math.random() * 400) * pitch; bp.Q.value = 1.2;
    var g = ctx.createGain(); g.gain.setValueAtTime(0.9 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t);
    var o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(1400 * pitch, t); o.frequency.exponentialRampToValueAtTime(500 * pitch, t + 0.03);
    var g2 = ctx.createGain(); g2.gain.setValueAtTime(0.35 * vol, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    o.connect(g2); g2.connect(ctx.destination); o.start(t); o.stop(t + 0.05);
  }

  window.AMClick = click;
})();
} catch (e) { console.error('Sound', e); }

/* ---- Project pages: the card ----
   Each project's introduction is a playing card: its name in the top corner and upside down in the bottom
   one (like the corner titles, and the Works cards), the line about it in the middle, what it is along the
   bottom (the main discipline in the corners). Its colours are the project's own (data-pairs: the table it's
   dealt on, and the card), and a swipe sideways sweeps through them like About and Contact (Colours, above).
   It lies face down, its back the project's Works card, until you reach it, then it's dealt: turned over with the site's travel (a pull back first, over on 66/99, on a little past,
   and a click back into place). Pointing at it turns it back over to the picture. The next project's card
   opens that project the way a Works card does. */
try {
(function () {
  var d = document, A = window.AM, cards = [].slice.call(d.querySelectorAll('.am-deal .am-pcard'));
  if (!cards.length || !A || A.reduce || !('IntersectionObserver' in window)) return;
  function turn(inner, deg) { inner.style.transform = deg ? 'rotateY(' + deg.toFixed(2) + 'deg)' : ''; }
  // turn a card over to face up (to 0) or down (180), from wherever it is, with the site's travel
  function flip(c, to, dur) {
    var inner = c.querySelector('.am-pcard-inner'), from = c.deg, t0 = performance.now(), id = c.flipId = (c.flipId || 0) + 1;
    (function f(now) {
      if (id !== c.flipId) return;                             // (turned the other way meanwhile)
      var ms = now - t0;
      c.deg = from + (to - from) * A.travel(ms, dur, 0.05, 0.04); turn(inner, c.deg);
      if (ms < dur) requestAnimationFrame(f); else { c.deg = to; turn(inner, to); }
    })(t0);
  }
  cards.forEach(function (c) { c.deg = 180; turn(c.querySelector('.am-pcard-inner'), 180); });
  // pointing at a dealt card turns it back over to its picture; moving away turns it face up again
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) cards.forEach(function (c) {
    c.addEventListener('mouseenter', function () { if (c.dealt) flip(c, 180, 700); });
    c.addEventListener('mouseleave', function () { if (c.dealt) flip(c, 0, 700); });
  });
  var D = d.documentElement;
  function opened(cb) {                                         // (not while the loading curtain is still up)
    if (!D.classList.contains('am-hold')) { cb(); return; }
    var mo = new MutationObserver(function () { if (!D.classList.contains('am-hold')) { mo.disconnect(); cb(); } });
    mo.observe(D, { attributes: true, attributeFilter: ['class'] });
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var c = e.target;
      c.dealt = true;
      if (next && next.contains(c)) warm();
      if (!c.matches(':hover')) flip(c, 0, 900);                // (dealt face up, unless you're already pointing at it)
    });
  }, { threshold: 0.45 });
  opened(function () { cards.forEach(function (c) { io.observe(c); }); });

  // Opening the next project from its card, the way a Works card opens a project (and coming back to this
  // page plays it backwards). Everything at time t (0..1) of one timeline:
  //   1. the card closes to a line across its middle (swelling a touch first: the wind-up);
  //   2. as it reaches the line, the next project's name pops up from it, top and bottom, where a Works card's
  //      names meet: the top one at the card's left edge, the bottom one (upside down) at its right;
  //   3. they slide sideways to line up with the corner titles, growing to their size;
  //   4. they go out to the corners, the main image opening between them, knocking this page's corner
  //      titles off ahead of them, carrying a little past (never off the screen) and clicking into place.
  // Then the next page takes over: the image becomes its main image, the names its corner titles. Coming
  // back, this page plays it all backwards while the next one closes like a window onto the line, and this
  // page's own titles come back into the corners.
  var next = d.querySelector('.am-deal-next'), flight = null, warmed = false;
  // once the next card's in view, fetch its page and its main image (decoded), so by the time it's opened
  // they're already here: the new page then draws with its picture at once, instead of a moment without it
  function warm() {
    if (warmed || !next) return; warmed = true;
    var l = d.createElement('link'); l.rel = 'prefetch'; l.href = next.getAttribute('href'); d.head.appendChild(l);
    if (next.dataset.hero) { var im = new Image(); im.src = next.dataset.hero; if (im.decode) im.decode().catch(function () {}); }
  }
  function openNext(back) {
    var c = next.querySelector('.am-pcard'), inner = c.querySelector('.am-pcard-inner'), label = c.querySelector('.am-next-label');
    var r = inner.getBoundingClientRect(), cy = r.top + r.height / 2, H = innerHeight, hero = next.dataset.hero;
    var name = (next.getAttribute('aria-label') || '').replace(/^Next project:\s*/, '');
    var fs0 = parseFloat(getComputedStyle(c.querySelector('.am-pcard-corner')).fontSize);
    function fixed(el, z) { el.setAttribute('data-am-next-fly', ''); el.style.cssText += ';position:fixed;margin:0;z-index:' + z + ';pointer-events:none'; d.body.appendChild(el); return el; }
    var box = fixed(d.createElement('div'), 9500);
    box.style.inset = '0';
    box.style.background = hero ? 'var(--_colours---grey--900) url("' + hero + '") center / cover no-repeat' : getComputedStyle(c.querySelector('.am-pcard-face')).backgroundColor;
    if (hero) new Image().src = hero;
    var rows = [d.querySelector('.title-row:not(.bottom)'), d.querySelector('.title-row.bottom')];
    var names = rows.map(function (row, k) {
      var t = row && row.querySelector(':scope > .title-style');
      if (!t) return null;
      var dr = t.getBoundingClientRect(), ts = getComputedStyle(t), el = fixed(d.createElement('div'), 9600);
      el.className = 'title-style'; el.textContent = name; el.style.whiteSpace = 'nowrap';
      ['fontFamily', 'fontWeight', 'letterSpacing', 'textTransform', 'lineHeight', 'color'].forEach(function (p) { el.style[p] = ts[p]; });
      el.style.transformOrigin = '0 0'; if (k) el.style.transform = 'rotate(180deg) translate(-100%,-100%)';
      row.style.setProperty('z-index', '9550', 'important');   // (above the image, below the names)
      el.style.fontSize = ts.fontSize; var h1 = el.offsetHeight;
      return { el: el, row: row, rr: row.getBoundingClientRect(), d: dr, fs1: parseFloat(ts.fontSize), h1: h1 };
    });
    var P1 = 420, P2 = 300, P3 = 520, P4 = 820, ALL = P1 + P2 + P3 + P4, T = A.travel;
    function past(e, dist, room) { return e <= 1 ? 0 : (e - 1) / 0.05 * Math.max(0, Math.min(0.05 * Math.abs(dist), room - 4)); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function draw(t) {
      var ms = t * ALL;
      var e1 = T(ms, P1, 0.14, 0), e2 = T(ms - P1, P2, 0, 0.15), e3 = T(ms - P1 - P2, P3, 0, 0), e4 = T(ms - P1 - P2 - P3, P4, 0.05, 0.05);
      var c4 = Math.min(1, e4), tail = Math.pow(Math.max(0, c4), 8), edges = [cy, cy];
      inner.style.clipPath = 'inset(' + Math.max(0, e1) * 50 + '% 0 ' + Math.max(0, e1) * 50 + '% 0)';
      inner.style.scale = e1 < 0 ? (1 - e1 * 0.12).toFixed(4) : '';
      c.style.visibility = e1 >= 1 ? 'hidden' : '';
      if (label) label.style.opacity = Math.max(0, 1 - Math.max(0, e1) * 2);
      names.forEach(function (n, k) {
        if (!n) return;
        var el = n.el;
        el.style.visibility = ms > P1 ? 'visible' : 'hidden';
        el.style.fontSize = lerp(fs0, n.fs1, e3) + 'px';
        var w = el.offsetWidth, h = el.offsetHeight;
        var left = k ? lerp(r.right, n.d.right, e3) - w : lerp(r.left, n.d.left, e3);
        var top;
        if (ms <= P1 + P2 + P3) {                              // popping up from the line, then side by side at it
          var rise = h * e2;
          top = k ? cy + rise - h : cy - rise;
          var hidden = Math.max(0, h - rise);                  // (the part still behind the line)
          el.style.clipPath = hidden > 0.5 ? (k ? 'inset(0 0 ' + hidden + 'px 0)' : 'inset(0 0 ' + hidden + 'px 0)') : '';
        } else {
          el.style.clipPath = '';
          top = k ? lerp(cy, n.d.top, c4) + past(e4, n.d.top - cy, H - n.d.top - n.h1)
                  : lerp(cy - n.h1, n.d.top, c4) - past(e4, cy - n.h1 - n.d.top, n.d.top);
        }
        el.style.left = left + 'px'; el.style.top = top + 'px';
        if (e4 > 0) edges[k] = k ? lerp(top, H, tail) : lerp(top + h, 0, tail);
        var y = 0, rr = n.rr;                                  // this page's corner title, knocked off ahead
        if (e4 > 0 && !k) { var reach = rr.bottom - top; if (reach > 0) y = -reach * (rr.bottom + 12) / Math.max(1, rr.bottom - n.d.top); }
        if (e4 > 0 && k) { var reach2 = (top + h) - rr.top; if (reach2 > 0) y = reach2 * (H - rr.top + 12) / Math.max(1, n.d.bottom - rr.top); }
        n.row.style.translate = y ? '0 ' + y.toFixed(2) + 'px' : '';
      });
      if (!names[0]) edges[0] = lerp(cy, 0, Math.max(0, c4));
      if (!names[1]) edges[1] = lerp(cy, H, Math.max(0, c4));
      box.style.clipPath = 'inset(' + Math.max(0, edges[0]).toFixed(1) + 'px 0 ' + Math.max(0, H - edges[1]).toFixed(1) + 'px 0)';
      box.style.visibility = e4 > 0 ? 'visible' : 'hidden';
      return edges;
    }
    // where the opening's edges are at time t, without moving anything (for the page closing over it, coming back)
    function edgesAt(t) {
      var ms = t * ALL, e4 = T(ms - P1 - P2 - P3, P4, 0.05, 0.05), c4 = Math.min(1, e4), tail = Math.pow(Math.max(0, c4), 8), out = [cy, cy];
      if (e4 <= 0) return out;
      names.forEach(function (n, k) {
        if (!n) { out[k] = k ? lerp(cy, H, c4) : lerp(cy, 0, c4); return; }
        var top = k ? lerp(cy, n.d.top, c4) + past(e4, n.d.top - cy, H - n.d.top - n.h1)
                    : lerp(cy - n.h1, n.d.top, c4) - past(e4, cy - n.h1 - n.d.top, n.d.top);
        out[k] = k ? lerp(top, H, tail) : lerp(top + n.h1, 0, tail);
      });
      return out;
    }
    draw(back ? 1 : 0);
    var t0 = performance.now();
    flight = { back: back, t0: t0, ALL: ALL, box: box, edgesAt: edgesAt };
    (function frame(now) {
      if (!flight || flight.t0 !== t0) return;
      var k = Math.min(1, (now - t0) / ALL);
      draw(back ? 1 - k : k);
      if (k < 1) { requestAnimationFrame(frame); return; }
      if (back) { settle(); return; }
      // hand over to the next page: this image is its main image, these names its corner titles (and this
      // page's own main image and titles stand aside, or the browser gives up the handover and just loads)
      [].forEach.call(d.querySelectorAll('[style*="view-transition-name"]'), function (el) { el.style.viewTransitionName = ''; });
      [].forEach.call(d.querySelectorAll('.hero-image, .title-row'), function (el) { el.style.viewTransitionName = 'none'; });
      box.style.viewTransitionName = 'am-hero';
      if (names[0]) names[0].el.style.viewTransitionName = 'am-title-top';
      if (names[1]) names[1].el.style.viewTransitionName = 'am-title-bottom';
      try { sessionStorage.setItem('am-vt', '1'); sessionStorage.setItem('am-next', next.getAttribute('href')); sessionStorage.setItem('am-next-from', location.pathname); } catch (_) {}
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';   // (coming back, the card's put back in view)
      location.href = next.href;
    })(t0);
  }
  // everything put back as it was
  function settle() {
    flight = null;
    [].forEach.call(d.querySelectorAll('[data-am-next-fly]'), function (el) { el.remove(); });
    if (!next) return;
    var c = next.querySelector('.am-pcard'), inner = c.querySelector('.am-pcard-inner'), label = c.querySelector('.am-next-label');
    inner.style.clipPath = inner.style.scale = c.style.visibility = ''; if (label) label.style.opacity = '';
    [].forEach.call(d.querySelectorAll('.title-row'), function (r) { r.style.translate = ''; r.style.removeProperty('z-index'); r.style.viewTransitionName = ''; });
    delete next.dataset.going;
  }
  if (next) next.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || next.dataset.going) return;
    e.preventDefault(); next.dataset.going = '1';
    warm(); openNext(false);
  });
  // Coming back from the next project, opened here: put the card back in view and play it all backwards
  function cameBack() {
    try {
      var to = sessionStorage.getItem('am-next'), from = sessionStorage.getItem('am-next-from'), left = sessionStorage.getItem('am-left');
      if (!next || !to || from !== location.pathname || left !== to) return false;
      sessionStorage.removeItem('am-next'); sessionStorage.removeItem('am-next-from');
    } catch (_) { return false; }
    var sec = next;
    scrollTo(0, sec.getBoundingClientRect().top + scrollY - Math.max(0, (innerHeight - sec.offsetHeight) / 2));
    cards.forEach(function (c) { if (next.contains(c)) { c.dealt = true; c.deg = 0; turn(c.querySelector('.am-pcard-inner'), 0); } });
    openNext(true);
    return true;
  }
  var backing = false;
  // (the next project's page, just as you left it, is the window that closes onto the line: the browser
  // hands over a picture of it as the page changes, cut to the opening's edges as they close)
  addEventListener('pagereveal', function (e) {
    if (!backing || !e.viewTransition) return;
    var vt = e.viewTransition;
    if (!flight || !flight.back) { try { vt.skipTransition(); } catch (_) {} return; }
    var f = flight;
    d.documentElement.classList.add('am-closing');
    f.box.style.display = 'none';
    [].forEach.call(d.querySelectorAll('.title-row'), function (r) { r.style.viewTransitionName = 'none'; });
    vt.ready.then(function () {
      var kf = [];
      for (var i = 0; i <= 48; i++) { var k = i / 48, ed = f.edgesAt(1 - k); kf.push({ offset: k, clipPath: 'inset(' + Math.max(0, ed[0]).toFixed(1) + 'px 0 ' + Math.max(0, innerHeight - ed[1]).toFixed(1) + 'px 0)' }); }
      var an = d.documentElement.animate(kf, { duration: f.ALL, easing: 'linear', fill: 'both', pseudoElement: '::view-transition-old(root)' });
      an.currentTime = Math.max(0, performance.now() - f.t0);
    }, function () {});
    vt.finished.finally(function () { d.documentElement.classList.remove('am-closing'); });
  });
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    settle();
    if (cameBack()) backing = true;
  });
  if (cameBack()) backing = true;
})();
} catch (e) { console.error('Project card', e); }
