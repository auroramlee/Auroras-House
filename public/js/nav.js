/* Corner navigation: hover (or tap) the ↑ / ↓ page title in the top-left and bottom-right corners
   and the other pages drop out underneath it, evenly spaced. The bottom one is turned upside down, like
   its title. The titles no longer scroll the page to the top or bottom. */
(function () {
  var PAGES = [['Works', '/'], ['About', '/about'], ['Contact', '/contact']];
  var here = location.pathname.replace(/\/$/, '') || '/';
  var hover = matchMedia('(hover: hover)').matches;

  function build(row) {
    if (row.querySelector('.am-menu')) return;
    row.removeAttribute('data-scroll-to');
    row.removeAttribute('role');
    row.setAttribute('aria-label', 'Menu');
    row.tabIndex = 0;
    var menu = document.createElement('nav');
    menu.className = 'am-menu';
    menu.setAttribute('aria-label', 'Pages');
    PAGES.filter(function (p) { return p[1] !== here; }).forEach(function (p, i) {
      var a = document.createElement('a');
      a.href = p[1];
      a.className = 'am-menu-link title-style';
      a.textContent = p[0];
      a.style.setProperty('--i', i);
      menu.appendChild(a);
    });
    row.appendChild(menu);

    // Even spacing: the gap from the title to the first page equals the gap between pages
    function place() {
      var p = row.querySelector(':scope > p, :scope > .title-style');
      if (!p) return;
      var gap = Math.round(p.offsetHeight * 0.3);
      menu.style.top = (p.offsetTop + p.offsetHeight + gap) + 'px';
      menu.style.left = p.offsetLeft + 'px';
      menu.style.gap = gap + 'px';
    }
    place();
    addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

    var t = 0;
    function open() { clearTimeout(t); place(); row.classList.add('is-open'); }
    function close() { clearTimeout(t); t = setTimeout(function () { row.classList.remove('is-open'); }, 120); }
    if (hover) {
      row.addEventListener('mouseenter', open);
      row.addEventListener('mouseleave', close);
    }
    row.addEventListener('focusin', open);
    row.addEventListener('focusout', function (e) { if (!row.contains(e.relatedTarget)) close(); });
    row.addEventListener('click', function (e) {
      if (e.target.closest('.am-menu-link')) return;
      e.preventDefault();
      e.stopPropagation();
      row.classList.toggle('is-open');
    }, true);
    row.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { row.classList.remove('is-open'); row.blur(); }
      if ((e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); row.classList.toggle('is-open'); }
    });
  }

  function init() {
    [].forEach.call(document.querySelectorAll('.title-row'), build);
    document.addEventListener('click', function (e) {
      [].forEach.call(document.querySelectorAll('.title-row.is-open'), function (r) { if (!r.contains(e.target)) r.classList.remove('is-open'); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
