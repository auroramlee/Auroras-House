(function(){var d=document;[].forEach.call(d.querySelectorAll('.mini-card-img'),function(i){i.loading='eager';i.removeAttribute('loading')});if(!matchMedia('(hover:hover)').matches)return;
var st=d.createElement('style');st.textContent='.mini-cards{position:relative;z-index:0;isolation:isolate;transform-style:flat}.mini-card{will-change:transform;transition:none}.mini-card p{transition:color .2s}.mini-card:hover p{color:var(--_colours---red--100,#e81900)}.cursor-wrapper{z-index:9500!important}';d.head.appendChild(st);
var C=[],mx=innerWidth/2,my=innerHeight/2,on=false,raf=0,M=22;
function init(){C=[].map.call(d.querySelectorAll('.mini-card'),function(e){return{e:e,x:0,y:0}});var g=d.querySelector('.mini-cards');if(!g||!C.length)return;
if('IntersectionObserver'in window)new IntersectionObserver(function(es){on=es[0].isIntersecting;if(on)go()},{rootMargin:'200px 0px'}).observe(g);else on=true;
addEventListener('mousemove',function(e){mx=e.clientX;my=e.clientY;go()},{passive:true});addEventListener('scroll',go,{passive:true});go()}
function go(){if(!raf&&on)raf=requestAnimationFrame(tick)}
function tick(){raf=0;var moving=false;C.forEach(function(c){var r=c.e.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=mx-cx,dy=my-cy,dist=Math.sqrt(dx*dx+dy*dy)+260,ty=Math.max(-M,Math.min(M,dx/dist*M*1.4)),tx=Math.max(-M,Math.min(M,-dy/dist*M*1.4));
c.x+=(tx-c.x)*.12;c.y+=(ty-c.y)*.12;if(Math.abs(tx-c.x)>.05||Math.abs(ty-c.y)>.05)moving=true;c.e.style.transform='perspective(700px) rotateX('+c.x.toFixed(2)+'deg) rotateY('+c.y.toFixed(2)+'deg)'});if(moving)go()}
d.readyState=='loading'?d.addEventListener('DOMContentLoaded',init):init()})();