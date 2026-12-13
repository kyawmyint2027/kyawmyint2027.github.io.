/* XAUUSD demo trading (virtual money only). Live spot price from gold-api.com, chart history from Binance PAXG/USDT. */
(function () {
  const root = document.getElementById('demo-trade');
  if (!root) return;

  const T = {
    my: { title: 'XAUUSD Demo အရောင်းအဝယ်', sub: 'ငွေအစစ် မသုံးပါ။ Demo ငွေ $10,000 နဲ့ ရွှေဈေးအစစ်ပေါ်မှာ Buy / Sell စမ်းလေ့ကျင့်နိုင်ပါတယ်။',
      live: 'Live ဈေး', sim: 'Simulated ဈေး (live ဈေး မရပါ)', lots: 'Lot', sl: 'Stop Loss (ဈေး)', tp: 'Take Profit (ဈေး)', opt: 'မထည့်လည်းရ',
      buy: 'BUY', sell: 'SELL', bal: 'Balance', eq: 'Equity', mar: 'Margin', free: 'Free margin', fl: 'Floating P/L',
      pos: 'ဖွင့်ထားသော အော်ဒါများ', hist: 'ပိတ်ပြီး အော်ဒါများ', none: 'အော်ဒါ မရှိသေးပါ', type: 'အမျိုးအစား', open: 'ဝင်ဈေး', cur: 'လက်ရှိ', close: 'ပိတ်', pl: 'P/L', closeAll: 'အားလုံးပိတ်',
      reset: 'Demo account ပြန်စ', resetQ: 'Demo account ကို $10,000 နဲ့ ပြန်စမလား။', noMargin: 'Free margin မလောက်ပါ', badSL: 'SL/TP ဈေး မှားနေပါတယ်', stop: 'Stop-out: margin မလောက်လို့ အော်ဒါတွေ ပိတ်လိုက်ပါပြီ',
      byTP: 'TP', bySL: 'SL', note: 'Demo သီးသန့်ပါ။ ငွေကြေးဆိုင်ရာ အကြံပေးချက် မဟုတ်ပါ။ 1 lot = 100 oz · Spread $0.30 · Leverage 1:100 · ဈေး: gold-api.com' },
    en: { title: 'XAUUSD Demo Trading', sub: 'No real money. Practise Buy / Sell on the real gold price with a $10,000 demo balance.',
      live: 'Live price', sim: 'Simulated price (live feed unavailable)', lots: 'Lots', sl: 'Stop Loss (price)', tp: 'Take Profit (price)', opt: 'optional',
      buy: 'BUY', sell: 'SELL', bal: 'Balance', eq: 'Equity', mar: 'Margin', free: 'Free margin', fl: 'Floating P/L',
      pos: 'Open positions', hist: 'Closed trades', none: 'No trades yet', type: 'Type', open: 'Open', cur: 'Current', close: 'Close', pl: 'P/L', closeAll: 'Close all',
      reset: 'Reset demo account', resetQ: 'Reset the demo account to $10,000?', noMargin: 'Not enough free margin', badSL: 'SL/TP price is on the wrong side', stop: 'Stop-out: positions closed for lack of margin',
      byTP: 'TP', bySL: 'SL', note: 'Demo only, not financial advice. 1 lot = 100 oz · Spread $0.30 · Leverage 1:100 · Price: gold-api.com' },
    ko: { title: 'XAUUSD 데모 트레이딩', sub: '실제 돈을 쓰지 않습니다. $10,000 데모 잔고로 실제 금 시세에서 매수 / 매도를 연습하세요.',
      live: '실시간 시세', sim: '시뮬레이션 시세 (실시간 피드 없음)', lots: '랏', sl: '손절 (가격)', tp: '익절 (가격)', opt: '선택',
      buy: '매수', sell: '매도', bal: '잔고', eq: '평가금', mar: '증거금', free: '가용 증거금', fl: '평가 손익',
      pos: '보유 포지션', hist: '청산 내역', none: '거래 내역 없음', type: '유형', open: '진입가', cur: '현재가', close: '청산', pl: '손익', closeAll: '전체 청산',
      reset: '데모 계좌 초기화', resetQ: '데모 계좌를 $10,000로 초기화할까요?', noMargin: '가용 증거금 부족', badSL: '손절/익절 가격이 잘못되었습니다', stop: '스탑아웃: 증거금 부족으로 포지션 청산',
      byTP: 'TP', bySL: 'SL', note: '데모 전용이며 투자 조언이 아닙니다. 1랏 = 100oz · 스프레드 $0.30 · 레버리지 1:100 · 시세: gold-api.com' }
  };
  const L = () => T[document.documentElement.lang] || T.en;

  const SPREAD = 0.30, OZ = 100, LEV = 100, START = 10000, KEY = 'km_demo_xau';
  let acct = load();
  let price = null, prev = null, live = false, offset = 0, simTimer = null;
  let candles = []; // {t,o,h,l,c} for the selected timeframe
  const TF = { M1: ['1m', 6e4], M5: ['5m', 3e5], M15: ['15m', 9e5], M30: ['30m', 18e5], H1: ['1h', 36e5], H4: ['4h', 144e5], D1: ['1d', 864e5] };
  let tf = (() => { try { return TF[localStorage.getItem('km_demo_tf')] ? localStorage.getItem('km_demo_tf') : 'M15'; } catch (e) { return 'M15'; } })();
  let lastAt = null;
  let msgTimer;

  function load() {
    try { const a = JSON.parse(localStorage.getItem(KEY)); if (a && typeof a.balance === 'number') return a; } catch (e) {}
    return { balance: START, positions: [], history: [], id: 1 };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(acct)); } catch (e) {} }

  const $ = s => root.querySelector(s);
  const fmt = (n, d = 2) => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const px = n => n.toFixed(2);
  const bid = () => price - SPREAD / 2, ask = () => price + SPREAD / 2;
  const pl = p => (p.side === 'buy' ? bid() - p.open : p.open - ask()) * OZ * p.lots;
  const margin = () => acct.positions.reduce((s, p) => s + (p.lots * OZ * p.open) / LEV, 0);
  const floating = () => price == null ? 0 : acct.positions.reduce((s, p) => s + pl(p), 0);

  /* ---------- UI ---------- */
  root.innerHTML = `
    <div class="dt-head">
      <div><h2 class="dt-title"></h2><p class="note dt-sub"></p></div>
      <span class="dt-badge">DEMO</span>
    </div>
    <div class="dt-card">
      <div class="dt-quote">
        <div class="dt-sym">XAUUSD <small class="dt-feed"><i></i><span></span></small><small class="dt-time"></small></div>
        <div class="dt-prices">
          <div class="dt-px sell"><small>BID</small><b class="dt-bid">—</b></div>
          <div class="dt-px buy"><small>ASK</small><b class="dt-ask">—</b></div>
        </div>
      </div>
      <div class="dt-tf">${Object.keys(TF).map(k => `<button type="button" data-tf="${k}">${k}</button>`).join('')}</div>
      <canvas class="dt-chart" height="220"></canvas>
      <div class="dt-order">
        <label><span class="l-lots"></span>
          <div class="dt-step"><button type="button" data-step="-0.01">−</button><input class="dt-lots" type="number" min="0.01" max="10" step="0.01" value="0.10"><button type="button" data-step="0.01">+</button></div>
        </label>
        <label><span class="l-sl"></span><input class="dt-sl" type="number" step="0.01" inputmode="decimal"></label>
        <label><span class="l-tp"></span><input class="dt-tp" type="number" step="0.01" inputmode="decimal"></label>
        <button type="button" class="dt-btn sell" data-side="sell"><span class="l-sell"></span><b class="dt-bid">—</b></button>
        <button type="button" class="dt-btn buy" data-side="buy"><span class="l-buy"></span><b class="dt-ask">—</b></button>
      </div>
      <p class="dt-msg" hidden></p>
      <div class="dt-acct">
        <div><small class="l-bal"></small><b class="a-bal"></b></div>
        <div><small class="l-eq"></small><b class="a-eq"></b></div>
        <div><small class="l-mar"></small><b class="a-mar"></b></div>
        <div><small class="l-free"></small><b class="a-free"></b></div>
        <div><small class="l-fl"></small><b class="a-fl"></b></div>
      </div>
      <div class="dt-tbl-head"><h3 class="l-pos"></h3><button type="button" class="mini-btn dt-closeall l-closeAll"></button></div>
      <div class="dt-tbl dt-positions"></div>
      <details class="dt-hist"><summary class="l-hist"></summary><div class="dt-tbl dt-history"></div></details>
      <div class="dt-foot"><p class="note l-note"></p><button type="button" class="mini-btn danger dt-reset l-reset"></button></div>
    </div>`;

  function texts() {
    const t = L();
    $('.dt-title').textContent = t.title; $('.dt-sub').textContent = t.sub;
    for (const k of ['lots', 'sl', 'tp', 'sell', 'buy', 'bal', 'eq', 'mar', 'free', 'fl', 'pos', 'hist', 'closeAll', 'reset', 'note'])
      root.querySelectorAll('.l-' + k).forEach(e => (e.textContent = t[k]));
    $('.dt-sl').placeholder = t.opt; $('.dt-tp').placeholder = t.opt;
    feedLabel(); markTf(); renderTables();
  }
  function markTf() { root.querySelectorAll('[data-tf]').forEach(b => b.classList.toggle('on', b.dataset.tf === tf)); }
  function feedLabel() {
    const f = $('.dt-feed'); f.classList.toggle('sim', !live);
    f.querySelector('span').textContent = live ? L().live : L().sim;
  }
  function flash(text) {
    const m = $('.dt-msg'); m.textContent = text; m.hidden = false;
    clearTimeout(msgTimer); msgTimer = setTimeout(() => (m.hidden = true), 4000);
  }

  function row(cells, cls) { const d = document.createElement('div'); d.className = 'dt-row ' + (cls || ''); cells.forEach(c => { const s = document.createElement('span'); if (c instanceof Node) s.append(c); else s.textContent = c; d.append(s); }); return d; }
  function renderTables() {
    const t = L();
    const pos = $('.dt-positions'); pos.replaceChildren();
    pos.append(row([t.type, t.lots, t.open, 'SL / TP', t.cur, t.pl, ''], 'th'));
    if (!acct.positions.length) pos.append(row([t.none], 'empty'));
    acct.positions.forEach(p => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'dt-x'; b.textContent = t.close; b.onclick = () => closePos(p.id);
      const r = row([p.side.toUpperCase(), p.lots.toFixed(2), px(p.open), (p.sl ? px(p.sl) : '—') + ' / ' + (p.tp ? px(p.tp) : '—'), '', '', b], p.side);
      r.dataset.id = p.id; pos.append(r);
    });
    $('.dt-closeall').hidden = acct.positions.length < 2;
    const h = $('.dt-history'); h.replaceChildren();
    h.append(row([t.type, t.lots, t.open, t.close, t.pl], 'th'));
    if (!acct.history.length) h.append(row([t.none], 'empty'));
    acct.history.slice(-30).reverse().forEach(x => h.append(row([x.side.toUpperCase() + (x.by ? ' · ' + x.by : ''), x.lots.toFixed(2), px(x.open), px(x.close), fmt(x.pl)], x.pl >= 0 ? 'win' : 'loss')));
    tick();
  }

  function tick() {
    if (price == null) return;
    root.querySelectorAll('.dt-bid').forEach(e => (e.textContent = px(bid())));
    root.querySelectorAll('.dt-ask').forEach(e => (e.textContent = px(ask())));
    const dir = prev == null ? 0 : Math.sign(price - prev);
    root.querySelectorAll('.dt-px b').forEach(e => { e.classList.toggle('up', dir > 0); e.classList.toggle('down', dir < 0); });
    const fl = floating(), m = margin(), eq = acct.balance + fl;
    $('.a-bal').textContent = fmt(acct.balance); $('.a-eq').textContent = fmt(eq); $('.a-mar').textContent = fmt(m);
    $('.a-free').textContent = fmt(eq - m);
    const af = $('.a-fl'); af.textContent = fmt(fl); af.className = 'a-fl ' + (fl > 0 ? 'pos' : fl < 0 ? 'neg' : '');
    acct.positions.forEach(p => {
      const r = root.querySelector(`.dt-positions .dt-row[data-id="${p.id}"]`); if (!r) return;
      const v = pl(p); r.children[4].textContent = px(p.side === 'buy' ? bid() : ask());
      r.children[5].textContent = fmt(v); r.children[5].className = v > 0 ? 'pos' : v < 0 ? 'neg' : '';
    });
  }

  /* ---------- trading ---------- */
  function openPos(side) {
    if (price == null) return;
    const t = L();
    let lots = Math.round(parseFloat($('.dt-lots').value) * 100) / 100;
    if (!(lots >= 0.01)) lots = 0.01; if (lots > 10) lots = 10; $('.dt-lots').value = lots.toFixed(2);
    const sl = parseFloat($('.dt-sl').value) || null, tp = parseFloat($('.dt-tp').value) || null;
    const entry = side === 'buy' ? ask() : bid();
    if ((sl && (side === 'buy' ? sl >= bid() : sl <= ask())) || (tp && (side === 'buy' ? tp <= entry : tp >= entry))) return flash(t.badSL);
    const need = (lots * OZ * entry) / LEV, eq = acct.balance + floating();
    if (need > eq - margin()) return flash(t.noMargin);
    acct.positions.push({ id: acct.id++, side, lots, open: entry, sl, tp, at: Date.now() });
    save(); renderTables();
  }
  function closePos(id, by) {
    const i = acct.positions.findIndex(p => p.id === id); if (i < 0 || price == null) return;
    const p = acct.positions[i], v = pl(p);
    acct.balance = Math.round((acct.balance + v) * 100) / 100;
    acct.history.push({ side: p.side, lots: p.lots, open: p.open, close: p.side === 'buy' ? bid() : ask(), pl: v, by: by || '', at: Date.now() });
    if (acct.history.length > 200) acct.history.shift();
    acct.positions.splice(i, 1); save(); renderTables();
  }
  function checkStops() {
    const t = L();
    for (const p of [...acct.positions]) {
      const exit = p.side === 'buy' ? bid() : ask();
      if (p.sl && (p.side === 'buy' ? exit <= p.sl : exit >= p.sl)) closePos(p.id, t.bySL);
      else if (p.tp && (p.side === 'buy' ? exit >= p.tp : exit <= p.tp)) closePos(p.id, t.byTP);
    }
    const m = margin();
    if (m > 0 && (acct.balance + floating()) / m < 0.5) { [...acct.positions].forEach(p => closePos(p.id, 'SO')); flash(t.stop); }
  }

  root.addEventListener('click', e => {
    const s = e.target.closest('[data-step]');
    if (s) { const i = $('.dt-lots'); i.value = Math.min(10, Math.max(0.01, (parseFloat(i.value) || 0) + parseFloat(s.dataset.step))).toFixed(2); return; }
    const f = e.target.closest('[data-tf]');
    if (f) { tf = f.dataset.tf; try { localStorage.setItem('km_demo_tf', tf); } catch (e2) {} markTf(); candles = []; draw(); history(); return; }
    const b = e.target.closest('.dt-btn'); if (b) return openPos(b.dataset.side);
    if (e.target.closest('.dt-closeall')) return [...acct.positions].forEach(p => closePos(p.id));
    if (e.target.closest('.dt-reset') && confirm(L().resetQ)) { acct = { balance: START, positions: [], history: [], id: 1 }; save(); renderTables(); }
  });

  const pad2 = n => String(n).padStart(2, '0');
  const hms = d => pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  function showTime() {
    const e = root.querySelector('.dt-time'); if (!e || !lastAt) return;
    const off = -lastAt.getTimezoneOffset(), sign = off >= 0 ? '+' : '-';
    const tz = 'UTC' + sign + pad2(Math.floor(Math.abs(off) / 60)) + (Math.abs(off) % 60 ? ':' + pad2(Math.abs(off) % 60) : '');
    e.textContent = '🕒 ' + lastAt.toLocaleDateString('en-CA') + ' ' + hms(lastAt) + ' (' + tz + ')';
  }
  /* ---------- price feed ---------- */
  function onPrice(p, at) {
    if (!(p > 100)) return;
    prev = price; price = p; lastAt = new Date(at || Date.now()); showTime();
    const now = Date.now(), m = Math.floor(now / TF[tf][1]) * TF[tf][1], last = candles[candles.length - 1];
    if (last && last.t === m) { last.h = Math.max(last.h, p); last.l = Math.min(last.l, p); last.c = p; }
    else { candles.push({ t: m, o: last ? last.c : p, h: p, l: p, c: p }); if (candles.length > 150) candles.shift(); }
    checkStops(); tick(); draw();
  }
  async function poll() {
    try {
      const r = await fetch('https://api.gold-api.com/price/XAU', { cache: 'no-store' });
      const j = await r.json();
      if (j && j.price > 100) { stopSim(); if (!live) { live = true; feedLabel(); } onPrice(+j.price, j.updatedAt && Date.parse(j.updatedAt) || undefined); return; }
      throw new Error('bad');
    } catch (e) {
      try { // backup: PAXG (1 token = 1 oz gold) adjusted by last known offset
        const r = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=PAXGUSDT');
        const j = await r.json(); if (j && +j.price > 100) { stopSim(); if (!live) { live = true; feedLabel(); } onPrice(+j.price + offset); return; }
      } catch (e2) {}
      if (live || price == null) { live = false; feedLabel(); startSim(); }
    }
  }
  function startSim() {
    if (simTimer) return; if (price == null) onPrice(3700);
    simTimer = setInterval(() => onPrice(price + (Math.random() - 0.5) * 0.8), 1000);
  }
  function stopSim() { if (simTimer) { clearInterval(simTimer); simTimer = null; } }

  let histReq = 0;
  async function history() {
    const my = ++histReq, want = tf;
    try {
      const [k, g] = await Promise.all([
        fetch('https://api.binance.com/api/v3/klines?symbol=PAXGUSDT&interval=' + TF[tf][0] + '&limit=150').then(r => r.json()),
        fetch('https://api.gold-api.com/price/XAU', { cache: 'no-store' }).then(r => r.json()).catch(() => null)
      ]);
      if (my !== histReq || want !== tf || !Array.isArray(k) || !k.length) return;
      const lastPax = +k[k.length - 1][4];
      offset = g && g.price > 100 ? g.price - lastPax : 0;
      candles = k.map(x => ({ t: x[0], o: +x[1] + offset, h: +x[2] + offset, l: +x[3] + offset, c: +x[4] + offset }));
      if (g && g.price > 100) { live = true; feedLabel(); onPrice(+g.price); } else draw();
    } catch (e) {}
  }

  /* ---------- chart ---------- */
  const cv = $('.dt-chart'), ctx = cv.getContext('2d');
  function draw() {
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (!W) return;
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const data = candles.slice(-Math.max(20, Math.floor((W - 60) / 7)));
    if (!data.length) return;
    let hi = Math.max(...data.map(c => c.h)), lo = Math.min(...data.map(c => c.l));
    acct.positions.forEach(p => { hi = Math.max(hi, p.open); lo = Math.min(lo, p.open); });
    const pad = (hi - lo) * 0.12 || 1; hi += pad; lo -= pad;
    const R = 58, y = v => 8 + (H - 30) * (1 - (v - lo) / (hi - lo)), slots = Math.max(data.length, Math.floor((W - R) / 7)), cw = (W - R) / slots, x0 = (slots - data.length) * cw;
    ctx.font = '11px JetBrains Mono, monospace'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) { // grid
      const v = lo + (hi - lo) * (i / 4), yy = y(v);
      ctx.strokeStyle = 'rgba(191,157,94,.12)'; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W - R, yy); ctx.stroke();
      ctx.fillStyle = 'rgba(236,214,156,.55)'; ctx.fillText(v.toFixed(2), W - R + 6, yy);
    }
    ctx.fillStyle = 'rgba(236,214,156,.5)'; ctx.textAlign = 'center';
    const every = Math.max(1, Math.round((tf === 'H1' || tf === 'H4' ? 90 : 70) / cw));
    data.forEach((c, i) => { if ((data.length - 1 - i) % every === 0 && x0 + i * cw + cw / 2 > 20) { const d = new Date(c.t); ctx.fillText(tf === 'D1' ? pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()) : tf === 'H4' || tf === 'H1' ? pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + 'h' : pad2(d.getHours()) + ':' + pad2(d.getMinutes()), x0 + i * cw + cw / 2, H - 9); } });
    ctx.textAlign = 'left';
    data.forEach((c, i) => {
      const x = x0 + i * cw + cw / 2, up = c.c >= c.o;
      ctx.strokeStyle = ctx.fillStyle = up ? '#e9c27a' : '#8a5a2b';
      ctx.beginPath(); ctx.moveTo(x, y(c.h)); ctx.lineTo(x, y(c.l)); ctx.stroke();
      const top = y(Math.max(c.o, c.c)), bh = Math.max(1, Math.abs(y(c.o) - y(c.c)));
      ctx.fillRect(x - Math.max(1, cw * 0.32), top, Math.max(2, cw * 0.64), bh);
    });
    acct.positions.forEach(p => { // entry lines
      const yy = y(p.open); ctx.setLineDash([4, 4]); ctx.strokeStyle = p.side === 'buy' ? 'rgba(110,210,140,.8)' : 'rgba(240,110,100,.8)';
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W - R, yy); ctx.stroke(); ctx.setLineDash([]);
    });
    if (price != null) { // current price tag
      const yy = y(price); ctx.strokeStyle = 'rgba(255,230,160,.7)'; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W - R, yy); ctx.stroke();
      ctx.fillStyle = '#e9c27a'; ctx.fillRect(W - R, yy - 9, R, 18); ctx.fillStyle = '#1c1208'; ctx.fillText(price.toFixed(2), W - R + 5, yy);
    }
  }
  addEventListener('resize', draw);

  /* ---------- start / pause with the Tools view ---------- */
  let pollTimer = null;
  function active() { return !root.closest('[hidden]') && document.visibilityState === 'visible'; }
  function sync() {
    if (active() && !pollTimer) { poll(); pollTimer = setInterval(poll, 5000); setTimeout(draw, 50); }
    else if (!active() && pollTimer) { clearInterval(pollTimer); pollTimer = null; stopSim(); }
  }
  addEventListener('hashchange', () => setTimeout(sync, 80));
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(texts).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  texts(); history().then(sync); sync();
})();
