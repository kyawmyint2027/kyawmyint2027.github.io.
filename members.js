/* kyawmyint.com — member area (Supabase). Loaded by app.js only when settings.supabase_url is set. */
window.initMembers = function (ctx) {
  const { t, get, el, S, onLang } = ctx;
  const st = S.settings;
  const sb = window.supabase.createClient(st.supabase_url, st.supabase_anon_key, { auth: { flowType: 'implicit', detectSessionInUrl: true, persistSession: true } });
  const root = document.getElementById('members');
  document.getElementById('jf').hidden = true;
  root.hidden = false;
  const M = k => t(get(S, 'members.' + k));
  const J = k => t(get(S, 'join.' + k));
  let state = { user: null, admin: false, profile: null };

  const btn = (label, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), label); b.type = 'button'; b.onclick = fn; return b; };
  const field = (label, input) => { const l = el('label'); l.append(el('span', null, label), input); return l; };
  const input = (name, type = 'text', max = 200) => { const i = el('input'); i.name = name; i.type = type; i.maxLength = max; return i; };
  const fail = e => { console.error(e); alert0(M('error')); };
  function alert0(msg) { const n = el('p', 'note err', msg); root.prepend(n); setTimeout(() => n.remove(), 6000); }

  async function refresh() {
    const { data: { session } } = await sb.auth.getSession();
    state.user = session ? session.user : null;
    state.admin = false; state.profile = null;
    if (state.user) {
      const [{ data: adm }, { data: prof }] = await Promise.all([
        sb.rpc('is_admin'),
        sb.from('profiles').select('*').eq('id', state.user.id).maybeSingle()]);
      state.admin = !!adm; state.profile = prof;
    }
    draw();
  }

  function draw() {
    root.replaceChildren();
    if (!state.user) return drawLogin();
    const bar = el('div', 'mbar');
    bar.append(el('span', null, state.user.email), btn(M('logout'), 'ghost-dark small', async () => { await sb.auth.signOut(); refresh(); }));
    root.append(bar);
    if (state.admin) return drawAdmin();
    const p = state.profile;
    if (!p) return drawApply();
    if (p.status === 'pending') return root.append(el('div', 'mstate pending', M('pending')));
    if (p.status === 'rejected') return root.append(el('div', 'mstate rejected', M('rejected')));
    drawMember(p);
  }

  function drawLogin() {
    const f = el('form', 'fb join');
    f.append(el('h3', null, M('login_title')), el('p', 'note', M('login_text')));
    const em = input('email', 'email', 120); em.required = true; em.autocomplete = 'email';
    f.append(field(M('email'), em));
    const b = el('button', 'btn gold', M('send_link')); b.type = 'submit'; f.append(b);
    f.append(el('p', 'note safe', J('safety')));
    f.onsubmit = async e => {
      e.preventDefault(); b.disabled = true;
      const { error } = await sb.auth.signInWithOtp({ email: em.value.trim(), options: { emailRedirectTo: location.origin + location.pathname } });
      b.disabled = false;
      if (error) return fail(error);
      f.replaceChildren(el('div', 'thanks', M('check_mail')));
    };
    root.append(f);
  }

  function drawApply() {
    const f = el('form', 'fb join');
    f.append(el('h3', null, M('apply_title')));
    const name = input('name', 'text', 80); name.required = true;
    const contact = input('contact', 'text', 120); contact.required = true;
    const group = el('select'); [['Forex', t(S.nav.forex)], ['Politics', t(S.nav.politics)], ['Both', J('both')]].forEach(([v, l]) => { const o = el('option', null, l); o.value = v; group.append(o); });
    const reason = el('textarea'); reason.rows = 4; reason.maxLength = 1500;
    const agree = input('agree', 'checkbox'); agree.required = true;
    const ag = el('label', 'check'); ag.append(agree, el('span', null, J('agree')));
    f.append(field(J('name'), name), field(J('contact'), contact), field(J('group'), group), field(J('reason'), reason), ag);
    const b = el('button', 'btn gold', J('send')); b.type = 'submit'; f.append(b, el('p', 'note safe', J('safety')));
    f.onsubmit = async e => {
      e.preventDefault(); b.disabled = true;
      const { error } = await sb.from('profiles').insert({ id: state.user.id, display_name: name.value.trim(), contact: contact.value.trim(), group_pref: group.value, reason: reason.value.trim() });
      b.disabled = false;
      if (error) return fail(error);
      refresh();
    };
    root.append(f);
  }

  function ytId(u) { const m = String(u || '').match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/); return m ? m[1] : ''; }
  function mpost(p) {
    const c = el('article', 'post ' + (p.tier_required === 'special' ? 'c5' : 'c2'));
    if (p.image_url) { const i = el('img'); i.src = p.image_url; i.alt = ''; i.loading = 'lazy'; c.append(i); }
    const b = el('div', 'post-body');
    b.append(el('span', 'date', p.tier_required === 'special' ? M('special') : M('regular')), el('h3', null, p.title));
    String(p.body || '').split(/\n\s*\n/).filter(Boolean).forEach(x => b.append(el('p', null, x.trim())));
    const y = ytId(p.video_url);
    if (y) { const f = el('iframe', 'yt'); f.src = 'https://www.youtube-nocookie.com/embed/' + y; f.allowFullscreen = true; f.loading = 'lazy'; b.append(f); }
    else if (p.video_url) { const v = el('video', 'media'); v.src = p.video_url; v.controls = true; v.preload = 'metadata'; b.append(v); }
    if (p.audio_url) { const a = el('audio', 'media'); a.src = p.audio_url; a.controls = true; a.preload = 'none'; b.append(a); }
    c.append(b); return c;
  }

  function when(ts) {
    if (!ts) return '';
    const L = { my: 'my-MM', en: 'en-GB', ko: 'ko-KR' }[document.documentElement.lang] || 'en-GB';
    try { return new Date(ts).toLocaleString(L, { dateStyle: 'full', timeStyle: 'short' }); } catch (e) { return new Date(ts).toLocaleString(); }
  }
  function meetCard(x) {
    const c = el('div', 'meet ' + (x.tier_required === 'special' ? 'c5' : 'c2'));
    const i = el('div'); i.append(el('span', 'date', x.tier_required === 'special' ? M('special') : M('regular')), el('h3', null, x.title));
    if (x.starts_at) i.append(el('p', 'when', when(x.starts_at)));
    if (x.body) i.append(el('p', 'note', x.body));
    const a = el('a', 'btn gold', M('join_meeting')); a.href = x.meeting_url; a.target = '_blank'; a.rel = 'noopener';
    c.append(i, a); return c;
  }
  async function drawMember(p) {
    const head = el('div', 'mstate ok');
    head.append(el('b', null, M('welcome') + ', ' + p.display_name), el('span', 'tier ' + p.tier, p.tier === 'special' ? M('special') : M('regular')));
    const { data, error } = await sb.from('member_posts').select('*').order('created_at', { ascending: false });
    if (error) return fail(error);
    const now = Date.now() - 6 * 3600e3;
    const meets = data.filter(x => x.meeting_url && (!x.starts_at || new Date(x.starts_at).getTime() > now))
      .sort((a, b) => String(a.starts_at || '').localeCompare(String(b.starts_at || '')));
    const posts = data.filter(x => !x.meeting_url);
    root.append(head, el('h2', null, M('meetings')));
    const mb = el('div', 'meetings'); root.append(mb);
    if (!meets.length) mb.append(el('p', 'note', M('no_meetings')));
    meets.forEach(x => mb.append(meetCard(x)));
    if (meets.length) root.append(el('p', 'note', M('meeting_tip')));
    root.append(el('h2', null, M('member_posts')));
    const box = el('div', 'posts'); root.append(box);
    if (!posts.length) box.append(el('p', 'note', M('no_posts')));
    posts.forEach(x => box.append(mpost(x)));
  }

  /* ---------- owner panel (Burmese only: only the owner sees it) ---------- */
  async function drawAdmin() {
    root.append(el('h2', null, 'စီမံခန့်ခွဲရေး — အဖွဲ့ဝင်များ'));
    const list = el('div', 'adm-list'); root.append(list);
    const { data: ps, error } = await sb.from('profiles').select('*').order('created_at', { ascending: false });
    if (error) return fail(error);
    const label = { pending: 'စောင့်ဆိုင်းဆဲ', approved: 'လက်ခံပြီး', rejected: 'ငြင်းပယ်ပြီး' };
    if (!ps.length) list.append(el('p', 'note', 'လျှောက်လွှာ မရှိသေးပါ။'));
    ps.forEach(p => {
      const row = el('div', 'adm-row ' + p.status);
      const info = el('div');
      info.append(el('b', null, p.display_name), el('span', null, ' · ' + (p.contact || '') + ' · ' + (p.group_pref || '')),
        el('p', 'note', p.reason || ''), el('span', 'tag ' + p.status, label[p.status] + (p.status === 'approved' ? ' · ' + (p.tier === 'special' ? 'သီးသန့်' : 'ရိုးရိုး') : '')));
      const act = el('div', 'adm-act');
      const upd = async v => { const { error } = await sb.from('profiles').update(v).eq('id', p.id); if (error) return fail(error); refresh(); };
      act.append(
        btn('ရိုးရိုးအဖွဲ့ဝင် လက်ခံ', 'teal small', () => upd({ status: 'approved', tier: 'regular' })),
        btn('သီးသန့်အဖွဲ့ဝင် လက်ခံ', 'violet small', () => upd({ status: 'approved', tier: 'special' })),
        btn('လက်မခံ', 'coral small', () => upd({ status: 'rejected' })));
      row.append(info, act); list.append(row);
    });

    root.append(el('h2', null, 'အဖွဲ့ဝင် သီးသန့် ပို့စ် အသစ်'));
    const f = el('form', 'fb');
    const sec = el('select'); [['forex', 'Forex'], ['politics', 'နိုင်ငံရေး'], ['general', 'အထွေထွေ']].forEach(([v, l]) => { const o = el('option', null, l); o.value = v; sec.append(o); });
    const tier = el('select'); [['regular', 'အဖွဲ့ဝင် အားလုံး မြင်ရ'], ['special', 'သီးသန့်အဖွဲ့ဝင်သာ မြင်ရ']].forEach(([v, l]) => { const o = el('option', null, l); o.value = v; tier.append(o); });
    const title = input('title', 'text', 200); title.required = true;
    const body = el('textarea'); body.rows = 6;
    const img = input('image', 'url', 500), vid = input('video', 'url', 500), aud = input('audio', 'url', 500);
    const isMeet = input('is_meeting', 'checkbox'); const mt = el('label', 'check'); mt.append(isMeet, el('span', null, 'ဒါက အွန်လိုင်း အစည်းအဝေး ဖြစ်သည် (Jitsi link ကို အလိုအလျောက် ဖန်တီးပေးမည်)'));
    const starts = input('starts', 'datetime-local');
    const mlink = input('mlink', 'url', 500); mlink.placeholder = 'https://meet.jit.si/... (Zoom/Google Meet link လည်း ထည့်လို့ရ)';
    const mbox = el('div', 'mfields'); mbox.hidden = true;
    mbox.append(field('စတင်မည့် ရက်/အချိန်', starts), field('အစည်းအဝေး link (အလွတ်ထားရင် Jitsi link အသစ် ဖန်တီးမည်)', mlink));
    isMeet.onchange = () => { mbox.hidden = !isMeet.checked; };
    f.append(field('အပိုင်း', sec), field('ဘယ်သူ မြင်ရမလဲ', tier), field('ခေါင်းစဉ်', title), field('စာသား', body),
      mt, mbox,
      field('ဓာတ်ပုံ link (မဖြစ်မနေမဟုတ်)', img), field('YouTube link (Unlisted ထားပါ) သို့မဟုတ် ဗီဒီယို link', vid), field('အသံဖိုင် link', aud));
    const b = el('button', 'btn gold', 'တင်မည်'); b.type = 'submit'; f.append(b);
    f.onsubmit = async e => {
      e.preventDefault();
      let meeting_url = null, starts_at = null;
      if (isMeet.checked) {
        const rnd = Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, '0')).join('');
        meeting_url = mlink.value.trim() || 'https://meet.jit.si/kyawmyint-' + rnd;
        starts_at = starts.value ? new Date(starts.value).toISOString() : null;
      }
      const { error } = await sb.from('member_posts').insert({ section: sec.value, tier_required: tier.value, title: title.value.trim(), body: body.value, image_url: img.value || null, video_url: vid.value || null, audio_url: aud.value || null, meeting_url, starts_at });
      if (error) return fail(error); refresh();
    };
    root.append(f);

    root.append(el('h2', null, 'တင်ထားသော ပို့စ်များ'));
    const pl = el('div', 'adm-list'); root.append(pl);
    const { data: posts } = await sb.from('member_posts').select('*').order('created_at', { ascending: false });
    (posts || []).forEach(p => {
      const row = el('div', 'adm-row' + (p.visible ? '' : ' hiddenpost'));
      const info = el('div'); info.append(el('b', null, (p.meeting_url ? '📅 ' : '') + p.title), el('span', 'tag', (p.tier_required === 'special' ? 'သီးသန့်' : 'အားလုံး') + ' · ' + (p.visible ? 'ပြနေသည်' : 'ဖျောက်ထားသည်')));
      if (p.meeting_url) { const a = el('a', 'note', ' ' + when(p.starts_at) + ' → ' + p.meeting_url); a.href = p.meeting_url; a.target = '_blank'; a.rel = 'noopener'; info.append(el('br'), a); }
      const upd = async v => { const { error } = await sb.from('member_posts').update(v).eq('id', p.id); if (error) return fail(error); refresh(); };
      const act = el('div', 'adm-act');
      act.append(btn(p.visible ? 'ဖျောက်မည်' : 'ပြမည်', 'small', () => upd({ visible: !p.visible })),
        btn(p.tier_required === 'special' ? 'အားလုံးကို ပြမည်' : 'သီးသန့်သာ', 'violet small', () => upd({ tier_required: p.tier_required === 'special' ? 'regular' : 'special' })),
        btn('ဖျက်မည်', 'coral small', async () => { if (!confirmDel(row)) return; const { error } = await sb.from('member_posts').delete().eq('id', p.id); if (error) return fail(error); refresh(); }));
      row.append(info, act); pl.append(row);
    });
  }
  function confirmDel(row) { if (row.dataset.sure) return true; row.dataset.sure = 1; row.classList.add('sure'); return false; }

  sb.auth.onAuthStateChange(() => setTimeout(refresh, 0));
  onLang(() => draw());
  refresh();
};
