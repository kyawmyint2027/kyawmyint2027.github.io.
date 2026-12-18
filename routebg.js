/* Per-tab photo background for index.html (Wikimedia Commons, credited bottom-right). */
(function () {
  var C = 'https://commons.wikimedia.org/wiki/Special:FilePath/';
  var HK = { f: 'Hong_Kong_Skyline_Restitch_-_Dec_2007.jpg', by: 'Diliff', lic: 'CC BY 3.0' };
  var MAP = {
    politics: { f: 'United_States_Capitol_-_west_front.jpg', by: 'Architect of the Capitol', lic: 'Public domain' },
    revolution: { f: 'Shwedagon_Pagoda,_Golden_stupa,_Yangon,_Myanmar.jpg', by: 'Vyacheslav Argenberg', lic: 'CC BY 4.0' },
    about: HK, forex: HK, tech: HK, tools: HK, join: HK, feedback: HK
  };
  var st = document.createElement('style');
  st.textContent =
    '#route-bg{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .5s}' +
    '#route-bg.on{opacity:1}' +
    '#route-bg img{width:100%;height:100%;object-fit:cover;opacity:.8}' +
    '#route-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,4,2,.4),rgba(5,4,2,.58) 50%,rgba(5,4,2,.74))}' +
    '#route-credit{position:fixed;right:10px;bottom:6px;z-index:3;font:500 10px/1.4 Inter,system-ui,sans-serif;color:rgba(251,246,233,.55);pointer-events:none;max-width:60vw;text-align:right}' +
    '#route-credit a{color:inherit;pointer-events:auto}' +
    '#route-credit[hidden]{display:none}' +
    '@media(max-width:640px){#route-credit{display:none}}';
  document.head.appendChild(st);
  var box = document.createElement('div');
  box.id = 'route-bg'; box.setAttribute('aria-hidden', 'true');
  var img = new Image(); img.alt = ''; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
  box.appendChild(img);
  document.body.insertBefore(box, document.body.firstChild);
  var cr = document.createElement('p'); cr.id = 'route-credit'; cr.hidden = true;
  document.body.appendChild(cr);
  var cur = '';
  function apply() {
    var v = (location.hash || '#home').replace('#', '').split(/[/?]/)[0] || 'home';
    var p = MAP[v];
    document.body.classList.toggle('has-route-photo', !!p);
    if (!p) { box.classList.remove('on'); cr.hidden = true; return; }
    if (cur !== p.f) {
      cur = p.f; box.classList.remove('on');
      img.onload = function () { box.classList.add('on'); };
      img.src = C + p.f + '?width=1600';
    } else box.classList.add('on');
    cr.hidden = false;
    cr.innerHTML = 'Background photo: ' + p.by + ' · ' + p.lic + ' · <a href="https://commons.wikimedia.org/wiki/File:' + p.f + '" target="_blank" rel="noopener">Wikimedia Commons</a>';
  }
  addEventListener('hashchange', apply);
  apply();
})();
