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