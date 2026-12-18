// A small particle engine on one canvas over the table: bursts, rings, embers, shards and rising
// motes for hits, summons, ultimates and the victory fireworks, plus screen shake.

const W = 1280;
const H = 720;

export class Particles {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.list = [];
    this.rings = [];
    this.last = performance.now();
    this.running = false;
  }

  start() {
    if (this.running) return;
    this.running = true;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.step(dt);
      this.draw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** Advance the simulation without drawing frames in between (used by screenshot scenes). */
  advance(seconds) {
    for (let t = 0; t < seconds; t += 1 / 60) this.step(1 / 60);
    this.draw();
  }

  burst(x, y, { color = '#fff', colors = null, count = 24, speed = 220, size = 3, life = 0.8, gravity = 200, shape = 'dot', spread = Math.PI * 2, angle = 0 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = speed * (0.35 + Math.random() * 0.75);
      this.list.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, size: size * (0.6 + Math.random() * 0.8),
        color: colors ? colors[i % colors.length] : color, gravity, shape, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 10,
      });
    }
  }

  ring(x, y, color = '#fff', radius = 120, life = 0.6, width = 6) {
    this.rings.push({ x, y, color, radius, life, max: life, width });
  }

  /** Rising motes over an area (summon light, awakening aura). */
  motes(x, y, w, h, color, count = 40) {
    for (let i = 0; i < count; i++) {
      this.list.push({ x: x + Math.random() * w, y: y + Math.random() * h, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 140, life: 1.2 + Math.random(), max: 2.2, size: 1.5 + Math.random() * 2.5, color, gravity: -20, shape: 'dot', rot: 0, spin: 0 });
    }
  }

  step(dt) {
    for (const p of this.list) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
  }

  draw() {
    const { ctx } = this;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.lineWidth = r.width * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * (0.2 + k), 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of this.list) {
      const a = Math.max(0, Math.min(1, p.life / p.max * 1.4));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.shape === 'shard') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 2.5);
        ctx.lineTo(p.size, 0);
        ctx.lineTo(0, p.size * 2.5);
        ctx.lineTo(-p.size, 0);
        ctx.fill();
        ctx.restore();
      } else if (p.shape === 'streak') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

/** Shake an element (the table) for `ms` with strength `px`. */
export function shake(el, px = 8, ms = 380) {
  el.animate(
    Array.from({ length: 8 }, (_, i) => {
      const k = 1 - i / 8;
      return { transform: `translate(${(Math.random() - 0.5) * 2 * px * k}px, ${(Math.random() - 0.5) * 2 * px * k}px)` };
    }).concat([{ transform: 'translate(0,0)' }]),
    { duration: ms, easing: 'linear' },
  );
}
