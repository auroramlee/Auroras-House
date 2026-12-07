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