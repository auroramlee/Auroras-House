(function(){var D=window.DeviceOrientationEvent;if(!D||matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var M=6.75,cards=[],b0=null,g0=null,tx=0,ty=0,cx=0,cy=0,raf=0;
function cl(v){return v>1?1:v<-1?-1:v;}
function tick(){cx+=(tx-cx)*.12;cy+=(ty-cy)*.12;var t='rotateY('+cx.toFixed(2)+'deg) rotateX('+(-cy).toFixed(2)+'deg)';cards.forEach(function(el){el.style.transform=t;});raf=(Math.abs(tx-cx)>.02||Math.abs(ty-cy)>.02)?requestAnimationFrame(tick):0;}
function on(e){if(e.beta==null)return;if(b0===null){b0=e.beta;g0=e.gamma;}var dg=e.gamma-g0,db=e.beta-b0;b0+=db*.02;g0+=dg*.02;tx=cl(dg/25)*M;ty=cl(db/25)*M;if(!raf)raf=requestAnimationFrame(tick);}
function start(){addEventListener('deviceorientation',on);}
function go(){cards=[].slice.call(document.querySelectorAll('.card-a'));if(!cards.length)return;cards.forEach(function(el){el.parentElement.style.perspective='900px';el.style.willChange='transform';});
if(typeof D.requestPermission==='function'){var asked=false,ask=function(){if(asked)return;asked=true;removeEventListener('click',ask);removeEventListener('touchend',ask);D.requestPermission().then(function(s){if(s==='granted')start();}).catch(function(){});};addEventListener('click',ask);addEventListener('touchend',ask);}else start();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();