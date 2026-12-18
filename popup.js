/* Join / Feedback floating cloud popup — sends through formsubmit.co (same inbox as the full forms) */
(function () {
  var root = document.getElementById('help');
  if (!root) return;
  var fab = document.getElementById('help-fab');
  var panel = document.getElementById('help-panel');
  var tip = document.getElementById('help-tip');
  var status = document.getElementById('hp-status');
  var tabs = [].slice.call(root.querySelectorAll('.hp-tabs button'));
  var forms = { join: document.getElementById('hp-join'), feedback: document.getElementById('hp-fb') };
  var full = document.getElementById('hp-full');
  var openedAt = 0, cur = 'join';

  function msg(id) { var e = document.getElementById(id); return e ? e.textContent : ''; }
  function say(kind, text) {
    status.hidden = !text;
    status.className = 'hp-status ' + (kind || '');
    status.textContent = text || '';
  }
  function hideTip() { if (tip) tip.hidden = true; }
  function show(which) {
    cur = which;
    tabs.forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === which ? 'true' : 'false'); });
    Object.keys(forms).forEach(function (k) { forms[k].hidden = k !== which; });
    full.setAttribute('href', '#' + which);
    say('', '');
  }
  function open(which) {
    hideTip();
    panel.hidden = false;
    fab.setAttribute('aria-expanded', 'true');
    openedAt = Date.now();
    show(which || cur);
  }
  function close() {
    panel.hidden = true;
    fab.setAttribute('aria-expanded', 'false');
  }

  fab.addEventListener('click', function () { panel.hidden ? open() : close(); });
  document.getElementById('hp-close').addEventListener('click', function () { close(); fab.focus(); });
  tabs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.tab); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); fab.focus(); } });
  full.addEventListener('click', close);

  function toEmail() {
    var c = document.getElementById('c-email');
    var m = c && c.textContent.trim();
    return /^[^@\s]+@[^@\s]+$/.test(m || '') ? m : 'info@kyawmyint.com';
  }

  Object.keys(forms).forEach(function (kind) {
    var form = forms[kind];
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.elements._honey && form.elements._honey.value) return;           // bot
      if (Date.now() - openedAt < 2500) { say('err', msg('hp-msg-wait')); return; } // too fast
      var btn = form.querySelector('.hp-send');
      btn.disabled = true; say('', msg('hp-msg-sending')); status.hidden = false; status.className = 'hp-status';
      var fd = new FormData(form);
      fd.append('_subject', 'kyawmyint.com — ' + (kind === 'join' ? 'အဖွဲ့ဝင် လျှောက်လွှာ (popup)' : 'feedback (popup)'));
      fd.append('_template', 'table');
      fd.append('_captcha', 'false');
      fetch('https://formsubmit.co/ajax/' + toEmail(), { method: 'POST', headers: { Accept: 'application/json' }, body: fd })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok && String(res.j.success) !== 'false') {
            form.reset();
            say('ok', msg(kind === 'join' ? 'hp-msg-ok-join' : 'hp-msg-ok-fb'));
          } else { say('err', msg('hp-msg-fail')); }
        })
        .catch(function () { say('err', msg('hp-msg-fail')); })
        .then(function () { btn.disabled = false; });
    });
  });

  // sparkle nudge every ~9s while closed, and a one-time speech tip per session
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function nudge() {
    if (!panel.hidden || reduce) return;
    fab.classList.remove('nudge'); void fab.offsetWidth; fab.classList.add('nudge');
  }
  setInterval(nudge, 9000);
  var seen = false;
  try { seen = sessionStorage.getItem('hpTip') === '1'; } catch (e) {}
  if (!seen && tip) {
    setTimeout(function () {
      if (!panel.hidden) return;
      tip.hidden = false; nudge();
      try { sessionStorage.setItem('hpTip', '1'); } catch (e) {}
      setTimeout(hideTip, 7000);
    }, 5000);
  }
  tip && tip.addEventListener('click', function () { open('join'); });

  // old links to #join / #feedback keep working; nothing else to do here
})();
