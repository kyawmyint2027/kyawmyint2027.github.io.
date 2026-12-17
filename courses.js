/* =====================================================================
   kyawmyint.com — Trading Academy portal (courses.html)
   ---------------------------------------------------------------------
   How the lock works
   - This file and courses.html contain NO lesson text.
   - The lessons are sent by Google Apps Script (apps-script/Code.gs +
     your private Lessons.gs) only when the student's Gmail is marked
     "Approved" in the Students sheet. Nothing to unlock in the source.
   - Every visit re-checks the Gmail with Apps Script, so changing a
     student back to Pending/Rejected removes access on their next visit.
   ===================================================================== */
(() => {
  'use strict';

  /* ======================= CONFIG ======================= */
  // Paste your Apps Script Web app URL here (Deploy → Web app → …/exec).
  const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwG3DFfvbE_yQUGC5L5EVyUmg24EYwhn6hRf83YRLw5EtA-sB1OGzJOuSQ0luWq5gI0/exec';

  // ---- DEMO / ADMIN PREVIEW BYPASS (local testing only) ----
  // Set DEMO_PREVIEW = true, put your private Lessons.gs at
  // apps-script/Lessons.gs (it is git-ignored, so it is never uploaded),
  // and open the page from http://localhost or 127.0.0.1
  // (e.g. `python3 -m http.server` in the repo folder).
  // The gate is skipped and the lessons load from that local file.
  // It never runs on kyawmyint.com, so leaving it on cannot open the portal
  // to the public, and the public site has no lesson file to load anyway.
  // To preview on the live site, use ADMIN_EMAILS + ADMIN_PIN in Code.gs.
  const DEMO_PREVIEW = false;
  const LOCAL_LESSONS = 'apps-script/Lessons.gs';
  /* ====================================================== */

  // Lesson id → repo image, for lessons whose Lessons.gs has no img (old 8-module course).
  const LESSON_IMAGES = {};

  const AUTH_KEY = 'km_academy_auth';
  const $ = (s, r = document) => r.querySelector(s);
  const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);

  const MSG = {
    pending: 'သင်၏ Gmail သည် Admin ခွင့်ပြုချက် စောင့်ဆိုင်းနေဆဲ ဖြစ်ပါသည် / ဝင်ခွင့်မရှိသေးပါ။',
    notfound: 'သင်၏ Gmail သည် Admin ခွင့်ပြုချက် စောင့်ဆိုင်းနေဆဲ ဖြစ်ပါသည် / ဝင်ခွင့်မရှိသေးပါ။ စာရင်းမသွင်းရသေးပါက "ဝင်ခွင့်တောင်းခံရန်" တွင် ဖြည့်ပါ။',
    rejected: 'ဤ Gmail အတွက် ဝင်ခွင့် မရှိပါ။ Admin ကို ဆက်သွယ်ပါ။',
    code: 'Access Code / PIN မှားနေပါသည်။',
    locked: 'ကြိုးစားမှု များလွန်းပါသည်။ ၁၅ မိနစ်ခန့် စောင့်ပြီး ပြန်ကြိုးစားပါ။',
    gmail: 'Gmail လိပ်စာ မှန်ကန်စွာ ထည့်ပါ (ဥပမာ name@gmail.com)။',
    name: 'အမည် ထည့်ပါ။',
    phone: 'ဖုန်းနံပါတ် သို့မဟုတ် Telegram ထည့်ပါ။',
    experience: 'အတွေ့အကြုံ အဆင့် ရွေးပါ။',
    network: 'ချိတ်ဆက်မှု မအောင်မြင်ပါ။ အင်တာနက်စစ်ပြီး ပြန်ကြိုးစားပါ။',
    nobackend: 'Backend မချိတ်ရသေးပါ (APPS_SCRIPT_URL)။',
    sent: '✅ တောင်းခံချက် ရောက်ရှိပါပြီ။ Admin ခွင့်ပြုပြီးနောက် "ဝင်ရောက်ရန်" တွင် ဤ Gmail ဖြင့် ဝင်ပါ။',
    dup: 'ℹ️ ဤ Gmail ဖြင့် စာရင်းသွင်းပြီးသား ဖြစ်ပါသည်။ လက်ရှိအခြေအနေ: '
  };

  /* ---------- tiny helpers ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // safe inline format: escape first, then **bold** and `code`
  const fmt = s => esc(s)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+?)`/g, '<code>$1</code>').replace(/\n/g, '<br>');
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const normEmail = v => String(v || '').trim().toLowerCase();
  const validGmail = e => /^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/.test(e);
  const httpsUrl = u => /^(https:\/\/|images\/[\w\/.-]+$)/i.test(String(u || ''));

  async function api(action, payload) {
    if (!APPS_SCRIPT_URL) throw new Error('nobackend');
    // text/plain keeps this a "simple" request (no CORS preflight), which Apps Script needs.
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action }, payload))
    });
    if (!res.ok) throw new Error('network');
    return res.json();
  }

  function setMsg(form, text, kind) {
    const m = $('.msg', form);
    m.textContent = text || '';
    m.className = 'msg' + (kind ? ' ' + kind : '');
  }
  function busy(form, on) {
    const b = $('button[type=submit]', form);
    b.disabled = on;
    b.classList.toggle('is-busy', on);
  }
  const loading = on => { $('#loading').hidden = !on; };

  /* ---------- gate tabs ---------- */
  const tabs = { login: [$('#tab-login'), $('#pane-login')], request: [$('#tab-request'), $('#pane-request')] };
  function showTab(name) {
    Object.entries(tabs).forEach(([k, [t, p]]) => {
      const on = k === name;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      p.hidden = !on;
    });
  }
  tabs.login[0].addEventListener('click', () => showTab('login'));
  tabs.request[0].addEventListener('click', () => showTab('request'));
  $('.tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const next = tabs.login[0].getAttribute('aria-selected') === 'true' ? 'request' : 'login';
    showTab(next); tabs[next][0].focus();
  });
  if (!APPS_SCRIPT_URL && !(DEMO_PREVIEW && isLocal)) $('#setup-note').hidden = false;

  /* ---------- request access ---------- */
  $('#pane-request').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    const d = {
      name: f.name.value.trim(), gmail: normEmail(f.gmail.value), phone: f.phone.value.trim(),
      experience: f.experience.value, website: f.website.value
    };
    if (d.name.length < 2) return setMsg(f, MSG.name, 'err');
    if (!validGmail(d.gmail)) return setMsg(f, MSG.gmail, 'err');
    if (d.phone.length < 5) return setMsg(f, MSG.phone, 'err');
    if (!d.experience) return setMsg(f, MSG.experience, 'err');
    busy(f, true); setMsg(f, 'ပို့နေပါသည်…');
    try {
      const r = await api('register', d);
      if (!r.ok) return setMsg(f, MSG[r.error] || MSG.network, 'err');
      if (r.duplicate) {
        setMsg(f, MSG.dup + (r.status === 'Approved' ? 'ခွင့်ပြုပြီး ✅ — "ဝင်ရောက်ရန်" မှ ဝင်ပါ။' : r.status === 'Rejected' ? 'ဝင်ခွင့်မရှိ' : 'Admin စောင့်ဆိုင်းဆဲ ⏳'), 'info');
      } else {
        setMsg(f, MSG.sent, 'ok');
        f.reset();
      }
      $('#pane-login').gmail.value = d.gmail;
    } catch (err) {
      setMsg(f, MSG[err.message] || MSG.network, 'err');
    } finally { busy(f, false); }
  });

  /* ---------- login ---------- */
  $('#pane-login').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    const gmail = normEmail(f.gmail.value), code = f.code.value.trim();
    if (!validGmail(gmail)) return setMsg(f, MSG.gmail, 'err');
    busy(f, true); setMsg(f, 'စစ်ဆေးနေပါသည်…');
    try {
      const r = await api('login', { gmail, code });
      if (r.ok && r.approved === true && r.course) {
        store.set(AUTH_KEY, { gmail, code });
        setMsg(f, '');
        openPortal(r.course, gmail, r.name);
      } else {
        setMsg(f, MSG[r.reason] || MSG[r.error] || MSG.pending, 'err');
      }
    } catch (err) {
      setMsg(f, MSG[err.message] || MSG.network, 'err');
    } finally { busy(f, false); }
  });

  $('#logout').addEventListener('click', () => {
    store.del(AUTH_KEY);
    location.hash = '';
    location.reload();
  });

  /* =====================================================
     PORTAL — rendered only from the approved response
     ===================================================== */
  let COURSE = null, USER = '', progKey = '', done = {};

  function openPortal(course, gmail, name) {
    if (!course || !Array.isArray(course.modules)) return;
    COURSE = course; USER = gmail;
    progKey = 'km_academy_progress:' + gmail;
    done = store.get(progKey, {});
    $('#gate').hidden = true;
    $('#portal').hidden = false;
    $('#who').hidden = false;
    $('#who-mail').textContent = name ? name + ' · ' + gmail : gmail;
    document.body.classList.add('in-portal');
    const tb = () => document.documentElement.style.setProperty('--tb', $('.topbar').offsetHeight + 'px');
    tb(); addEventListener('resize', tb);
    buildSide();
    route();
    addEventListener('hashchange', route);
  }

  const lessonIds = m => m.lessons.map((_, i) => m.id + '-' + (i + 1));
  const allIds = () => COURSE.modules.flatMap(lessonIds).concat((COURSE.schedule || []).map(w => 'w' + w.w));
  const modDone = m => lessonIds(m).filter(id => done[id]).length;

  function updateProgress() {
    const ids = allIds(), n = ids.filter(id => done[id]).length;
    const pct = ids.length ? Math.round((n / ids.length) * 100) : 0;
    $('#prog-pct').textContent = pct + '%';
    $('#prog-bar').style.width = pct + '%';
    $('#prog-count').textContent = n + ' / ' + ids.length + ' ပြီးဆုံး';
    COURSE.modules.forEach(m => {
      const el = $('#side-nav [data-go="' + m.id + '"] .sn-prog');
      if (el) el.textContent = modDone(m) + '/' + m.lessons.length;
    });
    const s = $('#side-nav [data-go="schedule"] .sn-prog');
    if (s) s.textContent = (COURSE.schedule || []).filter(w => done['w' + w.w]).length + '/' + (COURSE.schedule || []).length;
  }

  function toggleDone(id, on) {
    if (on) done[id] = Date.now(); else delete done[id];
    store.set(progKey, done);
    updateProgress();
    document.querySelectorAll('[data-lesson="' + id + '"]').forEach(el => el.classList.toggle('is-done', on));
  }

  const hasSchedule = () => (COURSE.schedule || []).length > 0;
  const hasGuide = () => (COURSE.intro || []).length > 0;
  const endLink = () => hasSchedule() ? '<a href="#schedule">8-Week Schedule →</a>' : hasGuide() ? '<a href="#guide">အချိန်ဇယား →</a>' : '<a href="#overview">Overview →</a>';

  function buildSide() {
    const items = [`<a href="#overview" data-go="overview"><span class="sn-n">◎</span><span class="sn-t">Overview</span></a>`]
      .concat(COURSE.modules.map(m =>
        `<a href="#${esc(m.id)}" data-go="${esc(m.id)}"><span class="sn-n">${String(m.n).padStart(2, '0')}</span><span class="sn-t">${esc(m.title)}</span><span class="sn-prog"></span></a>`))
      .concat(hasSchedule() ? [`<a href="#schedule" data-go="schedule"><span class="sn-n">8W</span><span class="sn-t">8-Week Practical Schedule</span><span class="sn-prog"></span></a>`] : [])
      .concat(hasGuide() ? [`<a href="#guide" data-go="guide"><span class="sn-n">📋</span><span class="sn-t">အချိန်ဇယား · Course guide</span></a>`] : []);
    $('#side-nav').innerHTML = items.join('');
    updateProgress();
  }

  function route() {
    if (!COURSE) return;
    const h = location.hash.slice(1) || 'overview';
    const mod = COURSE.modules.find(m => m.id === h);
    const key = mod ? h : (h === 'schedule' && hasSchedule()) ? 'schedule' : (h === 'guide' && hasGuide()) ? 'guide' : 'overview';
    document.querySelectorAll('#side-nav a').forEach(a => a.classList.toggle('on', a.dataset.go === key));
    const on = $('#side-nav a.on');
    if (on && on.parentElement.scrollWidth > on.parentElement.clientWidth) {
      on.parentElement.scrollTo({ left: on.offsetLeft - 16, behavior: 'smooth' });
    }
    const v = $('#view');
    v.innerHTML = mod ? viewModule(mod) : key === 'schedule' ? viewSchedule() : key === 'guide' ? viewGuide() : viewOverview();
    v.classList.remove('view-in'); void v.offsetWidth; v.classList.add('view-in');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function viewOverview() {
    const total = COURSE.modules.reduce((a, m) => a + m.lessons.length, 0);
    return `
      <section class="hero-card">
        <span class="eyebrow">● Private Student Group</span>
        <h1>${esc(COURSE.title || 'Trading Academy')}</h1>
        <p class="lead">ကြိုဆိုပါတယ်။ Module တစ်ခုချင်းကို အစဉ်လိုက် လေ့လာပြီး သင်ခန်းစာ ပြီးတိုင်း ✓ ခြစ်ပါ။ တိုးတက်မှုကို ဤ device ပေါ်တွင် မှတ်ထားပါမည်။</p>
        <div class="stats">
          <div><b>${COURSE.modules.length}</b><span>Modules</span></div>
          <div><b>${total}</b><span>Lessons</span></div>
          ${hasSchedule() ? `<div><b>${COURSE.schedule.length}</b><span>Weeks</span></div>` : COURSE.days ? `<div><b>${esc(COURSE.days)}</b><span>Days</span></div>` : ''}
        </div>
      </section>
      <div class="mod-grid">
        ${COURSE.modules.map(m => {
          const d = modDone(m), pct = Math.round((d / m.lessons.length) * 100);
          return `<a class="mod-card" href="#${esc(m.id)}">
            <span class="mc-n">MODULE ${String(m.n).padStart(2, '0')}</span>
            <h3>${esc(m.title)}</h3>
            <p>${esc(m.my || '')}</p>
            <div class="bar sm"><i style="width:${pct}%"></i></div>
            <small>${d}/${m.lessons.length} lessons</small>
          </a>`;
        }).join('')}
        ${hasSchedule() ? `<a class="mod-card sched" href="#schedule"><span class="mc-n">PRACTICE</span><h3>8-Week Practical Schedule</h3><p>သင်တန်း၏ လက်တွေ့လေ့ကျင့်မှု</p></a>` : ''}
        ${hasGuide() ? `<a class="mod-card sched" href="#guide"><span class="mc-n">GUIDE</span><h3>အချိန်ဇယား</h3><p>Module အလိုက် ရက်၊ နာရီ နှင့် အတန်းချိန် ခွဲပုံ</p></a>` : ''}
      </div>`;
  }

  function mediaSlot(l, id) {
    const img = l.img || LESSON_IMAGES[id];
    const yt = l.video && String(l.video).match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
    if (yt) return `<div class="media video"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="${esc(l.t)}" loading="lazy" allowfullscreen allow="encrypted-media; picture-in-picture"></iframe></div>`;
    if (httpsUrl(img)) return `<figure class="media"><a href="${esc(img)}" target="_blank" rel="noopener"><img src="${esc(img)}" alt="${esc(l.media || l.t)}" loading="lazy"></a></figure>`;
    if (!l.media) return '';
    const isVid = /video/i.test(l.media);
    return `<div class="media ph"><span>${isVid ? '▶' : '📈'}</span><p>${esc(l.media)}</p><small>${isVid ? 'Video' : 'Chart'} placeholder</small></div>`;
  }

  function figureHTML(b) {
    if (!httpsUrl(b.img)) return '';
    const cap = b.cap || b.alt || '';
    return `<figure class="media fig"><a href="${esc(b.img)}" target="_blank" rel="noopener"><img src="${esc(b.img)}" alt="${esc(b.alt || cap)}" loading="lazy" data-cap="${esc(cap)}"></a>${cap ? `<figcaption>${fmt(cap)}</figcaption>` : ''}</figure>`;
  }
  function blocksHTML(blocks) {
    return (blocks || []).map(b => {
      if (b.h) return `<h3 class="blk-h">${fmt(b.h)}</h3>`;
      if (b.p != null) return `<p>${fmt(b.p)}</p>`;
      if (b.bullet) return `<ul class="pts">${b.bullet.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>`;
      if (b.ordered) return `<ol class="pts">${b.ordered.map(x => `<li>${fmt(x)}</li>`).join('')}</ol>`;
      if (b.check) return `<ul class="pts todo">${b.check.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>`;
      if (b.quote) return `<blockquote>${fmt(b.quote)}</blockquote>`;
      if (b.code != null) return `<pre class="code"><code>${esc(b.code)}</code></pre>`;
      if (b.img) return figureHTML(b);
      if (b.table) {
        const t = b.table;
        return `<div class="table-wrap"><table>${t.head && t.head.length ? `<thead><tr>${t.head.map(h => `<th>${fmt(h)}</th>`).join('')}</tr></thead>` : ''}<tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      return '';
    }).join('');
  }

  function viewGuide() {
    return `
      <section class="mod-head">
        <span class="eyebrow">COURSE GUIDE</span>
        <h1>အချိန်ဇယား</h1>
      </section>
      <div class="guide l-body">${blocksHTML(COURSE.intro)}</div>`;
  }

  function lessonHTML(m, l, i) {
    const id = m.id + '-' + (i + 1);
    const isDone = !!done[id];
    return `<article class="lesson${isDone ? ' is-done' : ''}" data-lesson="${id}">
      <div class="l-head">
        <label class="chk" title="ပြီးပါပြီ"><input type="checkbox" data-done="${id}" ${isDone ? 'checked' : ''}><span></span></label>
        <button class="l-toggle" type="button" aria-expanded="false" aria-controls="b-${id}">
          <span class="l-n">${m.n}.${i + 1}</span>
          <span class="l-t">${fmt(l.t)}${l.en ? `<em>${esc(l.en)}</em>` : ''}</span>
          <span class="l-arrow" aria-hidden="true">⌄</span>
        </button>
      </div>
      <div class="l-body" id="b-${id}" hidden>
        ${blocksHTML(l.blocks)}
        ${(l.p || []).map(p => `<p>${fmt(p)}</p>`).join('')}
        ${l.pts && l.pts.length ? `<ul class="pts">${l.pts.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>` : ''}
        ${l.ex ? `<div class="box ex"><b>ဥပမာ / Example</b><p>${fmt(l.ex)}</p></div>` : ''}
        ${mediaSlot(l, id)}
        ${l.key && l.key.length ? `<div class="box key"><b>Key Takeaways</b><ul>${l.key.map(x => `<li>${fmt(x)}</li>`).join('')}</ul></div>` : ''}
        <button class="btn-done" type="button" data-mark="${id}">${isDone ? '✓ ပြီးပါပြီ' : 'ဤသင်ခန်းစာ ပြီးပါပြီ ✓'}</button>
      </div>
    </article>`;
  }

  function viewModule(m) {
    const idx = COURSE.modules.indexOf(m);
    const prev = COURSE.modules[idx - 1], next = COURSE.modules[idx + 1];
    const t = m.table;
    return `
      <section class="mod-head">
        <span class="eyebrow">MODULE ${String(m.n).padStart(2, '0')} · ${m.lessons.length} lessons</span>
        <h1>${esc(m.title)}</h1>
        ${m.my ? `<p class="sub">${esc(m.my)}</p>` : ''}
        ${m.desc ? `<p class="lead">${fmt(m.desc)}</p>` : ''}
        <div class="mh-tools"><button type="button" class="btn-mini" data-expand="1">အားလုံးဖွင့်</button><button type="button" class="btn-mini" data-expand="0">အားလုံးပိတ်</button></div>
      </section>
      ${t ? `<div class="table-wrap"><table class="strat"><thead><tr>${t.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${t.rows.map(r => `<tr>${r.map((c, j) => j === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
      <div class="lessons">${m.lessons.map((l, i) => lessonHTML(m, l, i)).join('')}</div>
      <nav class="pager">
        ${prev ? `<a href="#${esc(prev.id)}">← Module ${prev.n}</a>` : '<a href="#overview">← Overview</a>'}
        ${next ? `<a href="#${esc(next.id)}">Module ${next.n} →</a>` : endLink()}
      </nav>`;
  }

  function viewSchedule() {
    const s = COURSE.schedule || [];
    return `
      <section class="mod-head">
        <span class="eyebrow">PRACTICE · 8 WEEKS</span>
        <h1>သင်တန်း၏ လက်တွေ့လေ့ကျင့်မှု</h1>
        <p class="sub">8-Week Practical Schedule</p>
      </section>
      <div class="table-wrap"><table class="sched">
        <thead><tr><th>✓</th><th>Week</th><th>Topic</th><th>Modules</th><th>Focus</th></tr></thead>
        <tbody>${s.map(w => `<tr data-lesson="w${w.w}" class="${done['w' + w.w] ? 'is-done' : ''}">
          <td><label class="chk"><input type="checkbox" data-done="w${w.w}" ${done['w' + w.w] ? 'checked' : ''}><span></span></label></td>
          <td><b>Week ${w.w}</b></td><td>${esc(w.title)}</td><td>${esc(w.modules || '')}</td><td>${esc(w.focus || '')}</td></tr>`).join('')}
        </tbody></table></div>
      <div class="weeks">${s.map(w => `
        <article class="week" data-lesson="w${w.w}">
          <span class="wk">WEEK ${w.w}</span>
          <h3>${esc(w.title)}</h3>
          <ul>${(w.tasks || []).map(x => `<li>${fmt(x)}</li>`).join('')}</ul>
          ${w.deliverable ? `<p class="deliv"><b>Deliverable:</b> ${esc(w.deliverable)}</p>` : ''}
        </article>`).join('')}
      </div>`;
  }

  /* ---------- portal interactions (event delegation) ---------- */
  $('#view').addEventListener('click', e => {
    const tg = e.target.closest('.l-toggle');
    if (tg) {
      const body = document.getElementById(tg.getAttribute('aria-controls'));
      const open = tg.getAttribute('aria-expanded') !== 'true';
      tg.setAttribute('aria-expanded', open);
      body.hidden = !open;
      return;
    }
    const mk = e.target.closest('[data-mark]');
    if (mk) {
      const id = mk.dataset.mark, on = !done[id];
      toggleDone(id, on);
      const cb = $('[data-done="' + id + '"]'); if (cb) cb.checked = on;
      mk.textContent = on ? '✓ ပြီးပါပြီ' : 'ဤသင်ခန်းစာ ပြီးပါပြီ ✓';
      return;
    }
    const ex = e.target.closest('[data-expand]');
    if (ex) {
      const open = ex.dataset.expand === '1';
      document.querySelectorAll('.l-toggle').forEach(b => { b.setAttribute('aria-expanded', open); document.getElementById(b.getAttribute('aria-controls')).hidden = !open; });
    }
  });
  /* ---------- picture viewer (lightbox) with a close / back button ---------- */
  const lb = document.createElement('div');
  lb.className = 'lightbox'; lb.hidden = true;
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'ပုံကြည့်ရန်');
  lb.innerHTML = `<div class="lb-bar"><button type="button" class="lb-back">← ပြန်ထွက်ရန်</button><span class="lb-count"></span><button type="button" class="lb-close" aria-label="ပိတ်မည်">✕</button></div>
    <div class="lb-stage"><button type="button" class="lb-nav lb-prev" aria-label="ရှေ့ပုံ">‹</button><img alt=""><button type="button" class="lb-nav lb-next" aria-label="နောက်ပုံ">›</button></div>
    <p class="lb-cap"></p>`;
  document.documentElement.appendChild(lb); // outside <body>, whose animation transform would trap position:fixed
  let lbList = [], lbIdx = 0, lbPushed = false;
  function lbShow() {
    const im = lbList[lbIdx];
    $('img', lb).src = im.src; $('img', lb).alt = im.alt;
    $('.lb-cap', lb).textContent = im.dataset.cap || im.alt || '';
    $('.lb-count', lb).textContent = lbList.length > 1 ? (lbIdx + 1) + ' / ' + lbList.length : '';
    $('.lb-prev', lb).hidden = $('.lb-next', lb).hidden = lbList.length < 2;
  }
  function lbOpen(img) {
    const scope = img.closest('.l-body') || $('#view');
    lbList = [...scope.querySelectorAll('figure.media:not(.missing) img')];
    lbIdx = Math.max(0, lbList.indexOf(img));
    lbShow(); lb.hidden = false; document.body.classList.add('lb-open');
    history.pushState({ lb: 1 }, ''); lbPushed = true;   // phone/browser Back closes the picture
    $('.lb-back', lb).focus();
  }
  function lbClose(fromPop) {
    if (lb.hidden) return;
    lb.hidden = true; document.body.classList.remove('lb-open');
    if (lbPushed && !fromPop) { lbPushed = false; history.back(); } else lbPushed = false;
  }
  const lbStep = d => { if (lbList.length < 2) return; lbIdx = (lbIdx + d + lbList.length) % lbList.length; lbShow(); };
  lb.addEventListener('click', e => {
    if (e.target.closest('.lb-back,.lb-close') || e.target === lb || e.target.classList.contains('lb-stage')) return lbClose();
    if (e.target.closest('.lb-prev')) return lbStep(-1);
    if (e.target.closest('.lb-next')) return lbStep(1);
  });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') lbClose();
    else if (e.key === 'ArrowLeft') lbStep(-1);
    else if (e.key === 'ArrowRight') lbStep(1);
  });
  addEventListener('popstate', () => lbClose(true));
  $('#view').addEventListener('click', e => {
    const a = e.target.closest('figure.media a');
    const img = a && $('img', a);
    if (!img) return;
    e.preventDefault(); e.stopPropagation();
    lbOpen(img);
  }, true);

  // a picture that is not on the site yet becomes a labelled placeholder
  $('#view').addEventListener('error', e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.closest('figure.fig')) return;
    const fig = img.closest('figure');
    fig.classList.add('ph', 'missing');
    fig.innerHTML = `<span>🖼️</span><p>${esc(img.dataset.cap || img.alt || '')}</p><small>Picture coming soon</small>`;
  }, true);
  $('#view').addEventListener('change', e => {
    const cb = e.target.closest('[data-done]');
    if (!cb) return;
    toggleDone(cb.dataset.done, cb.checked);
    const mk = $('[data-mark="' + cb.dataset.done + '"]');
    if (mk) mk.textContent = cb.checked ? '✓ ပြီးပါပြီ' : 'ဤသင်ခန်းစာ ပြီးပါပြီ ✓';
  });

  /* ---------- start ---------- */
  function loadLocalLessons() {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = LOCAL_LESSONS + '?t=' + Date.now();
      s.onload = () => (typeof window.getCourse_ === 'function' ? resolve(window.getCourse_()) : reject(new Error('no getCourse_')));
      s.onerror = () => reject(new Error('missing ' + LOCAL_LESSONS));
      document.head.appendChild(s);
    });
  }

  async function start() {
    if (DEMO_PREVIEW && isLocal) {
      try { openPortal(await loadLocalLessons(), 'demo@localhost', 'Demo preview'); return; }
      catch (err) { console.warn('[academy] demo preview:', err.message); }
    }
    const saved = store.get(AUTH_KEY, null);
    if (!saved || !saved.gmail || !APPS_SCRIPT_URL) return;
    $('#pane-login').gmail.value = saved.gmail;
    loading(true);
    try {
      const r = await api('login', { gmail: saved.gmail, code: saved.code || '' });
      if (r.ok && r.approved === true && r.course) openPortal(r.course, saved.gmail, r.name);
      else { store.del(AUTH_KEY); setMsg($('#pane-login'), MSG[r.reason] || MSG.pending, 'err'); }
    } catch (err) {
      setMsg($('#pane-login'), MSG.network, 'err');
    } finally { loading(false); }
  }
  start();
})();
