/* kyawmyint.com — site-wide 3D background + scroll reveal (theme v2).
   Plain canvas 2D, no libraries. Draws: a warp starfield, a neon
   perspective grid floor, and three rotating wireframe solids that
   drift with the mouse and the scroll position. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 640px)').matches;
  /* phones & touch tablets: no 3D canvas at all (theme.css shows a still gold gradient instead) */
  const lite = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 1100px)').matches;

  /* auto-hide the floating nav while scrolling down, show it on scroll up */
  const nav = document.querySelector('.nav');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (nav && !document.querySelector('.cmdk-modal:not([hidden]),.reader-modal:not([hidden])')) {
      if (y > 160 && y > lastY + 6) nav.classList.add('nav-hide');
      else if (y < lastY - 6 || y < 160) nav.classList.remove('nav-hide');
    }
    lastY = y;
  }, { passive: true });

  if (!lite) drawBackground();
  function drawBackground() {
  const cv = document.createElement('canvas');
  cv.id = 'bg-3d';
  cv.setAttribute('aria-hidden', 'true');
  const orb = document.createElement('div');
  orb.className = 'bg-orb';
  document.body.prepend(orb);
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  let W = 0, H = 0;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  function size() {
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  addEventListener('resize', size, { passive: true });

  /* ---------- stars ---------- */
  const STARS = small ? 140 : 320;
  const stars = [];
  const hues = [38, 42, 45, 48, 52];
  for (let i = 0; i < STARS; i++) stars.push(newStar(true));
  function newStar(any) {
    return { x: (Math.random() - .5) * 2000, y: (Math.random() - .5) * 1400, z: any ? Math.random() * 1600 + 50 : 1650, h: hues[(Math.random() * hues.length) | 0] };
  }

  /* ---------- wireframe solids ---------- */
  const t = (1 + Math.sqrt(5)) / 2;
  const icoV = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
  const icoE = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
    const a = icoV[i], b = icoV[j];
    const d = Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
    if (Math.abs(d - 2) < .01) icoE.push([i, j]);
  }
  function torus(R, r, n, m) {
    const v = [], e = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const u = i / n * Math.PI * 2, w = j / m * Math.PI * 2;
      v.push([(R + r * Math.cos(w)) * Math.cos(u), r * Math.sin(w), (R + r * Math.cos(w)) * Math.sin(u)]);
      const k = i * m + j;
      e.push([k, i * m + (j + 1) % m], [k, ((i + 1) % n) * m + j]);
    }
    return { v, e };
  }
  const tor = torus(1.25, .45, 22, 10);
  const octV = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const octE = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[2,5],[3,4],[3,5]];
  const solids = [
    { v: icoV, e: icoE, s: .10, x: .90, y: .22, sp: .0042, c: [226, 197, 136], par: .25 },
    { v: tor.v, e: tor.e, s: .075, x: .05, y: .78, sp: .0030, c: [191, 157, 94], par: .45 },
    { v: octV, e: octE, s: .06, x: .62, y: .95, sp: .0055, c: [236, 214, 156], par: .65 }
  ];

  if (small) { solids.splice(1, 1); solids[0].x = .92; solids[0].y = .14; solids[1].x = .88; }

  let mx = 0, my = 0, tmx = 0, tmy = 0, sy = scrollY, a = 0;
  addEventListener('mousemove', e => { tmx = e.clientX / W - .5; tmy = e.clientY / H - .5; }, { passive: true });
  addEventListener('scroll', () => { sy = scrollY; }, { passive: true });

  function rot(p, ax, ay) {
    const cy = Math.cos(ay), sy_ = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    const x = p[0] * cy - p[2] * sy_, z = p[2] * cy + p[0] * sy_;
    const y = p[1] * cx - z * sx, z2 = z * cx + p[1] * sx;
    return [x, y, z2];
  }

  function frame() {
    if (!reduced) requestAnimationFrame(frame);
    if (document.hidden) return;
    a += 1;
    mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2 + mx * 60, cy = H / 2 + my * 40, f = Math.min(W, H) * .9;

    /* starfield (warp toward viewer) */
    const speed = reduced ? 0 : 2.2;
    for (const s of stars) {
      s.z -= speed;
      if (s.z < 20) Object.assign(s, newStar(false));
      const k = f / s.z;
      const x = cx + (s.x - mx * 300) * k, y = cy + (s.y - my * 200) * k;
      if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
      const r = Math.max(.3, 1.8 * (1 - s.z / 1700) * (small ? 1.2 : 1.5));
      const al = Math.min(1, (1 - s.z / 1700) * 1.3);
      const tw = .65 + .35 * Math.sin(performance.now() * .004 + s.x);
      ctx.fillStyle = `hsla(${s.h},80%,${70 + (s.h % 3) * 6}%,${(al * tw).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      if (r > 1.9 && tw > .9) { /* sparkle glint */
        const L = r * 4.5; ctx.strokeStyle = `rgba(255,236,180,${(al * .8).toFixed(2)})`; ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x + L, y); ctx.moveTo(x, y - L); ctx.lineTo(x, y + L); ctx.stroke();
      }
    }

    /* neon perspective grid floor */
    const horizon = H * .74 - Math.min(sy * .05, 60);
    const g = ctx.createLinearGradient(0, horizon, 0, H);
    g.addColorStop(0, 'rgba(155,121,69,0)');
    g.addColorStop(1, 'rgba(155,121,69,.26)');
    ctx.strokeStyle = g; ctx.lineWidth = 1;
    ctx.beginPath();
    const vx = cx;
    for (let i = -24; i <= 24; i++) {
      ctx.moveTo(vx + i * 6, horizon);
      ctx.lineTo(vx + i * W * .14, H + 40);
    }
    const off = (a * .9) % 40;
    for (let j = 0; j < 22; j++) {
      const d = j * 40 + off;
      const yy = horizon + (H - horizon) * Math.pow(d / 880, 2.2);
      if (yy > H) break;
      ctx.moveTo(0, yy); ctx.lineTo(W, yy);
    }
    ctx.stroke();
    const hz = ctx.createLinearGradient(0, horizon - 2, 0, horizon + 2);
    hz.addColorStop(0, 'rgba(191,157,94,0)'); hz.addColorStop(.5, 'rgba(191,157,94,.3)'); hz.addColorStop(1, 'rgba(191,157,94,0)');
    ctx.fillStyle = hz; ctx.fillRect(0, horizon - 2, W, 4);

    /* rotating wireframe solids */
    for (const o of solids) {
      const scale = Math.min(W, H) * o.s * (small ? .8 : 1);
      const ox = W * o.x + mx * 90 * o.par * 2;
      const oy = H * o.y - (sy * o.par) % (H * 1.4) + my * 60 * o.par * 2;
      const yy = ((oy % (H * 1.4)) + H * 1.4) % (H * 1.4) - H * .2;
      const ax = a * o.sp * .7 + my, ay = a * o.sp + mx * 2;
      const P = o.v.map(p => {
        const r = rot(p, ax, ay);
        const k = 4 / (4 + r[2]);
        return [ox + r[0] * scale * k, yy + r[1] * scale * k, r[2]];
      });
      const [R, G, B] = o.c;
      ctx.lineWidth = 1.2;
      ctx.shadowColor = `rgb(${R},${G},${B})`; ctx.shadowBlur = 8;
      for (const [i, j] of o.e) {
        const z = (P[i][2] + P[j][2]) / 2;
        ctx.strokeStyle = `rgba(${R},${G},${B},${(.32 - z * .1).toFixed(2)})`;
        ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }
  }
  requestAnimationFrame(frame);
  }

  /* ---------- 3D scroll reveal ---------- */
  if (reduced || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { const n = e.target; n.classList.add('in'); io.unobserve(n); setTimeout(() => { n.style.transitionDelay = ''; }, 1200); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  const SEL = '.stack-card,.track,.creds > div,.pr,.post,.box,.wf-card,.sess-card,.path > li,.topic,.roles li,.clist li,.calc-card,.journal-card,.hub-box,.about > img,.fb,.check-card';
  function scan() {
    document.querySelectorAll(SEL).forEach((n, i) => {
      if (n.dataset.rv) return;
      n.dataset.rv = '1';
      n.classList.add('rv');
      n.style.transitionDelay = ((i % 4) * 70) + 'ms';
      io.observe(n);
    });
  }
  scan();
  new MutationObserver(scan).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  /* re-run reveal when switching tabs (hash views) */
  addEventListener('hashchange', () => setTimeout(() => {
    document.querySelectorAll('.rv:not(.in)').forEach(n => {
      const r = n.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) n.classList.add('in');
    });
  }, 60));
})();
