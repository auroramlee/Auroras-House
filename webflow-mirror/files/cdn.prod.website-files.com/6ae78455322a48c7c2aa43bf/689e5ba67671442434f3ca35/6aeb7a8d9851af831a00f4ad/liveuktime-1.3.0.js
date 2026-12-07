(function(){
function now(){var d=new Date();
var t=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hour12:false}).format(d);
var z='GMT';try{var p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',timeZoneName:'short'}).formatToParts(d);for(var i=0;i<p.length;i++){if(p[i].type==='timeZoneName'){z=p[i].value;}}}catch(e){}
if(z==='GMT+1'){z='BST';}
return 'UK — '+t+' '+z;}
function targets(){var out=[];var all=document.querySelectorAll('.top-bar *');for(var i=0;i<all.length;i++){var el=all[i];if(el.children.length===0&&/^\s*UK\s*—/.test(el.textContent)){out.push(el);}}return out;}
var els=[];
function tick(){var s=now();for(var i=0;i<els.length;i++){els[i].textContent=s;}}
function start(){els=targets();if(!els.length){return;}tick();var ms=60000-(Date.now()%60000);setTimeout(function(){tick();setInterval(tick,60000);},ms);}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',start);}else{start();}
})();
(function(){var d=document,st=d.createElement('style');st.textContent='.nav-time-link{display:block;width:100%;color:inherit;text-decoration:none}@media(max-width:767px){.nav-time-link{display:none}}';d.head.appendChild(st);var tm=d.querySelector('.top-bar .nav-time');if(tm&&!tm.closest('a')){var a=d.createElement('a');a.href='/#working-hours';a.className='nav-time-link';a.setAttribute('aria-label','See my working hours');tm.parentNode.insertBefore(a,tm);a.appendChild(tm)}})();
(function(){var d=document,S=window.AMSvg;if(window.AMLogo)window.AMLogo.then(function(t){var im=t&&d.querySelector('.top-bar .logo-3 img');if(!im)return;var s=S.mk(t),w=d.createElement('span');w.className='am-nl '+im.className;w.appendChild(s);im.replaceWith(w);S.set(s,S.E);var y=scrollY,dir=1,acc=0;addEventListener('scroll',function(){var n=scrollY,dv=y-n;y=n;if(!dv)return;var g=n<8?1:dv>0?1:-1;if(g===dir){acc=0;return}acc+=Math.abs(dv);if(n<8||acc>10){dir=g;acc=0;S.tw(s,g>0?S.E:0)}},{passive:true})})})();