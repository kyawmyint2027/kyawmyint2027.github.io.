/* Interactive chart for the XAUUSD demo: pan, pinch/wheel zoom, full screen, indicators and drawing tools. No libraries.
   KMChart(box, {candles(), price(), positions(), tfMs(), tfName(), older(), digits}) -> {draw, prepended(n), appended(), reset, setLang} */
window.KMChart = function (box, api) {
  const KEY = 'km_demo_chart', TXT = {
    my: { ind: 'Indicator', draw: 'ဆွဲမယ်', full: 'မျက်နှာပြင်အပြည့်', exit: 'ပြန်ထွက်', type: 'Chart ပုံစံ', reset: 'မူလအတိုင်း', zin: 'ချဲ့', zout: 'ချုံ့', over: 'Chart ပေါ်မှာ ပြမယ်', sub: 'အောက်မှာ သီးသန့်ပြမယ်', color: 'Candle အရောင်', gold: 'ရွှေရောင်', gr: 'အစိမ်း / အနီ', off: 'Indicator အားလုံးပိတ်', candle: 'Candle', ha: 'Heikin Ashi', line: 'မျဉ်း', cursor: 'ရွှေ့/ကြည့်', trend: 'Trend line', ray: 'Ray', hline: 'အလျားလိုက်မျဉ်း', rect: 'လေးထောင့်', fib: 'Fibonacci', del: 'ရွေးထားတာ ဖျက်', clear: 'ဆွဲထားတာ အားလုံးဖျက်', hint2: 'အမှတ် ၂ ခုကြား ဖိဆွဲပါ', hint1: 'ထားချင်တဲ့ဈေးကို နှိပ်ပါ', close: 'ပိတ်', clearQ: 'ထပ်နှိပ်ရင် အားလုံးဖျက်မယ်' },
    en: { ind: 'Indicators', draw: 'Draw', full: 'Full screen', exit: 'Exit', type: 'Chart type', reset: 'Reset view', zin: 'Zoom in', zout: 'Zoom out', over: 'On the chart', sub: 'In a panel below', color: 'Candle colours', gold: 'Gold', gr: 'Green / red', off: 'Turn all off', candle: 'Candles', ha: 'Heikin Ashi', line: 'Line', cursor: 'Move / look', trend: 'Trend line', ray: 'Ray', hline: 'Horizontal line', rect: 'Rectangle', fib: 'Fibonacci', del: 'Delete selected', clear: 'Delete all drawings', hint2: 'Press and drag between two points', hint1: 'Tap the price for the line', close: 'Close', clearQ: 'Press again to delete all' },
    ko: { ind: '지표', draw: '그리기', full: '전체 화면', exit: '나가기', type: '차트 종류', reset: '초기 보기', zin: '확대', zout: '축소', over: '차트 위에 표시', sub: '아래 패널에 표시', color: '캔들 색상', gold: '골드', gr: '초록 / 빨강', off: '모두 끄기', candle: '캔들', ha: '하이킨 아시', line: '라인', cursor: '이동 / 보기', trend: '추세선', ray: '레이', hline: '수평선', rect: '사각형', fib: '피보나치', del: '선택 삭제', clear: '그림 모두 삭제', hint2: '두 점 사이를 누른 채 끄세요', hint1: '선을 놓을 가격을 누르세요', close: '닫기', clearQ: '한 번 더 누르면 모두 삭제됩니다' } };
  const t = () => TXT[document.documentElement.lang] || TXT.en;
  /* id: label, where, colours, parameters [name, default, min, max] */
  const IND = {
    ma1: ['MA', 'over', ['#6fb7ff'], [['', 20, 2, 400]]], ma2: ['MA', 'over', ['#ff8f6b'], [['', 50, 2, 400]]], ema1: ['EMA', 'over', ['#7fe0a4'], [['', 12, 2, 400]]], ema2: ['EMA', 'over', ['#e88cff'], [['', 26, 2, 400]]],
    bb: ['Bollinger Bands', 'over', ['#9ec1ff'], [['', 20, 5, 200], ['σ', 2, .5, 5]]], st: ['Supertrend', 'over', ['#4fc07c', '#e0705f'], [['ATR', 10, 2, 100], ['×', 3, .5, 10]]], sar: ['Parabolic SAR', 'over', ['#ffe38a'], [['', .02, .005, .1], ['max', .2, .05, .5]]], ichi: ['Ichimoku', 'over', ['#6fb7ff', '#ff8f6b'], [['', 9, 3, 60], ['', 26, 5, 120], ['', 52, 10, 240]]],
    rsi: ['RSI', 'sub', ['#e88cff'], [['', 14, 2, 100]]], macd: ['MACD', 'sub', ['#6fb7ff', '#ff8f6b'], [['', 12, 2, 100], ['', 26, 3, 200], ['', 9, 2, 60]]], stoch: ['Stochastic', 'sub', ['#6fb7ff', '#ff8f6b'], [['K', 14, 3, 100], ['D', 3, 1, 20]]], atr: ['ATR', 'sub', ['#ffe38a'], [['', 14, 2, 100]]] };
  const S = { type: 'candle', pal: 'gold', on: {}, par: {}, draws: [] };
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (['candle', 'ha', 'line'].includes(o.type)) S.type = o.type; if (o.pal === 'gr') S.pal = 'gr'; for (const k in IND) { if (o.on && o.on[k]) S.on[k] = true; const p = o.par && o.par[k]; if (Array.isArray(p)) S.par[k] = p; } if (Array.isArray(o.draws)) S.draws = o.draws.filter(d => d && ['trend', 'ray', 'hline', 'rect', 'fib'].includes(d.k) && Array.isArray(d.p) && d.p.length && d.p.every(q => isFinite(q.t) && isFinite(q.v))).slice(0, 100); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const par = k => IND[k][3].map((p, i) => { const v = S.par[k] && +S.par[k][i]; return v >= p[2] && v <= p[3] ? v : p[1]; });
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), $ = s => box.querySelector(s), two = n => String(n).padStart(2, '0');

  /* ---------- interface ---------- */
  const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const IC = { ind: 'M3 17l5-6 4 4 8-10M3 21h18', draw: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', candle: 'M7 3v4M7 15v5M5 7h4v8H5zM17 4v5M17 16v4M15 9h4v7h-4z', zin: 'M12 5v14M5 12h14', zout: 'M5 12h14', reset: 'M4 12a8 8 0 1 0 3-6.200M4 4v5h5', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', exit: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' };
  const bar = document.createElement('div'); bar.className = 'kc-bar';
  bar.innerHTML = `<button type="button" data-c="type">${I(IC.candle)}</button><button type="button" data-c="ind">${I(IC.ind)}<span class="k-ind"></span></button><button type="button" data-c="draw">${I(IC.draw)}<span class="k-draw"></span></button><button type="button" data-c="bell">${I(IC.bell)}</button><i></i><button type="button" data-c="zout">${I(IC.zout)}</button><button type="button" data-c="zin">${I(IC.zin)}</button><button type="button" data-c="reset">${I(IC.reset)}</button><button type="button" data-c="full" class="kc-full">${I(IC.full)}<span class="k-full"></span></button>`;
  $('.kc-top').append(bar); const al = api.alerts; al.button(bar.querySelector('[data-c=bell]'));
  const wrap = $('.kc-wrap'), cv = $('canvas'), g = cv.getContext('2d'), pop = document.createElement('div'), hint = document.createElement('div');
  pop.className = 'kc-pop'; pop.hidden = true; hint.className = 'kc-hint'; hint.hidden = true; wrap.append(pop, hint);
  let menu = '', tool = '', sel = -1, sure = false;
  function labels() {
    const x = t(); $('.k-ind').textContent = x.ind; $('.k-draw').textContent = x.draw; $('.k-full').textContent = full ? x.exit : x.full;
    for (const k of ['type', 'ind', 'draw', 'zin', 'zout', 'reset']) { const b = bar.querySelector(`[data-c=${k}]`); b.title = x[k]; b.setAttribute('aria-label', x[k]); }
    const bl = bar.querySelector('[data-c=bell]'); bl.title = al.title(); bl.setAttribute('aria-label', bl.title);
    const f = bar.querySelector('[data-c=full]'); f.title = full ? x.exit : x.full; f.setAttribute('aria-label', f.title); f.querySelector('path').setAttribute('d', full ? IC.exit : IC.full);
    bar.querySelector('[data-c=ind]').classList.toggle('on', Object.keys(S.on).length > 0); bar.querySelector('[data-c=draw]').classList.toggle('on', !!tool);
    cv.setAttribute('aria-label', 'XAUUSD ' + api.tfName());
    hint.hidden = !tool; hint.textContent = tool === 'hline' ? x.hint1 : x.hint2; wrap.classList.toggle('drawing', !!tool); if (menu) panel();
  }
  function panel() {
    const x = t(); pop.hidden = !menu; if (!menu) return; const b = (a, l, on, c) => `<button type="button" data-p="${a}" class="${on ? 'on' : ''} ${c || ''}" aria-pressed="${!!on}">${l}</button>`;
    let h = `<div class="kc-ph"><b>${menu === 'ind' ? x.ind : menu === 'draw' ? x.draw : menu === 'bell' ? al.title() : x.type}</b><button type="button" data-p="x" aria-label="${x.close}">✕</button></div>`;
    if (menu === 'bell') h += al.html();
    if (menu === 'type') h += `<div class="kc-g">${['candle', 'ha', 'line'].map(k => b('t:' + k, x[k], S.type === k)).join('')}</div><h4>${x.color}</h4><div class="kc-g">${b('c:gold', x.gold, S.pal === 'gold')}${b('c:gr', x.gr, S.pal === 'gr')}</div>`;
    if (menu === 'draw') h += `<div class="kc-g">${b('d:', x.cursor, !tool)}${['trend', 'ray', 'hline', 'rect', 'fib'].map(k => b('d:' + k, x[k], tool === k)).join('')}</div><div class="kc-g">${sel >= 0 ? b('del', x.del, 0, 'red') : ''}${S.draws.length ? b('clear', sure ? x.clearQ : x.clear, 0, 'red') : ''}</div>`;
    if (menu === 'ind') { for (const w of ['over', 'sub']) h += `<h4>${x[w]}</h4>` + Object.keys(IND).filter(k => IND[k][1] === w).map(k => { const v = par(k); return `<div class="kc-i"><label><input type="checkbox" id="kc-${k}" data-i="${k}" ${S.on[k] ? 'checked' : ''}><i style="background:${IND[k][2][0]}"></i>${IND[k][0]}</label><span>${IND[k][3].map((p, i) => `<input type="number" inputmode="decimal" id="kc-${k}-${i}" data-n="${k}:${i}" aria-label="${IND[k][0]} ${p[0] || i + 1}" min="${p[2]}" max="${p[3]}" step="any" value="${v[i]}">`).join('')}</span></div>`; }).join(''); if (Object.keys(S.on).length) h += `<div class="kc-g">${b('off', x.off)}</div>`; }
    const y = pop.scrollTop; pop.innerHTML = h; pop.scrollTop = y;
  }
  const open = m => { menu = menu === m ? '' : m; sure = false; panel(); };
  bar.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c;
    if (c === 'zin') zoom(1.35, plotW * .75); else if (c === 'zout') zoom(1 / 1.35, plotW * .75); else if (c === 'reset') reset(); else if (c === 'full') setFull(!full); else open(c); };
  pop.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const [a, v] = b.dataset.p.split(':');
    if (a.startsWith('al-')) { if (al.press(a, pop)) panel(); return; }
    if (a === 'x') menu = ''; else if (a === 't') { S.type = v; menu = ''; } else if (a === 'c') S.pal = v; else if (a === 'd') { tool = v; sel = -1; menu = ''; } else if (a === 'del') { S.draws.splice(sel, 1); sel = -1; } else if (a === 'clear') { if (!sure) { sure = true; return panel(); } S.draws = []; sel = -1; sure = false; menu = ''; } else if (a === 'off') S.on = {};
    save(); stamp = ''; panel(); labels(); size(); draw(); };
  pop.onchange = e => { const q = e.target.dataset.al; if (q) { if (q === 'pa' || q === 'news') { al.set(q, e.target.checked); draw(); } return; } const i = e.target.dataset.i, n = e.target.dataset.n; if (i) { if (e.target.checked) S.on[i] = true; else delete S.on[i]; } if (n) { const [k, j] = n.split(':'), p = IND[k][3][j], v = +e.target.value, a = par(k); a[j] = isFinite(v) && v ? clamp(p[2] >= 1 && p[1] >= 2 && k !== 'bb' && k !== 'st' || j === '0' && p[1] >= 2 ? Math.round(v) : v, p[2], p[3]) : p[1]; S.par[k] = a; S.on[k] = true; } save(); stamp = ''; labels(); size(); draw(); const f = n && document.getElementById('kc-' + n.replace(':', '-')); if (f) f.focus({ preventScroll: true }); };

  /* ---------- numbers ---------- */
  const sma = (a, n) => { const o = Array(a.length).fill(null); let s = 0, k = 0; a.forEach((v, i) => { if (v == null) return; s += v; k++; if (k > n) { s -= a[i - n]; k = n; } if (k === n) o[i] = s / n; }); return o; };
  const ema = (a, n) => { const o = Array(a.length).fill(null), m = 2 / (n + 1); let e = null, s = 0, k = 0; a.forEach((v, i) => { if (v == null) return; if (e === null) { s += v; if (++k === n) o[i] = e = s / n; } else o[i] = e = v * m + e * (1 - m); }); return o; };
  const wild = (a, n) => { const o = Array(a.length).fill(null); let e = null, s = 0, k = 0; a.forEach((v, i) => { if (v == null) return; if (e === null) { s += v; if (++k === n) o[i] = e = s / n; } else o[i] = e = (e * (n - 1) + v) / n; }); return o; };
  const tr = d => d.map((c, i) => i ? Math.max(c.h - c.l, Math.abs(c.h - d[i - 1].c), Math.abs(c.l - d[i - 1].c)) : c.h - c.l);
  const ext = (d, n, f) => d.map((c, i) => { if (i < n - 1) return null; let h = -1e9, l = 1e9; for (let j = i - n + 1; j <= i; j++) { h = Math.max(h, d[j].h); l = Math.min(l, d[j].l); } return f(h, l, c); });
  const CALC = {
    ma1: (d, c, p) => ({ a: sma(c, p[0]) }), ma2: (d, c, p) => ({ a: sma(c, p[0]) }), ema1: (d, c, p) => ({ a: ema(c, p[0]) }), ema2: (d, c, p) => ({ a: ema(c, p[0]) }),
    bb: (d, c, [n, k]) => { const m = sma(c, n), u = [], l = []; m.forEach((v, i) => { if (v == null) { u.push(null); l.push(null); return; } let s = 0; for (let j = i - n + 1; j <= i; j++) s += (c[j] - v) ** 2; s = Math.sqrt(s / n) * k; u.push(v + s); l.push(v - s); }); return { a: m, u, l }; },
    st: (d, c, [n, k]) => { const A = wild(tr(d), n), a = [], up = []; let U = 0, D = 0, dir = 1, ok = false; d.forEach((x, i) => { if (A[i] == null) { a.push(null); up.push(true); return; } const m = (x.h + x.l) / 2; let u = m + k * A[i], l = m - k * A[i]; if (ok) { if (!(u < U || d[i - 1].c > U)) u = U; if (!(l > D || d[i - 1].c < D)) l = D; if (dir > 0 && x.c < l) dir = -1; else if (dir < 0 && x.c > u) dir = 1; } ok = true; U = u; D = l; a.push(dir > 0 ? l : u); up.push(dir > 0); }); return { a, up }; },
    sar: (d, c, [s, mx]) => { const a = []; if (d.length < 2) return { a: d.map(() => null) }; let up = d[1].c >= d[0].c, p = up ? d[0].l : d[0].h, e = up ? d[0].h : d[0].l, f = s; a.push(null); for (let i = 1; i < d.length; i++) { p += f * (e - p); if (up) p = Math.min(p, d[i - 1].l, i > 1 ? d[i - 2].l : p); else p = Math.max(p, d[i - 1].h, i > 1 ? d[i - 2].h : p); if (up ? d[i].l < p : d[i].h > p) { up = !up; p = e; e = up ? d[i].h : d[i].l; f = s; } else if (up ? d[i].h > e : d[i].l < e) { e = up ? d[i].h : d[i].l; f = Math.min(mx, f + s); } a.push(p); } return { a }; },
    ichi: (d, c, [x, y, z]) => { const m = (h, l) => (h + l) / 2, a = ext(d, x, m), b = ext(d, y, m); return { a, b, s1: a.map((v, i) => v == null || b[i] == null ? null : (v + b[i]) / 2), s2: ext(d, z, m), sh: y }; },
    rsi: (d, c, [n]) => { const u = c.map((v, i) => i ? Math.max(0, v - c[i - 1]) : null), l = c.map((v, i) => i ? Math.max(0, c[i - 1] - v) : null), U = wild(u, n), D = wild(l, n); return { a: U.map((v, i) => v == null ? null : D[i] === 0 ? (v === 0 ? 50 : 100) : 100 - 100 / (1 + v / D[i])), r: [0, 100], g: [30, 70] }; },
    macd: (d, c, [x, y, z]) => { const f = ema(c, x), s = ema(c, y), a = f.map((v, i) => v == null || s[i] == null ? null : v - s[i]), b = ema(a, z); return { a, b, hist: a.map((v, i) => b[i] == null ? null : v - b[i]), g: [0] }; },
    stoch: (d, c, [n, m]) => { const a = ext(d, n, (h, l, x) => h === l ? 50 : (x.c - l) / (h - l) * 100); return { a, b: sma(a, m), r: [0, 100], g: [20, 80] }; },
    atr: (d, c, [n]) => ({ a: wild(tr(d), n) }) };
  let data = [], calc = {}, stamp = '';
  function compute() {
    const d = api.candles(), l = d[d.length - 1], s = l ? [d.length, d[0].t, l.t, l.c, l.h, l.l, S.type].join() : ''; if (s === stamp && data.length === d.length) return; stamp = s;
    if (S.type === 'ha') { let o, c; data = d.map((x, i) => { const k = (x.o + x.h + x.l + x.c) / 4; o = i ? (o + c) / 2 : (x.o + x.c) / 2; c = k; return { t: x.t, o, c, h: Math.max(x.h, o, c), l: Math.min(x.l, o, c) }; }); } else data = d;
    const cl = d.map(x => x.c); calc = {}; for (const k in S.on) calc[k] = CALC[k](d, cl, par(k)); /* indicators always use the real candles */
  }

  /* ---------- view: `right` is the candle index at the right edge, bw the width of one candle ---------- */
  let W = 0, H = 0, R = 62, plotW = 1, mainH = 1, bw = 0, right = null, man = null, lo = 0, hi = 1, cross = null, full = false, busy = false, raf = 0, vel = 0;
  const X = i => plotW - (right - i) * bw, IX = x => right - (plotW - x) / bw, TOP = 8, Y = v => TOP + (mainH - TOP * 2) * (1 - (v - lo) / (hi - lo)), VY = y => lo + (1 - (y - TOP) / (mainH - TOP * 2)) * (hi - lo);
  const idx = tm => { const n = data.length, m = api.tfMs(); if (!n) return 0; if (tm >= data[n - 1].t) return n - 1 + (tm - data[n - 1].t) / m; if (tm <= data[0].t) return (tm - data[0].t) / m; let a = 0, b = n - 1; while (b - a > 1) { const q = (a + b) >> 1; if (data[q].t <= tm) a = q; else b = q; } return a + (tm - data[a].t) / (data[b].t - data[a].t); };
  const time = i => { const n = data.length, m = api.tfMs(); if (!n) return 0; if (i >= n - 1) return data[n - 1].t + (i - n + 1) * m; if (i <= 0) return data[0].t + i * m; const a = Math.floor(i); return data[a].t + (i - a) * (data[a + 1].t - data[a].t); };
  function keep() { const n = data.length; bw = clamp(bw || (W < 560 ? 7 : 8), 1.2, Math.max(40, plotW / 8)); if (right == null) right = n + Math.min(6, plotW / bw * .08); right = clamp(right, Math.min(n, Math.max(5, plotW / bw * .3)), n + plotW / bw * .7); }
  function zoom(k, x) { const i = IX(x); bw = clamp(bw * k, 1.2, Math.max(40, plotW / 8)); right = i + (plotW - x) / bw; keep(); older(); draw(); }
  function reset() { right = null; bw = 0; man = null; vel = 0; keep(); draw(); }
  function older() { if (busy || !data.length || IX(0) > 40) return; busy = true; Promise.resolve(api.older()).then(() => { setTimeout(() => { busy = false; }, 400); }, () => { setTimeout(() => { busy = false; }, 5000); }); }
  function size() {
    const n = Object.keys(S.on).filter(k => IND[k][1] === 'sub').length; if (!full) wrap.style.height = (innerWidth < 640 ? 320 : innerWidth < 1100 ? 400 : 440) + n * 92 + 'px'; else wrap.style.height = '';
    const d = Math.min(3, window.devicePixelRatio || 1), w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return false;
    if (w !== W || h !== H || cv.width !== Math.round(w * d)) { W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; } R = W < 480 ? 56 : 64; plotW = W - R; g.setTransform(d, 0, 0, d, 0, 0); return true;
  }
  const FONT = '11px "JetBrains Mono",monospace';
  function tag(x, y, s, bg, fg, w) { g.font = FONT; const k = w || g.measureText(s).width + 10; g.fillStyle = bg; g.fillRect(x, y - 9, k, 18); g.fillStyle = fg; g.textAlign = 'left'; g.fillText(s, x + 5, y + .5); }
  function line(a, c, a0, b0, f, w, sh = 0) { g.strokeStyle = c; g.lineWidth = w || 1.5; g.beginPath(); let p = false; for (let i = a0; i <= b0; i++) { const v = a[i - sh]; if (v == null) { p = false; continue; } const x = X(i + .5), y = f(v); p ? g.lineTo(x, y) : g.moveTo(x, y); p = true; } g.stroke(); g.lineWidth = 1; }
  function dt(ms, longer) { const d = new Date(ms), n = api.tfName(), md = two(d.getMonth() + 1) + '/' + two(d.getDate()), hm = two(d.getHours()) + ':' + two(d.getMinutes()); return n === 'D1' ? (longer ? d.getFullYear() + '/' + md : md) : longer ? md + ' ' + hm : hm; }
  function draw() { if (!raf) raf = requestAnimationFrame(paint); }
  function paint() {
    raf = 0; if (!size()) return; compute(); g.clearRect(0, 0, W, H); g.textBaseline = 'middle'; g.font = FONT; if (!data.length) return; keep();
    const n = data.length, subs = Object.keys(S.on).filter(k => IND[k][1] === 'sub'), AX = 22, sH = subs.length ? Math.min(full ? 150 : 92, (H - AX) * .62 / subs.length) : 0; mainH = H - AX - sH * subs.length;
    const a0 = Math.max(0, Math.floor(IX(0)) - 1), b0 = Math.min(n - 1, Math.ceil(IX(plotW))), col = S.pal === 'gr' ? ['#4fc07c', '#e0705f'] : ['#e9c27a', '#a0652c'];
    if (man) { lo = man[0]; hi = man[1]; } else { let h = -1e9, l = 1e9; for (let i = a0; i <= b0; i++) { h = Math.max(h, data[i].h); l = Math.min(l, data[i].l); } for (const k of ['bb', 'st']) if (calc[k]) for (let i = a0; i <= b0; i++) for (const q of [calc[k].u || calc[k].a, calc[k].l || calc[k].a]) if (q[i] != null) { h = Math.max(h, q[i]); l = Math.min(l, q[i]); } if (h < l) { h = l = data[n - 1].c; } const p = (h - l) * .08 || 1; hi = h + p; lo = l - p; }
    /* grid */
    const raw = (hi - lo) / Math.max(2, mainH / 58), e = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(q => q * e).find(q => q >= raw) || raw, grid = 'rgba(191,157,94,.13)', dim = 'rgba(236,214,156,.62)';
    g.strokeStyle = grid; g.fillStyle = dim; g.textAlign = 'left'; for (let v = Math.ceil(lo / st) * st; v < hi; v += st) { const y = Y(v); if (y < 10 || y > mainH - 6) continue; g.beginPath(); g.moveTo(0, y); g.lineTo(plotW, y); g.stroke(); g.fillText(v.toFixed(2), plotW + 6, y); }
    g.textAlign = 'center'; const every = Math.max(1, Math.ceil(82 / bw)), nice = [1, 2, 3, 5, 6, 10, 12, 15, 20, 24, 30, 48, 60, 96, 120, 240, 480].find(q => q >= every) || every, ms = api.tfMs(), z = new Date().getTimezoneOffset() * 6e4; let lastDay = null;
    for (let i = a0; i <= b0; i++) { const q = Math.round((data[i].t - z) / ms); if (q % nice) continue; const x = X(i + .5); if (x < 24 || x > plotW - 16) continue; g.strokeStyle = grid; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - AX); g.stroke(); const day = new Date(data[i].t).getDate(), nd = lastDay !== null && day !== lastDay && api.tfName() !== 'D1'; lastDay = day; g.fillStyle = nd ? '#f3e0a8' : dim; const D = new Date(data[i].t); g.fillText(nd ? two(D.getMonth() + 1) + '/' + two(D.getDate()) : dt(data[i].t), x, H - AX / 2); }
    /* main pane */
    g.save(); g.beginPath(); g.rect(0, 0, plotW, mainH); g.clip();
    if (calc.ichi) { const c = calc.ichi, s = c.sh; for (let i = Math.max(a0, s); i < Math.min(n + s - 1, IX(plotW) + 1); i++) { const p = c.s1[i - s], q = c.s2[i - s], p2 = c.s1[i - s + 1], q2 = c.s2[i - s + 1]; if (p == null || q == null || p2 == null || q2 == null) continue; g.fillStyle = p >= q ? 'rgba(79,192,124,.16)' : 'rgba(224,112,95,.16)'; g.beginPath(); g.moveTo(X(i + .5), Y(p)); g.lineTo(X(i + 1.5), Y(p2)); g.lineTo(X(i + 1.5), Y(q2)); g.lineTo(X(i + .5), Y(q)); g.fill(); } }
    if (calc.bb) { const c = calc.bb; g.fillStyle = 'rgba(158,193,255,.07)'; g.beginPath(); let p = false; for (let i = a0; i <= b0; i++) if (c.u[i] != null) { p ? g.lineTo(X(i + .5), Y(c.u[i])) : g.moveTo(X(i + .5), Y(c.u[i])); p = true; } for (let i = b0; i >= a0; i--) if (c.l[i] != null) g.lineTo(X(i + .5), Y(c.l[i])); g.fill(); }
    if (S.type === 'line') { g.beginPath(); for (let i = a0; i <= b0; i++) { const x = X(i + .5), y = Y(data[i].c); i === a0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = '#e9c27a'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; g.lineTo(X(b0 + .5), mainH); g.lineTo(X(a0 + .5), mainH); const q = g.createLinearGradient(0, 0, 0, mainH); q.addColorStop(0, 'rgba(233,194,122,.28)'); q.addColorStop(1, 'rgba(233,194,122,0)'); g.fillStyle = q; g.fill(); }
    else { const w = Math.max(1, Math.min(bw * .72, bw - 1)); for (let i = a0; i <= b0; i++) { const c = data[i], x = X(i + .5), up = c.c >= c.o, y1 = Y(Math.max(c.o, c.c)), y2 = Y(Math.min(c.o, c.c)); g.fillStyle = col[up ? 0 : 1]; g.fillRect(x - (bw > 14 ? .75 : .5), Y(c.h), bw > 14 ? 1.5 : 1, Math.max(1, Y(c.l) - Y(c.h))); if (bw > 2.4) g.fillRect(x - w / 2, y1, w, Math.max(1, y2 - y1)); } }
    for (const k of ['ma1', 'ma2', 'ema1', 'ema2']) if (calc[k]) line(calc[k].a, IND[k][2][0], a0, b0, Y, 1.6);
    if (calc.bb) { line(calc.bb.u, '#9ec1ff', a0, b0, Y, 1.1); line(calc.bb.l, '#9ec1ff', a0, b0, Y, 1.1); line(calc.bb.a, 'rgba(158,193,255,.6)', a0, b0, Y, 1); }
    if (calc.ichi) { line(calc.ichi.a, '#6fb7ff', a0, b0, Y, 1.3); line(calc.ichi.b, '#ff8f6b', a0, b0, Y, 1.3); }
    if (calc.st) { const c = calc.st; g.lineWidth = 2; for (let i = Math.max(1, a0); i <= b0; i++) if (c.a[i] != null && c.a[i - 1] != null && c.up[i] === c.up[i - 1]) { g.strokeStyle = c.up[i] ? '#4fc07c' : '#e0705f'; g.beginPath(); g.moveTo(X(i - .5), Y(c.a[i - 1])); g.lineTo(X(i + .5), Y(c.a[i])); g.stroke(); } g.lineWidth = 1; }
    if (calc.sar) { g.fillStyle = '#ffe38a'; const r = clamp(bw * .16, 1.1, 3); for (let i = a0; i <= b0; i++) if (calc.sar.a[i] != null) { g.beginPath(); g.arc(X(i + .5), Y(calc.sar.a[i]), r, 0, 7); g.fill(); } }
    S.draws.forEach((d, i) => shape(d, i === sel)); if (act && act.m === 'new') shape(act.d, true);
    marks(a0, b0);
    if (api.price() != null) { const y = Y(api.price()); g.strokeStyle = 'rgba(255,230,160,.6)'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(0, y); g.lineTo(plotW, y); g.stroke(); g.setLineDash([]); }
    orders();
    g.restore();
    /* lower panes */
    subs.forEach((k, j) => { const y0 = mainH + sH * j, c = calc[k], C = IND[k][2]; let l, h; if (c.r) [l, h] = c.r; else { l = 1e9; h = -1e9; for (const q of [c.a, c.b, c.hist]) if (q) for (let i = a0; i <= b0; i++) if (q[i] != null) { l = Math.min(l, q[i]); h = Math.max(h, q[i]); } if (l > h) { l = 0; h = 1; } if (c.hist) { l = Math.min(l, 0); h = Math.max(h, 0); } const p = (h - l) * .1 || .5; l -= p; h += p; }
      const F = v => y0 + 18 + (sH - 24) * (1 - (v - l) / (h - l)); g.strokeStyle = 'rgba(233,194,122,.3)'; g.beginPath(); g.moveTo(0, y0 + .5); g.lineTo(W, y0 + .5); g.stroke(); g.textAlign = 'left';
      for (const v of c.g || []) { g.strokeStyle = 'rgba(191,157,94,.28)'; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(0, F(v)); g.lineTo(plotW, F(v)); g.stroke(); g.setLineDash([]); g.fillStyle = dim; g.fillText(String(v), plotW + 6, F(v)); }
      g.save(); g.beginPath(); g.rect(0, y0 + 1, plotW, sH - 1); g.clip(); if (c.hist) for (let i = a0; i <= b0; i++) if (c.hist[i] != null) { g.fillStyle = c.hist[i] >= 0 ? 'rgba(79,192,124,.65)' : 'rgba(224,112,95,.65)'; const y = F(c.hist[i]), y2 = F(0); g.fillRect(X(i + .5) - Math.max(1, bw * .6) / 2, Math.min(y, y2), Math.max(1, bw * .6), Math.max(1, Math.abs(y - y2))); } line(c.a, C[0], a0, b0, F); if (c.b) line(c.b, C[1], a0, b0, F); g.restore();
      const i = cross ? clamp(Math.floor(IX(cross.x)), 0, n - 1) : n - 1; let x = 8; for (const [s, q] of [[IND[k][0] + ' ' + par(k).join(','), '#d8c69a'], [c.a[i] == null ? '—' : c.a[i].toFixed(2), C[0]], c.b && [c.b[i] == null ? '—' : c.b[i].toFixed(2), C[1]]].filter(Boolean)) { g.fillStyle = q; g.fillText(s, x, y0 + 11); x += g.measureText(s).width + 10; } });
    /* price axis */
    g.strokeStyle = 'rgba(233,194,122,.22)'; g.beginPath(); g.moveTo(plotW + .5, 0); g.lineTo(plotW + .5, H - AX); g.moveTo(0, H - AX + .5); g.lineTo(W, H - AX + .5); g.stroke();
    const pr = api.price(); if (pr != null) { const y = clamp(Y(pr), 9, mainH - 9); tag(plotW, y, pr.toFixed(2), '#e9c27a', '#1c1208', R); }
    /* crosshair and read-out */
    let k = n - 1; if (cross && !tool) { k = clamp(Math.floor(IX(cross.x)), 0, n - 1); const x = clamp(X(k + .5), 0, plotW); g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,240,200,.55)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - AX); if (cross.y < mainH) { g.moveTo(0, cross.y); g.lineTo(plotW, cross.y); } g.stroke(); g.setLineDash([]); if (cross.y < mainH) tag(plotW, clamp(cross.y, 9, mainH - 9), VY(cross.y).toFixed(2), '#fff3c8', '#1c1208', R); const s = dt(data[k].t, true), w = g.measureText(s).width + 10; tag(clamp(x - w / 2, 0, plotW - w), H - AX / 2, s, '#fff3c8', '#1c1208', w); }
    const c = data[k], ch = c.c - c.o; let x = 8, y = 14; g.textAlign = 'left'; const put = (s, q) => { const w = g.measureText(s).width; if (x + w > plotW - 6 && x > 8) { x = 8; y += 16; } g.lineWidth = 3; g.strokeStyle = 'rgba(12,9,5,.85)'; g.strokeText(s, x, y); g.lineWidth = 1; g.fillStyle = q; g.fillText(s, x, y); x += w + 9; };
    const cc = ch >= 0 ? '#7fe0a4' : '#f08a7e'; put(api.tfName(), '#f3e0a8'); if (S.type === 'line') put(c.c.toFixed(2), cc); else { put('O' + c.o.toFixed(2), cc); put('H' + c.h.toFixed(2), cc); put('L' + c.l.toFixed(2), cc); put('C' + c.c.toFixed(2), cc); }
    const ov = Object.keys(S.on).filter(q => IND[q][1] === 'over'); if (ov.length) { x = 8; y += 16; for (const q of ov) { const v = calc[q].a[k]; put((q === 'bb' ? 'BB' : q === 'st' ? 'ST' : q === 'sar' ? 'SAR' : IND[q][0]) + par(q)[0] + ' ' + (v == null ? '—' : v.toFixed(2)), q === 'st' ? (calc.st.up[k] ? '#4fc07c' : '#e0705f') : IND[q][2][0]); } }
  }

  /* ---------- open orders: SL and TP can be dragged, added from the chips on the entry line, or removed with ✕ ---------- */
  /* patterns found by demo-alerts.js, marked above or below their candle */
  function marks(a, b) {
    if (!al.pa() || bw < 3) return; const d = api.candles(); g.textAlign = 'center';
    for (let i = a; i <= Math.min(b, d.length - 2); i++) { const f = al.detect(d, i); if (!f) continue; const x = X(i + .5), up = f.d > 0, y = up ? Y(d[i].l) + 7 : Y(d[i].h) - 7, k = up ? 1 : -1; g.fillStyle = up ? '#6fdc9a' : '#f08a7e'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 8 * k); g.lineTo(x + 5, y + 8 * k); g.fill(); if (bw >= 7) { const s = { pin: 'Pin', eng: 'Eng', brk: 'Brk' }[f.k]; g.lineWidth = 3; g.strokeStyle = 'rgba(12,9,5,.85)'; g.strokeText(s, x, y + 16 * k); g.lineWidth = 1; g.fillText(s, x, y + 16 * k); } }
  }
  let zones = [];
  function orders() {
    zones = []; const used = [], later = [], drag = act && act.m === 'stop' ? act : null, off = y => y < 0 || y > mainH, money = v => (v < 0 ? '-$' : '+$') + Math.abs(v).toFixed(2);
    if (drag && drag.last && drag.moved) { const y = drag.last.y, d = (hi - lo) * .012; if (y < 18 || y > mainH - 18) { if (!man) man = [lo, hi]; if (y < 18) { man[1] += d; man[0] += d * .3; } else { man[0] -= d; man[1] -= d * .3; } drag.v = api.limitStop(drag.id, drag.k, VY(clamp(y, 0, mainH))); draw(); } }
    const strip = (y, line, dash, c, parts) => { /* parts: [text, colour, background, zone] laid out from the right edge */
      if (!off(y)) { g.setLineDash(dash); g.strokeStyle = c; g.lineWidth = line; g.beginPath(); g.moveTo(0, y); g.lineTo(plotW, y); g.stroke(); g.setLineDash([]); g.lineWidth = 1; }
      later.push(() => { const yy = clamp(y, 12, mainH - 12), arrow = y < 0 ? '▲ ' : y > mainH ? '▼ ' : ''; let x = plotW - 4; g.font = FONT; g.textAlign = 'left';
      const all = parts.reduce((n, q, i) => n + Math.max(q[3] ? 26 : 0, g.measureText((i ? '' : arrow) + q[0]).width + 12) + 2, 0);
      for (const q of used.slice().sort((m, n) => n.x - m.x)) if (Math.abs(q.y - yy) < 23 && x > q.x && x - all < q.r) x = q.x - 2;
      if (x - all < 0) x = plotW - 4; used.push({ y: yy, r: x, x: x - all });
      parts.slice().reverse().forEach((q, i) => { const last = i === parts.length - 1, t = (last ? arrow : '') + q[0], w = Math.max(q[3] ? 26 : 0, g.measureText(t).width + 12); x -= w; g.fillStyle = q[2]; g.fillRect(x, yy - 11, w, 22); g.strokeStyle = c; g.strokeRect(x + .5, yy - 10.5, w - 1, 21); g.fillStyle = q[1]; g.fillText(t, x + (w - g.measureText(t).width) / 2, yy + .5); if (q[3]) zones.push({ ...q[3], x, y: yy - 11, w, h: 22 }); x -= 2; }); }); };
    const small = plotW < 420, dark = 'rgba(18,12,5,.92)';
    for (const p of api.positions()) {
      const c = p.side === 'buy' ? '#6ed28c' : '#f06e64', chip = k => [k.toUpperCase(), k === 'sl' ? '#ff9d8f' : '#8fe6b0', 'rgba(60,44,18,.95)', { id: p.id, k, a: 'add' }];
      const has = k => p[k] || drag && drag.id === p.id && drag.k === k;
      strip(Y(p.open), 1, [5, 4], c, [...['sl', 'tp'].filter(k => !has(k)).map(chip), [p.side.toUpperCase() + ' ' + p.lots.toFixed(2) + (small ? '' : ' ' + money(api.plNow(p))), c, dark]]);
    }
    for (const p of api.positions()) for (const k of ['sl', 'tp']) {
      const on = drag && drag.id === p.id && drag.k === k, v = on ? drag.v : p[k]; if (!v) continue; const c = k === 'sl' ? '#f08a7e' : '#6fdc9a', y = Y(v), z = { id: p.id, k, a: 'move' };
      strip(y, on ? 2 : 1.4, on ? [] : [7, 4], c, [[k.toUpperCase() + ' ' + v.toFixed(2) + (small && !on ? '' : ' ' + money(api.plAt(p, v))), on ? '#1c1208' : c, on ? c : dark, z], ...(on ? [] : [['✕', '#f3e0a8', dark, { ...z, a: 'del' }]])]);
      if (!off(y)) zones.push({ ...z, x: 0, y: y - 6, w: plotW, h: 12, line: true });
    }
    later.forEach(f => f());
  }
  function zone(x, y, touch) { if (tool || x > plotW || y > mainH) return null; const m = touch ? 9 : 2, inn = (z, k) => x >= z.x - k && x <= z.x + z.w + k && y >= z.y - k && y <= z.y + z.h + k; return zones.find(z => !z.line && inn(z, 0)) || zones.find(z => !z.line && inn(z, m)) || zones.find(z => z.line && inn(z, touch ? 6 : 1)) || null; }

  /* ---------- drawings, kept as time and price so they stay put in every timeframe ---------- */
  const pt = q => [X(idx(q.t) + .5), Y(q.v)], FIB = [0, .236, .382, .5, .618, .786, 1];
  function shape(d, on) {
    const P = d.p.map(pt), [a, b] = P, c = on ? '#fff3c8' : '#7cc4ff'; g.strokeStyle = c; g.lineWidth = on ? 2.2 : 1.6; g.beginPath();
    if (d.k === 'hline') { g.moveTo(0, a[1]); g.lineTo(plotW, a[1]); g.stroke(); g.lineWidth = 1; tag(6, a[1] - 11, d.p[0].v.toFixed(2), 'rgba(18,12,5,.8)', c); }
    else if (!b) { g.lineWidth = 1; return; }
    else if (d.k === 'trend' || d.k === 'ray') { let e = b; if (d.k === 'ray') { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = 5000 / L; e = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; } g.moveTo(...a); g.lineTo(...e); g.stroke(); }
    else if (d.k === 'rect') { g.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); g.fillStyle = 'rgba(124,196,255,.12)'; g.fill(); g.stroke(); }
    else { const l = Math.min(a[0], b[0]), r = Math.max(a[0], b[0], l + 40); g.setLineDash([3, 4]); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); g.lineWidth = 1.2; FIB.forEach((f, i) => { const v = d.p[1].v + (d.p[0].v - d.p[1].v) * f, y = Y(v); g.strokeStyle = on ? c : ['#cfc4a8', '#f08a7e', '#ffb26b', '#7fe0a4', '#ffe38a', '#6fb7ff', '#cfc4a8'][i]; g.beginPath(); g.moveTo(l, y); g.lineTo(r, y); g.stroke(); g.fillStyle = g.strokeStyle; g.textAlign = 'left'; g.font = FONT; g.fillText(f + ' (' + v.toFixed(2) + ')', l + 4, y - 7); }); }
    g.lineWidth = 1; if (on) for (const q of d.k === 'hline' ? [[plotW / 2, a[1]]] : P) { g.beginPath(); g.arc(q[0], q[1], 6, 0, 7); g.fillStyle = '#1c1208'; g.fill(); g.strokeStyle = '#fff3c8'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; }
  }
  const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy); };
  function hit(x, y, touch) {
    const tol = touch ? 16 : 8; if (y > mainH) return null;
    if (sel >= 0 && S.draws[sel] && S.draws[sel].k !== 'hline') { const j = S.draws[sel].p.findIndex(q => { const a = pt(q); return Math.hypot(a[0] - x, a[1] - y) < tol + 6; }); if (j >= 0) return { i: sel, j }; }
    for (let i = S.draws.length - 1; i >= 0; i--) { const d = S.draws[i], P = d.p.map(pt), [a, b] = P; let ok = false; if (d.k === 'hline') ok = Math.abs(a[1] - y) < tol; else if (!b) continue; else if (d.k === 'trend') ok = seg(x, y, a, b) < tol; else if (d.k === 'ray') { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; ok = seg(x, y, a, [a[0] + (b[0] - a[0]) * 5000 / L, a[1] + (b[1] - a[1]) * 5000 / L]) < tol; } else if (d.k === 'rect') { const c = [b[0], a[1]], e = [a[0], b[1]]; ok = Math.min(seg(x, y, a, c), seg(x, y, c, b), seg(x, y, b, e), seg(x, y, e, a)) < tol; } else { const l = Math.min(a[0], b[0]), r = Math.max(a[0], b[0], l + 40); ok = x > l - tol && x < r + tol && FIB.some(f => Math.abs(Y(d.p[1].v + (d.p[0].v - d.p[1].v) * f) - y) < tol); } if (ok) return { i, j: -1 }; }
    return null;
  }

  /* ---------- fingers, mouse and keys ---------- */
  const ptr = new Map(); let act = null, hold = 0, hot = false, tap = 0;
  const at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, spot = p => ({ t: time(IX(clamp(p.x, 0, plotW)) - .5), v: VY(clamp(p.y, 0, mainH)) });
  cv.addEventListener('pointerdown', e => {
    if (e.button) return; const p = at(e); ptr.set(e.pointerId, p); try { cv.setPointerCapture(e.pointerId); } catch (x) {} cv.focus({ preventScroll: true }); hot = true; vel = 0; clearTimeout(hold); if (menu) { menu = ''; panel(); }
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], m = (a.x + b.x) / 2; cross = null; act = { m: 'pinch', d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), bw, i: IX(m) }; draw(); return; }
    const touch = e.pointerType !== 'mouse', base = { p, last: p, tm: e.timeStamp, touch, right, lo, hi, moved: false };
    if (p.x > plotW && p.y < mainH) act = { ...base, m: 'price' }; else if (p.y > H - 22) act = { ...base, m: 'time', bw };
    else if (tool && p.y < mainH) { const s = spot(p); act = { ...base, m: 'new', d: { k: tool, p: tool === 'hline' ? [s] : [s, { ...s }] } }; }
    else if (zone(p.x, p.y, touch)) { const z = zone(p.x, p.y, touch), o = api.positions().find(q => q.id === z.id); act = { ...base, m: z.a === 'del' ? 'del' : 'stop', id: z.id, k: z.k, a: z.a, v: o[z.k] || o.open }; cross = null; sel = -1; }
    else { const h = hit(p.x, p.y, touch); if (h) { sel = h.i; act = { ...base, m: 'edit', ...h, o: JSON.parse(JSON.stringify(S.draws[h.i].p)), s: spot(p) }; } else { act = { ...base, m: cross && touch ? 'cross' : 'pan', had: !!cross }; if (touch && !cross) hold = setTimeout(() => { if (act && act.m === 'pan' && !act.moved) { act.m = 'cross'; cross = act.last; if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) {} draw(); } }, 330); } }
    draw();
  });
  cv.addEventListener('pointermove', e => {
    const p = at(e); if (!ptr.has(e.pointerId)) { if (e.pointerType === 'mouse') { cross = p.x < plotW && p.y < H - 22 ? p : null; const z = zone(p.x, p.y); cv.style.cursor = z ? (z.a === 'move' ? 'ns-resize' : 'pointer') : p.x > plotW ? 'ns-resize' : p.y > H - 22 ? 'ew-resize' : !tool && hit(p.x, p.y) ? 'pointer' : 'crosshair'; draw(); } return; }
    ptr.set(e.pointerId, p); if (!act) return;
    if (act.m === 'pinch') { if (ptr.size < 2) return; const [a, b] = [...ptr.values()], m = (a.x + b.x) / 2; bw = clamp(act.bw * Math.hypot(a.x - b.x, a.y - b.y) / act.d, 1.2, Math.max(40, plotW / 8)); right = act.i + (plotW - m) / bw; keep(); older(); draw(); return; }
    const dx = p.x - act.p.x, dy = p.y - act.p.y; if (!act.moved && Math.hypot(dx, dy) < 5) return; if (!act.moved) { act.moved = true; clearTimeout(hold); }
    if (act.m === 'pan') { right = act.right - dx / bw; const dtm = Math.max(1, e.timeStamp - act.tm); vel = vel * .6 + clamp((p.x - act.last.x) / dtm, -3, 3) * .4; if (man || Math.abs(dy) > 26 && (full || !act.touch)) { if (!man) { man = [lo, hi]; act.y0 = p.y; act.lo = lo; act.hi = hi; } const s = (act.hi - act.lo) / (mainH - TOP * 2) * (p.y - (act.y0 ?? act.p.y)); man = [act.lo + s, act.hi + s]; } cross = act.touch ? null : p; keep(); older(); }
    else if (act.m === 'stop') act.v = api.limitStop(act.id, act.k, VY(clamp(p.y, 0, mainH)));
    else if (act.m === 'cross') cross = { x: clamp(p.x, 0, plotW), y: p.y };
    else if (act.m === 'price') { const k = Math.exp(clamp(dy / 160, -3, 3)), m = (act.lo + act.hi) / 2, h = (act.hi - act.lo) / 2 * k; man = [m - h, m + h]; }
    else if (act.m === 'time') { bw = clamp(act.bw * Math.exp(dx / 220), 1.2, Math.max(40, plotW / 8)); keep(); older(); }
    else if (act.m === 'new') { const s = spot(p); act.d.p[act.d.k === 'hline' ? 0 : 1] = s; }
    else if (act.m === 'edit') { const s = spot(p), D = S.draws[act.i]; if (act.j >= 0) D.p[act.j] = s; else { const a = idx(s.t) - idx(act.s.t), v = s.v - act.s.v; D.p = act.o.map(q => ({ t: time(idx(q.t) + a), v: q.v + v })); } }
    act.last = p; act.tm = e.timeStamp; draw();
  });
  function up(e) {
    if (!ptr.delete(e.pointerId)) return; clearTimeout(hold); const a = act;
    if (a && a.m === 'pinch') { if (ptr.size === 1) { const q = [...ptr.values()][0]; act = { m: 'pan', p: q, last: q, tm: e.timeStamp, touch: true, right, lo, hi, moved: true }; vel = 0; } else act = null; return; }
    act = null; if (!a) return; const gone = e.type === 'pointercancel';
    if (a.m === 'new' && !gone) { const [q, w] = a.d.p; if (a.d.k === 'hline' || a.moved && Math.hypot(pt(q)[0] - pt(w)[0], pt(q)[1] - pt(w)[1]) > 8) { S.draws.push(a.d); sel = S.draws.length - 1; tool = ''; save(); labels(); } }
    else if (a.m === 'del') { if (!a.moved && !gone) api.setStop(a.id, a.k, null); }
    else if (a.m === 'stop') { const o = api.positions().find(q => q.id === a.id); if (gone || !o) { /* cancelled, or the order has closed meanwhile */ } else if (a.moved) api.setStop(a.id, a.k, a.v); else if (a.a === 'add') { const up = (o.side === 'buy') === (a.k === 'tp'); api.setStop(a.id, a.k, api.limitStop(a.id, a.k, (api.price() || o.open) + (hi - lo) * .14 * (up ? 1 : -1))); } }
    else if (a.m === 'edit') { save(); if (!a.moved) { menu = 'draw'; sure = false; panel(); } }
    else if (!a.moved && !gone) { if (sel >= 0) sel = -1; if (a.touch && (a.had || a.m === 'cross' && a.had)) cross = null; const now = e.timeStamp; if (now - tap < 320) { if (a.m === 'price') man = null; else if (a.m === 'time') { bw = 0; right = null; } else if (a.m === 'pan') zoom(1.6, a.p.x); tap = 0; } else tap = now; }
    else if (a.m === 'pan' && !gone && e.timeStamp - a.tm < 60 && Math.abs(vel) > .15 && !matchMedia('(prefers-reduced-motion:reduce)').matches) glide();
    draw();
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !act) { cross = null; hot = false; draw(); } });
  let gl = performance.now(); function glide() { gl = performance.now(); (function f(now) { const d = Math.min(40, Math.max(0, now - gl)); gl = now; if (act || Math.abs(vel) < .02) return; right -= vel * d / bw; vel *= Math.exp(-d / 260); keep(); older(); draw(); requestAnimationFrame(f); })(gl); }
  /* on the page a vertical swipe scrolls, except when it starts on an SL/TP label or a drawing */
  cv.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; const p = at(e.touches[0]); if (zone(p.x, p.y, true) || hit(p.x, p.y, true)) e.preventDefault(); }, { passive: false });
  /* on the page the wheel scrolls the page until the chart is clicked; in full screen it always zooms */
  cv.addEventListener('wheel', e => { const side = Math.abs(e.deltaX) > Math.abs(e.deltaY); if (!side && !full && !hot && !e.ctrlKey) return; e.preventDefault(); const u = e.deltaMode === 1 ? 16 : 1; if (side || e.shiftKey) { right += (side ? e.deltaX : e.deltaY) * u / bw; keep(); older(); draw(); } else zoom(Math.exp(-clamp(e.deltaY * u, -120, 120) * (e.ctrlKey ? .01 : .0018)), clamp(at(e).x, 0, plotW)); }, { passive: false });
  cv.addEventListener('blur', () => { hot = false; });
  cv.addEventListener('keydown', e => { const k = e.key, s = plotW / bw * .1; if (k === 'ArrowLeft') right -= s; else if (k === 'ArrowRight') right += s; else if (k === '+' || k === '=') zoom(1.25, plotW * .75); else if (k === '-') zoom(.8, plotW * .75); else if (k === '0') reset(); else if ((k === 'Delete' || k === 'Backspace') && sel >= 0) { S.draws.splice(sel, 1); sel = -1; save(); } else if (k === 'f') setFull(!full); else return; e.preventDefault(); keep(); older(); draw(); });

  /* ---------- full screen: the box moves to <body> so no card or section can clip it (iPhone has no element full screen) ---------- */
  const mark = document.createElement('div'); let native = false, pushed = false;
  function setFull(v, back) {
    if (v === full) return; full = v; menu = ''; panel(); cross = null;
    if (v) { mark.style.height = box.offsetHeight + 'px'; box.replaceWith(mark); document.body.append(box); document.documentElement.classList.add('kc-lock'); box.classList.add('full'); try { history.pushState({ kc: 1 }, ''); pushed = true; } catch (e) {} const f = box.requestFullscreen || box.webkitRequestFullscreen; if (f) try { const r = f.call(box, { navigationUI: 'hide' }); native = true; if (r && r.catch) r.catch(() => { native = false; }); } catch (e) { native = false; } }
    else { native = false; const d = document, o = d.fullscreenElement || d.webkitFullscreenElement; if (o) try { const r = (d.exitFullscreen || d.webkitExitFullscreen).call(d); if (r && r.catch) r.catch(() => {}); } catch (e) {} box.classList.remove('full'); document.documentElement.classList.remove('kc-lock'); mark.replaceWith(box); if (pushed && !back) { pushed = false; history.back(); } pushed = false; }
    labels(); man = null; right = null; bw = 0; requestAnimationFrame(() => { size(); draw(); }); setTimeout(draw, 350); if (api.onFull) api.onFull(v);
  }
  const fsc = () => { if (full && native && !(document.fullscreenElement || document.webkitFullscreenElement)) setFull(false); else draw(); };
  document.addEventListener('fullscreenchange', fsc); document.addEventListener('webkitfullscreenchange', fsc);
  addEventListener('popstate', () => { if (full) { pushed = false; setFull(false, true); } });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (menu) { menu = ''; panel(); } else if (tool) { tool = ''; labels(); draw(); } else if (full) setFull(false); });
  if (window.ResizeObserver) new ResizeObserver(() => draw()).observe(wrap); addEventListener('resize', draw); addEventListener('orientationchange', () => setTimeout(draw, 250));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  labels(); size();
  return { draw, labels, reset() { stamp = ''; right = null; bw = 0; man = null; vel = 0; cross = null; draw(); }, prepended(n) { if (right != null) right += n; stamp = ''; draw(); }, appended() { if (right != null && right > data.length - 1) right += 1; }, state: () => ({ bw, right, left: IX(0), n: data.length, lo, hi, full, on: Object.keys(S.on), draws: S.draws.length, zones, plotW, mainH, man: !!man }) };
};
