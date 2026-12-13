{
  const html = document.documentElement;
  const LANGS = ['my', 'en', 'ko'];
  const VIEWS = ['home', 'about', 'forex', 'tech', 'tools', 'politics', 'join', 'feedback'];
  const COLORS = ['c1', 'c2', 'c3', 'c4', 'c5'];
  let S = {}, FX = [], POL = [];
  let lang = 'my';
  const langHooks = [];
  try { lang = localStorage.getItem('lang') || (navigator.language || '').slice(0, 2); } catch (e) {}
  if (!LANGS.includes(lang)) lang = 'my';

  const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const t = v => v == null ? '' : typeof v === 'string' ? v : (v[lang] || v.my || v.en || v.ko || '');
  const img = p => (p || '').replace(/^\//, '');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fill = (id, nodes) => { const box = document.getElementById(id); if (box) box.replaceChildren(...nodes); };

  function fmtDate(d) {
    if (!d) return '';
    const [y, m, day] = String(d).slice(0, 10).split('-').map(Number);
    if (!y) return '';
    const dt = new Date(y, (m || 1) - 1, day || 1);
    try { return dt.toLocaleDateString(lang === 'my' ? 'my-MM' : lang === 'ko' ? 'ko-KR' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' }); }
    catch (e) { return String(d).slice(0, 10); }
  }

  function postCard(p, i) {
    const card = el('article', 'post ' + COLORS[i % COLORS.length]);
    if (p.image && p.show_image !== false) { const im = el('img'); im.src = img(p.image); im.alt = ''; im.loading = 'lazy'; card.append(im); }
    const body = el('div', 'post-body');
    if (p.date) body.append(el('time', 'date', fmtDate(p.date)));
    body.append(el('h3', null, t(p.title)));
    String(t(p.text)).split(/\n\s*\n/).filter(Boolean).forEach(par => body.append(el('p', null, par.trim())));
    const yt = p.show_video === false ? '' : ytId(p.video);
    if (yt) {
      const fr = el('iframe', 'yt'); fr.src = 'https://www.youtube-nocookie.com/embed/' + yt; fr.title = t(p.title);
      fr.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture'; fr.allowFullscreen = true; fr.loading = 'lazy';
      body.append(fr);
    } else if (p.video && p.show_video !== false) { const a = el('a', 'btn red small', '▶ Video'); a.href = p.video; a.target = '_blank'; a.rel = 'noopener'; body.append(a); }
    if (p.video_file && p.show_video !== false) { const v = el('video', 'media'); v.src = img(p.video_file); v.controls = true; v.preload = 'metadata'; v.playsInline = true; body.append(v); }
    if (p.audio && p.show_audio !== false) { const a = el('audio', 'media'); a.src = img(p.audio); a.controls = true; a.preload = 'none'; body.append(a); }
    card.append(body);
    return card;
  }
  function ytId(u) {
    if (!u) return '';
    const m = String(u).match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
    return m ? m[1] : '';
  }
  const sortPosts = list => [...(list || [])].filter(p => p.show !== false).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  function stackCards(items) {
    return (items || []).map((s, i) => {
      const d = el('div', 'stack-card ' + COLORS[i % 5]);
      if (s.tag) d.append(el('span', 'stack-tag', s.tag));
      d.append(el('h3', null, t(s.title)), el('p', null, t(s.text)));
      return d;
    });
  }

  function makeDetails(details, cls) {
    const det = el('details', cls || 'path-det');
    const sumText = lang === 'my' ? 'အသေးစိတ် ဖတ်ရန် (' + details.length + ' ခန်း)' : lang === 'ko' ? '자세히 보기 (' + details.length + '개 주제)' : 'Read full guide (' + details.length + ' topics)';
    const box = el('div', 'path-sub');
    details.forEach(itemData => {
      const item = el('div', 'path-item');
      item.append(el('h4', null, t(itemData.title)), el('p', null, t(itemData.text)));
      box.append(item);
    });
    det.append(el('summary', null, sumText), box);
    return det;
  }

  function render() {
    html.lang = lang;
    document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
    document.querySelectorAll('[data-k]').forEach(e => { e.textContent = t(get(S, e.dataset.k)); });
    document.querySelectorAll('[data-href]').forEach(a => { const u = get(S, a.dataset.href); if (u) a.href = u; });
    const st = S.settings || {};
    const ph = document.getElementById('c-phone');
    if (ph) { ph.textContent = st.phone || ''; ph.href = 'tel:' + (st.phone_intl || st.phone || ''); }
    const ph2 = document.getElementById('c-phone2');
    if (ph2) ph2.textContent = st.phone_intl ? st.phone_intl.replace(/^\+82(\d{2})(\d{4})(\d{4})$/, '+82 $1-$2-$3') : '';
    const em = document.getElementById('c-email');
    if (em) { em.textContent = st.email || ''; em.href = 'mailto:' + (st.email || ''); }
    const fbEl = document.getElementById('fb'), jfEl = document.getElementById('jf');
    if (fbEl) fbEl.action = 'https://formsubmit.co/' + (st.email || '');
    if (jfEl) jfEl.action = 'https://formsubmit.co/' + (st.email || '');

    const h = S.home || {}, ab = S.about || {}, fx = S.forex || {}, po = S.politics || {}, tc = S.tech || {}, tl = S.tools || {};
    fill('creds', (h.creds || []).map((c, i) => { const d = el('div', COLORS[i % 5]); d.append(el('b', null, t(c.title)), el('span', null, t(c.text))); return d; }));
    fill('principles', (h.principles || []).map((c, i) => { const d = el('div', 'pr ' + COLORS[i % 5]); d.append(el('span', 'num', String(i + 1)), el('h3', null, t(c.title)), el('p', null, t(c.text))); return d; }));
    fill('home-stack', stackCards(tc.stack));
    fill('tech-stack', stackCards(tc.stack));
    fill('tech-workflows', (tc.workflows || []).map((w, i) => {
      const d = el('div', 'wf-card ' + COLORS[i % 5]);
      d.append(el('b', null, w.name), el('p', null, t(w.note)));
      return d;
    }));
    fill('tools-links', (tl.links || []).map((lk, i) => {
      const a = el('a', 'stack-card link-card ' + COLORS[i % 5]);
      a.href = lk.href || '#home';
      a.append(el('h3', null, t(lk.title)), el('p', null, t(lk.text)));
      return a;
    }));
    fill('about-text', (ab.paragraphs || []).map(p => el('p', null, t(p))));
    fill('roles', (ab.roles || []).map((r, i) => el('li', COLORS[i % 5], t(r))));
    fill('path', (fx.path || []).map((s, i) => {
      const li = el('li', COLORS[i % 5]);
      li.append(el('b', null, t(s.title)), el('span', null, t(s.text)));
      if (Array.isArray(s.details) && s.details.length) li.append(makeDetails(s.details, 'path-det'));
      return li;
    }));
    fill('scams', (fx.scams || []).map(s => el('li', null, t(s))));
    fill('topics', (po.topics || []).map((tp, i) => {
      const d = el('div', 'box topic ' + COLORS[i % 5]);
      const ul = el('ul');
      t(tp.text).split('\n').filter(Boolean).forEach(x => ul.append(el('li', null, x)));
      d.append(el('h3', null, t(tp.title)), ul);
      if (Array.isArray(tp.details) && tp.details.length) d.append(makeDetails(tp.details, 'path-det topic-det'));
      return d;
    }));
    fill('forex-posts', sortPosts(FX).map(postCard));
    fill('politics-posts', sortPosts(POL).map(postCard));
    const lv = S.live || {}, box = document.getElementById('live');
    if (box) {
      box.hidden = !(lv.on && lv.url);
      if (!box.hidden) {
        const liveBtn = document.getElementById('live-btn');
        if (liveBtn) liveBtn.href = lv.url;
        const pl = document.getElementById('live-player'), id = ytId(lv.url);
        if (pl && id && !pl.dataset.id) { const f = el('iframe', 'yt'); f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; pl.replaceChildren(f); pl.dataset.id = id; }
      }
    }
    const yr = document.getElementById('y');
    if (yr) yr.textContent = new Date().getFullYear();
    updateCalc();
    updateSessions();
  }

  let updateCalc = () => {};
  function initCalc() {
    const ids = ['c-bal', 'c-risk', 'c-sl', 'c-pair', 'c-rr'];
    const els = ids.map(id => document.getElementById(id));
    if (els.some(e => !e)) return;
    updateCalc = () => {
      const bal = Math.max(0, parseFloat(els[0].value) || 0);
      const rPct = Math.max(0, parseFloat(els[1].value) || 0);
      const sl = Math.max(0.1, parseFloat(els[2].value) || 1);
      const pipVal = parseFloat(els[3].value) || 10;
      const rr = parseFloat(els[4].value) || 2;
      const riskAmt = bal * (rPct / 100);
      const lot = riskAmt / (sl * pipVal);
      const tpAmt = riskAmt * rr;
      document.getElementById('o-risk').textContent = '$' + riskAmt.toFixed(2);
      document.getElementById('o-lot').textContent = lot.toFixed(2) + ' lots';
      document.getElementById('o-tp').textContent = '$' + tpAmt.toFixed(2);
      const warn = document.getElementById('o-warn');
      if (warn) {
        if (rPct > 3) {
          warn.hidden = false;
          warn.textContent = lang === 'my'
            ? '⚠ သတိပြုရန် — Trade တစ်ကြိမ်လျှင် 1%–2% ထက် ပို၍ Risk မယူသင့်ပါ။'
            : lang === 'ko'
            ? '⚠ 주의 — 거래당 리스크는 1%~2% 이하로 관리하는 것이 안전합니다.'
            : '⚠ Caution — Risking over 3% per trade increases drawdown risk. Stick to 1%–2%.';
        } else {
          warn.hidden = true;
        }
      }
    };
    els.forEach(e => e.addEventListener('input', updateCalc));
    updateCalc();
  }

  const SESSIONS = [
    { name: 'Sydney', open: 22, close: 7, pair: 'AUD / NZD' },
    { name: 'Tokyo', open: 0, close: 9, pair: 'USDJPY / XAUUSD' },
    { name: 'London', open: 8, close: 17, pair: 'EURUSD / GBPUSD / XAUUSD' },
    { name: 'New York', open: 13, close: 22, pair: 'XAUUSD / USD Majors' }
  ];
  function isSessionOpen(h, open, close) {
    return open < close ? (h >= open && h < close) : (h >= open || h < close);
  }
  function updateSessions() {
    const grid = document.getElementById('session-grid');
    const bar = document.getElementById('clock-bar');
    if (!grid || !bar) return;
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const utcStr = pad(now.getUTCHours()) + ':' + pad(now.getUTCMinutes()) + ':' + pad(now.getUTCSeconds());
    const locStr = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    bar.textContent = 'UTC ' + utcStr + '  ·  Local ' + locStr;

    const day = now.getUTCDay();
    const h = now.getUTCHours();
    const weekend = day === 6 || (day === 0 && h < 22) || (day === 5 && h >= 22);
    const nodes = SESSIONS.map(s => {
      const on = !weekend && isSessionOpen(h, s.open, s.close);
      const card = el('div', 'sess-card ' + (on ? 'open' : 'closed'));
      const top = el('div', 'sess-top');
      top.append(el('b', null, s.name), el('span', 'sess-badge', weekend ? 'WEEKEND' : on ? 'OPEN' : 'CLOSED'));
      const hrs = el('span', 'sess-hrs', pad(s.open) + ':00 – ' + pad(s.close) + ':00 UTC');
      const pairs = el('small', null, s.pair);
      card.append(top, hrs, pairs);
      return card;
    });
    grid.replaceChildren(...nodes);
  }

  function route() {
    const h = location.hash.slice(1);
    const v = /access_token|error_description/.test(h) ? 'join' : VIEWS.includes(h) ? h : 'home';
    document.querySelectorAll('[data-view]').forEach(e => {
      const show = e.dataset.view === v;
      e.hidden = !show;
      if (show) { e.classList.remove('view-in'); void e.offsetWidth; e.classList.add('view-in'); }
    });
    document.querySelectorAll('[data-tab]').forEach(a => a.classList.toggle('on', a.dataset.tab === v));
    window.scrollTo(0, 0);
    count(v);
  }
  function count(v, tries = 0) {
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: '/' + (v === 'home' ? '' : v) });
    else if (tries < 20) setTimeout(() => count(v, tries + 1), 500);
  }

  const topBtn = document.getElementById('top-btn');
  if (topBtn) {
    window.addEventListener('scroll', () => { topBtn.hidden = window.scrollY < 320; }, { passive: true });
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
    lang = b.dataset.lang; try { localStorage.setItem('lang', lang); } catch (e) {} render(); langHooks.forEach(f => f());
  }));
  addEventListener('hashchange', route);
  if (location.hash === '#thanks') { history.replaceState(null, '', '#feedback'); document.getElementById('thanks-box').hidden = false; }
  if (location.hash === '#joined') { history.replaceState(null, '', '#join'); document.getElementById('join-thanks').hidden = false; }
  route();
  initCalc();
  updateSessions();
  setInterval(updateSessions, 1000);

  const form = document.getElementById('fb');
  if (form) {
    form.addEventListener('submit', e => {
      const f = form.attachment && form.attachment.files[0];
      if (f && f.size > 5 * 1024 * 1024) { e.preventDefault(); document.getElementById('fbnote').textContent = t(get(S, 'feedback.too_big')); }
    });
  }

  const load = p => fetch(p, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  Promise.all([load('content/site.json'), load('content/forex.json'), load('content/politics.json'), load('content/live.json')]).then(([s, f, p, l]) => {
    S = s || {}; S.live = l || {}; FX = f || []; POL = p || []; render();
    const st = S.settings || {};
    if (st.supabase_url && st.supabase_anon_key) {
      const add = src => new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.body.append(sc); });
      add('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js').then(() => add('members.js'))
        .then(() => window.initMembers({ t, get, el, S, onLang: f => langHooks.push(f) }))
        .catch(e => console.error('members', e));
    }
  });
}
