/* Revolution tab: how dictators fell (story viewer) + Facebook posts timeline */
(function () {
  const root = document.getElementById('rev-root');
  if (!root) return;
  let D = null;
  const lang = () => (['my', 'en', 'ko'].includes(document.documentElement.lang) ? document.documentElement.lang : 'my');
  const t = o => (o == null ? '' : typeof o === 'string' ? o : (o[lang()] || o.en || o.my || ''));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function render() {
    if (!D) return;
    document.querySelectorAll('[data-rk]').forEach(e => { e.textContent = t(D[e.dataset.rk]); });
    const f = D.feature;
    const cases = D.cases.map((c, i) => `
      <button type="button" class="rev-case" data-case="${i}">
        <span class="rev-flag" aria-hidden="true">${c.flag}</span>
        <span class="rev-year">${esc(c.year)}</span>
        <strong>${esc(t(c.who))}</strong>
        <span class="rev-how">${esc(t(c.how))}</span>
        <span class="rev-go">${esc(t(D.read_article))} · ${c.read_min} ${esc(t(D.min_read))} →</span>
      </button>`).join('');
    const lessons = D.lessons.map((l, i) => `<li><span>${i + 1}</span>${esc(t(l))}</li>`).join('');
    const periods = D.periods.map(p => `
      <div class="rev-period">
        <h3 class="rev-plabel">${esc(t(p.label))}</h3>
        <div class="rev-posts">${p.posts.map(x => `
          <article class="rev-post c-${x.c}">
            <span class="rev-chip">${esc(t(D.cats[x.c]))}</span>
            <h4>${esc(t(x.t))}</h4>
            <blockquote lang="my">${esc(x.q)}</blockquote>
            <a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(t(D.read))} ↗</a>
          </article>`).join('')}</div>
      </div>`).join('');
    root.innerHTML = `
      <div class="rev-feature">
        <div class="rev-feature-txt">
          <span class="rev-chip gold">${esc(t(f.tag))}</span>
          <h2>${esc(t(f.title))}</h2>
          <p>${esc(t(f.text))}</p>
          <div class="rev-actions">
            <button type="button" class="btn gold" data-article="egypt">${esc(t(D.read_article))}</button>
            <button type="button" class="btn ghost" data-story-all>${esc(t(D.story_all))}</button>
            <a class="btn ghost" href="dictators/">${esc(t(f.btn))} →</a>
          </div>
        </div>
        <div class="rev-feature-art" aria-hidden="true"><span>18</span><small>DAYS · TAHRIR</small></div>
      </div>
      <h2>${esc(t(D.cases_title))}</h2>
      <div class="rev-cases">${cases}</div>
      <div class="rev-lessons"><h3>${esc(t(D.lessons_title))}</h3><ol>${lessons}</ol></div>
      <h2>${esc(t(D.posts_title))}</h2>
      <div class="rev-timeline">${periods}</div>`;
  }

  /* ---------- Story viewer ---------- */
  let ov = null, seq = [], pos = 0;
  function buildSeq(only) {
    seq = [];
    const list = only == null ? D.cases.map((_, i) => i) : [only];
    list.forEach(ci => D.cases[ci].story.forEach((_, si) => seq.push({ ci, si })));
    seq.push({ end: true });
  }
  function open(only) {
    buildSeq(only); pos = 0;
    if (!ov) {
      ov = document.createElement('div');
      ov.className = 'rev-story';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      document.body.appendChild(ov);
      ov.addEventListener('click', e => {
        const b = e.target.closest('[data-act]');
        if (!b) return;
        if (b.dataset.act === 'next') go(1);
        else if (b.dataset.act === 'prev') go(-1);
        else close();
      });
      let x0 = null;
      ov.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
      ov.addEventListener('touchend', e => {
        if (x0 == null) return;
        const dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      });
    }
    document.documentElement.classList.add('rev-lock');
    ov.hidden = false;
    paint();
    ov.querySelector('[data-act="next"]').focus();
  }
  function close() {
    if (!ov) return;
    ov.hidden = true;
    document.documentElement.classList.remove('rev-lock');
  }
  function go(d) {
    const n = pos + d;
    if (n < 0) return;
    if (n >= seq.length) return close();
    pos = n; paint();
  }
  function paint() {
    const s = seq[pos];
    const dots = seq.map((_, i) => `<i class="${i < pos ? 'done' : i === pos ? 'on' : ''}"></i>`).join('');
    let body;
    if (s.end) {
      body = `<div class="rs-end"><div class="rs-big">✊</div><p>${esc(t(D.lesson_end))}</p></div>`;
    } else {
      const c = D.cases[s.ci];
      body = `
        <div class="rs-head"><span class="rev-flag">${c.flag}</span><div><b>${esc(t(c.who))}</b><small>${esc(c.year)}</small></div></div>
        <div class="rs-step" key="${pos}">
          <div class="rs-num">0${s.si + 1}</div>
          <div class="rs-label">${esc(t(D.steps[s.si]))}</div>
          <p>${esc(t(c.story[s.si]))}</p>
        </div>`;
    }
    ov.innerHTML = `
      <div class="rs-card">
        <div class="rs-dots">${dots}</div>
        <button type="button" class="rs-x" data-act="close" aria-label="${esc(t(D.close))}">✕</button>
        ${body}
        <div class="rs-nav">
          <button type="button" class="btn ghost" data-act="prev" ${pos === 0 ? 'disabled' : ''}>← ${esc(t(D.prev))}</button>
          <button type="button" class="btn gold" data-act="next">${esc(t(s.end ? D.close : D.next))} →</button>
        </div>
      </div>`;
  }

  root.addEventListener('click', e => {
    if (!D) return;
    const c = e.target.closest('[data-case]');
    if (c) { location.href = 'dictators/#' + D.cases[+c.dataset.case].id; return; }
    const ab = e.target.closest('[data-article]');
    if (ab) { location.href = 'dictators/#' + ab.dataset.article; return; }
    if (e.target.closest('[data-story-all]')) open(null);
  });
  /* ---------- Article reader ---------- */
  let ar = null, arId = null;
  const cache = {};
  const img = f => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=1200';
  const filePage = f => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f.replace(/ /g, '_'));
  function fig(m, eager) {
    return `<figure class="ra-fig"><img src="${img(m.f)}" alt="${esc(m.cap)}" ${eager ? '' : 'loading="lazy"'} decoding="async" onerror="this.closest('figure').remove()">
      <figcaption>${esc(m.cap)} <a href="${filePage(m.f)}" target="_blank" rel="noopener">${esc(t(D.photo_t))}: ${esc(m.cr)}</a></figcaption></figure>`;
  }
  function paintArticle(a) {
    const imgs = a.imgs || [];
    const n = a.sections.length;
    const at = [0, Math.floor(n / 3), Math.floor((2 * n) / 3)];
    const body = a.sections.map((s, i) => {
      const k = at.indexOf(i);
      const pic = k > 0 && imgs[k] ? fig(imgs[k]) : '';
      return `${pic}<h3>${esc(s.h)}</h3>${s.p.map(x => `<p>${esc(x)}</p>`).join('')}`;
    }).join('');
    const note = lang() !== 'my' ? `<div class="ra-note"><b>${esc(t(D.lang_note))}</b> ${esc(a[lang()] || a.en)}</div>` : '';
    ar.innerHTML = `
      <div class="ra-bar"><div class="ra-prog"></div></div>
      <article class="ra-wrap" lang="my">
        <button type="button" class="rs-x ra-x" data-ra-close aria-label="${esc(t(D.close))}">✕</button>
        <p class="ra-meta"><span class="rev-flag">${a.flag}</span> ${esc(a.years)} · ${a.read_min} ${esc(t(D.min_read))}</p>
        <h2>${esc(a.title)}</h2>
        <p class="ra-dek">${esc(a.dek)}</p>
        ${note}
        ${imgs[0] ? fig(imgs[0], true) : ''}
        ${body}
        <div class="ra-src"><h4>${esc(t(D.sources_t))}</h4><ul>${(a.sources || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <p class="ra-end">${esc(t(D.lesson_end))}</p>
        <div class="rs-nav"><button type="button" class="btn ghost" data-ra-close>← ${esc(t(D.close))}</button></div>
      </article>`;
    ar.scrollTop = 0;
  }
  function openArticle(id) {
    if (!ar) {
      ar = document.createElement('div');
      ar.className = 'rev-reader';
      ar.setAttribute('role', 'dialog');
      ar.setAttribute('aria-modal', 'true');
      document.body.appendChild(ar);
      ar.addEventListener('click', e => { if (e.target.closest('[data-ra-close]')) closeArticle(); });
      ar.addEventListener('scroll', () => {
        const b = ar.querySelector('.ra-prog');
        if (b) b.style.width = Math.min(100, (ar.scrollTop / Math.max(1, ar.scrollHeight - ar.clientHeight)) * 100) + '%';
      }, { passive: true });
    }
    arId = id;
    document.documentElement.classList.add('rev-lock');
    ar.hidden = false;
    ar.innerHTML = '<div class="ra-wrap"><p class="ra-dek">…</p></div>';
    const go = a => { cache[id] = a; if (arId === id && !ar.hidden) { paintArticle(a); ar.querySelector('.ra-x').focus(); } };
    if (cache[id]) return go(cache[id]);
    fetch('content/dictators/' + id + '.json?v=20261214n').then(r => r.json()).then(go)
      .catch(() => { ar.innerHTML = `<div class="ra-wrap"><p class="ra-dek">Could not load the article.</p><button type="button" class="btn ghost" data-ra-close>${esc(t(D.close))}</button></div>`; });
  }
  function closeArticle() {
    if (!ar) return;
    ar.hidden = true; arId = null;
    document.documentElement.classList.remove('rev-lock');
  }

  document.addEventListener('keydown', e => {
    if (ar && !ar.hidden && e.key === 'Escape') return closeArticle();
    if (!ov || ov.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  });
  new MutationObserver(() => { render(); if (ov && !ov.hidden) paint(); if (ar && !ar.hidden && arId && cache[arId]) paintArticle(cache[arId]); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  fetch('content/revolution.json?v=20261214p')
    .then(r => r.json())
    .then(j => { D = j; render(); })
    .catch(() => { root.textContent = ''; });
})();
