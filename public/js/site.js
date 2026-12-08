/* Aurora's House: site behaviour
   Built from small single-purpose scripts; each runs on its own, so one failing never stops the rest. */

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
(function(){var d=document,st=d.createElement('style');st.textContent='.nav-time-link{display:block;width:100%;color:inherit;text-decoration:none}@media(max-width:767px){.nav-time-link{display:none}}';d.head.appendChild(st);var tm=d.querySelector('.top-bar .nav-time');if(tm&&!tm.closest('a')){var a=d.createElement('a');a.href='/#working-hours';a.className='nav-time-link';a.setAttribute('aria-label','See my working hours');tm.parentNode.insertBefore(a,tm);a.appendChild(tm)}})();
(function(){var d=document,S=window.AMSvg;if(window.AMLogo)window.AMLogo.then(function(t){var im=t&&d.querySelector('.top-bar .logo-3 img');if(!im)return;var s=S.mk(t),w=d.createElement('span');w.className='am-nl '+im.className;w.appendChild(s);im.replaceWith(w);S.set(s,S.E);var y=scrollY,dir=1,acc=0;addEventListener('scroll',function(){var n=scrollY,dv=y-n;y=n;if(!dv)return;var g=n<8?1:dv>0?1:-1;if(g===dir){acc=0;return}acc+=Math.abs(dv);if(n<8||acc>10){dir=g;acc=0;S.tw(s,g>0?S.E:0)}},{passive:true})})})();
} catch (e) { console.error('liveuktime-1.3.0.js', e); }

/* ---- Working-hours chart: "now" lines ---- */
try {
(function(){
var WS=9,WE=18,HOME='Europe/London';
function P(tz,d){var o={};try{new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(d).forEach(function(x){o[x.type]=parseInt(x.value,10);});}catch(e){}o.hour%=24;return o;}
function off(tz,d){var p=P(tz,d);return (Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(d/1000)*1000)/36e5;}
function fmt(h,showM){h=(h%24+24)%24;var H=Math.floor(h),M=Math.round((h-H)*60);return (H%12||12)+(M||showM?':'+(M<10?'0':'')+M:'')+(H<12?'am':'pm');}
function pc(h){return (h/24*100).toFixed(3)+'%';}
function up(){var d=new Date(),L=document.querySelectorAll('.now-line[data-tz]');
for(var i=0;i<L.length;i++){var ln=L[i],tz=ln.getAttribute('data-tz'),p=P(tz,d);if(isNaN(p.hour))continue;
ln.style.left=pc(p.hour+p.minute/60+p.second/3600);
var row=ln.parentElement,s=((WS+off(tz,d)-off(HOME,d))%24+24)%24,e=s+WE-WS,sg=e<=24?[[s,e]]:[[s,24],[0,e-24]],b=row.querySelectorAll('.work-block');
for(var k=b.length;k<sg.length;k++){var c=document.createElement('div');c.className='work-block';row.insertBefore(c,ln);}
b=row.querySelectorAll('.work-block');
for(var j=0;j<b.length;j++){var on=j<sg.length;b[j].style.display=on?'':'none';if(on){b[j].style.left=pc(sg[j][0]);b[j].style.width=pc(sg[j][1]-sg[j][0]);}}
var lb=row.parentElement.querySelector('.hours-key');if(lb)lb.textContent=fmt(s)+' – '+fmt(e);}
var u=P(HOME,d),K=document.querySelectorAll('.hours-key,.key-label-3');
for(var m=0;m<K.length;m++){if(/^\s*Now\b/.test(K[m].textContent))K[m].textContent='Now, '+fmt(u.hour+u.minute/60,1);}}
function go(){up();setInterval(up,30000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
} catch (e) { console.error('liveclockchart-1.4.0.js', e); }

/* ---- Custom cursor ---- */
try {
(function(){var P={passive:true},cur,wrap,pending=0,lx=0,ly=0,tgt=0,man=0,miss=0,seen=0,ok=0,pl=-1,pt=-1,d=document,D=d.documentElement;var css='.cursor{border-radius:50%;transition:background-color .2s,width .25s,height .25s!important}.cursor.cur-red{background-color:#f8fbf8!important}.cursor.cur-hover{width:33px!important;height:33px!important}@media (hover:hover) and (pointer:fine){html.cur-on,html.cur-on *{cursor:none!important}}';function bgOf(el){var m=getComputedStyle(el).backgroundColor.match(/rgba?\(([^)]+)\)/);if(!m)return 0;var p=m[1].split(',').map(parseFloat);return p.length>3&&!p[3]?0:p}function check(){pending=0;if(!seen)return;var els=d.elementsFromPoint(lx,ly),red=false;for(var i=0;i<els.length;i++){if(wrap&&wrap.contains(els[i]))continue;var p=bgOf(els[i]);if(p){red=p[0]>170&&p[1]<90&&p[2]<90;break;}}var r=cur.getBoundingClientRect(),dx=r.left+r.width/2-lx,dy=r.top+r.height/2-ly;var near=dx*dx+dy*dy<6400;if(near&&(r.left!=pl||r.top!=pt)&&pl>=0)ok=1;pl=r.left;pt=r.top;if(man||ok||near){miss=0;D.classList.add('cur-on')}else if(++miss>8){man=1;var s=cur.style;s.position='fixed';s.left=s.top=s.margin='0';mv()}cur.classList.toggle('cur-red',red);cur.classList.toggle('cur-hover',!!(tgt&&tgt.closest('a,button,[role="link"],[data-scroll-to]')));}function mv(){if(man)cur.style.transform='translate('+(lx-cur.offsetWidth/2)+'px,'+(ly-cur.offsetHeight/2)+'px)'}function queue(){if(!pending){pending=1;requestAnimationFrame(check);}}function start(){cur=d.querySelector('.cursor');wrap=d.querySelector('.cursor-wrapper');if(!cur)return;var s=d.createElement('style');s.textContent=css;d.head.appendChild(s);d.addEventListener('mousemove',function(e){lx=e.clientX;ly=e.clientY;seen=1;tgt=e.target;mv();queue();},P);d.addEventListener('mouseover',function(e){tgt=e.target;queue();},P);addEventListener('scroll',function(){if(!seen)return;tgt=d.elementFromPoint(lx,ly);queue();},P);}d.readyState=='loading'?d.addEventListener('DOMContentLoaded',start):start();})();
} catch (e) { console.error('cursoronred-1.9.0.js', e); }

/* ---- Page background follows the section on screen ---- */
try {
(function(){
var H=document.documentElement,B=document.body,meta,secs=[],cur,navC,nav;
function colour(el){while(el&&el!==H){var c=getComputedStyle(el).backgroundColor;if(c&&c!=='transparent'&&!/^rgba\(.*,\s*0\)$/.test(c))return c;el=el.parentElement;}return null;}
function clear(c){var m=c.match(/\d+(\.\d+)?/g);return 'rgba('+m[0]+','+m[1]+','+m[2]+',0)';}
function at(y){for(var i=0;i<secs.length;i++){var r=secs[i].getBoundingClientRect();if(r.top<=y&&r.bottom>y)return secs[i];}return null;}
function load(){secs=[].slice.call(document.querySelectorAll('[data-bg-section]')).filter(function(s){return s.offsetHeight;});nav=document.querySelector('.top-bar');}
function pick(){if(!secs.length)return;var end=H.scrollHeight-innerHeight-2,el=scrollY<=0?secs[0]:scrollY>=end?secs[secs.length-1]:at(innerHeight/2);
var c=el&&colour(el);if(c&&c!==cur){cur=c;H.style.backgroundColor=B.style.backgroundColor=c;meta.content=c;}
if(nav){var t=at(nav.offsetHeight/2)||secs[0],n=colour(t);if(n&&n!==navC){navC=n;nav.style.backgroundImage='linear-gradient(to bottom,'+n+','+clear(n)+')';}}}
function go(){load();
meta=document.querySelector('meta[name="theme-color"]')||document.head.appendChild(Object.assign(document.createElement('meta'),{name:'theme-color'}));
H.style.transition=B.style.transition='background-color .4s ease';pick();
addEventListener('scroll',pick,{passive:true});addEventListener('resize',function(){load();cur=navC=null;pick();});
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-scroll-to]');if(!t)return;e.preventDefault();var v=t.getAttribute('data-scroll-to');
scrollTo({top:v==='top'?0:v==='bottom'?H.scrollHeight:(document.querySelector(v)||{}).offsetTop||0,behavior:'smooth'});});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
} catch (e) { console.error('sectionbackground-1.1.0.js', e); }

/* ---- Corner titles: keep on top, light text on dark sections ---- */
try {
(function(){var d=document,s=d.createElement('style');s.textContent='.top-bar{z-index:1000!important}.title-row{z-index:9000!important;isolation:isolate}:where(.on-dark),:where(.on-dark) *{color:var(--_colours---grey--100,#f8fbf8)!important;transition:color .3s}';d.head.appendChild(s);
var R=[].slice.call(d.querySelectorAll('.title-row'));R.forEach(function(r){d.body.appendChild(r)});
var SK='.top-bar,.title-row,.nav-fade,#am-loader,.cursor-wrapper,.hrs-tip';
function bg(el){var b=el.getBoundingClientRect(),L=d.elementsFromPoint(Math.min(innerWidth-2,Math.max(1,b.left+b.width/2)),Math.min(innerHeight-2,Math.max(1,b.top+b.height/2)));for(var i=0;i<L.length;i++){var e=L[i];if(e.closest(SK))continue;for(;e&&e!==d.documentElement;e=e.parentElement){var m=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);if(m&&!(m.length>3&&+m[3]===0))return m}}return getComputedStyle(d.documentElement).backgroundColor.match(/[\d.]+/g)}
function dark(m){return m&&!red(m)&&(.2126*m[0]+.7152*m[1]+.0722*m[2])<90}
function red(m){return m&&+m[0]>170&&+m[1]<90&&+m[2]<90}
var q=0;function up(){q=0;var E=R.concat([].slice.call(d.querySelectorAll('.top-bar .nav-info>*,.top-bar .nav-links')));E.forEach(function(e){e.classList.toggle('on-dark',dark(bg(e)))})}
function sch(){if(!q)q=requestAnimationFrame(up)}
addEventListener('scroll',sch,{passive:true});addEventListener('resize',sch);addEventListener('load',sch);setTimeout(sch,600);sch();
if(matchMedia('(hover:hover)').matches)R.forEach(function(r){r.addEventListener('mouseenter',function(){var m=bg(r);r.classList.add(red(m)?'lh-white':'lh-red')});r.addEventListener('mouseleave',function(){r.classList.remove('lh-white','lh-red')})});})();
} catch (e) { console.error('titlelayer-1.4.0.js', e); }

/* ---- Card videos fill their frame ---- */
try {
(function(){var s=document.createElement('style');s.textContent='.card-a{transform-style:flat!important}.card-a,.mini-card{-webkit-backface-visibility:hidden;backface-visibility:hidden}.image-41,.mini-card-image{isolation:isolate;-webkit-mask-image:-webkit-radial-gradient(white,black)}.image-41 .w-background-video,.mini-card-image .w-background-video{position:absolute!important;left:0;top:0;right:0;bottom:0;width:100%!important;height:100%!important;min-height:0!important;z-index:1;background:none!important;overflow:hidden;pointer-events:none}.image-41 video,.mini-card-image video{position:absolute!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;margin:0!important;width:100%!important;height:100%!important;object-fit:cover;transform:none!important;background:transparent!important}.image-41 .w-background-video--control,.mini-card-image .w-background-video--control{display:none!important}';document.head.appendChild(s)})();
} catch (e) { console.error('cardbgvideo-1.3.0.js', e); }

/* ---- Card tilt on hover (mouse) ---- */
try {
(function(){if(!matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var M=9;function go(){var c=document.querySelectorAll('.card-a');[].forEach.call(c,function(el){el.parentElement.style.perspective='900px';el.style.transformStyle='preserve-3d';el.style.willChange='transform';el.style.transition='transform .5s cubic-bezier(.99,0,.34,1)';var raf=0,x=0,y=0;function apply(){raf=0;var r=el.getBoundingClientRect(),px=(x-r.left)/r.width-.5,py=(y-r.top)/r.height-.5;el.style.transform='rotateY('+(px*M*2).toFixed(2)+'deg) rotateX('+(-py*M*2).toFixed(2)+'deg) scale(1.015)';}el.addEventListener('mouseenter',function(){el.style.transition='transform .35s cubic-bezier(.99,0,.34,1)';});el.addEventListener('mousemove',function(e){x=e.clientX;y=e.clientY;if(!raf)raf=requestAnimationFrame(apply);});el.addEventListener('mouseleave',function(){if(raf){cancelAnimationFrame(raf);raf=0;}el.style.transition='transform .6s cubic-bezier(.99,0,.34,1)';el.style.transform='rotateY(0) rotateX(0) scale(1)';});});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
} catch (e) { console.error('cardtilt-1.1.0.js', e); }

/* ---- Project list (order used by "next project") ---- */
try {
window.AMProjects=[["Burst","/burst"],["Caterpilla","/caterpilla-com"],["Form","/form"],["Gucci Quest","/gucciquest"],["House of Joy","/hoj"],["Jellyfied","/jellyfied"],["Kiri","/kiri"],["Lintara","/lintara"],["Logofolio","/logofolio"],["Mars","/mars"],["Mothers","/mothers"],["Nokia","/nokia"],["OCA","/oca"],["Regen","/regen"],["RIDC","/ride"],["Sabic","/sabic"],["Shroomlab","/shroomlab"],["Tuffnut","/tuffnut"],["Veillio","/veillio"]];window.AMTop=["/caterpilla-com","/nokia","/veillio"];window.AMRandom=["/nokia","/sabic","/oca","/jellyfied","/regen","/hoj","/veillio","/ride","/caterpilla-com"];
(function(){var s=document.createElement('style');s.textContent='.pn-dot{position:relative;padding-left:12px}.pn-dot:before{content:"";position:absolute;left:0;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:#e81900}.pn-next:before{background:#778a79}[data-next-project] svg{stroke-width:1.36px}.pn-num{margin-right:.35em;opacity:.5}.next-project-name:before{content:"Next ";opacity:.33}.project-list-wide a,.project-list-cards a{white-space:nowrap}@media(max-width:767px){[data-hide-mobile]{display:none!important}.project-list-cards,.project-list-wide{grid-template-columns:1fr 1fr!important;padding-left:0!important}}';document.head.appendChild(s);})();document.addEventListener('DOMContentLoaded',function(){var h=location.pathname.replace(/\/+$/,''),R=window.AMRandom.filter(function(p){return p!==h});[].forEach.call(document.querySelectorAll('.random-card,.random-project-link'),function(el){el.setAttribute('role','link');el.style.cursor='pointer';el.addEventListener('click',function(e){if(e.target.closest('a[href]')&&e.target.closest('a[href]')!==el)return;e.preventDefault();var a=document.createElement('a');a.href=R[Math.floor(Math.random()*R.length)];a.style.display='none';document.body.appendChild(a);a.click()})})});
} catch (e) { console.error('projectdata-2.4.0.js', e); }

/* ---- Next project + other projects links ---- */
try {
(function(){function Q(s){return document.querySelectorAll(s)}var P=window.AMProjects||[],T=window.AMTop||[];function clean(p){return p.replace(/\/+$/,'')||'/';}var here=clean(location.pathname),idx=-1,map={};P.forEach(function(p,i){map[p[1]]=1;if(p[1]===here)idx=i;});var nx=idx>=0?P[(idx+1)%P.length]:null;function go(){var g=new Map(),L=[];[].forEach.call(Q('a[href]'),function(a){if(a.closest('.card-link,[data-next-project],.top-bar,.fc'))return;var u;try{u=new URL(a.href,location.href)}catch(e){return}if(u.origin!==location.origin||!map[clean(u.pathname)])return;var k=a.parentElement;if(!g.has(k))g.set(k,[]);g.get(k).push(a);});g.forEach(function(arr,par){if(arr.length<6)return;var f=document.createDocumentFragment();P.forEach(function(p,i){var a=arr[0].cloneNode(false);a.classList.remove('w--current');a.href=p[1];a.textContent=p[0];var ti=T.indexOf(p[1]);if(ti>=0){var sp=document.createElement('span');sp.className='pn-num';sp.textContent='('+(ti+1)+')';a.insertBefore(sp,a.firstChild)}if(i===idx)a.classList.add('pn-dot');else if(nx&&p===nx)a.classList.add('pn-dot','pn-next');f.appendChild(a);});par.insertBefore(f,arr[0]);arr.forEach(function(a){a.remove()});L.push(par);});function cm(){L.forEach(function(e){var c=getComputedStyle(e);if(c.display!=='grid')return;var k=c.gridTemplateColumns.split(' ').length;e.style.gridAutoFlow='column';e.style.gridTemplateRows='auto repeat('+Math.ceil(e.querySelectorAll(':scope>a').length/k)+',auto)'})}cm();addEventListener('resize',cm);[].forEach.call(Q('[data-next-project]'),function(n){var t=n.querySelector('.body-style'),d=t&&t.firstElementChild,ar=t&&t.lastElementChild;if(!d||d===ar)return;if(nx){n.href=nx[1];d.textContent=nx[0]}});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
} catch (e) { console.error('projectnav-1.5.0.js', e); }

/* ---- Top bar layering (no fill behind it) ---- */
try {
(function(){function go(){var nav=document.querySelector('.top-bar'),s=document.createElement('style');
s.textContent='body .cursor-wrapper,body .cursor{z-index:9700!important}body .top-bar{z-index:8900!important;background:none!important}.nav-fade{position:fixed;inset:0 0 auto;z-index:8850;pointer-events:none;mask-image:linear-gradient(#000 20%,#000e 38%,#000b 52%,#0008 64%,#0005 75%,#0002 86%,#0000);transition:background-color .8s}@media(hover:none){.cursor-wrapper{display:none!important}}';
document.head.appendChild(s);
[].forEach.call(document.querySelectorAll('a,button,[role="link"],[role="button"],[data-scroll-to]'),function(el){if(el.closest('.top-bar,.title-row'))return;var c=getComputedStyle(el);if(c.position==='static')el.style.position='relative';if(c.zIndex==='auto')el.style.zIndex='600';});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
document.addEventListener('mouseover',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.dataset.pf)return;a.dataset.pf=1;var u=new URL(a.href,location.href);if(u.origin!=location.origin||u.pathname==location.pathname)return;var k=document.createElement('link');k.rel='prefetch';k.href=u.pathname;document.head.appendChild(k)},{passive:true});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var u=new URL(a.href,location.href);if(u.origin==location.origin&&u.pathname!=location.pathname){var m=document.querySelector('meta[name=theme-color]');if(m)m.content='#e81900'}});
} catch (e) { console.error('linklayer-1.6.0.js', e); }

/* ---- Card tilt from phone motion ---- */
try {
(function(){var D=window.DeviceOrientationEvent;if(!D||matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var M=6.75,cards=[],b0=null,g0=null,tx=0,ty=0,cx=0,cy=0,raf=0;
function cl(v){return v>1?1:v<-1?-1:v;}
function tick(){cx+=(tx-cx)*.12;cy+=(ty-cy)*.12;var t='rotateY('+cx.toFixed(2)+'deg) rotateX('+(-cy).toFixed(2)+'deg)';cards.forEach(function(el){el.style.transform=t;});raf=(Math.abs(tx-cx)>.02||Math.abs(ty-cy)>.02)?requestAnimationFrame(tick):0;}
function on(e){if(e.beta==null)return;if(b0===null){b0=e.beta;g0=e.gamma;}var dg=e.gamma-g0,db=e.beta-b0;b0+=db*.02;g0+=dg*.02;tx=cl(dg/25)*M;ty=cl(db/25)*M;if(!raf)raf=requestAnimationFrame(tick);}
function start(){addEventListener('deviceorientation',on);}
function go(){cards=[].slice.call(document.querySelectorAll('.card-a'));if(!cards.length)return;cards.forEach(function(el){el.parentElement.style.perspective='900px';el.style.willChange='transform';});
if(typeof D.requestPermission==='function'){var asked=false,ask=function(){if(asked)return;asked=true;removeEventListener('click',ask);removeEventListener('touchend',ask);D.requestPermission().then(function(s){if(s==='granted')start();}).catch(function(){});};addEventListener('click',ask);addEventListener('touchend',ask);}else start();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
} catch (e) { console.error('cardtiltmotion-1.3.0.js', e); }

/* ---- Smooth scrolling to #sections ---- */
try {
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
} catch (e) { console.error('smoothscroll-1.2.0.js', e); }

/* ---- Link hover colour ---- */
try {
(function(){if(!matchMedia('(hover:hover)').matches)return;
var S='a,[role="link"],[data-scroll-to]',cur=null;
var st=document.createElement('style');st.textContent='a,[role="link"],[data-scroll-to]{transition:color .2s ease}.lh-red,.lh-red *{color:var(--_colours---red--100,#e81900)!important}.lh-white,.lh-white *{color:var(--_colours---grey--100,#f8fbf8)!important}.card-link .title-style,.random-card .title-style{transition:color .2s ease}.card-link:hover .title-style,.random-card:hover .title-style{color:var(--_colours---red--100,#e81900)!important}';document.head.appendChild(st);
function bg(a){var r=a.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,els=document.elementsFromPoint(x,y);for(var i=0;i<els.length;i++){var e=els[i];if(a.contains(e)||e.closest('.cursor-wrapper'))continue;var m=getComputedStyle(e).backgroundColor.match(/[\d.]+/g);if(m&&!(m.length>3&&+m[3]===0))return m}return getComputedStyle(document.documentElement).backgroundColor.match(/[\d.]+/g)}
function red(m){return m&&+m[0]>170&&+m[1]<90&&+m[2]<90}
function clear(){if(cur){cur.classList.remove('lh-red','lh-white');cur=null}}
document.addEventListener('mouseover',function(e){var a=e.target.closest&&e.target.closest(S);if(a===cur)return;clear();if(!a||a.closest('.card-link')||a.querySelector('img'))return;cur=a;a.classList.add(red(bg(a))?'lh-white':'lh-red')},{passive:true});
document.addEventListener('mouseleave',clear);addEventListener('scroll',function(){if(!cur)return;if(!cur.matches(':hover'))return clear();var w=red(bg(cur));cur.classList.toggle('lh-white',w);cur.classList.toggle('lh-red',!w)},{passive:true});})();
} catch (e) { console.error('linkhover-1.3.0.js', e); }

/* ---- Project gallery videos play only when on screen ---- */
try {
(function(){var d=document,io='IntersectionObserver'in window?new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;if(e.isIntersecting){var p=v.play();p&&p.catch&&p.catch(function(){})}else v.pause()})},{rootMargin:'200px'}):null;var st=d.createElement('style');st.textContent='.video-slot .w-background-video{position:absolute!important;inset:0;width:100%;height:100%!important}@media(min-width:768px){.gallery-cell[data-span=w]{grid-column:1/7!important}.gallery-cell[data-span=c]{grid-column:2/6!important}.gallery-cell[data-span=p]{grid-column:3/5!important}}@media(max-width:767px){.gallery-cell[data-span]{grid-column:1/7!important}}';d.head.appendChild(st);function snap(r,L){function A(x){return Math.abs(Math.log(r/x[0]))}var b=L[0];L.forEach(function(x){if(A(x)<A(b))b=x});return b}function fit(c,v){var r=v.videoWidth/v.videoHeight;if(!r)return;var row=c.parentElement,n=row?[].filter.call(row.children,function(e){return e.classList.contains('gallery-cell')&&getComputedStyle(e).display!='none'}).length:2;if(n!=1)return;var b=snap(r,[[16/9,'16 / 9','w'],[1.5,'3 / 2','w'],[4/3,'4 / 3','w'],[2,'2 / 1','w'],[1,'1 / 1','c'],[.8,'4 / 5','p']]);c.style.aspectRatio=b[1];c.setAttribute('data-span',b[2])}function init(){d.querySelectorAll('[data-video]').forEach(function(c){var u=(c.getAttribute('data-video')||'').trim();if(!u||c.querySelector('video'))return;var img=c.querySelector('img'),v=d.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='metadata';v.src=u;if(img){v.className=img.className.replace(/\bam-\w+/g,'');var s=img.currentSrc||img.src;if(s)v.poster=s}v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover';c.insertBefore(v,c.firstChild);if(img)img.style.visibility='hidden';v.addEventListener('loadedmetadata',function(){fit(c,v)});io?io.observe(v):(v.autoplay=true,v.play())})}d.readyState=='loading'?d.addEventListener('DOMContentLoaded',init):init();})();
} catch (e) { console.error('galleryvideo-1.4.0.js', e); }

/* ---- Red curtain loader (first arrival / browsers without morphs) ---- */
try {
(function(){var d=document,D=d.documentElement,T=d.createElement('div'),B=d.createElement('div'),raf=0,go=0,V=0,Z=T.style,Y=B.style;T.className='am-h t';B.className='am-h b';d.body.appendChild(T);d.body.appendChild(B);function R(){return[].slice.call(d.querySelectorAll('.title-row'))}function ez(t){return window.AM?AM.ease(t):(t<.5?4*t*t*t:(t=1-t,1-4*t*t*t))}function ty(x){return'translateY('+x+'px)'}function H(v){V=v;Z.display=Y.display='';var x=v*(T.offsetHeight+4);Z.transform=ty(-x);Y.transform=ty(x);if(v>=1)Z.display=Y.display='none';return x}function P(x,k){var h=T.offsetHeight;R().forEach(function(e){var s=e.style;if(x<0){s.transform=s.clipPath='';return}s.transform=(e.classList.contains('bottom')?'rotate(180deg) ':'')+ty(Math.max(0,h-e.offsetHeight-x)+k);s.clipPath='inset(0 0 '+k+'px 0)'})}function run(ms,f,cb){cancelAnimationFrame(raf);var t0=performance.now();(function s(n){var p=Math.min(1,(n-t0)/ms);f(ez(p));if(p<1)raf=requestAnimationFrame(s);else if(cb)cb()})(t0)}var rh=60;function init(){Z.zIndex=Y.zIndex='';H(0);P(0,rh)}function skip(){H(1);P(-1);go=1;D.classList.remove('am-hold','am-ld')}if(D.classList.contains('am-vt'))skip();else if(d.prerendering){init();go=1;d.addEventListener('prerenderingchange',function(){var f;try{f=sessionStorage.getItem('am-vt')}catch(e){}if(f&&window.AM&&AM.vt){D.classList.add('am-vt');skip()}else{go=0;open()}},{once:true})}else init();D.classList.remove('am-ld');function gate(cb){cb()}
function open(){if(go)return;go=1;setTimeout(function(){run(550,function(p){P(0,rh*(1-p))},function(){setTimeout(function(){gate(function(){run(1400,function(p){P(H(p),0)},function(){P(-1);D.classList.remove('am-hold');dispatchEvent(new Event('resize'))})})},150)})},100)}d.fonts&&d.fonts.ready.then(open);setTimeout(open,1500);d.addEventListener('click',function(e){if(window.AM&&AM.vt)return;var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button||(a.target&&a.target!='_self'))return;var u=new URL(a.href,location.href);if(u.origin!=location.origin||(u.pathname==location.pathname&&u.search==location.search))return;e.preventDefault();Z.zIndex=Y.zIndex=9550;D.classList.add('am-hold');var v=V;run(800*v||1,function(p){H(v*(1-p))},function(){location.href=u.href})});addEventListener('pageshow',function(e){if(e.persisted){if((window.AM&&AM.vt)||D.classList.contains('am-back')){H(1);P(-1);D.classList.remove('am-hold','am-ld');return}init();go=0;open()}});})();
} catch (e) { console.error('pageloader-2.5.0.js', e); }

/* ---- Working-hours chart styling ---- */
try {
(function(){var d=document,st=d.createElement('style');
st.textContent='.uk-3{transition:opacity .35s;will-change:opacity;isolation:isolate}.hour-ticks-3{overflow:hidden}.chart-2.hot .uk-3{opacity:.3}.chart-2.hot .uk-3.hot{opacity:1}.work-block{opacity:.5;filter:saturate(.5);transition:opacity .35s,filter .35s}.uk-3.hot .work-block{opacity:1;filter:saturate(1.35) brightness(1.1)}.uk-3.hot .hour-ticks-3{background-color:rgba(248,251,248,.14)!important}.hrs-c{position:relative;display:inline-block;overflow:hidden;height:1.2em;line-height:1.2em;vertical-align:top}.hrs-c i{display:block;font-style:normal;transition:transform .09s ease-out,opacity .09s ease-out}.hrs-c i.n{position:absolute;left:0;top:0;transform:translateY(35%);opacity:0}.hrs-c.up i.o{transform:translateY(-35%);opacity:0}.hrs-c.up i.n{transform:none;opacity:1}';d.head.appendChild(st);
function P(z,t){var o={};new Intl.DateTimeFormat('en-GB',{timeZone:z,hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(t).forEach(function(x){o[x.type]=+x.value});return (o.hour%24)+o.minute/60}
function f(h){h=(h%24+24)%24;var a=Math.floor(h),m=Math.floor((h-a)*60+1e-6);return (a%12||12)+':'+(m<10?'0':'')+m+(a<12?'am':'pm')}
function roll(el,s){var c=el.children;while(c.length<s.length){var x=d.createElement('span');x.className='hrs-c';x.innerHTML='<i class="o"></i>';el.appendChild(x)}while(c.length>s.length)el.removeChild(el.lastChild);
for(var i=0;i<s.length;i++){var k=c[i],o=k.querySelector('i.o'),ch=s[i]===' '?' ':s[i];if(o.textContent===ch)continue;if(!o.textContent){o.textContent=ch;continue}
var n=d.createElement('i');n.className='n';n.textContent=ch;[].forEach.call(k.querySelectorAll('i.n'),function(q){q.remove()});k.classList.remove('up');k.appendChild(n);void k.offsetWidth;k.classList.add('up');
(function(k,o,n){setTimeout(function(){if(!n.parentNode)return;o.remove();n.className='o';k.classList.remove('up')},100)})(k,o,n)}}
window.AMH={P:P,f:f,roll:roll}})();
} catch (e) { console.error('hoursstyle-1.3.0.js', e); }

/* ---- Working-hours chart hover ---- */
try {
(function(){var d=document,H='Europe/London',A=window.AMH,P=A.P,f=A.f,roll=A.roll;var tip=d.createElement('div');tip.className='hrs-tip';var st=d.createElement('style');st.textContent='.hrs-tip{position:fixed;z-index:9500;pointer-events:none;display:flex;gap:12px;white-space:nowrap;color:#f8fbf8;font:600 11px/1 "PP Mori",sans-serif;letter-spacing:.06em;text-transform:uppercase;opacity:0;transition:opacity .2s}.hrs-tip.on{opacity:1}.hrs-g,.hrs-r{display:inline-flex}';d.head.appendChild(st);tip.innerHTML='<span class="hrs-g">[<span class="hrs-r"></span>]</span><span class="hrs-g">[<span class="hrs-r"></span>]</span>';d.body.appendChild(tip);var R=tip.querySelectorAll('.hrs-r');
function go(){var C=d.querySelector('.chart-2');if(!C||!matchMedia('(hover:hover)').matches)return;
[].forEach.call(C.querySelectorAll('.uk-3'),function(r){var ln=r.querySelector('.now-line'),z=ln&&ln.getAttribute('data-tz'),tr=r.querySelector('.hour-ticks-3'),nm=((r.querySelector('.hours-city')||{}).textContent||'').trim();if(nm=='UK')nm='the UK';if(!z)return;
r.addEventListener('mousemove',function(e){var n=new Date(),now=P(z,n),me=P(H,n),dz=now-me,b=tr.getBoundingClientRect(),on=e.clientX>=b.left&&e.clientX<=b.right,h=on?Math.round((e.clientX-b.left)/b.width*288)/12:now,m=h-dz;
roll(R[0],f(h)+' in '+nm);roll(R[1],f(m)+' for me');tip.style.left=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-12)+'px';tip.style.top=(e.clientY-26)+'px'});
r.addEventListener('mouseenter',function(){C.classList.add('hot');r.classList.add('hot');tip.classList.add('on')});
r.addEventListener('mouseleave',function(){C.classList.remove('hot');r.classList.remove('hot');tip.classList.remove('on')})})}
d.readyState=='loading'?d.addEventListener('DOMContentLoaded',go):go()})();
} catch (e) { console.error('hoursinteract-1.1.0.js', e); }

/* ---- Shorten corner titles if they would collide with the top bar ---- */
try {
(function(){function leaf(re){var r=null;[].some.call(document.querySelectorAll('body *'),function(e){if(!e.children.length&&!e.closest('.title-row')&&re.test(e.textContent)){r=e;return true}});return r}
var nav=[];function fit(){if(!nav.length)nav=[leaf(/aurora\s+moruzzi/i),leaf(/\b(GMT|BST)\b/)].filter(Boolean);var ps=[];[].forEach.call(document.querySelectorAll('.title-row p'),function(p){if(!p.dataset.full)p.dataset.full=p.textContent.trim();if(p.textContent!==p.dataset.full)p.textContent=p.dataset.full;ps.push(p)});if(!ps.length||!nav.length)return;var hit=ps.some(function(p){var a=p.getBoundingClientRect();return nav.some(function(n){var b=n.getBoundingClientRect();return a.left<b.right+24&&a.right>b.left-24&&a.top<b.bottom+4&&a.bottom>b.top-4})});if(hit)ps.forEach(function(p){p.textContent=({'House of Joy':'HoJ'})[p.dataset.full]||p.dataset.full.slice(0,3)})}
var t;function q(){clearTimeout(t);t=setTimeout(fit,60)}
function go(){fit();setTimeout(fit,400);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('resize',q)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
} catch (e) { console.error('titlefit-1.1.0.js', e); }

/* ---- Line the top bar text up with the corner titles ---- */
try {
(function(){var d=document;function bl(e){var x=[].filter.call(e.childNodes,function(c){return c.nodeType==3&&c.textContent.trim()})[0];if(!x)return e.getBoundingClientRect().bottom;var w=d.createElement('span'),i=d.createElement('i');i.style.cssText='display:inline-block;width:0;height:0';e.replaceChild(w,x);w.appendChild(x);w.appendChild(i);var y=i.getBoundingClientRect().bottom;e.replaceChild(x,w);return y}
function lf(r){return[].filter.call(r.querySelectorAll('*'),function(e){return!e.children.length&&e.textContent.trim()})[0]}
function al(){var b=d.querySelector('.top-bar'),n=b&&b.querySelector('.nav-info'),t=d.querySelector('.title-row:not(.bottom) p');if(!n||!t)return;var w=innerWidth>767,bt=b.getBoundingClientRect().top,T=bl(t)-t.closest('.title-row').getBoundingClientRect().top;n.style.transform='';n.style.marginTop='';
(w?[].slice.call(n.children):[n]).forEach(function(e){e.style.transform='';var l=lf(e);if(l)e.style.transform='translateY('+(T-(bl(l)-bt)).toFixed(2)+'px)'});
var g=b.querySelector('.nav-links'),lg=g&&g.querySelector('.logo-3');if(!lg)return;g.style.transform='';if(!w)return;var s=lg.querySelector('svg'),y=lg.getBoundingClientRect().bottom;try{var q=s.getBBox(),m=s.getScreenCTM();if(q.height)y=m.b*q.x+m.d*(q.y+q.height)+m.f}catch(e){}g.style.transform='translateY('+(T-(y-bt)).toFixed(2)+'px)'}
function rp(){if(d.hidden)return;[].forEach.call(d.querySelectorAll('.am-nl svg,#am-loader svg'),function(s){try{s.pauseAnimations();if(s._t!=null)s.setCurrentTime(s._t)}catch(e){}})}function rq(){rp();setTimeout(rp,120);setTimeout(rp,600)}d.addEventListener('visibilitychange',rq);addEventListener('focus',rq);addEventListener('pageshow',rq);
var k;function sc(){clearTimeout(k);k=setTimeout(al,60)}addEventListener('resize',sc);addEventListener('load',function(){al();setTimeout(al,1200);setTimeout(al,3000)});if(d.fonts&&d.fonts.ready)d.fonts.ready.then(al);d.readyState=='loading'?d.addEventListener('DOMContentLoaded',al):al()})();
} catch (e) { console.error('navalign-1.2.0.js', e); }

/* ---- Grey placeholder while images load ---- */
try {
(function(){var d=document,st=d.createElement('style');st.textContent='@keyframes amPulse{0%,100%{opacity:1}50%{opacity:.45}}.am-sk{isolation:isolate}.am-sk:before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:var(--_colours---grey--300,#e5ebe5);animation:amPulse 1.4s ease-in-out infinite}.am-wait{opacity:0!important}.am-in{transition:opacity .6s ease}';d.head.appendChild(st);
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
  var here = location.pathname.replace(/\/$/, '') || '/';
  var hover = matchMedia('(hover: hover)').matches;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var at = -1;
  PAGES.forEach(function (p, i) { if (p[1] === here) at = i; });
  // the pages listed under the title, in order, carrying on round from the current page
  var LIST = at < 0 ? PAGES.slice() : PAGES.slice(at + 1).concat(PAGES.slice(0, at));

  function build(row) {
    if (row.querySelector('.am-menu')) return;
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
    function open() { clearTimeout(t); clearTimeout(shut); place(); row.classList.remove('is-closing'); row.classList.add('is-open'); }
    function close() {
      if (switching) return; clearTimeout(t);
      t = setTimeout(function () {
        row.classList.add('is-closing'); row.classList.remove('is-open');
        clearTimeout(shut); shut = setTimeout(function () { row.classList.remove('is-closing'); }, 500 + LIST.length * 50 + 50);
      }, 120);
    }
    if (hover) {
      row.addEventListener('mouseenter', open);
      row.addEventListener('mouseleave', close);
    }
    row.addEventListener('focusin', open);
    row.addEventListener('focusout', function (e) { if (!row.contains(e.relatedTarget)) close(); });

    // Picking a page: turn the list until it's on top, then go
    function go(link) {
      if (switching) return;
      switching = true;
      try { sessionStorage.setItem('am-menu', '1'); sessionStorage.setItem('am-swipe', '1'); } catch (_) {}
      row.classList.add('is-open', 'is-switching');
      link.classList.add('is-chosen');
      var stack = [title].concat([].slice.call(menu.children));
      var n = stack.length, s = stack.indexOf(link);
      var ease = window.AM ? AM.css : 'ease', D = reduce ? 1 : 650;
      stack.forEach(function (el, j) {
        var k;
        if (j >= s) {
          k = [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(' + (-s * pitch) + 'px)', opacity: 1 }];
        } else { // rises out of the top, comes back in at the bottom
          var down = (n - s) * pitch;
          k = [
            { transform: 'translateY(0)', opacity: 1, offset: 0 },
            { transform: 'translateY(' + (-(j + 1) * pitch) + 'px)', opacity: 0, offset: 0.45 },
            { transform: 'translateY(' + (down + pitch) + 'px)', opacity: 0, offset: 0.55 },
            { transform: 'translateY(' + down + 'px)', opacity: 1, offset: 1 }
          ];
        }
        el.animate(k, { duration: D, easing: ease, fill: 'forwards' });
      });
      setTimeout(function () {
        // the rest of the list flips away letter by letter, leaving the new title in place
        link.classList.add('is-settled');
        var longest = 0;
        stack.forEach(function (el) {
          if (el === link) return;
          if (window.AMFlip) AMFlip.split(el);
          var cs = el.querySelectorAll('.am-ch');
          if (!cs.length || reduce) { el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduce ? 1 : 220, easing: ease, fill: 'forwards' }); return; }
          [].forEach.call(cs, function (c, i) {
            c.getAnimations().forEach(function (a) { a.cancel(); });
            c.animate([{ transform: 'rotateX(0deg)', opacity: 1 }, { transform: 'rotateX(90deg)', opacity: 0 }],
              { duration: 280, delay: i * 18, easing: 'cubic-bezier(.66,0,1,1)', fill: 'forwards' });
            longest = Math.max(longest, 280 + i * 18);
          });
        });
        setTimeout(function () { location.href = link.href; }, reduce ? 0 : Math.max(220, longest));
      }, D);
    }
    addEventListener('pageshow', function (e) { if (e.persisted) switching = false; });
    menu.addEventListener('click', function (e) {
      var link = e.target.closest('.am-menu-link');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      go(link);
    }, true);
    row.addEventListener('click', function (e) {
      if (e.target.closest('.am-menu-link')) return;
      e.preventDefault();
      e.stopPropagation();
      if (!switching) { if (row.classList.contains('is-open')) { clearTimeout(t); row.classList.add('is-closing'); row.classList.remove('is-open'); clearTimeout(shut); shut = setTimeout(function () { row.classList.remove('is-closing'); }, 700); } else open(); }
    }, true);
    row.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !switching) { row.classList.remove('is-open'); row.blur(); }
      if ((e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); row.classList.toggle('is-open'); }
    });
  }

  function init() {
    [].forEach.call(document.querySelectorAll('.title-row'), build);
    document.addEventListener('click', function (e) {
      [].forEach.call(document.querySelectorAll('.title-row.is-open:not(.is-switching)'), function (r) { if (!r.contains(e.target)) r.classList.remove('is-open'); });
    });
    addEventListener('pageshow', function (e) {
      if (!e.persisted) return; // back button: put the menus back as they were
      [].forEach.call(document.querySelectorAll('.title-row'), function (r) {
        r.classList.remove('is-open', 'is-switching');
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
  function split(el) {
    if (!el || el.querySelector('.am-ch') || el.children.length) return el;
    var txt = el.textContent, c = 0;
    if (!el.getAttribute('aria-label') && el.tagName !== 'BUTTON') el.setAttribute('aria-label', txt.trim());
    el.textContent = '';
    txt.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { el.appendChild(d.createTextNode(' ')); return; }
      var w = d.createElement('span'); w.className = 'am-w'; w.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < part.length; i++) {
        var s = d.createElement('span'); s.className = 'am-ch'; s.textContent = part[i]; s.style.setProperty('--c', c++);
        w.appendChild(s);
      }
      el.appendChild(w);
    });
    el.style.setProperty('--n', c);
    el.classList.add('am-split');
    return el;
  }
  function chars(el) { return [].slice.call(el.querySelectorAll('.am-ch')); }
  // flip every letter over once (a full turn), starting from the left
  function spin(el) {
    if (reduce) return;
    chars(el).forEach(function (s, i) {
      s.getAnimations().forEach(function (a) { a.cancel(); });
      s.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-360deg)' }],
        { duration: 520, delay: i * 22, easing: window.AM ? AM.css : 'ease' });
    });
  }
  // flip the text over to new words: only the letters that change turn
  function to(el, text) {
    var cs = chars(el);
    if (cs.length !== text.replace(/\s+/g, '').length || reduce) {
      el.classList.remove('am-split'); el.textContent = text; split(el); return;
    }
    var k = 0;
    text.split('').forEach(function (ch) {
      if (/\s/.test(ch)) return;
      var s = cs[k++];
      if (s.textContent === ch) return;
      var a = s.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(90deg)' }], { duration: 160, delay: (k - 1) * 30, easing: 'cubic-bezier(.66,0,1,1)', fill: 'forwards' });
      a.onfinish = function () {
        s.textContent = ch; a.cancel();
        s.animate([{ transform: 'rotateX(-90deg)' }, { transform: 'rotateX(0deg)' }], { duration: 260, easing: 'cubic-bezier(0,0,.34,1)' });
      };
    });
    el.setAttribute('aria-label', text.trim());
  }
  window.AMFlip = { split: split, spin: spin, to: to };

  var HOVER = '.am-menu-link, .screen-links .link-text, .contact-email, .contact-social, .fc-toggle button';
  function init() {
    [].forEach.call(d.querySelectorAll(HOVER), split);
    // the clock: split so its digits can flip as the minutes change
    [].forEach.call(d.querySelectorAll('.top-bar *'), function (el) { if (!el.children.length && /^\s*UK\s*—/.test(el.textContent)) split(el); });
    // hover: the letters flip over once
    d.addEventListener('mouseover', function (e) {
      var el = e.target.closest && e.target.closest(HOVER);
      if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
      if (el.classList.contains('am-menu-link') && (!el.closest('.is-open') || el.closest('.is-switching'))) return;
      spin(el.querySelector('.am-split') || el);
    });
    // switching Case studies / Archive: both labels flip as the pill moves
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.fc-toggle button');
      if (b && b.getAttribute('aria-selected') !== 'true') [].forEach.call(b.parentNode.querySelectorAll('button'), spin);
    }, true);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (e) { console.error('flip.js', e); }

/* ---- Contact: the square clock ----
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
    var now = new Date(), S = sq.clientWidth, h = S / 2, inset = Math.max(10, S * 0.035), gap = Math.max(6, S * 0.02);
    var labels = [].slice.call(sq.querySelectorAll('.tz-label')), placed = [];
    labels.forEach(function (el) {
      var p = parts(el.getAttribute('data-tz'), now), mins = p.h * 60 + p.m;
      var time = el.querySelector('.tz-time'), city = el.querySelector('.tz-city');
      var txt = pad(p.h) + ':' + pad(p.m);
      if (time.textContent !== txt && time.getAttribute('aria-label') !== txt) { if (window.AMFlip && time.querySelector('.am-ch')) AMFlip.to(time, txt); else time.textContent = txt; }
      if (el.hasAttribute('data-home') && city.textContent !== p.zone) city.textContent = p.zone;
      // where the time points: angle from the top, clockwise; then out to the edge of the square
      var a = mins / 1440 * Math.PI * 2, dx = Math.sin(a), dy = -Math.cos(a), k = h / Math.max(Math.abs(dx), Math.abs(dy));
      var x = h + dx * k, y = h + dy * k, edge;
      if (Math.abs(dy) >= Math.abs(dx)) edge = dy < 0 ? 'top' : 'bottom'; else edge = dx > 0 ? 'right' : 'left';
      var w = el.offsetWidth, ht = el.offsetHeight;
      // keep the label on its edge, clear of the corners
      var along = (edge === 'top' || edge === 'bottom') ? x : y, lo = inset + w / 2, hi = S - inset - w / 2;
      along = Math.min(hi, Math.max(lo, along));
      // step inwards if it would overlap a label already on this edge
      var depth = inset;
      placed.forEach(function (q) { if (q.edge === edge && Math.abs(q.along - along) < (q.w + w) / 2 + 4 && q.depth + q.ht + gap > depth) depth = Math.max(depth, q.depth + q.ht + gap); });
      placed.push({ edge: edge, along: along, w: w, ht: ht, depth: depth });
      // position the label's top-left corner, then turn it so its top faces the edge
      var L, T, R;
      if (edge === 'top') { L = along - w / 2; T = depth; R = 0; }
      else if (edge === 'right') { L = S - depth; T = along - w / 2; R = 90; }
      else if (edge === 'bottom') { L = along + w / 2; T = S - depth; R = 180; }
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
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { place(sq); });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
} catch (e) { console.error('tzsquare.js', e); }
