// Canvas particle layer and floating combat numbers above the table.

const particles = [];
let canvas = null;
let ctx = null;
let rafId = null;

export function initFx(canvasEl) {
  canvas = canvasEl;
  ctx = canvas.getContext("2d");
  seedEmbers();
  loop();
}

function seedEmbers() {
  for (let i = 0; i < 70; i++) {
    particles.push({
      x: Math.random() * 1280,
      y: Math.random() * 720,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.15 - Math.random() * 0.45,
      r: 0.8 + Math.random() * 2.2,
      hue: 18 + Math.random() * 30,
      life: Infinity,
      ambient: true,
    });
  }
}

export function burst(x, y, color, count = 26, speed = 3.2) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 1,
      r: 1 + Math.random() * 3,
      color,
      life: 42 + Math.random() * 30,
      ambient: false,
    });
  }
}

export function ringPulse(x, y, color) {
  particles.push({ x, y, vx: 0, vy: 0, r: 6, color, life: 26, ring: true, ambient: false });
}

function loop() {
  rafId = requestAnimationFrame(loop);
  if (!ctx) return;
  ctx.clearRect(0, 0, 1280, 720);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.ambient) {
      if (p.y < -6) { p.y = 726; p.x = Math.random() * 1280; }
      ctx.beginPath();
      ctx.fillStyle = `hsla(${p.hue}, 95%, 62%, 0.55)`;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    p.life -= 1;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    const alpha = Math.min(1, p.life / 30);
    if (p.ring) {
      p.r += 4.5;
      ctx.beginPath();
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = alpha * 0.8;
      ctx.lineWidth = 3;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      p.vy += 0.05;
      ctx.beginPath();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

export function floatNumber(host, x, y, text, kind = "damage") {
  const el = document.createElement("div");
  el.className = `floater floater-${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

export function shakeStage(stageEl) {
  stageEl.classList.remove("shake");
  void stageEl.offsetWidth;
  stageEl.classList.add("shake");
}

export function stopFx() {
  if (rafId) cancelAnimationFrame(rafId);
}
