(function(){var H=document.documentElement,raf=0,cs=document.createElement('style');cs.textContent='[id]{scroll-margin-top:48px}';document.head.appendChild(cs);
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