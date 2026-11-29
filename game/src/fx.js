// Juice: particles, floating damage numbers, screen shake, hit-stop and
// banners. One job: make every landed hit read — hit-stop + shake + sparks
// fire together from one call, tiered by impact (small / medium / large).

export class Fx {
  constructor() {
    this.particles = [];
    this.numbers = [];
    this.banners = [];
    this.trauma = 0;
    this.hitStop = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.time = 0;
  }

  reset() {
    this.particles = [];
    this.numbers = [];
    this.banners = [];
    this.trauma = 0;
    this.hitStop = 0;
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5,
        life: 22 + Math.random() * 14, maxLife: 36, size: 3 + Math.random() * 5, color,
      });
    }
  }

  damageNumber(x, y, text, color, big) {
    this.numbers.push({ x, y, text, color, big: !!big, life: 50 });
  }

  banner(text, sub, color, frames) {
    this.banners.push({ text, sub: sub || '', color: color || '#ffd166', frames: frames || 70, max: frames || 70 });
  }

  // tier: 'small' | 'medium' | 'large'
  impact(x, y, tier) {
    if (tier === 'small') {
      this.trauma = Math.max(this.trauma, 0.15);
      this.burst(x, y, '#ffe066', 4, 3);
    } else if (tier === 'medium') {
      this.trauma = Math.max(this.trauma, 0.4);
      this.hitStop = Math.max(this.hitStop, 3);
      this.burst(x, y, '#ffb020', 10, 5);
      this.burst(x, y, '#ffffff', 4, 4);
    } else {
      this.trauma = Math.max(this.trauma, 0.85);
      this.hitStop = Math.max(this.hitStop, 7);
      this.burst(x, y, '#ff5a3c', 24, 8);
      this.burst(x, y, '#ffe066', 12, 6);
      this.burst(x, y, '#ffffff', 8, 5);
    }
  }

  update() {
    this.time++;
    if (this.hitStop > 0) this.hitStop--;
    this.trauma = Math.max(0, this.trauma - 0.03);
    // Smooth shake from summed sines, never a random offset per frame.
    const s = this.trauma * this.trauma * 14;
    this.shakeX = s * (Math.sin(this.time * 1.7) * 0.6 + Math.sin(this.time * 2.9) * 0.4);
    this.shakeY = s * (Math.sin(this.time * 2.3) * 0.6 + Math.sin(this.time * 3.7) * 0.4);
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const n of this.numbers) {
      n.y -= 1.2;
      n.life--;
    }
    this.numbers = this.numbers.filter((n) => n.life > 0);
    for (const b of this.banners) b.frames--;
    this.banners = this.banners.filter((b) => b.frames > 0);
  }

  get frozen() { return this.hitStop > 0; }
}
