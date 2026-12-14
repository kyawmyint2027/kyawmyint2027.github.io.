/* Real 3D gold coin: builds the reeded rim, spins 360°, and lets visitors grab and turn it.
   Phones & touch tablets get a flat, still coin image instead (theme.css), so nothing runs there.
   On desktop the big coin is only built and animated while it is on screen. */
(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 1100px)').matches;
  if (lite) return;

  function buildEdge(coin) {
    coin.querySelectorAll('.coin-edge').forEach(e => e.remove());
    const d = coin.offsetWidth;
    if (!d) return;
    const n = d > 80 ? 72 : 24;
    const r = d / 2 - 0.5;
    const seg = (Math.PI * d) / n + 0.6;
    coin.style.setProperty('--seg', seg.toFixed(2) + 'px');
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const e = document.createElement('span');
      e.className = 'coin-edge';
      e.style.transform = `rotateZ(${(360 / n) * i}deg) translateY(${r.toFixed(2)}px) rotateX(-90deg)`;
      frag.appendChild(e);
    }
    coin.appendChild(frag);
  }

  function setGlint(coin, deg) {
    const p = 50 + 45 * Math.sin((deg * Math.PI) / 180);
    coin.style.setProperty('--glint', p.toFixed(1) + '%');
  }

  function interactive(coin) {
    coin.style.animation = 'none';
    let ay = 0, ax = 0, vy = reduced ? 0 : 0.06; // deg per ms
    const auto = reduced ? 0 : 0.06;
    let drag = null, last = performance.now(), raf = 0;

    function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    function frame(now) {
      raf = 0;
      if (document.hidden) return;
      const dt = Math.min(50, now - last); last = now;
      if (!drag) {
        ay += vy * dt;
        vy += (auto - vy) * Math.min(1, dt / 900);   // inertia eases back to the idle spin
        ax += (0 - ax) * Math.min(1, dt / 300);      // tilt settles back
      }
      coin.style.transform = `rotateX(${ax.toFixed(2)}deg) rotateY(${ay.toFixed(2)}deg)`;
      setGlint(coin, ay + ax);
      raf = requestAnimationFrame(frame);
    }
    coin._start = start; coin._stop = stop;

    coin.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), vy: 0 };
      coin.classList.add('dragging');
      coin.setPointerCapture(e.pointerId);
    });
    coin.addEventListener('pointermove', e => {
      if (!drag) return;
      const now = performance.now();
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      ay += dx * 0.9;
      ax = Math.max(-40, Math.min(40, ax - dy * 0.6));
      drag.vy = (dx * 0.9) / Math.max(8, now - drag.t);
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
    });
    const end = () => {
      if (!drag) return;
      vy = Math.max(-2, Math.min(2, drag.vy || auto));
      drag = null;
      coin.classList.remove('dragging');
    };
    coin.addEventListener('pointerup', end);
    coin.addEventListener('pointercancel', end);
  }

  function init() {
    const small = [...document.querySelectorAll('.coin:not(.coin-lg)')];
    const large = [...document.querySelectorAll('.coin.coin-lg')];
    const built = new Set(small);
    small.forEach(buildEdge);
    // sizes change with media queries and when hidden views become visible
    const rebuild = () => built.forEach(buildEdge);
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(rebuild, 150); });
    addEventListener('hashchange', () => setTimeout(rebuild, 60));

    // big coin: build the rim and start spinning only when it scrolls into view; stop when it leaves
    const wake = coin => {
      if (!built.has(coin)) { built.add(coin); buildEdge(coin); interactive(coin); }
      else if (!coin.querySelector('.coin-edge')) buildEdge(coin);
      coin._start();
    };
    if (!('IntersectionObserver' in window)) { large.forEach(wake); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      e.target._vis = e.isIntersecting;
      if (e.isIntersecting) wake(e.target); else if (e.target._stop) e.target._stop();
    }), { rootMargin: '120px 0px' });
    large.forEach(c => io.observe(c));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) large.forEach(c => { if (c._start && c._vis) c._start(); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
