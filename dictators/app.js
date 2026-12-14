(() => {
  'use strict';
  const ORDER = ['philippines', 'romania', 'indonesia', 'tunisia', 'egypt', 'bangladesh', 'syria'];
  const FLAGS = { philippines: '🇵🇭', romania: '🇷🇴', indonesia: '🇮🇩', tunisia: '🇹🇳', egypt: '🇪🇬', bangladesh: '🇧🇩', syria: '🇸🇾' };
  const V = '2';
  const cache = {};
  const app = document.getElementById('app');
  const bar = document.getElementById('bar');
  const MY = '၀၁၂၃၄၅၆၇၈၉';
  const my = n => String(n).replace(/\d/g, d => MY[d]);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = (f, w) => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=' + (w || 1200);
  const page = f => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f.replace(/ /g, '_'));
  const chip = h => h.split(' — ')[0];

  const load = id => cache[id] || (cache[id] = fetch('../content/dictators/' + id + '.json?v=' + V).then(r => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }));

  // rail
  const rail = document.getElementById('rail-list');
  rail.innerHTML = ORDER.map(id => `<a href="#${id}" data-id="${id}" title="${id}">${FLAGS[id]}</a>`).join('');
  const markRail = id => rail.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.id === id));

  const figure = i => `<figure><img src="${img(i.f)}" alt="${esc(i.cap)}" loading="lazy" onerror="this.closest('figure').remove()"><figcaption>${esc(i.cap)} · <a href="${page(i.f)}" target="_blank" rel="noopener">${esc(i.cr)} · Wikimedia Commons</a></figcaption></figure>`;

  function landing() {
    markRail(null);
    document.title = 'အာဏာရှင် ပြုတ်ကျသွားတဲ့ နိုင်ငံများ · Kyaw Myint';
    app.innerHTML = `
      <header class="hero"><img src="${img('Tunisian Revolution Protest.jpg', 1600)}" alt="" onerror="this.remove()">
        <div class="hero-in">
          <span class="pill">အာဏာရှင် ပြုတ်ကျသွားတဲ့ နိုင်ငံများ</span>
          <h1>ဘယ်အာဏာရှင်မှ<br>ထာဝရ မတည်မြဲဘူး</h1>
          <p class="dek">မနီလာကနေ ဒမားစကပ်အထိ — နိုင်ငံ ၇ ခုမှာ ဆယ်စုနှစ်ချီ အာဏာရှင်တွေ ဘယ်လို ပြုတ်ကျခဲ့သလဲ။ ရက်စွဲ၊ ကိန်းဂဏန်း၊ ဓာတ်ပုံတွေနဲ့ အသေးစိတ် ပြန်လည်ဖတ်ရှုကြရအောင်။</p>
        </div>
      </header>
      <div class="wrap">
        <p class="intro">ဆောင်းပါးတစ်ပုဒ်ချင်းစီဟာ ဖတ်ချိန် ၉ မိနစ်ကနေ ၁၀ မိနစ်ခန့် ကြာပြီး နောက်ခံ၊ မီးပွား၊ အရေးအခင်း နေ့စဉ်မှတ်တမ်း၊ အာဏာရှင် ထွက်ပြေး/ပြုတ်ကျပုံ၊ နောက်ဆက်တွဲ နဲ့ မြန်မာ့အတွက် သင်ခန်းစာတွေ ပါဝင်ပါတယ်။</p>
        <div class="grid" id="grid">${ORDER.map(id => `<a class="case" href="#${id}" data-id="${id}"><div class="ph"></div><div class="bd"><div class="yr">${FLAGS[id]}</div><h3>…</h3></div></a>`).join('')}</div>
      </div>`;
    ORDER.forEach(id => load(id).then(d => {
      const el = app.querySelector(`.case[data-id="${id}"]`);
      if (!el) return;
      el.innerHTML = `<div class="ph"><img src="${img(d.imgs[0].f, 640)}" alt="" loading="lazy" onerror="this.remove()"></div>
        <div class="bd"><div class="yr">${d.flag} ${esc(my(d.years))}</div><h3>${esc(d.title.split(' — ')[0])}</h3><p>${esc(d.title.split(' — ').slice(1).join(' — ') || d.dek)}</p><div class="rt">⏱ ဖတ်ချိန် ${my(d.read_min)} မိနစ် →</div></div>`;
    }).catch(() => {}));
    window.scrollTo(0, 0);
  }

  function article(id) {
    markRail(id);
    app.innerHTML = '<div class="wrap" style="padding:120px 0;color:#a9a39a">Loading…</div>';
    load(id).then(d => {
      if (location.hash.slice(1).split('/')[0] !== id) return;
      document.title = d.title.split(' — ')[0] + ' · အာဏာရှင် ပြုတ်ကျသွားတဲ့ နိုင်ငံများ';
      const n = d.sections.length;
      const at = { [Math.max(1, Math.round(n / 3))]: d.imgs[1], [Math.max(2, Math.round(2 * n / 3))]: d.imgs[2] };
      const secs = d.sections.map((s, i) => {
        const last = /သင်ခန်းစာ/.test(s.h);
        const body = `<h2 id="s${i}"><small>အခန်း ${my(i + 1)}</small>${esc(s.h)}</h2>${s.p.map(p => `<p>${esc(p)}</p>`).join('')}`;
        return (at[i] ? figure(at[i]) : '') + (last ? `<section class="lesson">${body}</section>` : body);
      }).join('');
      const k = ORDER.indexOf(id), prev = ORDER[k - 1], next = ORDER[k + 1];
      const [t1, ...rest] = d.title.split(' — ');
      app.innerHTML = `
        <header class="hero"><img src="${img(d.imgs[0].f, 1600)}" alt="" onerror="this.remove()">
          <div class="hero-in">
            <a class="pill" href="#" style="text-decoration:none">အာဏာရှင် ပြုတ်ကျသွားတဲ့ နိုင်ငံများ</a>
            <h1>${esc(t1)}${rest.length ? '<br>' + esc(rest.join(' — ')) : ''}</h1>
            <p class="dek">${esc(d.dek)}</p>
            <div class="meta">${d.flag} ${esc(my(d.years))} · ⏱ ဖတ်ချိန် ${my(d.read_min)} မိနစ်</div>
          </div>
        </header>
        <div class="wrap">
          <p class="cap">ဓာတ်ပုံ — ${esc(d.imgs[0].cap)} · <a href="${page(d.imgs[0].f)}" target="_blank" rel="noopener">${esc(d.imgs[0].cr)}</a></p>
          ${d.stats ? `<div class="stats">${d.stats.map(s => `<div class="stat"><b>${esc(s.n)}</b><span>${esc(s.l)}</span></div>`).join('')}</div>` : ''}
          <nav class="chips">${d.sections.map((s, i) => `<a href="#${id}/s${i}">${esc(chip(s.h))}</a>`).join('')}<a href="#${id}/src">အရင်းအမြစ်များ</a></nav>
          <p class="summary"><b>EN</b> ${esc(d.en)}<br><b>KO</b> ${esc(d.ko)}</p>
          <article>${secs}</article>
          <div class="sources" id="src"><h3>အရင်းအမြစ်များ</h3><ol>${d.sources.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
          <div class="pager">
            ${prev ? `<a href="#${prev}"><small>← ယခင်</small><b>${FLAGS[prev]} <span data-t="${prev}"></span></b></a>` : '<a href="#"><small>←</small><b>နိုင်ငံအားလုံး</b></a>'}
            ${next ? `<a class="nx" href="#${next}"><small>နောက်တစ်ပုဒ် →</small><b>${FLAGS[next]} <span data-t="${next}"></span></b></a>` : '<a class="nx" href="../#revolution"><small>→</small><b>kyawmyint.com သို့</b></a>'}
          </div>
        </div>`;
      app.querySelectorAll('[data-t]').forEach(el => load(el.dataset.t).then(x => { el.textContent = x.title.split(' — ')[0]; }).catch(() => {}));
      const sub = location.hash.split('/')[1];
      const target = sub && document.getElementById(sub);
      if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    }).catch(() => {
      app.innerHTML = '<div class="wrap" style="padding:120px 0">ဆောင်းပါး ဖွင့်လို့ မရပါ။ <a href="#">နိုင်ငံအားလုံး</a></div>';
    });
  }

  let shown = null;
  function route() {
    const [id, sub] = location.hash.slice(1).split('/');
    if (ORDER.includes(id)) {
      if (shown === id && sub) { const t = document.getElementById(sub); if (t) { t.scrollIntoView(); return; } }
      shown = id; article(id);
    } else { shown = null; landing(); }
  }
  window.addEventListener('hashchange', route);
  route();

  // reading progress
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (h > 0 ? Math.min(100, scrollY / h * 100) : 0) + '%';
  };
  addEventListener('scroll', onScroll, { passive: true });
})();
