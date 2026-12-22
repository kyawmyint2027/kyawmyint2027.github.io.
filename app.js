{
  const html = document.documentElement;
  const LANGS = ['my', 'en', 'ko'];
  const VIEWS = ['home', 'about', 'forex', 'tech', 'tools', 'politics', 'revolution', 'join', 'feedback'];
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

  const storeGet = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  const storeSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  let toastTimer = null;
  function showToast(msg) {
    const box = document.getElementById('toast');
    if (!box) return;
    box.textContent = msg;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.hidden = true; }, 2600);
  }

  function fmtDate(d) {
    if (!d) return '';
    const [y, m, day] = String(d).slice(0, 10).split('-').map(Number);
    if (!y) return '';
    const dt = new Date(y, (m || 1) - 1, day || 1);
    const loc = lang === 'my' ? 'my-MM' : lang === 'ko' ? 'ko-KR' : 'en-GB';
    const opt = day ? { year: 'numeric', month: 'long', day: 'numeric' } : m ? { year: 'numeric', month: 'long' } : { year: 'numeric' };
    try { return dt.toLocaleDateString(loc, opt); }
    catch (e) { return String(d).slice(0, 10); }
  }

  function postCard(p, i, sectionHash) {
    const card = el('article', 'post ' + COLORS[i % COLORS.length]);
    if (p.image && p.show_image !== false) { const im = el('img'); im.src = img(p.image); im.alt = ''; im.loading = 'lazy'; card.append(im); }
    const body = el('div', 'post-body');
    const meta = el('div', 'post-meta');
    if (p.date) meta.append(el('time', 'date', fmtDate(p.date)));
    const sh = el('button', 'share-btn', t(get(S, 'ui.share')) || 'Share');
    sh.type = 'button';
    sh.onclick = async () => {
      const url = location.origin + location.pathname + '#' + sectionHash;
      const title = t(p.title);
      try {
        if (navigator.share) await navigator.share({ title, url });
        else { await navigator.clipboard.writeText(title + ' — ' + url); showToast(t(get(S, 'ui.copied')) || 'Copied!'); }
      } catch (e) {}
    };
    const rd = el('button', 'share-btn read-pill', lang === 'my' ? 'ဝင်ဖတ်ရန်' : lang === 'ko' ? '읽기' : 'Read');
    rd.type = 'button';
    rd.onclick = () => openReader([{ badge: sectionHash.toUpperCase(), sub: fmtDate(p.date), title: t(p.title), text: t(p.text), image: p.show_image !== false ? p.image : '' }], 0);
    meta.append(rd, sh);
    body.append(meta);
    body.append(el('h3', null, t(p.title)));
    String(t(p.text)).split(/\n\s*\n/).filter(Boolean).forEach(par => body.append(el('p', null, par.trim())));
    if (Array.isArray(p.links) && p.links.length) {
      const box = el('div', 'post-links');
      box.append(el('b', null, (lang === 'my' ? 'ရင်းမြစ်' : lang === 'ko' ? '출처' : 'Sources') + ': '));
      p.links.forEach((lk, j) => {
        if (!lk || !/^https?:\/\//.test(lk.url || '')) return;
        const a = el('a', null, lk.label || lk.url);
        a.href = lk.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        box.append(a);
      });
      body.append(box);
    }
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
      if (Array.isArray(s.details) && s.details.length) {
        const det = el('details', 'stack-det');
        const sumText = lang === 'my' ? 'အသေးစိတ် ဖတ်ရန် (' + s.details.length + ' ခန်း)' : lang === 'ko' ? '자세히 보기 (' + s.details.length + '개 항목)' : 'View architecture (' + s.details.length + ' items)';
        const box = el('div', 'stack-sub');
        s.details.forEach((itemData, idx) => {
          const item = el('div', 'stack-item');
          const rBtn = el('button', 'focus-btn dark-focus', lang === 'my' ? 'ဝင်ဖတ်ရန် ↗' : lang === 'ko' ? '자세히 ↗' : 'Open ↗');
          rBtn.type = 'button';
          rBtn.onclick = e => {
            e.preventDefault(); e.stopPropagation();
            const list = s.details.map(d2 => ({ badge: s.tag || 'STACK', sub: t(s.title), title: t(d2.title), text: t(d2.text) }));
            openReader(list, idx);
          };
          item.append(el('h4', null, t(itemData.title)), el('p', null, t(itemData.text)), rBtn);
          box.append(item);
        });
        det.append(el('summary', null, sumText), box);
        d.append(det);
      }
      return d;
    });
  }

  /* ---------- Learning Progress Tracker ---------- */
  let progress = storeGet('km_progress', {});
  function renderProgressBar(boxId, prefix, total) {
    const box = document.getElementById(boxId);
    if (!box || !total) return;
    let done = 0;
    Object.keys(progress).forEach(k => { if (k.startsWith(prefix + ':') && progress[k]) done++; });
    const pct = Math.round((done / total) * 100);
    const label = t(get(S, 'ui.progress_label')) || 'Progress';
    box.replaceChildren();
    const top = el('div', 'prog-top');
    top.append(el('span', null, label), el('b', null, done + ' / ' + total + ' (' + pct + '%)'));
    const bar = el('div', 'prog-bar');
    const fillEl = el('div', 'prog-fill');
    fillEl.style.width = pct + '%';
    bar.append(fillEl);
    box.append(top, bar);
  }

  function makeDetails(details, cls, prefix, groupIdx, progBoxId, totalCount) {
    const det = el('details', cls || 'path-det');
    det.dataset.lessonGroup = prefix + '-' + groupIdx;
    const sumText = lang === 'my' ? 'အသေးစိတ် ဖတ်ရန် (' + details.length + ' ခန်း)' : lang === 'ko' ? '자세히 보기 (' + details.length + '개 주제)' : 'Read full guide (' + details.length + ' topics)';
    const box = el('div', 'path-sub');
    details.forEach((itemData, idx) => {
      const key = prefix + ':' + groupIdx + ':' + idx;
      const item = el('div', 'path-item' + (progress[key] ? ' done' : ''));
      item.id = 'les-' + prefix + '-' + groupIdx + '-' + idx;
      const head = el('div', 'path-item-head');
      head.append(el('h4', null, t(itemData.title)));
      const chkLabel = el('label', 'done-chk');
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!progress[key];
      cb.onchange = () => {
        progress[key] = cb.checked;
        storeSet('km_progress', progress);
        item.classList.toggle('done', cb.checked);
        renderProgressBar(progBoxId, prefix, totalCount);
      };
      chkLabel.append(cb, el('span', null, t(get(S, 'ui.mark_done')) || 'Done'));
      head.append(chkLabel);
      const readBtn = el('button', 'focus-btn', lang === 'my' ? 'ဝင်ဖတ်ရန် ↗' : lang === 'ko' ? '읽기 ↗' : 'Read ↗');
      readBtn.type = 'button';
      readBtn.onclick = () => {
        const list = details.map((d2, i2) => ({
          badge: prefix === 'fx' ? 'FOREX' : 'POLITICS',
          sub: '',
          title: t(d2.title),
          text: t(d2.text),
          progKey: prefix + ':' + groupIdx + ':' + i2,
          progBoxId, progPrefix: prefix, progTotal: totalCount,
          domId: 'les-' + prefix + '-' + groupIdx + '-' + i2
        }));
        openReader(list, idx);
      };
      const footRow = el('div', 'item-foot');
      footRow.append(readBtn);
      const fullTxt = String(t(itemData.text) || '');
      const paras = fullTxt.split(/\n\s*\n/).filter(Boolean);
      const lead = el('p', 'lesson-lead', (paras[0] || '').trim());
      item.append(head, lead);
      if (paras.length > 1) {
        const more = el('p', 'lesson-more', lang === 'my' ? '+ နောက်ထပ် အပိုင်း ' + (paras.length - 1) + ' ပိုင်း — "ဝင်ဖတ်ရန်" ကိုနှိပ်ပါ' : lang === 'ko' ? '+ ' + (paras.length - 1) + '개 단락 더 — "읽기"를 누르세요' : '+ ' + (paras.length - 1) + ' more sections — tap "Read"');
        item.append(more);
      }
      item.append(footRow);
      box.append(item);
    });
    det.append(el('summary', null, sumText), box);
    return det;
  }

  /* ---------- Pre-Trade Execution Checklist ---------- */
  let checks = storeGet('km_checks', {});
  function renderChecklist() {
    const box = document.getElementById('check-list');
    const badge = document.getElementById('check-status');
    const items = get(S, 'tools.checklist') || [];
    if (!box || !items.length) return;
    let count = 0;
    const nodes = items.map((item, idx) => {
      const on = !!checks[idx];
      if (on) count++;
      const row = el('label', 'check-row' + (on ? ' checked' : ''));
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = on;
      cb.onchange = () => { checks[idx] = cb.checked; storeSet('km_checks', checks); renderChecklist(); };
      row.append(cb, el('span', null, t(item)));
      return row;
    });
    box.replaceChildren(...nodes);
    if (badge) {
      const ready = count === items.length;
      badge.className = 'check-badge ' + (ready ? 'ready' : 'wait');
      badge.textContent = count + ' / ' + items.length + ' · ' + (ready ? t(get(S, 'tools.check_ready')) : t(get(S, 'tools.check_wait')));
    }
  }
  const chkReset = document.getElementById('check-reset');
  if (chkReset) chkReset.addEventListener('click', () => { checks = {}; storeSet('km_checks', checks); renderChecklist(); });

  /* ---------- Interactive Trading Journal & SVG Equity Curve ---------- */
  let trades = storeGet('km_trades', []);
  function renderJournal() {
    const kpiBox = document.getElementById('j-kpis');
    const chartBox = document.getElementById('j-chart');
    const tbody = document.getElementById('j-tbody');
    const empty = document.getElementById('j-empty');
    if (!kpiBox || !chartBox || !tbody) return;

    const total = trades.length;
    let wins = 0, grossWin = 0, grossLoss = 0, net = 0, peak = 0, maxDd = 0;
    const curve = [0];
    trades.forEach(tr => {
      const p = Number(tr.pnl) || 0;
      net += p;
      curve.push(net);
      if (net > peak) peak = net;
      const dd = peak - net;
      if (dd > maxDd) maxDd = dd;
      if (p > 0) { wins++; grossWin += p; }
      else if (p < 0) { grossLoss += Math.abs(p); }
    });
    const winRate = total ? ((wins / total) * 100).toFixed(1) + '%' : '0%';
    const pf = grossLoss > 0 ? (grossWin / grossLoss).toFixed(2) : (grossWin > 0 ? '∞' : '0.00');

    kpiBox.replaceChildren(
      kpiCard('Trades', String(total), 'c4'),
      kpiCard('Win Rate', winRate, 'c2'),
      kpiCard('Profit Factor', pf, 'c1'),
      kpiCard('Net P/L', (net >= 0 ? '+$' : '-$') + Math.abs(net).toFixed(2), net >= 0 ? 'c2' : 'c3'),
      kpiCard('Max Drawdown', '-$' + maxDd.toFixed(2), 'c3')
    );

    // SVG Equity Curve
    chartBox.replaceChildren();
    if (curve.length >= 2) {
      const W = 680, H = 160, padX = 20, padY = 18;
      const minV = Math.min(0, ...curve), maxV = Math.max(0, ...curve);
      const span = (maxV - minV) || 1;
      const pts = curve.map((v, idx) => {
        const x = padX + (idx / (curve.length - 1)) * (W - padX * 2);
        const y = H - padY - ((v - minV) / span) * (H - padY * 2);
        return x.toFixed(1) + ',' + y.toFixed(1);
      });
      const zeroY = (H - padY - ((0 - minV) / span) * (H - padY * 2)).toFixed(1);
      const stroke = net >= 0 ? '#13a89e' : '#f2545b';
      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('class', 'eq-svg');
      const zLine = document.createElementNS(svgNS, 'line');
      zLine.setAttribute('x1', padX); zLine.setAttribute('x2', W - padX);
      zLine.setAttribute('y1', zeroY); zLine.setAttribute('y2', zeroY);
      zLine.setAttribute('stroke', 'rgba(255,255,255,0.16)'); zLine.setAttribute('stroke-dasharray', '4 4');
      const poly = document.createElementNS(svgNS, 'polyline');
      poly.setAttribute('fill', 'none'); poly.setAttribute('stroke', stroke);
      poly.setAttribute('stroke-width', '3'); poly.setAttribute('stroke-linecap', 'round');
      poly.setAttribute('points', pts.join(' '));
      svg.append(zLine, poly);
      chartBox.append(svg);
    }

    tbody.replaceChildren();
    if (empty) empty.hidden = total > 0;
    [...trades].reverse().forEach((tr, rIdx) => {
      const origIdx = total - 1 - rIdx;
      const row = el('tr');
      const pnlNum = Number(tr.pnl) || 0;
      const tdPnl = el('td', pnlNum >= 0 ? 'pos' : 'neg', (pnlNum >= 0 ? '+$' : '-$') + Math.abs(pnlNum).toFixed(2));
      const del = el('button', 'del-x', '×'); del.type = 'button'; del.title = 'Delete';
      del.onclick = () => { trades.splice(origIdx, 1); storeSet('km_trades', trades); renderJournal(); };
      const tdDel = el('td'); tdDel.append(del);
      row.append(
        el('td', null, tr.date || ''),
        el('td', 'mono', tr.pair || ''),
        el('td', tr.side === 'BUY' ? 'pos mono' : 'neg mono', tr.side || ''),
        el('td', null, tr.setup || '—'),
        tdPnl,
        tdDel
      );
      tbody.append(row);
    });
  }
  function kpiCard(label, val, cls) {
    const d = el('div', 'kpi ' + cls);
    d.append(el('span', null, label), el('b', null, val));
    return d;
  }

  const jForm = document.getElementById('j-form');
  if (jForm) {
    jForm.addEventListener('submit', e => {
      e.preventDefault();
      const pair = document.getElementById('j-pair').value.trim().toUpperCase() || 'XAUUSD';
      const side = document.getElementById('j-side').value;
      const pnl = parseFloat(document.getElementById('j-pnl').value);
      const setup = document.getElementById('j-setup').value.trim();
      if (Number.isNaN(pnl)) return;
      const dt = new Date().toISOString().slice(0, 10);
      trades.push({ date: dt, pair, side, pnl, setup });
      storeSet('km_trades', trades);
      document.getElementById('j-pnl').value = '';
      document.getElementById('j-setup').value = '';
      renderJournal();
    });
  }
  const jExport = document.getElementById('j-export');
  if (jExport) {
    jExport.addEventListener('click', () => {
      if (!trades.length) return;
      const rows = [['Date', 'Pair', 'Side', 'Setup', 'PnL_USD'], ...trades.map(x => [x.date, x.pair, x.side, '"' + String(x.setup || '').replace(/"/g, '""') + '"', x.pnl])];
      const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'kyawmyint-trading-journal.csv';
      a.click();
    });
  }
  const jClear = document.getElementById('j-clear');
  if (jClear) {
    jClear.addEventListener('click', () => {
      if (!trades.length) return;
      trades = [];
      storeSet('km_trades', trades);
      renderJournal();
    });
  }

  /* ---------- Command Palette (Ctrl+K / Cmd+K) ---------- */
  function buildSearchIndex() {
    const items = [];
    VIEWS.forEach(v => {
      items.push({ type: 'PAGE', title: t(get(S, 'nav.' + v)) || v, sub: '#' + v, hash: v });
    });
    ((S.forex && S.forex.path) || []).forEach((step, gi) => {
      (step.details || []).forEach((d, di) => {
        items.push({ type: 'FOREX', title: t(d.title), sub: t(step.title), hash: 'forex', targetId: 'les-fx-' + gi + '-' + di, group: 'fx-' + gi });
      });
    });
    ((S.politics && S.politics.topics) || []).forEach((tp, gi) => {
      (tp.details || []).forEach((d, di) => {
        items.push({ type: 'POLITICS', title: t(d.title), sub: t(tp.title), hash: 'politics', targetId: 'les-pol-' + gi + '-' + di, group: 'pol-' + gi });
      });
    });
    sortPosts(FX).forEach(p => items.push({ type: 'POST', title: t(p.title), sub: fmtDate(p.date), hash: 'forex' }));
    sortPosts(POL).forEach(p => items.push({ type: 'POST', title: t(p.title), sub: fmtDate(p.date), hash: 'politics' }));
    return items;
  }

  const cmdModal = document.getElementById('cmdk-modal');
  const cmdInput = document.getElementById('cmdk-input');
  const cmdList = document.getElementById('cmdk-list');
  function openCmdk() {
    if (!cmdModal || !cmdInput) return;
    cmdInput.placeholder = t(get(S, 'ui.search_ph')) || 'Search...';
    cmdModal.hidden = false;
    cmdInput.value = '';
    renderCmdk('');
    setTimeout(() => cmdInput.focus(), 20);
  }
  function closeCmdk() { if (cmdModal) cmdModal.hidden = true; }
  function renderCmdk(q) {
    if (!cmdList) return;
    const ql = q.trim().toLowerCase();
    const all = buildSearchIndex();
    const matched = ql ? all.filter(it => (it.title + ' ' + it.sub + ' ' + it.type).toLowerCase().includes(ql)) : all.slice(0, 14);
    cmdList.replaceChildren();
    if (!matched.length) {
      cmdList.append(el('p', 'cmdk-empty', t(get(S, 'ui.search_empty')) || 'No results'));
      return;
    }
    matched.slice(0, 20).forEach(it => {
      const btn = el('button', 'cmdk-item');
      btn.type = 'button';
      btn.append(el('span', 'cmdk-type', it.type), el('b', null, it.title), el('small', null, it.sub));
      btn.onclick = () => {
        closeCmdk();
        location.hash = '#' + it.hash;
        if (it.group) {
          setTimeout(() => {
            const det = document.querySelector('details[data-lesson-group="' + it.group + '"]');
            if (det) det.open = true;
            const target = it.targetId && document.getElementById(it.targetId);
            if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); target.classList.add('flash'); setTimeout(() => target.classList.remove('flash'), 1600); }
          }, 80);
        }
      };
      cmdList.append(btn);
    });
  }
  const cmdOpenBtn = document.getElementById('cmdk-open');
  const cmdCloseBtn = document.getElementById('cmdk-close');
  if (cmdOpenBtn) cmdOpenBtn.addEventListener('click', openCmdk);
  if (cmdCloseBtn) cmdCloseBtn.addEventListener('click', closeCmdk);
  if (cmdModal) cmdModal.addEventListener('click', e => { if (e.target === cmdModal) closeCmdk(); });
  if (cmdInput) cmdInput.addEventListener('input', e => renderCmdk(e.target.value));
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdModal && cmdModal.hidden ? openCmdk() : closeCmdk(); }
    else if (e.key === 'Escape' && cmdModal && !cmdModal.hidden) closeCmdk();
  });

  /* ---------- Expand / Collapse All buttons ---------- */
  document.querySelectorAll('[data-toggle-all]').forEach(btn => {
    btn.addEventListener('click', () => {
      const container = document.getElementById(btn.dataset.toggleAll);
      if (!container) return;
      const open = btn.dataset.open === '1';
      container.querySelectorAll('details').forEach(d => { d.open = open; });
    });
  });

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

    const fxTotal = (fx.path || []).reduce((acc, s) => acc + ((s.details && s.details.length) || 0), 0);
    renderProgressBar('fx-prog', 'fx', fxTotal);
    fill('path', (fx.path || []).map((s, i) => {
      const li = el('li', COLORS[i % 5]);
      li.append(el('b', null, t(s.title)), el('span', null, t(s.text)));
      if (Array.isArray(s.details) && s.details.length) li.append(makeDetails(s.details, 'path-det', 'fx', i, 'fx-prog', fxTotal));
      return li;
    }));
    fill('scams', (fx.scams || []).map(s => el('li', null, t(s))));

    const polTotal = (po.topics || []).reduce((acc, tp) => acc + ((tp.details && tp.details.length) || 0), 0);
    renderProgressBar('pol-prog', 'pol', polTotal);
    fill('topics', (po.topics || []).map((tp, i) => {
      const d = el('div', 'box topic ' + COLORS[i % 5]);
      const ul = el('ul');
      t(tp.text).split('\n').filter(Boolean).forEach(x => ul.append(el('li', null, x)));
      d.append(el('h3', null, t(tp.title)), ul);
      if (Array.isArray(tp.details) && tp.details.length) d.append(makeDetails(tp.details, 'path-det topic-det', 'pol', i, 'pol-prog', polTotal));
      return d;
    }));

    fill('forex-posts', sortPosts(FX).map((p, i) => postCard(p, i, 'forex')));
    fill('politics-posts', sortPosts(POL).map((p, i) => postCard(p, i, 'politics')));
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
    renderChecklist();
    renderJournal();
    bind3DTilt();
    bindSmartAccordion();
    updatePager();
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
    // rebuild the cards only when a session opens/closes (rebuilding every second made them flicker)
    const sig = lang + '|' + SESSIONS.map(s => weekend ? 'w' : isSessionOpen(h, s.open, s.close) ? '1' : '0').join('');
    if (grid.dataset.sig === sig) return;
    grid.dataset.sig = sig;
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


  /* ---------- Step-by-step pager: Home > About > Algo > Live & Tech > Tools > Courses ---------- */
  const STAGES = ['home', 'about', 'forex', 'tech', 'tools', 'courses'];
  const PAGER_TXT = {
    my: { back: 'ရှေ့သို့', next: 'နောက်သို့', step: 'အဆင့်' },
    en: { back: 'Back', next: 'Next', step: 'Step' },
    ko: { back: '이전', next: '다음', step: '단계' }
  };
  let curStage = 'home';
  function updatePager(v) {
    if (v) curStage = v;
    const box = document.getElementById('stage-pager');
    if (!box) return;
    const i = STAGES.indexOf(curStage);
    if (i < 0) { box.hidden = true; box.replaceChildren(); return; }
    const L = PAGER_TXT[lang] || PAGER_TXT.my;
    const nm = k => t(get(S, 'nav.' + k)) || k;
    const href = k => k === 'courses' ? 'courses.html' : '#' + k;
    const nodes = [];
    if (i > 0) {
      const b = el('a', 'btn small ghost', '← ' + nm(STAGES[i - 1]));
      b.href = href(STAGES[i - 1]); b.rel = 'prev'; b.title = L.back + ': ' + nm(STAGES[i - 1]); nodes.push(b);
    } else nodes.push(el('span'));
    const mid = el('div', 'stage-dots');
    mid.setAttribute('aria-label', L.step + ' ' + (i + 1) + ' / ' + STAGES.length);
    STAGES.forEach((k, j) => {
      const d = el('a', 'stage-dot' + (j === i ? ' on' : j < i ? ' done' : ''));
      d.href = href(k); d.title = nm(k); d.setAttribute('aria-label', nm(k));
      mid.append(d);
    });
    mid.append(el('small', null, L.step + ' ' + (i + 1) + ' / ' + STAGES.length));
    nodes.push(mid);
    if (i < STAGES.length - 1) {
      const n = el('a', 'btn small gold', nm(STAGES[i + 1]) + ' →');
      n.href = href(STAGES[i + 1]); n.rel = 'next'; n.title = L.next + ': ' + nm(STAGES[i + 1]); nodes.push(n);
    } else nodes.push(el('span'));
    box.replaceChildren(...nodes);
    box.hidden = false;
    const homeTab = document.querySelector('.nav nav [data-tab="home"]');
    if (homeTab) homeTab.classList.add('on');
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
    centerTab(v);
    window.scrollTo(0, 0);
    updatePager(v);
    count(v);
  }
  // keep the active tab visible in the scrollable nav
  function centerTab(v) {
    const a = document.querySelector('.nav nav [data-tab="' + v + '"]');
    const nav = a && a.parentElement;
    if (!nav || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: a.offsetLeft - nav.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
  }
  function count(v, tries = 0) {
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: '/' + (v === 'home' ? '' : v) });
    else if (tries < 20) setTimeout(() => count(v, tries + 1), 500);
  }

  // header visit counter (Apps Script). Counts once per browser session; stays hidden on any error.
  const VISIT_URL = 'https://script.google.com/macros/s/AKfycbyG0QfTgs14eEmw868fVQ1e4FZYHEs4_G5yh_IzG6xNZNgTxl80TZWVtX4svmWTRY9v/exec';
  let seen = false;
  try { seen = !!sessionStorage.getItem('km-visit'); } catch (e) {}
  fetch(VISIT_URL + '?action=' + (seen ? 'visits' : 'visit'))
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(d => {
      const el = document.getElementById('visits');
      if (!el || !d.ok || typeof d.count !== 'number') return;
      el.querySelector('b').textContent = d.count.toLocaleString('en-US');
      el.hidden = false;
      try { sessionStorage.setItem('km-visit', '1'); } catch (e) {}
    })
    .catch(() => {});

  const topBtn = document.getElementById('top-btn');
  const readProg = document.getElementById('read-progress');
  window.addEventListener('scroll', () => {
    const sy = window.scrollY;
    if (topBtn) topBtn.hidden = sy < 320;
    if (readProg) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      readProg.style.width = (max > 0 ? Math.min(100, (sy / max) * 100) : 0) + '%';
    }
  }, { passive: true });
  if (topBtn) topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
    lang = b.dataset.lang; try { localStorage.setItem('lang', lang); } catch (e) {} render(); langHooks.forEach(f => f());
  }));
  langHooks.push(() => updatePager());
  addEventListener('hashchange', route);
  if (location.hash === '#thanks') { history.replaceState(null, '', '#feedback'); document.getElementById('thanks-box').hidden = false; }
  if (location.hash === '#joined') { history.replaceState(null, '', '#join'); document.getElementById('join-thanks').hidden = false; }
  route();
  initCalc();
  updateSessions();
  setInterval(updateSessions, 1000);



  /* ---------- Smart One-at-a-Time Accordion & 3D Focus Reader ---------- */
  let readerList = [], readerIdx = 0, readerFont = 17;
  const rModal = document.getElementById('reader-modal');
  const rBadge = document.getElementById('r-badge');
  const rSub = document.getElementById('r-sub');
  const rTitle = document.getElementById('r-title');
  const rMedia = document.getElementById('r-media');
  const rText = document.getElementById('r-text');
  const rPrev = document.getElementById('r-prev');
  const rNext = document.getElementById('r-next');
  const rDoneWrap = document.getElementById('r-done-wrap');
  const rDone = document.getElementById('r-done');
  const rDoneLbl = document.getElementById('r-done-lbl');

  function openReader(list, idx) {
    if (!rModal || !list.length) return;
    readerList = list;
    readerIdx = Math.max(0, Math.min(idx, list.length - 1));
    drawReader();
    rModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeReader() {
    if (!rModal) return;
    rModal.hidden = true;
    document.body.style.overflow = '';
  }
  function drawReader() {
    const it = readerList[readerIdx];
    if (!it) return;
    rBadge.textContent = it.badge + '  ·  ' + (readerIdx + 1) + ' / ' + readerList.length;
    rSub.textContent = it.sub || '';
    rTitle.textContent = it.title || '';
    rMedia.replaceChildren();
    if (it.image) {
      const im = el('img', 'reader-img'); im.src = img(it.image); im.alt = '';
      rMedia.append(im);
    }
    rText.replaceChildren();
    rText.style.fontSize = readerFont + 'px';
    String(it.text || '').split(/\n\s*\n/).filter(Boolean).forEach(par => rText.append(el('p', null, par.trim())));
    if (rPrev) {
      rPrev.disabled = readerIdx <= 0;
      rPrev.textContent = lang === 'my' ? '← အရှေ့ခန်း' : lang === 'ko' ? '← 이전' : '← Prev';
    }
    if (rNext) {
      rNext.disabled = readerIdx >= readerList.length - 1;
      rNext.textContent = lang === 'my' ? 'နောက်တစ်ခန်း →' : lang === 'ko' ? '다음 →' : 'Next →';
    }
    if (it.progKey && rDoneWrap && rDone) {
      rDoneWrap.hidden = false;
      rDone.checked = !!progress[it.progKey];
      if (rDoneLbl) rDoneLbl.textContent = t(get(S, 'ui.mark_done')) || 'Done';
      rDone.onchange = () => {
        progress[it.progKey] = rDone.checked;
        storeSet('km_progress', progress);
        if (it.progBoxId) renderProgressBar(it.progBoxId, it.progPrefix, it.progTotal);
        const domItem = it.domId && document.getElementById(it.domId);
        if (domItem) {
          domItem.classList.toggle('done', rDone.checked);
          const cb = domItem.querySelector('input[type="checkbox"]');
          if (cb) cb.checked = rDone.checked;
        }
      };
    } else if (rDoneWrap) {
      rDoneWrap.hidden = true;
    }
    const rb = document.getElementById('r-body');
    if (rb) rb.scrollTop = 0;
  }

  const rCloseBtn = document.getElementById('r-close');
  const rDec = document.getElementById('r-dec');
  const rInc = document.getElementById('r-inc');
  if (rCloseBtn) rCloseBtn.addEventListener('click', closeReader);
  if (rModal) rModal.addEventListener('click', e => { if (e.target === rModal) closeReader(); });
  if (rPrev) rPrev.addEventListener('click', () => { if (readerIdx > 0) { readerIdx--; drawReader(); } });
  if (rNext) rNext.addEventListener('click', () => { if (readerIdx < readerList.length - 1) { readerIdx++; drawReader(); } });
  if (rDec) rDec.addEventListener('click', () => { readerFont = Math.max(14, readerFont - 1.5); if (rText) rText.style.fontSize = readerFont + 'px'; });
  if (rInc) rInc.addEventListener('click', () => { readerFont = Math.min(24, readerFont + 1.5); if (rText) rText.style.fontSize = readerFont + 'px'; });
  document.addEventListener('keydown', e => {
    if (!rModal || rModal.hidden) return;
    if (e.key === 'Escape') closeReader();
    else if (e.key === 'ArrowLeft' && readerIdx > 0) { readerIdx--; drawReader(); }
    else if (e.key === 'ArrowRight' && readerIdx < readerList.length - 1) { readerIdx++; drawReader(); }
  });

  function bindSmartAccordion() {
    ['path', 'topics', 'home-stack', 'tech-stack'].forEach(cid => {
      const container = document.getElementById(cid);
      if (!container) return;
      const dets = Array.from(container.querySelectorAll('details'));
      dets.forEach(d => {
        if (d.dataset.accBound) return;
        d.dataset.accBound = '1';
        d.addEventListener('toggle', () => {
          if (d.open) {
            dets.forEach(other => { if (other !== d && other.open) other.open = false; });
            const tc = d.closest('.tilt-ready');
            if (tc) tc.style.transform = '';
          }
        });
      });
    });
  }

  /* ---------- 3D Interactive Tilt + Glare & Live 3D Particle Mesh ---------- */
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  function bind3DTilt() {
    if (reducedMotion || !finePointer) return;
    const targets = document.querySelectorAll('.tilt-3d, .stack-card, .track, .creds > div, .pr, .about img, .roles li, .path > li, .post, .box, .wf-card, .sess-card, .kpi, .clist li');
    targets.forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.classList.add('tilt-ready');
      card.addEventListener('mousemove', e => {
        if (card.querySelector('details[open]')) { card.style.transform = ''; return; }
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const max = card.classList.contains('hero-photo') ? 10 : 7;
        const rx = (0.5 - py) * max * 2;
        const ry = (px - 0.5) * max * 2;
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(8px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  function initHero3D() {
    if (reducedMotion) return;
    const canvas = document.getElementById('hero-3d');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      W = Math.max(300, rect.width);
      H = Math.max(400, rect.height);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Generate 3D points on a rotating sphere + floating quant nodes
    const N = 46;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const phi = Math.acos(1 - 2 * (i + 0.5) / N);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 190 + (i % 3) * 38;
      pts.push({
        x: rad * Math.sin(phi) * Math.cos(theta),
        y: rad * Math.sin(phi) * Math.sin(theta),
        z: rad * Math.cos(phi),
        c: i % 3 === 0 ? '#e2c588' : i % 3 === 1 ? '#bf9d5e' : '#d8b978'
      });
    }

    let mx = 0, my = 0, tx = 0, ty = 0, ang = 0;
    window.addEventListener('mousemove', e => {
      tx = (e.clientX / window.innerWidth - 0.5) * 0.7;
      ty = (e.clientY / window.innerHeight - 0.5) * 0.5;
    }, { passive: true });

    function frame() {
      requestAnimationFrame(frame);
      if (document.hidden || canvas.parentElement.hidden) return;
      ang += 0.0032;
      mx += (tx - mx) * 0.04;
      my += (ty - my) * 0.04;
      ctx.clearRect(0, 0, W, H);

      const cx = W * 0.72, cy = H * 0.44, fov = 520;
      const cosY = Math.cos(ang + mx), sinY = Math.sin(ang + mx);
      const cosX = Math.cos(0.28 + my), sinX = Math.sin(0.28 + my);

      const proj = pts.map(p => {
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;
        const scale = fov / (fov + z2 + 260);
        return { sx: cx + x1 * scale, sy: cy + y2 * scale, z: z2, s: scale, c: p.c };
      });

      // Connect nearby 3D nodes
      ctx.lineWidth = 1;
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const dx = proj[i].sx - proj[j].sx;
          const dy = proj[i].sy - proj[j].sy;
          const dist = dx * dx + dy * dy;
          if (dist < 15500) {
            const alpha = (1 - dist / 15500) * 0.22;
            ctx.strokeStyle = `rgba(191, 157, 94, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(proj[i].sx, proj[i].sy);
            ctx.lineTo(proj[j].sx, proj[j].sy);
            ctx.stroke();
          }
        }
      }

      // Draw glowing depth-sorted nodes
      proj.sort((a, b) => b.z - a.z).forEach(p => {
        const r = Math.max(1.4, 3.6 * p.s);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = Math.min(0.9, Math.max(0.2, p.s));
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }

  initHero3D();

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
