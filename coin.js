/* Real 3D gold coin: builds the reeded rim, spins 360°, and lets visitors grab and turn it. */
(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    let drag = null, last = performance.now();

    function frame(now) {
      const dt = Math.min(50, now - last); last = now;
      if (!drag) {
        ay += vy * dt;
        vy += (auto - vy) * Math.min(1, dt / 900);   // inertia eases back to the idle spin
        ax += (0 - ax) * Math.min(1, dt / 300);      // tilt settles back
      }
      coin.style.transform = `rotateX(${ax.toFixed(2)}deg) rotateY(${ay.toFixed(2)}deg)`;
      setGlint(coin, ay + ax);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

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
    const coins = [...document.querySelectorAll('.coin')];
    const build = () => coins.forEach(buildEdge);
    build();
    // sizes change with media queries and when hidden views become visible
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 150); });
    addEventListener('hashchange', () => setTimeout(build, 60));
    coins.filter(c => c.classList.contains('coin-lg')).forEach(interactive);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
