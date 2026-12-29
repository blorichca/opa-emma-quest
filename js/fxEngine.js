// 60fps Mobile Game Juice Engine: Star Bursts, Finger Sparkle Trails, Paint Droplets & Floating +Score Popups!

const COLORS = ['#FACC15', '#EF4444', '#38BDF8', '#22C55E', '#A855F7', '#EC4899', '#F97316'];

export class GameFXEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.popups = [];
    this.running = false;
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };
    this.width = rect.width || window.innerWidth;
    this.height = rect.height || window.innerHeight;
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _clientToLocal(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return [clientX - rect.left, clientY - rect.top];
  }

  burstAtClient(clientX, clientY, { count = 24, color = null, scoreText = null } = {}) {
    this._resize();
    const [x, y] = this._clientToLocal(clientX, clientY);
    this.burst(x, y, { count, color, scoreText });
  }

  trailAtClient(clientX, clientY, color = null) {
    const [x, y] = this._clientToLocal(clientX, clientY);
    for (let i = 0; i < 2; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 1.8,
        vy: -0.6 - Math.random() * 1.4,
        size: 4 + Math.random() * 5,
        life: 1,
        decay: 0.045,
        gravity: 0.03,
        shape: 'star',
        rot: Math.random() * Math.PI,
        vrot: 0.1,
        color: color || COLORS[Math.floor(Math.random() * COLORS.length)]
      });
    }
    this._ensureLoop();
  }

  burst(x, y, { count = 24, color = null, scoreText = null } = {}) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 2.4 + Math.random() * 6.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.8,
        size: 5 + Math.random() * 7,
        life: 1,
        decay: 0.024 + Math.random() * 0.015,
        gravity: 0.22,
        shape: i % 2 === 0 ? 'star' : 'circle',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: color || COLORS[i % COLORS.length]
      });
    }

    if (scoreText) {
      this.popups.push({
        x,
        y: y - 8,
        vy: -1.6,
        text: scoreText,
        life: 1,
        scale: 0.5
      });
    }
    this._ensureLoop();
  }

  confettiShower() {
    this._resize();
    for (let i = 0; i < 80; i++) {
      this.particles.push({
        x: this.width * (0.1 + Math.random() * 0.8),
        y: this.height * 0.28,
        vx: (Math.random() - 0.5) * 12,
        vy: -6 - Math.random() * 9,
        size: 7 + Math.random() * 6,
        life: 1,
        decay: 0.012,
        gravity: 0.26,
        shape: i % 3 === 0 ? 'star' : 'rect',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.24,
        color: COLORS[i % COLORS.length]
      });
    }
    this._ensureLoop();
  }

  _ensureLoop() {
    if (this.running) return;
    this.running = true;
    requestAnimationFrame(() => this._tick());
  }

  _drawStar(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const a2 = a1 + Math.PI / 5;
      if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
      else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.lineTo(Math.cos(a2) * r * 0.45, Math.sin(a2) * r * 0.45);
    }
    ctx.closePath();
    ctx.fill();
  }

  _tick() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rot += p.vrot;
      p.life -= p.decay;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      if (p.shape === 'star') {
        this._drawStar(ctx, p.size);
      } else if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.68);
      }
      ctx.restore();
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y += pop.vy;
      pop.life -= 0.022;
      pop.scale = Math.min(1.15, pop.scale + 0.09);

      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.4));
      ctx.translate(pop.x, pop.y);
      ctx.scale(pop.scale, pop.scale);
      ctx.font = '900 22px "Nunito", "Avenir Next Rounded", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#311068';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = '#FDE047';
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    if (this.particles.length > 0 || this.popups.length > 0) {
      requestAnimationFrame(() => this._tick());
    } else {
      this.running = false;
    }
  }
}
