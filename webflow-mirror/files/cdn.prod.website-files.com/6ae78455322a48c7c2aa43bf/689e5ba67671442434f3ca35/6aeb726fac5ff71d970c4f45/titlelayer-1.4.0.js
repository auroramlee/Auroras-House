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