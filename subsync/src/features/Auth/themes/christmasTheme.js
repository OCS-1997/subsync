/**
 * Christmas Theme Controller for LoginPage
 * Purely visual & non-blocking (pointer-events: none).
 * Can be switched off easily by removing the import/call in LoginPage.jsx.
 */

export function isChristmasSeason(date = new Date()) {
  return date.getMonth() === 11 && date.getDate() >= 20 && date.getDate() <= 26;
}

export function initChristmasTheme(rootEl) {
  if (!rootEl || !isChristmasSeason()) return () => {};

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  rootEl.classList.add('christmas-theme');

  // 1. Background Decorative Layer (Moon, Stars, Snowy Hills, Pine Trees)
  const decorLayer = document.createElement('div');
  decorLayer.className = 'christmas-decor-layer';
  decorLayer.setAttribute('aria-hidden', 'true');

  // Moon
  const moon = document.createElement('div');
  moon.className = 'christmas-moon';
  decorLayer.appendChild(moon);

  // Twinkling Stars
  const starCount = 42;
  for (let i = 0; i < starCount; i++) {
    const star = document.createElement('div');
    star.className = 'christmas-star';
    const size = 1.5 + Math.random() * 2.5;
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.top = `${Math.random() * 62}%`;
    star.style.left = `${Math.random() * 100}%`;
    star.style.setProperty('--twinkle-duration', `${2.2 + Math.random() * 3}s`);
    star.style.setProperty('--twinkle-delay', `${Math.random() * 3}s`);
    decorLayer.appendChild(star);
  }

  // Snowy Hills & Pine Trees with Blinking Lights (SVG)
  const landscape = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  landscape.setAttribute('class', 'christmas-landscape');
  landscape.setAttribute('viewBox', '0 0 1440 320');
  landscape.setAttribute('preserveAspectRatio', 'none');
  landscape.innerHTML = `
    <!-- Distant Snowy Hill -->
    <path d="M0,220 Q260,130 560,200 T1120,180 T1440,210 L1440,320 L0,320 Z" fill="#1e3a5f" opacity="0.65" />
    <!-- Foreground Snowy Hill -->
    <path d="M0,260 Q320,190 720,245 T1440,225 L1440,320 L0,320 Z" fill="#e2e8f0" opacity="0.92" />
    <path d="M0,275 Q380,215 780,265 T1440,245 L1440,320 L0,320 Z" fill="#f8fafc" />

    <!-- Pine Tree 1 (Left) -->
    <g transform="translate(90, 145)">
      <polygon points="35,0 0,55 70,55" fill="#14532d" />
      <polygon points="35,28 -6,85 76,85" fill="#166534" />
      <polygon points="35,58 -12,118 82,118" fill="#15803d" />
      <circle cx="35" cy="22" r="3" fill="#facc15" class="christmas-tree-light" style="--light-duration:1.4s;--light-delay:0.1s" />
      <circle cx="22" cy="52" r="3" fill="#ef4444" class="christmas-tree-light" style="--light-duration:1.9s;--light-delay:0.5s" />
      <circle cx="48" cy="65" r="3" fill="#38bdf8" class="christmas-tree-light" style="--light-duration:1.6s;--light-delay:0.9s" />
      <circle cx="18" cy="95" r="3" fill="#facc15" class="christmas-tree-light" style="--light-duration:2.1s;--light-delay:0.3s" />
      <circle cx="54" cy="102" r="3" fill="#ef4444" class="christmas-tree-light" style="--light-duration:1.5s;--light-delay:0.7s" />
    </g>

    <!-- Pine Tree 2 (Left-Center) -->
    <g transform="translate(210, 175) scale(0.8)">
      <polygon points="35,0 0,55 70,55" fill="#14532d" />
      <polygon points="35,28 -6,85 76,85" fill="#166534" />
      <polygon points="35,58 -12,118 82,118" fill="#15803d" />
      <circle cx="35" cy="25" r="3" fill="#ef4444" class="christmas-tree-light" style="--light-duration:1.7s;--light-delay:0.4s" />
      <circle cx="25" cy="68" r="3" fill="#facc15" class="christmas-tree-light" style="--light-duration:1.3s;--light-delay:0.8s" />
      <circle cx="48" cy="92" r="3" fill="#4ade80" class="christmas-tree-light" style="--light-duration:2.0s;--light-delay:0.2s" />
    </g>

    <!-- Pine Tree 3 (Right-Center) -->
    <g transform="translate(1150, 165) scale(0.85)">
      <polygon points="35,0 0,55 70,55" fill="#14532d" />
      <polygon points="35,28 -6,85 76,85" fill="#166534" />
      <polygon points="35,58 -12,118 82,118" fill="#15803d" />
      <circle cx="35" cy="20" r="3" fill="#facc15" class="christmas-tree-light" style="--light-duration:1.5s;--light-delay:0.2s" />
      <circle cx="22" cy="62" r="3" fill="#ef4444" class="christmas-tree-light" style="--light-duration:1.8s;--light-delay:0.6s" />
      <circle cx="50" cy="88" r="3" fill="#38bdf8" class="christmas-tree-light" style="--light-duration:1.4s;--light-delay:1.0s" />
    </g>

    <!-- Pine Tree 4 (Right) -->
    <g transform="translate(1280, 140)">
      <polygon points="35,0 0,55 70,55" fill="#14532d" />
      <polygon points="35,28 -6,85 76,85" fill="#166534" />
      <polygon points="35,58 -12,118 82,118" fill="#15803d" />
      <circle cx="35" cy="22" r="3" fill="#ef4444" class="christmas-tree-light" style="--light-duration:1.6s;--light-delay:0.3s" />
      <circle cx="46" cy="54" r="3" fill="#facc15" class="christmas-tree-light" style="--light-duration:2.0s;--light-delay:0.7s" />
      <circle cx="20" cy="78" r="3" fill="#4ade80" class="christmas-tree-light" style="--light-duration:1.5s;--light-delay:0.1s" />
      <circle cx="52" cy="100" r="3" fill="#ef4444" class="christmas-tree-light" style="--light-duration:1.9s;--light-delay:0.5s" />
    </g>
  `;
  decorLayer.appendChild(landscape);
  rootEl.appendChild(decorLayer);

  // 2. Login Card Snow Cap, Icicles & Corner Frost
  const cardTarget = rootEl.querySelector('.max-w-md.my-auto');
  const cardOverlays = [];
  if (cardTarget) {
    cardTarget.classList.add('christmas-card-target');

    const snowCap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    snowCap.setAttribute('class', 'christmas-card-snow');
    snowCap.setAttribute('viewBox', '0 0 400 26');
    snowCap.setAttribute('preserveAspectRatio', 'none');
    snowCap.setAttribute('aria-hidden', 'true');
    snowCap.innerHTML = `
      <path d="M0,18 Q25,2 60,12 T130,10 T200,8 T275,11 T345,9 T400,16 L400,26 L0,26 Z" fill="#f8fafc" />
      <path d="M0,22 Q45,14 95,20 T195,18 T295,21 T400,20 L400,26 L0,26 Z" fill="#e2e8f0" />
    `;

    const icicles = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icicles.setAttribute('class', 'christmas-card-icicles');
    icicles.setAttribute('viewBox', '0 0 400 18');
    icicles.setAttribute('preserveAspectRatio', 'none');
    icicles.setAttribute('aria-hidden', 'true');
    icicles.innerHTML = `
      <polygon points="18,0 23,0 20.5,14" fill="#bae6fd" opacity="0.85" />
      <polygon points="48,0 52,0 50,10" fill="#e0f2fe" opacity="0.8" />
      <polygon points="95,0 101,0 98,16" fill="#bae6fd" opacity="0.9" />
      <polygon points="145,0 149,0 147,9" fill="#e0f2fe" opacity="0.75" />
      <polygon points="210,0 216,0 213,15" fill="#bae6fd" opacity="0.85" />
      <polygon points="265,0 269,0 267,11" fill="#e0f2fe" opacity="0.8" />
      <polygon points="320,0 326,0 323,17" fill="#bae6fd" opacity="0.9" />
      <polygon points="368,0 372,0 370,10" fill="#e0f2fe" opacity="0.8" />
    `;

    const frost = document.createElement('div');
    frost.className = 'christmas-card-frost';
    frost.setAttribute('aria-hidden', 'true');

    cardTarget.appendChild(snowCap);
    cardTarget.appendChild(icicles);
    cardTarget.appendChild(frost);
    cardOverlays.push(snowCap, icicles, frost);
  }

  // 3. Continuous Falling Snow Canvas
  const canvas = document.createElement('canvas');
  canvas.className = 'christmas-snow-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  rootEl.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let animationFrameId = null;
  let snowflakes = [];

  const resizeCanvas = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const flakeCount = prefersReducedMotion ? 25 : 65;
  snowflakes = Array.from({ length: flakeCount }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1.2 + Math.random() * 2.8,
    speedY: 0.5 + Math.random() * 1.4,
    driftAmp: 0.3 + Math.random() * 0.8,
    driftPhase: Math.random() * Math.PI * 2,
    opacity: 0.4 + Math.random() * 0.55,
  }));

  const drawSnow = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const f of snowflakes) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
      ctx.fill();

      if (!prefersReducedMotion) {
        f.y += f.speedY;
        f.driftPhase += 0.015;
        f.x += Math.sin(f.driftPhase) * f.driftAmp;

        if (f.y > canvas.height + f.r) {
          f.y = -f.r;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width + f.r) f.x = -f.r;
        if (f.x < -f.r) f.x = canvas.width + f.r;
      }
    }

    if (!prefersReducedMotion) {
      animationFrameId = window.requestAnimationFrame(drawSnow);
    }
  };

  drawSnow();

  // Cleanup function
  return () => {
    rootEl.classList.remove('christmas-theme');
    if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    window.removeEventListener('resize', resizeCanvas);
    decorLayer.remove();
    canvas.remove();
    if (cardTarget) {
      cardTarget.classList.remove('christmas-card-target');
      cardOverlays.forEach((el) => el.remove());
    }
  };
}
