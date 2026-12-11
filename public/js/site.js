/* Aurora's House: site behaviour
   Built from small single-purpose scripts; each runs on its own, so one failing never stops the rest.

   Contents (search for the name)
     Live UK clock ........... the time in the top bar
     Custom cursor ........... the red dot
     Page background ......... the page colour follows the section on screen (project pages)
     Corner titles ........... kept on top, light on dark
     Project list / Next ..... "next project" and the list of projects (project pages)
     Top bar layering ........ links above the page, prefetch on hover
     Smooth scrolling ........ in-page links (project pages)
     Gallery videos .......... play only when on screen
     Red curtain loader ...... first visit
     Shorten / Line up ....... corner titles vs the top bar
     Grey placeholder ........ while pictures load
     Corner menu ............. the corner titles' menus, the turn and roll of their lists
     Flips ................... letters flipping (AMFlip), the peek hover
     Contact clock ........... the places round the clock panel; pointing in: the place it's that time
     About and Contact colours  scrolling / swiping sideways changes the colours
     About cards ............. the question cards
     Pressing ................ everything you can tap sinks as you press it
     Sound ................... the click (AMClick)
   Works/About/Contact changing panel: js/panels.js. The Works carousel: js/carousel.js. */

/* ---- Live UK clock in the top bar ---- */
try {
(function(){
function now(){var d=new Date();
var t=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hour12:false}).format(d);
var z='GMT';try{var p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',timeZoneName:'short'}).formatToParts(d);for(var i=0;i<p.length;i++){if(p[i].type==='timeZoneName'){z=p[i].value;}}}catch(e){}
if(z==='GMT+1'){z='BST';}
return 'UK — '+t+' '+z;}
function targets(){var out=[];var all=document.querySelectorAll('.top-bar *');for(var i=0;i<all.length;i++){var el=all[i];if(el.children.length===0&&/^\s*UK\s*—/.test(el.textContent)){out.push(el);}}return out;}
var els=[];
function tick(){var s=now();for(var i=0;i<els.length;i++){if(window.AMFlip&&els[i].querySelector('.am-ch'))AMFlip.to(els[i],s);else els[i].textContent=s;}}
function start(){els=targets();if(!els.length){return;}tick();var ms=60000-(Date.now()%60000);setTimeout(function(){tick();setInterval(tick,60000);},ms);}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',start);}else{start();}
})();
} catch (e) { console.error('liveuktime-1.3.0.js', e); }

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
} catch (e) { console.error('cursor.js', e); }

/* ---- Page background follows the section on screen ---- */
try {
(function(){
var H=document.documentElement,B=document.body,meta,secs=[],cur;
function colour(el){while(el&&el!==H){var c=getComputedStyle(el).backgroundColor;if(c&&c!=='transparent'&&!/^rgba\(.*,\s*0\)$/.test(c))return c;el=el.parentElement;}return null;}
function at(y){for(var i=0;i<secs.length;i++){var r=secs[i].getBoundingClientRect();if(r.top<=y&&r.bottom>y)return secs[i];}return null;}
function load(){secs=[].slice.call(document.querySelectorAll('[data-bg-section]')).filter(function(s){return s.offsetHeight;});}
function pick(){if(!secs.length)return;var end=H.scrollHeight-innerHeight-2,el=scrollY<=0?secs[0]:scrollY>=end?secs[secs.length-1]:at(innerHeight/2);
var c=el&&colour(el);if(c&&c!==cur){cur=c;H.style.backgroundColor=B.style.backgroundColor=c;meta.content=c;}
}
function go(){if(H.classList.contains('page-panels'))return;load();
meta=document.querySelector('meta[name="theme-color"]')||document.head.appendChild(Object.assign(document.createElement('meta'),{name:'theme-color'}));
H.style.transition=B.style.transition='background-color .4s ease';pick();
addEventListener('scroll',pick,{passive:true});addEventListener('resize',function(){load();cur=null;pick();});
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-scroll-to]');if(!t)return;e.preventDefault();var v=t.getAttribute('data-scroll-to');
scrollTo({top:v==='top'?0:v==='bottom'?H.scrollHeight:(document.querySelector(v)||{}).offsetTop||0,behavior:'smooth'});});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
} catch (e) { console.error('sectionbackground-1.1.0.js', e); }

/* ---- Corner titles: keep on top, light text on dark sections ---- */
try {
(function(){var d=document;
var R=[].slice.call(d.querySelectorAll('.title-row'));R.forEach(function(r){d.body.appendChild(r)});
var SK='.top-bar,.title-row,.cursor-wrapper';
function bg(el){var b=el.getBoundingClientRect(),L=d.elementsFromPoint(Math.min(innerWidth-2,Math.max(1,b.left+b.width/2)),Math.min(innerHeight-2,Math.max(1,b.top+b.height/2)));for(var i=0;i<L.length;i++){var e=L[i];if(e.closest(SK))continue;for(;e&&e!==d.documentElement;e=e.parentElement){var m=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);if(m&&!(m.length>3&&+m[3]<.5))return m}}var f=[d.body,d.documentElement].map(function(x){return getComputedStyle(x).backgroundColor.match(/[\d.]+/g)}).filter(function(m){return m&&!(m.length>3&&+m[3]<.5)})[0];return f||null}
/* (a colour still fading in, or none yet as the page arrives, never counts as dark: it used to read as
   black for a moment, turning the titles white) */
function dark(m){return m&&!red(m)&&(.2126*m[0]+.7152*m[1]+.0722*m[2])<90}
function red(m){return m&&+m[0]>170&&+m[1]<90&&+m[2]<90}
var q=0;function up(){q=0;var E=R.concat([].slice.call(d.querySelectorAll('.top-bar .nav-info>*,.top-bar .nav-links')));E.forEach(function(e){e.classList.toggle('on-dark',dark(bg(e)))})}
function sch(){if(!q)q=requestAnimationFrame(up)}
addEventListener('scroll',sch,{passive:true});addEventListener('resize',sch);addEventListener('load',sch);setTimeout(sch,600);sch();
if(matchMedia('(hover:hover)').matches)R.forEach(function(r){r.addEventListener('mouseenter',function(){var m=bg(r);r.classList.add(red(m)?'lh-white':'lh-red')});r.addEventListener('mouseleave',function(){r.classList.remove('lh-white','lh-red')})});})();
} catch (e) { console.error('titlelayer-1.4.0.js', e); }

/* ---- Project list (order used by "next project") ---- */
try {
window.AMProjects=[["Burst","/burst"],["Caterpilla","/caterpilla-com"],["Form","/form"],["Gucci Quest","/gucciquest"],["House of Joy","/hoj"],["Jellyfied","/jellyfied"],["Kiri","/kiri"],["Lintara","/lintara"],["Logofolio","/logofolio"],["Mars","/mars"],["Mothers","/mothers"],["Nokia","/nokia"],["OCA","/oca"],["Regen","/regen"],["RIDC","/ride"],["Sabic","/sabic"],["Shroomlab","/shroomlab"],["Tuffnut","/tuffnut"],["Veillio","/veillio"]];window.AMTop=["/caterpilla-com","/nokia","/veillio"];window.AMRandom=["/nokia","/sabic","/oca","/jellyfied","/regen","/hoj","/veillio","/ride","/caterpilla-com"];
document.addEventListener('DOMContentLoaded',function(){var h=location.pathname.replace(/\/+$/,''),R=window.AMRandom.filter(function(p){return p!==h});[].forEach.call(document.querySelectorAll('.random-card,.random-project-link'),function(el){el.setAttribute('role','link');el.style.cursor='pointer';el.addEventListener('click',function(e){if(e.target.closest('a[href]')&&e.target.closest('a[href]')!==el)return;e.preventDefault();var a=document.createElement('a');a.href=R[Math.floor(Math.random()*R.length)];a.style.display='none';document.body.appendChild(a);a.click()})})});
} catch (e) { console.error('projectdata-2.4.0.js', e); }

/* ---- Next project + other projects links ---- */
try {
(function(){function Q(s){return document.querySelectorAll(s)}var P=window.AMProjects||[],T=window.AMTop||[];function clean(p){return p.replace(/\/+$/,'')||'/';}var here=clean(location.pathname),idx=-1,map={};P.forEach(function(p,i){map[p[1]]=1;if(p[1]===here)idx=i;});var nx=idx>=0?P[(idx+1)%P.length]:null;function go(){var g=new Map(),L=[];[].forEach.call(Q('a[href]'),function(a){if(a.closest('.card-link,[data-next-project],.top-bar,.fc'))return;var u;try{u=new URL(a.href,location.href)}catch(e){return}if(u.origin!==location.origin||!map[clean(u.pathname)])return;var k=a.parentElement;if(!g.has(k))g.set(k,[]);g.get(k).push(a);});g.forEach(function(arr,par){if(arr.length<6)return;var f=document.createDocumentFragment();P.forEach(function(p,i){var a=arr[0].cloneNode(false);a.classList.remove('w--current');a.href=p[1];a.textContent=p[0];var ti=T.indexOf(p[1]);if(ti>=0){var sp=document.createElement('span');sp.className='pn-num';sp.textContent='('+(ti+1)+')';a.insertBefore(sp,a.firstChild)}if(i===idx)a.classList.add('pn-dot');else if(nx&&p===nx)a.classList.add('pn-dot','pn-next');f.appendChild(a);});par.insertBefore(f,arr[0]);arr.forEach(function(a){a.remove()});L.push(par);});function cm(){L.forEach(function(e){var c=getComputedStyle(e);if(c.display!=='grid')return;var k=c.gridTemplateColumns.split(' ').length;e.style.gridAutoFlow='column';e.style.gridTemplateRows='auto repeat('+Math.ceil(e.querySelectorAll(':scope>a').length/k)+',auto)'})}cm();addEventListener('resize',cm);[].forEach.call(Q('[data-next-project]'),function(n){var t=n.querySelector('.body-style'),d=t&&t.firstElementChild,ar=t&&t.lastElementChild;if(!d||d===ar)return;if(nx){n.href=nx[1];d.textContent=nx[0]}});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
} catch (e) { console.error('projectnav-1.5.0.js', e); }

/* ---- Top bar layering (no fill behind it) ---- */
try {
(function(){function go(){var nav=document.querySelector('.top-bar');
[].forEach.call(document.querySelectorAll('a,button,[role="link"],[role="button"],[data-scroll-to]'),function(el){if(el.closest('.top-bar,.title-row'))return;var c=getComputedStyle(el);if(c.position==='static')el.style.position='relative';if(c.zIndex==='auto')el.style.zIndex='600';});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
document.addEventListener('mouseover',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.dataset.pf)return;a.dataset.pf=1;var u=new URL(a.href,location.href);if(u.origin!=location.origin||u.pathname==location.pathname)return;var k=document.createElement('link');k.rel='prefetch';k.href=u.pathname;document.head.appendChild(k)},{passive:true});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented||a.closest('.am-menu')&&document.documentElement.classList.contains('page-panels'))return;var u=new URL(a.href,location.href);if(u.origin==location.origin&&u.pathname!=location.pathname){var m=document.querySelector('meta[name=theme-color]');if(m)m.content='#e81900'}});
} catch (e) { console.error('linklayer-1.6.0.js', e); }

/* ---- Smooth scrolling to #sections ---- */
try {
(function(){var H=document.documentElement,raf=0;
function X(u){return 3*(1-u)*(1-u)*u*.85+3*(1-u)*u*u*.15+u*u*u}function Y(u){return 3*(1-u)*u*u+u*u*u}
function ez(t){if(window.AM)return AM.ease(t);var lo=0,hi=1,u=t;for(var i=0;i<22;i++){u=(lo+hi)/2;if(X(u)<t)lo=u;else hi=u}return Y(u)}
function stop(){if(raf){cancelAnimationFrame(raf);raf=0}}
function to(y){stop();var s=scrollY,d=y-s;if(Math.abs(d)<2)return;var dur=Math.min(2400,Math.max(1000,Math.abs(d)*.7)),t0=performance.now();H.style.scrollBehavior='auto';
(function f(n){var t=Math.min(1,(n-t0)/dur);scrollTo(0,s+d*ez(t));raf=t<1?requestAnimationFrame(f):0})(t0);}
function top(el){return el.getBoundingClientRect().top+scrollY}
function dest(el){var v=el.getAttribute('data-scroll-to');if(v){if(v==='top')return 0;if(v==='bottom')return H.scrollHeight-innerHeight;var q=document.querySelector(v);return q?top(q):null}
var h=el.getAttribute('href');if(!h||h.indexOf('#')<0)return null;var u;try{u=new URL(h,location.href)}catch(e){return null}
if(u.origin!==location.origin||u.pathname.replace(/\/+$/,'')!==location.pathname.replace(/\/+$/,''))return null;if(!u.hash||u.hash==='#')return 0;var t=document.getElementById(decodeURIComponent(u.hash.slice(1)));return t?top(t)-48:null}
addEventListener('click',function(e){if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;var el=e.target.closest&&e.target.closest('[data-scroll-to],a[href*="#"]');if(!el)return;var y=dest(el);if(y==null)return;e.preventDefault();e.stopImmediatePropagation();to(Math.max(0,Math.min(y,H.scrollHeight-innerHeight)));},true);
['wheel','touchstart','keydown'].forEach(function(k){addEventListener(k,stop,{passive:true})});})();
} catch (e) { console.error('smoothscroll-1.2.0.js', e); }

/* ---- Project gallery videos play only when on screen ---- */
try {
(function(){var d=document,io='IntersectionObserver'in window?new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;if(e.isIntersecting){var p=v.play();p&&p.catch&&p.catch(function(){})}else v.pause()})},{rootMargin:'200px'}):null;function snap(r,L){function A(x){return Math.abs(Math.log(r/x[0]))}var b=L[0];L.forEach(function(x){if(A(x)<A(b))b=x});return b}function fit(c,v){var r=v.videoWidth/v.videoHeight;if(!r)return;var row=c.parentElement,n=row?[].filter.call(row.children,function(e){return e.classList.contains('gallery-cell')&&getComputedStyle(e).display!='none'}).length:2;if(n!=1)return;var b=snap(r,[[16/9,'16 / 9','w'],[1.5,'3 / 2','w'],[4/3,'4 / 3','w'],[2,'2 / 1','w'],[1,'1 / 1','c'],[.8,'4 / 5','p']]);c.style.aspectRatio=b[1];c.setAttribute('data-span',b[2])}function init(){d.querySelectorAll('[data-video]').forEach(function(c){var u=(c.getAttribute('data-video')||'').trim();if(!u||c.querySelector('video'))return;var img=c.querySelector('img'),v=d.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='metadata';v.src=u;if(img){v.className=img.className.replace(/\bam-\w+/g,'');var s=img.currentSrc||img.src;if(s)v.poster=s}v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover';c.insertBefore(v,c.firstChild);if(img)img.style.visibility='hidden';v.addEventListener('loadedmetadata',function(){fit(c,v)});io?io.observe(v):(v.autoplay=true,v.play())})}d.readyState=='loading'?d.addEventListener('DOMContentLoaded',init):init();})();
} catch (e) { console.error('galleryvideo-1.4.0.js', e); }

/* ---- Red curtain loader (first arrival / browsers without morphs) ---- */
try {
(function(){var d=document,D=d.documentElement,T=d.createElement('div'),B=d.createElement('div'),raf=0,go=0,V=0,Z=T.style,Y=B.style;T.className='am-h t';B.className='am-h b';d.body.appendChild(T);d.body.appendChild(B);function R(){return[].slice.call(d.querySelectorAll('.title-row'))}function ez(t){return window.AM?AM.ease(t):(t<.5?4*t*t*t:(t=1-t,1-4*t*t*t))}function ty(x){return'translateY('+x+'px)'}function H(v){V=v;Z.display=Y.display='';var x=v*(T.offsetHeight+4);Z.transform=ty(-x);Y.transform=ty(x);if(v>=1)Z.display=Y.display='none';return x}function P(x,k){var h=T.offsetHeight;R().forEach(function(e){var s=e.style;if(x<0){s.transform=s.clipPath='';return}s.transform=(e.classList.contains('bottom')?'rotate(180deg) ':'')+ty(Math.max(0,h-e.offsetHeight-x)+k);s.clipPath='inset(0 0 '+k+'px 0)'})}function run(ms,f,cb){cancelAnimationFrame(raf);var t0=performance.now();(function s(n){var p=Math.min(1,(n-t0)/ms);f(ez(p));if(p<1)raf=requestAnimationFrame(s);else if(cb)cb()})(t0)}var rh=60;function init(){Z.zIndex=Y.zIndex='';H(0);P(0,rh)}function skip(){H(1);P(-1);go=1;D.classList.remove('am-hold','am-ld')}if(D.classList.contains('am-vt'))skip();else if(d.prerendering){init();go=1;d.addEventListener('prerenderingchange',function(){var f;try{f=sessionStorage.getItem('am-vt')}catch(e){}if(f&&window.AM&&AM.vt){D.classList.add('am-vt');skip()}else{go=0;open()}},{once:true})}else init();D.classList.remove('am-ld');function gate(cb){cb()}
function open(){if(go)return;go=1;setTimeout(function(){run(550,function(p){P(0,rh*(1-p))},function(){setTimeout(function(){gate(function(){run(1400,function(p){P(H(p),0)},function(){P(-1);D.classList.remove('am-hold');dispatchEvent(new Event('resize'))})})},150)})},100)}d.fonts&&d.fonts.ready.then(open);setTimeout(open,1500);d.addEventListener('click',function(e){if(window.AM&&AM.vt)return;var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button||(a.target&&a.target!='_self'))return;var u=new URL(a.href,location.href);if(u.origin!=location.origin||(u.pathname==location.pathname&&u.search==location.search))return;e.preventDefault();Z.zIndex=Y.zIndex=9550;D.classList.add('am-hold');var v=V;run(800*v||1,function(p){H(v*(1-p))},function(){location.href=u.href})});addEventListener('pageshow',function(e){if(e.persisted){if((window.AM&&AM.vt)||D.classList.contains('am-back')){H(1);P(-1);D.classList.remove('am-hold','am-ld');return}init();go=0;open()}});})();
} catch (e) { console.error('pageloader-2.5.0.js', e); }

/* ---- Shorten corner titles if they would collide with the top bar ---- */
try {
(function(){function leaf(re){var r=null;[].some.call(document.querySelectorAll('body *'),function(e){if(!e.children.length&&!e.closest('.title-row')&&re.test(e.textContent)){r=e;return true}});return r}
var nav=[];function fit(){if(!nav.length)nav=[leaf(/aurora\s+moruzzi/i),leaf(/\b(GMT|BST)\b/)].filter(Boolean);var ps=[];[].forEach.call(document.querySelectorAll('.title-row p'),function(p){if(!p.dataset.full)p.dataset.full=p.textContent.trim();if(p.textContent!==p.dataset.full){p.textContent=p.dataset.full;p.removeAttribute('data-am-split')}ps.push(p)});if(!ps.length||!nav.length)return;var hit=ps.some(function(p){var a=p.getBoundingClientRect();return nav.some(function(n){var b=n.getBoundingClientRect();return a.left<b.right+24&&a.right>b.left-24&&a.top<b.bottom+4&&a.bottom>b.top-4})});if(hit)ps.forEach(function(p){p.textContent=({'House of Joy':'HoJ'})[p.dataset.full]||p.dataset.full.slice(0,3);p.removeAttribute('data-am-split')})}
var t;function q(){clearTimeout(t);t=setTimeout(fit,60)}
function go(){fit();setTimeout(fit,400);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('resize',q)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
} catch (e) { console.error('titlefit-1.1.0.js', e); }

/* ---- Line the top bar text up with the corner titles ---- */
try {
(function(){var d=document;function bl(e){var x=[].filter.call(e.childNodes,function(c){return c.nodeType==3&&c.textContent.trim()})[0];if(!x)return e.getBoundingClientRect().bottom;var w=d.createElement('span'),i=d.createElement('i');i.style.cssText='display:inline-block;width:0;height:0';e.replaceChild(w,x);w.appendChild(x);w.appendChild(i);var y=i.getBoundingClientRect().bottom;e.replaceChild(x,w);return y}
function lf(r){return[].filter.call(r.querySelectorAll('*'),function(e){return!e.children.length&&e.textContent.trim()})[0]}
function al(){var b=d.querySelector('.top-bar'),n=b&&b.querySelector('.nav-info'),t=d.querySelector('.title-row:not(.bottom) p');if(!n||!t)return;var w=innerWidth>767,bt=b.getBoundingClientRect().top,T=bl(t)-t.closest('.title-row').getBoundingClientRect().top;n.style.transform='';n.style.marginTop='';
(w?[].slice.call(n.children):[n]).forEach(function(e){e.style.transform='';var l=lf(e);if(l)e.style.transform='translateY('+(T-(bl(l)-bt)).toFixed(2)+'px)'});}
var k;function sc(){clearTimeout(k);k=setTimeout(al,60)}addEventListener('resize',sc);addEventListener('load',function(){al();setTimeout(al,1200);setTimeout(al,3000)});if(d.fonts&&d.fonts.ready)d.fonts.ready.then(al);d.readyState=='loading'?d.addEventListener('DOMContentLoaded',al):al()})();
} catch (e) { console.error('navalign-1.2.0.js', e); }

/* ---- Grey placeholder while images load ---- */
try {
(function(){var d=document;
function vis(e){return e&&getComputedStyle(e).display!='none'}
function hold(box,m){if(!box||!vis(m)||box.classList.contains('am-sk'))return;if(getComputedStyle(box).position=='static')box.style.position='relative';box.classList.add('am-sk');m.classList.add('am-in','am-wait');var done=0;function show(){if(done)return;done=1;requestAnimationFrame(function(){m.classList.remove('am-wait');setTimeout(function(){box.classList.remove('am-sk')},650)})}
if(m.tagName=='VIDEO'){if(m.readyState>=2)show();else{m.addEventListener('loadeddata',show);m.addEventListener('error',show)}return}
function ok(){(m.decode?m.decode():Promise.resolve()).then(show,show)}if(m.complete&&m.naturalWidth)show();else{m.addEventListener('load',ok);m.addEventListener('error',show)}}
function go(){[].forEach.call(d.querySelectorAll('.gallery-cell img,.mini-card-image img,.image-41 img,.random-card img'),function(i){var c=i.closest('.gallery-cell'),b=c||i.parentElement,v=c&&c.querySelector('video');hold(b,v&&vis(v)?v:i)})}
d.readyState=='loading'?d.addEventListener('DOMContentLoaded',go):go()})();
} catch (e) { console.error('imageskeleton-1.1.0.js', e); }

/* ---- Corner menu (hover a corner title) ---- */
try {
/* Corner navigation: hover (or tap) the page title in the top-left or bottom-right corner and the
   pages drop out underneath it, always in the order Works, About, Contact (continuing round from the
   page you're on). The bottom menu is upside down, like its title.
   Picking a page turns the list like a vertical carousel: the pages above it rise out of the top and
   come back in at the bottom, until the one you picked is the title; then the page changes. */
(function () {
  var PAGES = [['Works', '/'], ['About', '/about'], ['Contact', '/contact']];
  // (Works, About and Contact are panels of one page: the page says which one is showing)
  var shell = document.documentElement.classList.contains('page-panels');
  var PANEL = { works: '/', about: '/about', contact: '/contact' };
  var here = shell ? PANEL[document.documentElement.dataset.panel] || '/' : location.pathname.replace(/\/$/, '') || '/';
  var hover = matchMedia('(hover: hover)').matches;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var at = -1;
  PAGES.forEach(function (p, i) { if (p[1] === here) at = i; });
  // the pages listed under the title, in order, carrying on round from the current page
  var LIST = at < 0 ? PAGES.slice() : PAGES.slice(at + 1).concat(PAGES.slice(0, at));

  // Changing panel: the corner titles and their lists now read from the new page (the roll has just shown
  // exactly this, so nothing visibly changes)
  function setPage(path) {
    at = -1; PAGES.forEach(function (p, i) { if (p[1] === path) at = i; });
    here = path; LIST = PAGES.slice(at + 1).concat(PAGES.slice(0, at));
    [].forEach.call(document.querySelectorAll('.title-row'), function (row) {
      var title = row.querySelector(':scope > p, :scope > .title-style');
      if (title) { title.textContent = PAGES[at][0]; title.dataset.full = PAGES[at][0]; title.removeAttribute('data-am-split'); }
      [].forEach.call(row.querySelectorAll('.am-menu-link'), function (a, i) {
        a.href = LIST[i][1]; a.textContent = LIST[i][0]; a.setAttribute('aria-label', LIST[i][0]); a.removeAttribute('data-am-split');
        if (window.AMFlip) AMFlip.split(a);
      });
    });
  }

  // (project pages: both corners' drop menus open and shut together; a click anywhere else shuts them)
  var drops = [], fetched = false;
  // (opening a project's menu fetches the three pages ahead, so picking one is quick)
  function prefetchPages() {
    if (fetched) return; fetched = true;
    PAGES.forEach(function (p) { var l = document.createElement('link'); l.rel = 'prefetch'; l.href = p[1]; document.head.appendChild(l); });
  }
  function dropAll(on) { drops.forEach(function (x) { if (on) x.open(); else x.close(); }); }
  document.addEventListener('click', function (e) {
    if (!drops.some(function (x) { return x.isOpen(); })) return;
    if (e.target.closest && e.target.closest('.title-row')) return;
    dropAll(false);
  }, true);

  // Phones: an open menu would sit on top of the page's own things, so the page is covered with its own
  // colour first (a plain veil) and the pages are listed on that; tap anywhere else to close
  var veilEl = null;
  function veil(on) {
    if (!matchMedia('(max-width: 767px)').matches) return;
    if (!veilEl) {
      veilEl = document.createElement('div'); veilEl.className = 'am-menu-veil'; veilEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(veilEl);
      veilEl.addEventListener('click', function () {
        [].forEach.call(document.querySelectorAll('.title-row.is-open:not(.is-pinned):not(.am-drop)'), function (r) { r.classList.add('is-closing'); r.classList.remove('is-open'); setTimeout(function () { r.classList.remove('is-closing'); }, 700); });
        veil(false);
      });
    }
    if (!on && document.querySelector('.title-row.is-open:not(.is-pinned):not(.am-drop)')) return;   // another menu is still open
    if (on) veilEl.style.backgroundColor = getComputedStyle(document.documentElement).backgroundColor;
    document.documentElement.classList.toggle('am-menu-on', on);
  }
  function build(row) {
    if (row.querySelector('.am-menu') || !row.querySelector(':scope > p, :scope > .title-style')) return;   // (project pages have no top title)
    row.removeAttribute('data-scroll-to');
    row.removeAttribute('role');
    row.setAttribute('aria-label', 'Menu');
    row.tabIndex = 0;
    var menu = document.createElement('nav');
    menu.className = 'am-menu';
    menu.setAttribute('aria-label', 'Pages');
    LIST.forEach(function (p, i) {
      var a = document.createElement('a');
      a.href = p[1];
      a.className = 'am-menu-link title-style';
      a.textContent = p[0];
      a.style.setProperty('--i', i);
      a.style.setProperty('--r', LIST.length - 1 - i);
      menu.appendChild(a);
    });
    row.appendChild(menu);
    var title = row.querySelector(':scope > p, :scope > .title-style');
    if (shell && title && at > -1) { title.textContent = PAGES[at][0]; title.dataset.full = PAGES[at][0]; }

    // Even spacing: the gap from the title to the first page equals the gap between pages
    var pitch = 0;
    function place() {
      if (!title) return;
      var gap = Math.round(title.offsetHeight * 0.3);
      pitch = title.offsetHeight + gap;
      // the menu starts right under the title and pads the gap, so the pointer never "leaves"
      // on the way down from the title to a page (that gap used to make it close and reopen)
      menu.style.top = (title.offsetTop + title.offsetHeight) + 'px';
      menu.style.paddingTop = gap + 'px';
      menu.style.left = (title.offsetLeft - 24) + 'px';
      menu.style.paddingLeft = menu.style.paddingRight = '24px';
      menu.style.gap = gap + 'px';
    }
    place();
    addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

    var t = 0, switching = false;
    // the row clips its contents when shut, so keep it open-edged until the pages have tucked away
    var shut = 0;
    // On Works, About and Contact both corner menus are always open; on project pages a click on a
    // corner title drops them in (see 'drop' below)
    var pinned = shell;
    var openedAt = 0;

    // Project pages: the menu drops. Shut, Works / About / Contact wait above the screen (below it, for the
    // upside-down bottom corner), where opening the project pushed them. Clicking either corner title
    // drops them back down in both corners, and as the last one reaches the project's name it pushes the
    // name down to the bottom of the list. No veil: they sit straight on the page. Clicking anywhere else
    // pushes them back up off the screen, and the name follows back into its corner.
    var drop = !shell && title;
    if (drop) {
      row.classList.add('am-drop');
      var u = 0, ut = null, G = null;
      var geo = function () {
        menu.style.translate = ''; title.style.translate = '';
        var links = [].slice.call(menu.children), n = links.length, mt = menu.offsetTop;
        var ys = links.map(function (a) { return mt + a.offsetTop; }), ty = title.offsetTop;
        var pitch = n > 1 ? (ys[n - 1] - ys[0]) / (n - 1) : ys[0] - ty;
        return { n: n, ys: ys, ty: ty, pitch: pitch, open: ty - ys[0], closed: -16 - ys[n - 1] - links[n - 1].offsetHeight };
      };
      var apply = function () {
        if (!G) G = geo();
        var m = G.closed + (G.open - G.closed) * u, last = G.ys[G.n - 1] + m;
        var push = Math.max(0, last + G.pitch - G.ty);            // the name stays a line below the last page
        menu.style.translate = '0 ' + m.toFixed(2) + 'px';
        title.style.translate = push > 0.01 ? '0 ' + push.toFixed(2) + 'px' : '';
      };
      var to = function (target) {
        if (ut) ut.stop = true;
        var from = u, ms = reduce ? 1 : 700 * Math.abs(target - from) + 1, t0 = performance.now(), me = ut = { stop: false };
        var E = window.AM ? AM.ease : function (x) { return x; };
        (function f(now) {
          if (me.stop) return;
          var k = Math.min(1, (now - t0) / ms);
          u = from + (target - from) * E(k); apply();
          if (k < 1) requestAnimationFrame(f);
        })(t0);
      };
      apply();
      addEventListener('resize', function () { G = null; apply(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { G = null; apply(); });
      // Picking a page from it: the list spins like a carousel, in one flung movement. It rolls up, the
      // project's name passing over the top and off the screen, and keeps rolling round the pages, springing
      // into place with the one you picked on top, with the pages after it below: exactly that page's own menu. Then the page
      // changes (see go()), its menu already in place.
      var spin = function (label, done) {
        if (ut) ut.stop = true; u = 1; G = null; apply();
        var n = G.n, pitch = G.pitch, names = LIST.map(function (p) { return p[0]; });
        var seq = names.concat([title.textContent.trim()]), k = names.indexOf(label);
        if (k < 0 || reduce) { done(); return; }
        var target = n + 1 + k;
        for (var i = 0; seq.length < target + n; i++) seq.push(names[i % n]);
        var win = document.createElement('span'); win.className = 'am-spin'; win.setAttribute('aria-hidden', 'true');
        win.style.height = (G.ty + n * pitch + title.offsetHeight + 2) + 'px';
        var col = document.createElement('span'); col.className = 'am-spin-col';
        // Every word's place in the column, to the fraction of a pixel. The first ones start exactly where the
        // open menu shows them; the last ones land exactly where the next page draws its title and menu (the
        // same lines as this page's title and menu, unmoved), so the hand-over to that page doesn't shift a thing.
        menu.style.translate = ''; title.style.translate = '';
        var flip = row.classList.contains('bottom'), rr = row.getBoundingClientRect();
        var local = function (el) { var b = el.getBoundingClientRect(); return flip ? rr.bottom - b.bottom : b.top - rr.top; };
        var lines = [title].concat([].slice.call(menu.children)).map(local);   // title, then each page, at rest
        var tl = local(title), tx = title.getBoundingClientRect(), lx = flip ? rr.right - tx.right : tx.left - rr.left;
        apply();
        var startAt = function (i) { return i < n ? lines[i + 1] - lines[1] + lines[0] : lines[n] - lines[1] + lines[0] + pitch; };
        seq.forEach(function (w, i) {
          var el = document.createElement('span'); el.className = 'title-style am-turn'; el.textContent = w;
          var top = i <= n ? startAt(i) : (i >= target ? lines[i - target] + target * pitch : tl + i * pitch);
          el.style.left = lx + 'px'; el.style.top = top + 'px';
          col.appendChild(el);
        });
        win.appendChild(col); row.appendChild(win);
        row.classList.add('is-spinning');
        // The spin: a little wind-up (the list dips a touch), then it's flung round by a spring, fast from
        // the start, overshooting its place a little and settling back, ticking as each page passes the top.
        // Once the project's name has gone over the top, the window closes up from four lines to three.
        var y = 0, v = 0, K = 120, C = 2 * 0.66 * Math.sqrt(K), WIND = 110, DIP = 0.2, t0 = performance.now(), last = 0, ticks = 0, passed = 0;
        var bottomPad = 0;
        (function f(now) {
          var ms = now - t0, dt = last ? Math.min(0.032, (now - last) / 1000) : 0.016; last = now;
          if (ms < WIND) y = -DIP * Math.sin(ms / WIND * Math.PI / 2);
          else for (var s2 = 4, h = dt / s2; s2--;) { v += (K * (target - y) - C * v) * h; y += v * h; }
          col.style.translate = '0 ' + (-y * pitch).toFixed(2) + 'px';
          var c = Math.max(0, Math.min(1, (y - n) / Math.max(1, target - n)));
          win.style.clipPath = 'inset(' + Math.max(0, G.ty - 3).toFixed(2) + 'px -100vw ' + (c * pitch).toFixed(2) + 'px -100vw)';   // (cut at the top line too, like a carousel's window)
          var p2 = Math.floor(y + 0.5);                       // a tick as each page reaches the top line
          if (p2 > passed && p2 <= target) { passed = p2; ticks++; if (window.AMClick && row === drops[0].row) AMClick(0.28 + 0.1 * Math.min(1, Math.abs(v) / 12), 1 + ticks * 0.035); }
          if (ms > WIND && Math.abs(target - y) < 0.004 && Math.abs(v) < 0.05) { col.style.translate = '0 ' + (-target * pitch).toFixed(2) + 'px'; done(); return; }
          requestAnimationFrame(f);
        })(t0);
      };
      drops.push({ row: row, spin: spin, open: function () { openedAt = performance.now(); prefetchPages(); row.classList.add('is-open'); to(1); },
        close: function () { row.classList.remove('is-open'); to(0); }, isOpen: function () { return row.classList.contains('is-open'); } });
    }
    function open() { if (!row.classList.contains('is-open')) openedAt = performance.now(); clearTimeout(t); clearTimeout(shut); place(); row.classList.remove('is-closing'); row.classList.add('is-open'); if (!pinned) veil(true); }
    function close() {
      if (switching || pinned) return; clearTimeout(t);
      t = setTimeout(function () {
        row.classList.add('is-closing'); row.classList.remove('is-open'); veil(false);
        clearTimeout(shut); shut = setTimeout(function () { row.classList.remove('is-closing'); }, 400 + LIST.length * 60 + 160);
      }, 120);
    }
    if (hover && !drop) {
      row.addEventListener('mouseenter', open);
      row.addEventListener('mouseleave', close);
    }
    // (on a first visit the curtain opens and the titles slide into the corners first; then the pages flip in)
    if (pinned) {
      row.classList.add('is-pinned');
      var spun = false; try { spun = sessionStorage.getItem('am-spun'); } catch (_) {}
      if (spun) { row.classList.add('am-instant'); setTimeout(function () { row.classList.remove('am-instant'); try { sessionStorage.removeItem('am-spun'); } catch (_) {} }, 1200); }
      var H = document.documentElement;
      if (!H.classList.contains('am-hold')) open();
      else new MutationObserver(function (_, o) { if (!H.classList.contains('am-hold')) { o.disconnect(); open(); } }).observe(H, { attributes: true, attributeFilter: ['class'] });
    }
    // (pointing at a page starts loading it, so clicking it is instant: js linklayer does that for every link)
    if (!drop) {
      row.addEventListener('focusin', open);
      row.addEventListener('focusout', function (e) { if (!row.contains(e.relatedTarget)) close(); });
    }

    // Picking a page: turn the list until it's on top, then go
    // Picking a page: go straight away. The page swipes up and the new one swipes in, and at the same
    // moment the corner titles swipe up too (old name out, new name in), all in one movement
    // (the swipe itself is a page-to-page View Transition: see site.css, section 1)
    function go(link) {
      if (switching) return;
      switching = true;
      // project pages: the lists turn to the page you picked first, then the page changes with them in place
      if (drop) {
        var label = link.getAttribute('aria-label') || link.textContent.trim(), left = drops.length;
        try { sessionStorage.setItem('am-menu', '1'); sessionStorage.setItem('am-swipe', '1'); sessionStorage.setItem('am-spun', '1'); sessionStorage.removeItem('am-turn'); } catch (_) {}
        [].forEach.call(document.querySelectorAll('.title-row'), function (r) { r.classList.remove('lh-red', 'lh-white'); });
        // (the page starts loading now, behind the spin, so it's ready the moment the spin lands)
        if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
          var sr = document.createElement('script'); sr.type = 'speculationrules';
          sr.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: [link.href], eagerness: 'immediate' }] });
          document.head.appendChild(sr);
        }
        drops.forEach(function (x) { x.spin(label, function () { if (--left === 0) location.href = link.href; }); });
        return;
      }
      // hand the turn over to the next page: what the stack looks like now, and which one was picked
      var stack = [title.textContent.trim()].concat([].slice.call(menu.children).map(function (a) { return a.getAttribute('aria-label') || a.textContent.trim(); }));
      try {
        sessionStorage.setItem('am-menu', '1'); sessionStorage.setItem('am-swipe', '1');
        sessionStorage.setItem('am-turn', JSON.stringify({ stack: stack, s: stack.indexOf(link.getAttribute('aria-label') || link.textContent.trim()) }));
      } catch (_) {}
      // the menu stays open while the next page loads; on the next page it carries straight on into the turn
      [].forEach.call(document.querySelectorAll('.title-row'), function (r) { r.classList.remove('lh-red', 'lh-white'); });
      location.href = link.href;
    }
    addEventListener('pageshow', function (e) { if (e.persisted) { switching = false; row.classList.remove('is-spinning'); [].forEach.call(row.querySelectorAll('.am-spin'), function (w) { w.remove(); }); } });
    menu.addEventListener('click', function (e) {
      var link = e.target.closest('.am-menu-link');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      // on the panels page the page doesn't change: the panels slide (js: panels); elsewhere it's a new page
      if (shell && window.AMPanels) AMPanels.go(link.getAttribute('href'), [].indexOf.call(menu.children, link) + 1);
      else go(link);
    }, true);
    row.addEventListener('click', function (e) {
      if (e.target.closest('.am-menu-link')) return;
      e.preventDefault();
      e.stopPropagation();
      if (pinned) return;
      if (drop) { dropAll(!drops.some(function (x) { return x.isOpen(); })); return; }
      // (a tap focuses the title, which opens it, then clicks it: don't let that same tap shut it again)
      if (!switching) { if (row.classList.contains('is-open') && performance.now() - openedAt > 400) { clearTimeout(t); row.classList.add('is-closing'); row.classList.remove('is-open'); clearTimeout(shut); shut = setTimeout(function () { row.classList.remove('is-closing'); }, 700); } else open(); }
    }, true);
    row.addEventListener('keydown', function (e) {
      if (pinned) return;
      if (drop) {
        if (e.key === 'Escape') dropAll(false);
        if ((e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); dropAll(!drops.some(function (x) { return x.isOpen(); })); }
        return;
      }
      if (e.key === 'Escape' && !switching) { row.classList.remove('is-open'); row.blur(); }
      if ((e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); row.classList.toggle('is-open'); }
    });
  }

  // Arriving from the corner menu: play the menu's turn on this page's corners, in time with the swipe.
  // Each corner shows the old stack (old title, then its pages); the stack turns up by the picked
  // page's place, the pages above it rising out of the top and coming back in at the bottom, so the
  // picked page lands exactly where this page's title sits. Then the leftovers flip away.
  // Where the capital letters sit in a title's line: the windows the words slide through are cut to exactly
  // that band, so the word leaving and the word arriving touch as they pass, with no gap between them
  var capCv = null;
  function capBand(title, cs) {
    try {
      capCv = capCv || document.createElement('canvas').getContext('2d');
      capCv.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var m = capCv.measureText('H'), a = m.fontBoundingBoxAscent, dsc = m.fontBoundingBoxDescent, ch = m.actualBoundingBoxAscent;
      var lh = parseFloat(cs.lineHeight) || title.offsetHeight, padTop = parseFloat(cs.paddingTop) || 0;
      if (!a || !ch) throw 0;
      var baseline = padTop + (lh - (a + dsc)) / 2 + a;
      return { off: baseline - ch - 1, h: ch + 2 };
    } catch (_) { return { off: 0, h: title.offsetHeight }; }
  }
  // The reel: the corner's title and its pages as one continuous column of words (the list written out twice,
  // so it can go round), seen through one window the height of the menu, cut at the capital letters of the
  // top and bottom lines. Turning moves the whole column s lines up (or, going back, down) in one piece,
  // so the words pass each other seamlessly; it ends exactly where the new page's menu sits.
  function reel(row, s, dir, options) {
    var title = row.querySelector(':scope > p, :scope > .title-style'), menu = row.querySelector('.am-menu');
    if (!title || !menu) return null;
    var stack = [title.textContent.trim()].concat([].map.call(menu.children, function (a) { return a.getAttribute('aria-label') || a.textContent.trim(); }));
    var n = stack.length, cs = getComputedStyle(title), band = capBand(title, cs);
    // where each line sits (to the fraction of a pixel; the bottom corner is upside down, so from the other end)
    var flip = row.classList.contains('bottom'), rr = row.getBoundingClientRect();
    function top(el) { var b = el.getBoundingClientRect(); return flip ? rr.bottom - b.bottom : b.top - rr.top; }
    var tops = [title].concat([].slice.call(menu.children)).map(top);
    var pitch = n > 1 ? (tops[n - 1] - tops[0]) / (n - 1) : title.offsetHeight;
    var w = document.createElement('span'); w.className = 'am-turn-window'; w.setAttribute('aria-hidden', 'true');
    w.style.cssText = 'left:' + title.offsetLeft + 'px;top:' + (tops[0] + band.off) + 'px;height:' + (tops[n - 1] - tops[0] + band.h) + 'px;color:' + cs.color;
    var col = document.createElement('span'); col.className = 'am-turn-reel';
    var words = [];
    for (var k = 0; k < 2 * n; k++) {
      var word = document.createElement('span');
      word.className = 'title-style am-turn';
      word.textContent = stack[k % n];
      word.style.lineHeight = cs.lineHeight;
      word.style.top = (tops[k % n] - tops[0] - band.off + Math.floor(k / n) * n * pitch) + 'px';
      col.appendChild(word); words.push(word);
    }
    w.appendChild(col); row.appendChild(w);
    row.classList.add('is-turning');
    // up: the column rises s lines; back: it starts a whole turn up and comes down to the same place.
    // (Each word lands exactly on its line of the new menu, to the fraction of a pixel, so the hand-over
    // doesn't move anything; the column still moves as one piece.)
    var up = dir !== -1, a = up ? 0 : -n * pitch, b = -s * pitch, anims = [];
    words.forEach(function (word, k) {
      var y = parseFloat(word.style.top), end = y + b;
      if (k >= s && k < s + n) end = tops[k - s] - tops[0] - band.off;
      anims.push(word.animate([{ transform: 'translateY(' + a + 'px)' }, { transform: 'translateY(' + (end - y) + 'px)' }], options));
    });
    var anim = { pause: function () { anims.forEach(function (x) { x.pause(); }); }, play: function () { anims.forEach(function (x) { x.play(); }); },
      set currentTime(v) { anims.forEach(function (x) { x.currentTime = v; }); } };
    return { w: w, anim: anim, chosen: words[s], row: row };
  }

  // The same turn, driven by hand (swiping up or down): set(p) puts it p of the way through (0..1); done()
  // takes the reels away again.
  function roll(s, dir) {
    var reels = [];
    [].forEach.call(document.querySelectorAll('.title-row'), function (row) {
      var r = reel(row, s, dir, { duration: 1000, easing: 'linear', fill: 'both' });
      if (r) { r.anim.pause(); r.anim.currentTime = 0; reels.push(r); }
    });
    return {
      set: function (p) { p = Math.max(0, Math.min(1, p)); reels.forEach(function (r) { r.anim.currentTime = p * 1000; }); },
      done: function () { reels.forEach(function (r) { r.w.remove(); r.row.classList.remove('is-turning'); }); }
    };
  }

  // Arriving from the menu on a project page: the reel turns to the page you picked, in step with the page
  // swipe (it starts when the swipe starts, lasts as long, 0.65s, and uses the same easing).
  function turn() {
    var data; try { data = JSON.parse(sessionStorage.getItem('am-turn') || 'null'); sessionStorage.removeItem('am-turn'); } catch (_) {}
    if (!data || !data.stack || data.s < 1 || reduce) return;
    var s = data.s, ease = window.AM ? AM.css : 'ease', D = 650;
    var anims = [], later = [], started = false;
    function after(ms, fn) { if (started) setTimeout(fn, ms); else later.push([ms, fn]); }
    function start() {
      if (started) return; started = true;
      anims.forEach(function (a) { a.play(); });
      later.forEach(function (w) { setTimeout(w[1], w[0]); });
    }
    if (window.AMReveal) AMReveal.then(start, start); else setTimeout(start, 0);
    setTimeout(start, 1500);                                   // (just in case)

    [].forEach.call(document.querySelectorAll('.title-row'), function (row) {
      var r = reel(row, s, data.dir, { duration: D, easing: ease, fill: 'both' });
      if (!r) return;
      if (!started) r.anim.pause();
      anims.push(r.anim);
      var cs = getComputedStyle(row.querySelector(':scope > p, :scope > .title-style'));
      r.chosen.style.color = 'var(--_colours---red--100)';       // the page you picked travels in red, then settles
      after(D, function () {
        r.chosen.style.transition = 'color .25s'; r.chosen.style.color = cs.color;
        // where the menu stays open, the reel now reads exactly as the new page's menu: hand over to it
        if (row.classList.contains('is-pinned')) { setTimeout(function () { r.w.remove(); row.classList.remove('is-turning'); }, 250); return; }
        // elsewhere the other pages fade away
        r.w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 250, fill: 'forwards' }).onfinish = function () { r.w.remove(); row.classList.remove('is-turning'); };
      });
    });
  }

  function init() {
    [].forEach.call(document.querySelectorAll('.title-row'), build);
    // the veil follows the menus, however they're closed
    if (window.MutationObserver) { var mo = new MutationObserver(function () { veil(!!document.querySelector('.title-row.is-open:not(.is-pinned):not(.am-drop)')); });   // (menus that always stay open never need it)
      [].forEach.call(document.querySelectorAll('.title-row'), function (r) { mo.observe(r, { attributes: true, attributeFilter: ['class'] }); }); }
    turn();
    window.AMNav = { turn: turn, roll: roll, set: setPage, here: function () { return here; } };
    document.addEventListener('click', function (e) {
      [].forEach.call(document.querySelectorAll('.title-row.is-open:not(.is-switching):not(.is-pinned)'), function (r) { if (!r.contains(e.target)) r.classList.remove('is-open'); });   // (menus that stay open, stay open)
    });
    addEventListener('pageshow', function (e) {
      if (!e.persisted) return; // back button: put the menus back as they were
      [].forEach.call(document.querySelectorAll('.title-row'), function (r) {
        r.classList.remove('is-switching', 'am-instant');
        if (!r.classList.contains('is-pinned')) r.classList.remove('is-open');
        [].forEach.call(r.querySelectorAll('.is-chosen'), function (l) { l.classList.remove('is-chosen', 'is-settled'); });
        r.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (e) { console.error('nav.js', e); }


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
        { duration: 520, delay: i * 22, easing: window.AM ? AM.css : 'ease' });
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
      var a = s.animate([{ transform: 'perspective(600px) rotateX(0deg)' }, { transform: 'perspective(600px) rotateX(90deg)' }], { duration: 160, delay: (k - 1) * 30, easing: 'cubic-bezier(.66,0,1,1)', fill: 'forwards' });
      a.onfinish = function () {
        s.textContent = ch; a.cancel();
        s.animate([{ transform: 'perspective(600px) rotateX(-90deg)' }, { transform: 'perspective(600px) rotateX(0deg)' }], { duration: 260, easing: 'cubic-bezier(0,0,.34,1)' });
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
    if (el.closest('.fc-slide') || el.querySelector('img,video')) return null;      // pictures
    if (el.closest('.fc-toggle')) return null;                                     // the toggle: its pill slides to whatever you point at instead
    if (el.closest('.is-switching')) return null;                                  // the menu mid-change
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
    var opts = { duration: reduce ? 1 : 320, easing: window.AM ? AM.css : 'ease', fill: 'forwards' };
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
} catch (e) { console.error('flip.js', e); }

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
    if (!sq.classList.contains('is-ready')) requestAnimationFrame(function () { requestAnimationFrame(function () { sq.classList.add('is-ready'); }); });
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
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { place(sq); }, 80); });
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
      tip.classList.add('is-on');
    });
    sq.addEventListener('mouseleave', function () { tip.classList.remove('is-on'); });
    setTimeout(function () { if (window.AMFlip) { time.textContent = '00:00'; AMFlip.split(time); shown = ''; } }, 60);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { var sq = d.querySelector('[data-tz-square]'); if (sq) pointer(sq); });
  else { var sq0 = d.querySelector('[data-tz-square]'); if (sq0) pointer(sq0); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (e) { console.error('tzsquare.js', e); }

/* ---- About and Contact: scrolling changes the colours ----
   These pages never scroll, so scrolling or swiping sideways sweeps in new colour pairs from Sanzo Wada's
   "A Dictionary of Colour Combinations": the lighter colour for the page, the stronger one for the
   Contact clock panel or the four About cards, which follow the page a beat behind, left to right.
   - The colour edges move with your scroll, like dragging them; let go and they carry on with the speed
     you gave them, a spring taking each to the far edge, where it lands with a click (higher through a run).
   - On a phone, a short slow drag that wouldn't reach half way slides back; a flick brings more after it.
   - The cards lean a little the way the colours are moving (more the faster they go) and hold it while
     colours are still coming through; the last one landing slams them further, then they spring back once.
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
  var FOLLOW = 40, SPRING = 95, DAMP = 18;     // following the scroll; the spring after you let go (snappy, no wobble)
  var PUSH = { k: 260, z: 1, max: 9 };         // how the cards lean with the colours (critically damped: no bounce)
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function init() {
    var sq = d.querySelector('.screen-contact [data-tz-square]'), cards = d.querySelectorAll('.screen-about .faq-card');
    if (sq) setup(d.querySelector('.screen-contact'), 'contact', [[sq]], ['#fff59e', '#e81900']);
    if (cards.length) setup(d.querySelector('.screen-about'), 'about',
      [].map.call(cards, function (c) { return [].slice.call(c.querySelectorAll('.faq-face')); }), null);   // About: only Wada's pairs
  }
  // (About and Contact are panels of one page: each one only takes the scroll while it's the one showing)
  function setup(page, name, panels, start) {
    function showing() { return (H.dataset.panel || name) === name && !H.classList.contains('am-panels-moving'); }
    var pairs = (start ? [start] : []).concat(PAIRS), N = pairs.length;

    // a layer: the page, or one card / the panel. faces[0] is what you see; a card's back gets the colour
    // only once a sweep is done (repainting a hidden back every frame makes Chrome flash it through)
    function layer(faces, k, lag) { return { faces: faces, box: faces[0].closest('.faq-card') || faces[0], k: k, lag: lag, base: '', sweeps: [], p: 0, pv: 0 }; }
    var P = layer([page], 0, 0);
    var CARDS = panels.map(function (f, i) { return layer(f, 1, 0.06 + i * 0.07); });
    var ALL = [P].concat(CARDS);

    var at = Math.floor(Math.random() * N);   // which pair is showing (a random one each visit)
    var count = 0;                            // how far along from where the visit started
    var acc = 0, lastIn = 0, raf = 0, lastT = 0;
    var streak = 0, lastLand = 0, band = 0, bandV = 0;

    function paint(L) {
      var img = L.sweeps.map(function (s) {
        var w = (Math.max(0, Math.min(1, s.x)) * 100).toFixed(3) + '%';
        return 'linear-gradient(' + (s.dir > 0 ? 'to left' : 'to right') + ', ' + s.c + ' ' + w + ', transparent ' + w + ')';
      }).reverse().join(',') || 'none';
      L.faces[0].style.backgroundImage = img;
      L.faces.forEach(function (f, j) { if (!j || !L.sweeps.length) f.style.backgroundColor = L.base; });
    }
    function setBase(L, c) { L.base = c; if (L === P && showing()) pageColour(c); }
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

    function step(L, now, dt) {
      var held = now - lastIn < 90, keep = [], landed = null;
      L.sweeps.forEach(function (s) {
        if (now < s.t0) { keep.push(s); return; }
        if (held || s.tx - s.x > 0.005) {                      // following your scroll
          var nx = s.x + (s.tx - s.x) * (1 - Math.exp(-dt * FOLLOW));
          s.v = dt ? (nx - s.x) / dt : 0; s.x = nx;
        } else {                                               // let go: momentum, and a spring to its goal
          s.v += (SPRING * s.k * (s.goal - s.x) - DAMP * s.v) * dt;
          s.x += s.v * dt; s.tx = s.x;
        }
        s.peak = Math.max(s.peak, Math.abs(s.v));
        if (!s.goal) { if (s.x > 0.003 || Math.abs(s.v) > 0.3) keep.push(s); return; }   // slid back out: gone
        if (s.x >= 0.998) { setBase(L, s.c); keep = []; land(L, s, now); landed = s; return; }   // covers all under it
        keep.push(s);
      });
      L.sweeps = keep;
      paint(L);
      // the last colour through a card lands: it slams the card further the way it was going (harder the
      // faster it came), and the card then springs back to its place, once
      if (landed && L !== P && !keep.length) L.pv -= landed.dir * (260 + 220 * Math.min(1, landed.peak / 3));
    }

    // the cards: leaning with the colours moving through them, and stretched by the rubber band
    function move(dt, now) {
      if (now - lastIn > 90) { bandV += (-260 * band - 22 * bandV) * dt; band += bandV * dt; } else bandV = 0;
      if (Math.abs(band) < 0.3 && Math.abs(bandV) < 1) band = bandV = 0;
      CARDS.forEach(function (C, i) {
        // the lean builds with the colours' speed and is held until every colour on this card has landed,
        // so the card goes back to its place once, not after each colour
        var drive = 0;
        C.sweeps.forEach(function (s) { if (now >= s.t0) drive -= s.dir * Math.min(3, Math.abs(s.v)); });
        if (!C.sweeps.length) C.lean = 0;
        else if (Math.abs(drive * 4) > Math.abs(C.lean || 0)) C.lean = drive * 4;
        var target = Math.max(-PUSH.max, Math.min(PUSH.max, C.lean || 0));
        for (var n = Math.ceil(dt / 0.008), h = dt / n; n--;) {   // small steps, so it's the same at any frame rate
          C.pv += (PUSH.k * (target - C.p) - 2 * PUSH.z * Math.sqrt(PUSH.k) * C.pv) * h;
          C.p = Math.max(-30, Math.min(30, C.p + C.pv * h));
        }
        if (!target && Math.abs(C.p) < 0.05 && Math.abs(C.pv) < 0.5) C.p = C.pv = 0;
        var x = band * (1 - i * 0.12) + C.p;
        C.box.style.translate = Math.abs(x) > 0.05 ? x.toFixed(2) + 'px 0' : '';
      });
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
      ALL.forEach(function (L) { step(L, now, dt); });
      move(dt, now);
      var busy = band || bandV || ALL.some(function (L) { return L.sweeps.length || L.p || L.pv; });
      if (busy) raf = requestAnimationFrame(frame); else raf = lastT = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    // a new pair for the next visit: js/panels.js calls this while the page is off the screen, just before
    // it comes in, so each time you come to About or Contact it has different colours
    function fresh() {
      var k = at, tries = 0;                                   // (a pair that looks different: not the same page colour)
      if (N > 1) do { k = Math.floor(Math.random() * N); } while ((k === at || pairs[k][0] === pairs[at][0]) && ++tries < 50);
      at = k; count = 0; acc = 0; band = bandV = 0;
      ALL.forEach(function (L) { L.sweeps = []; L.p = L.pv = 0; L.lean = 0; setBase(L, pairs[at][L.k]); paint(L); if (L !== P) L.box.style.translate = ''; });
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
} catch (e) { console.error('pagecolours.js', e); }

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
} catch (e) { console.error('faq.js', e); }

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
      { duration: 90, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'forwards' });
    a.am = inline;
  }
  function release() {
    if (!on) return;
    var el = on, prev = a; on = null; a = null;
    var from = prev.effect.getKeyframes()[1];
    var back = el.animate(prev.am ? [{ opacity: from.opacity }, { opacity: 1 }] : [{ scale: from.scale }, { scale: '1' }],
      { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' });
    prev.cancel();
    back.onfinish = function () { back.cancel(); };
  }
  addEventListener('pointerdown', press, { capture: true, passive: true });
  addEventListener('pointermove', function (e) { if (on && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 8) release(); }, { capture: true, passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (t) { addEventListener(t, release, { capture: true, passive: true }); });
  addEventListener('touchmove', function (e) { var p = e.touches[0]; if (on && p && Math.abs(p.clientX - x0) + Math.abs(p.clientY - y0) > 8) release(); }, { capture: true, passive: true });
})();
} catch (e) { console.error('press.js', e); }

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
} catch (e) { console.error('click.js', e); }
