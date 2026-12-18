/* reading progress bar + highlight the current section in the contents chips */
(function () {
  var bar = document.getElementById('bar');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* language switcher: my / en / ko, remembered in localStorage['lang'] (shared with the main site) */
  var root = document.documentElement;
  var titles = {};
  try { titles = JSON.parse(document.body.getAttribute('data-titles') || '{}'); } catch (e) {}
  function setLang(l) {
    if (!/^(my|en|ko)$/.test(l)) return;
    root.setAttribute('data-l', l);
    root.setAttribute('lang', l);
    try { localStorage.setItem('lang', l); } catch (e) {}
    if (titles[l]) document.title = titles[l];
    [].forEach.call(document.querySelectorAll('.langs button'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-set') === l ? 'true' : 'false');
    });
    onScroll();
  }
  [].forEach.call(document.querySelectorAll('.langs button'), function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-set')); });
  });
  setLang(root.getAttribute('data-l') || 'my');

  var links = [].slice.call(document.querySelectorAll('.toc a'));
  var map = {};
  links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  var secs = [].slice.call(document.querySelectorAll('.sec'));
  if (!('IntersectionObserver' in window) || !secs.length) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove('on'); });
      var a = map[e.target.id];
      if (a) {
        a.classList.add('on');
        var box = a.parentElement;
        box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
      }
    });
  }, { rootMargin: '-25% 0px -65% 0px' });
  secs.forEach(function (s) { io.observe(s); });
})();
