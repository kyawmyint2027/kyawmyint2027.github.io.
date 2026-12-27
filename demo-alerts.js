/* Sound alerts for the XAUUSD demo chart: candle patterns when a candle closes, and US news 10 minutes ahead (times in gold-news.json).
   KMAlerts(box, {candles(), tfName(), chartOpen(), changed()}) */
window.KMAlerts = function (box, api) {
  const KEY = 'km_demo_alerts', LEAD = 10 * 6e4, TXT = {
    my: { title: 'သတိပေး အသံ', pa: 'Price action ပေါ်ရင် အသံပေး', news: 'သတင်းမထွက်ခင် 10 မိနစ်အလို အသံပေး', paNote: 'ရွေးထားတဲ့ {tf} candle ပိတ်ချိန်မှာ Pin bar, Engulfing, Breakout ကို စစ်ပါတယ်။ ပုံစံပဲ ပြတာပါ၊ ဝင်ဖို့ အချက်ပြ မဟုတ်ပါ။', test: 'အသံစမ်း', next: 'လာမယ့် သတင်းများ (သင့်ဖုန်းအချိန်)', none: 'စာရင်းထဲ သတင်း မရှိသေးပါ', add: 'ကိုယ်ပိုင် သတင်းအချိန် ထည့်ရန်', name: 'သတင်းအမည်', addB: 'ထည့်', bad: 'ရှေ့လာမယ့် ရက်နဲ့ အချိန်ကို ရွေးပါ', del: 'ဖျက်', keep: 'ဒီစာမျက်နှာ ဖွင့်ထားမှ အသံမြည်ပါမယ်။ ဖုန်း lock ချရင် မမြည်ပါ။ ဖွင့်ထားစဉ် မျက်နှာပြင် အလိုလို မပိတ်အောင် ထိန်းထားပါတယ်။', src: 'BLS, BEA, Census, Fed ရဲ့ 2027 အချိန်ဇယားပါ။ ပြောင်းနိုင်ပါတယ်။ အပတ်စဉ် Jobless Claims နဲ့ မိန့်ခွန်းတွေ မပါသေးပါ။', blocked: 'အသံဖွင့်ဖို့ မျက်နှာပြင်ကို တစ်ချက်နှိပ်ပါ', up: 'အတက်ပုံစံ', down: 'အကျပုံစံ', soon: 'ထွက်ရန်', out: 'အခု ထွက်ချိန်', close: 'ပိတ်' },
    en: { title: 'Sound alerts', pa: 'Sound when price action appears', news: 'Sound 10 minutes before news', paNote: 'Checks each {tf} candle as it closes for a pin bar, engulfing or breakout. It points out a pattern, not a trade to take.', test: 'Test', next: 'Coming news (your local time)', none: 'No news in the list', add: 'Add your own news time', name: 'News name', addB: 'Add', bad: 'Choose a date and time in the future', del: 'Delete', keep: 'Alerts sound only while this page is open, not when the phone is locked. The screen is kept awake while alerts are on.', src: '2027 calendars from BLS, BEA, Census and the Fed; dates can change. Weekly jobless claims and speeches are not included.', blocked: 'Tap the screen once to allow sound', up: 'bullish', down: 'bearish', soon: 'out in', out: 'due now', close: 'Close' },
    ko: { title: '소리 알림', pa: '프라이스 액션이 나타나면 소리', news: '뉴스 10분 전에 소리', paNote: '{tf} 캔들이 마감될 때 핀바, 장악형, 돌파를 확인합니다. 패턴 표시일 뿐 진입 신호가 아닙니다.', test: '소리 테스트', next: '예정된 뉴스 (현지 시간)', none: '목록에 뉴스가 없습니다', add: '직접 뉴스 시간 추가', name: '뉴스 이름', addB: '추가', bad: '앞으로의 날짜와 시간을 고르세요', del: '삭제', keep: '이 페이지가 열려 있을 때만 울리며, 휴대폰이 잠기면 울리지 않습니다. 알림을 켠 동안 화면이 꺼지지 않게 합니다.', src: 'BLS, BEA, Census, 연준의 2027년 일정이며 바뀔 수 있습니다. 주간 실업수당과 연설은 포함되지 않습니다.', blocked: '소리를 켜려면 화면을 한 번 누르세요', up: '상승형', down: '하락형', soon: '발표까지', out: '지금 발표', close: '닫기' }
  };
  const t = () => TXT[document.documentElement.lang] || TXT.en, NAME = { pin: 'Pin bar', eng: 'Engulfing', brk: 'Breakout' };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), two = n => String(n).padStart(2, '0');
  const S = { pa: false, news: false, own: [] };
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); S.pa = o.pa === true; S.news = o.news === true; if (Array.isArray(o.own)) S.own = o.own.filter(e => e && e.t > Date.now() && typeof e.n === 'string').slice(0, 20); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  /* ---------- sound ---------- */
  let ac = null;
  function unlock() { // browsers allow sound only after a tap
    if (!S.pa && !S.news && !ac) return;
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().then(mark, () => {}); } catch (e) {}
  }
  for (const n of ['pointerup', 'keydown']) addEventListener(n, () => unlock(), true);
  function beep(notes) { // [frequency, start, length]
    if (!ac) return; const go = () => { const now = ac.currentTime + .03; for (const [f, s, d] of notes) for (const [m, v] of [[1, .5], [2, .16]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f * m; g.gain.setValueAtTime(.0001, now + s); g.gain.exponentialRampToValueAtTime(v, now + s + .015); g.gain.exponentialRampToValueAtTime(.0001, now + s + d); o.connect(g); g.connect(ac.destination); o.start(now + s); o.stop(now + s + d + .05); } played++; };
    if (ac.state === 'running') go(); else ac.resume().then(go, () => {});
  }
  let played = 0;
  const paSound = up => { beep(up ? [[660, 0, .22], [880, .18, .22], [1100, .36, .5]] : [[1100, 0, .22], [880, .18, .22], [660, .36, .5]]); buzz([120, 60, 120]); };
  const newsSound = () => { const n = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) n.push([1320, r * 1.1 + i * .2, .17]); beep(n); buzz([300, 150, 300, 150, 300]); };
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  /* ---------- price action: d is the candle list, i a closed candle ---------- */
  function detect(d, i) {
    if (i < 21) return null; const c = d[i], p = d[i - 1]; let atr = 0; for (let j = i - 14; j < i; j++) atr += d[j].h - d[j].l; atr /= 14; if (!(atr > 0)) return null;
    const rg = c.h - c.l, body = Math.abs(c.c - c.o), up = c.c > c.o, pb = Math.abs(p.c - p.o), low = n => { let v = 1e9; for (let j = i - n; j < i; j++) v = Math.min(v, d[j].l); return v; }, high = n => { let v = -1e9; for (let j = i - n; j < i; j++) v = Math.max(v, d[j].h); return v; };
    if (body >= .7 * atr && pb >= .25 * atr && (p.c > p.o) !== up && (up ? c.o <= p.c + .1 * atr && c.c > p.o && Math.min(c.l, p.l) <= low(8) : c.o >= p.c - .1 * atr && c.c < p.o && Math.max(c.h, p.h) >= high(8))) return { k: 'eng', d: up ? 1 : -1 };
    if (rg >= .9 * atr && body <= .33 * rg) { const lw = Math.min(c.o, c.c) - c.l, uw = c.h - Math.max(c.o, c.c); if (lw >= .6 * rg && uw <= .25 * rg && c.l <= low(8)) return { k: 'pin', d: 1 }; if (uw >= .6 * rg && lw <= .25 * rg && c.h >= high(8)) return { k: 'pin', d: -1 }; }
    if (body >= .6 * atr) { if (c.c > high(20)) return { k: 'brk', d: 1 }; if (c.c < low(20)) return { k: 'brk', d: -1 }; }
    return null;
  }
  function closed(d, i) { // called once for each candle that has just closed
    if (!S.pa) return; const f = detect(d, i); if (!f) return;
    banner('pa', `<b>${f.d > 0 ? '▲' : '▼'} ${NAME[f.k]}</b> · ${t()[f.d > 0 ? 'up' : 'down']} · ${esc(api.tfName())} · ${d[i].c.toFixed(2)}`, f.d > 0 ? 'up' : 'down'); paSound(f.d > 0);
    clearTimeout(paT); paT = setTimeout(() => hide('pa'), 30000);
  }
  let paT = 0;

  /* ---------- news ---------- */
  let cal = null, fired = {};
  fetch('gold-news.json', { cache: 'no-cache' }).then(r => r.json()).then(j => { cal = j; api.changed(); }).catch(() => {});
  function coming() {
    const now = Date.now(), l = document.documentElement.lang, m = [];
    for (const [s, ks] of cal ? cal.events : []) { const at = Date.parse(s); if (at > now - 6e4) m.push({ at, n: ks.map(k => { const q = cal.names[k] || {}; return q[l] || q.en || k; }).join(' + ') }); }
    S.own.forEach((e, i) => { if (e.t > now - 6e4) m.push({ at: e.t, n: e.n, own: i }); }); return m.sort((a, b) => a.at - b.at);
  }
  let shown = null;
  function tick() {
    if (!S.news || !api.chartOpen()) { if (shown) { shown = null; hide('news'); } return; }
    const now = Date.now(), e = coming()[0]; if (!e || e.at - now > LEAD) { if (shown) { shown = null; hide('news'); } return; }
    const k = e.at + e.n; if (!fired[k]) { fired[k] = 1; shown = k; newsSound(); }
    if (shown === k) { const s = Math.max(0, Math.ceil((e.at - now) / 1000)); banner('news', `<b>📰 ${esc(e.n)}</b> · ${s ? t().soon + ' ' + Math.floor(s / 60) + ':' + two(s % 60) : t().out}`, 'news'); }
  }
  setInterval(tick, 1000);

  /* ---------- messages over the page; inside the chart while it is full screen ---------- */
  const B = document.createElement('div'); B.className = 'kc-alerts'; B.setAttribute('role', 'status'); const rows = {};
  function banner(id, html, cls) {
    const home = box.classList.contains('full') ? box : document.body; if (B.parentNode !== home) home.append(B);
    let r = rows[id]; if (!r) { r = rows[id] = document.createElement('div'); r.innerHTML = '<span></span><button type="button">✕</button>'; r.lastChild.onclick = () => { if (id === 'news') shown = null; hide(id); }; B.append(r); }
    r.className = 'kc-al ' + cls; r.lastChild.setAttribute('aria-label', t().close); if (r.firstChild.innerHTML !== html) r.firstChild.innerHTML = html;
  }
  function hide(id) { if (rows[id]) { rows[id].remove(); delete rows[id]; } }

  /* ---------- keep the phone screen on ---------- */
  let lock = null, asking = false;
  async function awake() {
    const want = (S.pa || S.news) && api.chartOpen() && document.visibilityState === 'visible';
    if (!want) { if (lock) { lock.release().catch(() => {}); lock = null; } return; }
    if (lock || asking || !navigator.wakeLock) return; asking = true;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) {} asking = false;
  }
  document.addEventListener('visibilitychange', () => { awake(); if (ac && document.visibilityState === 'visible' && ac.state !== 'running') ac.resume().catch(() => {}); });

  /* ---------- the panel under the bell ---------- */
  let btn = null, err = false;
  const mark = () => { if (btn) btn.classList.toggle('on', S.pa || S.news); };
  function html() {
    const x = t(), sw = (k, l) => `<div class="kc-i"><label><input type="checkbox" role="switch" class="kc-sw" data-al="${k}" ${S[k] ? 'checked' : ''}>${l}</label><button type="button" data-p="al-test-${k}">${x.test}</button></div>`;
    const day = d => d.toLocaleDateString(document.documentElement.lang === 'ko' ? 'ko' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()), list = coming(), own = list.filter(e => e.own != null), l = [...list.filter(e => e.own == null).slice(0, 5), ...own].sort((a, b) => a.at - b.at);
    return sw('pa', x.pa) + `<p class="kc-n">${x.paNote.replace('{tf}', api.tfName())}</p>` + sw('news', x.news) + `<h4>${x.next}</h4><ul class="kc-nl">${l.map(e => `<li><time>${esc(day(new Date(e.at)))}</time><span>${esc(e.n)}</span>${e.own != null ? `<button type="button" data-p="al-del-${e.own}" aria-label="${x.del}">✕</button>` : ''}</li>`).join('') || `<li>${x.none}</li>`}</ul>
      <h4>${x.add}</h4><div class="kc-own"><input type="text" maxlength="40" data-al="name" placeholder="${x.name}" aria-label="${x.name}"><input type="datetime-local" data-al="when" aria-label="${x.add}"><button type="button" data-p="al-add">${x.addB}</button></div>${err ? `<p class="kc-n bad">${x.bad}</p>` : ''}<p class="kc-n">${x.keep}</p><p class="kc-n">${x.src}</p>`;
  }
  function set(k, v) { S[k] = v; save(); unlock(); if (v) (k === 'pa' ? paSound(true) : newsSound()); else hide(k); if (k === 'news') { fired = {}; shown = null; } mark(); awake(); api.changed(); }
  function press(p, pop) {
    err = false; if (p === 'al-test-pa' || p === 'al-test-news') { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} p === 'al-test-pa' ? paSound(true) : newsSound(); return false; }
    if (p === 'al-add') { const w = Date.parse(pop.querySelector('[data-al=when]').value), n = pop.querySelector('[data-al=name]').value.trim(); if (!(w > Date.now())) { err = true; } else if (S.own.length < 20) { S.own.push({ t: w, n: n || 'News' }); save(); } return true; }
    if (p.startsWith('al-del-')) { S.own.splice(+p.slice(7), 1); save(); return true; }
    return false;
  }
  return { html, press, set, closed, detect, tick, awake, title: () => t().title, on: () => S.pa || S.news, pa: () => S.pa, button(b) { btn = b; mark(); }, state: () => ({ played, ac: ac && ac.state, lock: !!lock, ...S }) };
};
