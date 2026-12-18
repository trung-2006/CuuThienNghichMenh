// ============================================================================
// MODULE 06: PARTICLE SYSTEM, XIANXIA VFX PRESETS, FRACTAL LIGHTNING & FCT
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_VFX = (() => {
  const { Vec2, clamp, lerp } = TVK_Math;
  const { ObjectPool } = TVK_Core;

  // ==================== POOLED PARTICLE ENGINE ====================
  class ParticleSystem {
    constructor(maxParticles = 1600) {
      this.maxParticles = maxParticles;
      this.particles = [];
      this.pool = new ObjectPool(
        () => ({
          x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0,
          size: 4, endSize: 0, alpha: 1, endAlpha: 0,
          rot: 0, vRot: 0, color: "#5ee8ff",
          shape: "circle", additive: true, drag: 0.98,
          life: 0, maxLife: 1,
        }),
        null, 128, maxParticles
      );
    }

    emit(cfg) {
      if (this.particles.length >= this.maxParticles) return null;
      const p = this.pool.acquire();
      p.x = cfg.x || 0;
      p.y = cfg.y || 0;
      p.vx = cfg.vx || 0;
      p.vy = cfg.vy || 0;
      p.ax = cfg.ax || 0;
      p.ay = cfg.ay || 0;
      p.size = cfg.size ?? 5;
      p.endSize = cfg.endSize ?? 0;
      p.alpha = cfg.alpha ?? 1;
      p.endAlpha = cfg.endAlpha ?? 0;
      p.rot = cfg.rot || 0;
      p.vRot = cfg.vRot || 0;
      p.color = cfg.color || "#5ee8ff";
      p.shape = cfg.shape || "circle"; // "circle" | "spark" | "diamond" | "ring" | "petal"
      p.additive = cfg.additive !== false;
      p.drag = cfg.drag ?? 0.96;
      p.maxLife = Math.max(0.05, cfg.life || 0.5);
      p.life = p.maxLife;
      this.particles.push(p);
      return p;
    }

    burst(x, y, count, opts = {}) {
      const speedMin = opts.speedMin ?? 55;
      const speedMax = opts.speedMax ?? 185;
      const colors = opts.colors || [opts.color || "#5ee8ff"];
      for (let i = 0; i < count; i++) {
        const ang = (opts.angleMin ?? 0) + Math.random() * ((opts.angleMax ?? Math.PI * 2) - (opts.angleMin ?? 0));
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        this.emit({
          x: x + (Math.random() - 0.5) * (opts.spread || 6),
          y: y + (Math.random() - 0.5) * (opts.spread || 6),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          ay: opts.gravity || 0,
          size: (opts.sizeMin ?? 3) + Math.random() * ((opts.sizeMax ?? 6) - (opts.sizeMin ?? 3)),
          endSize: opts.endSize ?? 0,
          color: colors[i % colors.length],
          shape: opts.shape || "circle",
          additive: opts.additive !== false,
          drag: opts.drag ?? 0.94,
          life: (opts.lifeMin ?? 0.25) + Math.random() * ((opts.lifeMax ?? 0.65) - (opts.lifeMin ?? 0.25)),
        });
      }
    }

    // Xianxia Presets
    emitSwordSlashSparks(x, y, angle, color = "#5ee8ff") {
      this.burst(x, y, 14, {
        angleMin: angle - 0.75, angleMax: angle + 0.75,
        speedMin: 95, speedMax: 240, colors: [color, "#ffffff", "#ffd45e"],
        shape: "spark", sizeMin: 3, sizeMax: 6, lifeMin: 0.18, lifeMax: 0.42,
      });
    }

    emitCultivationQiSpiral(x, y, radius = 48, color = "#5ee8ff") {
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const px = x + Math.cos(a) * radius;
        const py = y + Math.sin(a) * radius * 0.5;
        this.emit({
          x: px, y: py,
          vx: (x - px) * 1.4, vy: -38 - Math.random() * 35,
          size: 3.5, endSize: 0.5, color: i % 2 ? color : "#ffd45e",
          shape: "diamond", life: 0.75, drag: 0.99,
        });
      }
    }

    emitLevelUpExplosion(x, y) {
      this.burst(x, y - 24, 36, {
        speedMin: 80, speedMax: 260, colors: ["#ffd45e", "#fff4b8", "#5ee8ff"],
        shape: "diamond", sizeMin: 4, sizeMax: 8, lifeMin: 0.45, lifeMax: 1.05, gravity: -45,
      });
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.pool.release(p);
          this.particles.splice(i, 1);
          continue;
        }
        p.vx += p.ax * dt;
        p.vy += p.ay * dt;
        const d = Math.pow(p.drag, dt * 60);
        p.vx *= d;
        p.vy *= d;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
      }
    }

    render(ctx) {
      for (const p of this.particles) {
        const t = 1 - p.life / p.maxLife;
        const sz = Math.max(0.5, lerp(p.size, p.endSize, t));
        const al = clamp(lerp(p.alpha, p.endAlpha, t), 0, 1);
        ctx.save();
        ctx.globalAlpha = al;
        if (p.additive) ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        if (p.shape === "spark") {
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.fillRect(-sz * 1.8, -sz * 0.35, sz * 3.6, sz * 0.7);
        } else if (p.shape === "diamond") {
          ctx.rotate(p.rot + Math.PI * 0.25);
          ctx.fillRect(-sz * 0.7, -sz * 0.7, sz * 1.4, sz * 1.4);
        } else if (p.shape === "ring") {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, sz, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(0, 0, sz, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    get activeCount() { return this.particles.length; }
  }

  // ==================== FRACTAL BRANCHING LIGHTNING GENERATOR ====================
  class LightningBolt {
    constructor(x0, y0, x1, y1, opts = {}) {
      this.color = opts.color || "#8ce8ff";
      this.coreColor = opts.coreColor || "#ffffff";
      this.life = opts.life || 0.32;
      this.maxLife = this.life;
      this.width = opts.width || 3.2;
      this.segments = LightningBolt.generateSegments(x0, y0, x1, y1, opts.displacement || 36, opts.depth || 4);
      this.branches = [];
      if (opts.branchCount) {
        for (let i = 0; i < opts.branchCount; i++) {
          const mid = this.segments[Math.floor(this.segments.length * (0.25 + Math.random() * 0.5))];
          if (!mid) continue;
          const bx = mid.x1 + (Math.random() - 0.5) * 90;
          const by = mid.y1 + 30 + Math.random() * 70;
          this.branches.push(LightningBolt.generateSegments(mid.x1, mid.y1, bx, by, 16, 3));
        }
      }
    }

    static generateSegments(x0, y0, x1, y1, disp, depth) {
      let segs = [{ x0, y0, x1, y1 }];
      let d = disp;
      for (let iter = 0; iter < depth; iter++) {
        const next = [];
        for (const s of segs) {
          const mx = (s.x0 + s.x1) * 0.5;
          const my = (s.y0 + s.y1) * 0.5;
          const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const off = (Math.random() - 0.5) * d * 2;
          const px = mx + nx * off, py = my + ny * off;
          next.push({ x0: s.x0, y0: s.y0, x1: px, y1: py });
          next.push({ x0: px, y0: py, x1: s.x1, y1: s.y1 });
        }
        segs = next;
        d *= 0.52;
      }
      return segs;
    }

    update(dt) {
      this.life -= dt;
      return this.life > 0;
    }

    render(ctx) {
      const alpha = clamp(this.life / this.maxLife, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha;
      this._strokeSegs(ctx, this.segments, this.color, this.width * 3.1);
      this._strokeSegs(ctx, this.segments, this.coreColor, this.width);
      for (const br of this.branches) {
        this._strokeSegs(ctx, br, this.color, this.width * 1.6);
        this._strokeSegs(ctx, br, this.coreColor, this.width * 0.5);
      }
      ctx.restore();
    }

    _strokeSegs(ctx, segs, col, width) {
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const s of segs) {
        ctx.moveTo(s.x0, s.y0);
        ctx.lineTo(s.x1, s.y1);
      }
      ctx.stroke();
    }
  }

  // ==================== TELEGRAPH AOE WARNING MANAGER ====================
  class TelegraphManager {
    constructor() {
      this.zones = [];
    }

    addCircle(x, y, radius, durationSec, onDetonate, color = "#ff4d5a") {
      const z = { shape: "circle", x, y, radius, duration: durationSec, elapsed: 0, onDetonate, color };
      this.zones.push(z);
      return z;
    }

    addCone(x, y, radius, angle, spreadRad, durationSec, onDetonate, color = "#ff7842") {
      const z = { shape: "cone", x, y, radius, angle, spreadRad, duration: durationSec, elapsed: 0, onDetonate, color };
      this.zones.push(z);
      return z;
    }

    update(dt) {
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i];
        z.elapsed += dt;
        if (z.elapsed >= z.duration) {
          this.zones.splice(i, 1);
          if (z.onDetonate) z.onDetonate(z);
        }
      }
    }

    render(ctx) {
      for (const z of this.zones) {
        const p = clamp(z.elapsed / z.duration, 0, 1);
        ctx.save();
        if (z.shape === "circle") {
          ctx.fillStyle = "rgba(255, 42, 58, 0.18)";
          ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(255, 68, 84, 0.34)";
          ctx.beginPath(); ctx.arc(z.x, z.y, z.radius * p, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = z.color; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.stroke();
        } else if (z.shape === "cone") {
          ctx.fillStyle = "rgba(255, 110, 48, 0.22)";
          ctx.beginPath(); ctx.moveTo(z.x, z.y);
          ctx.arc(z.x, z.y, z.radius, z.angle - z.spreadRad * 0.5, z.angle + z.spreadRad * 0.5);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(255, 140, 56, 0.38)";
          ctx.beginPath(); ctx.moveTo(z.x, z.y);
          ctx.arc(z.x, z.y, z.radius * p, z.angle - z.spreadRad * 0.5, z.angle + z.spreadRad * 0.5);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  // ==================== FLOATING COMBAT TEXT (FCT) ====================
  class FloatingTextManager {
    constructor(maxTexts = 180) {
      this.maxTexts = maxTexts;
      this.items = [];
    }

    spawn(x, y, text, opts = {}) {
      if (this.items.length >= this.maxTexts) this.items.shift();
      this.items.push({
        x: x + (Math.random() - 0.5) * (opts.jitter || 20),
        y,
        vx: opts.vx ?? (Math.random() - 0.5) * 26,
        vy: opts.vy ?? (opts.crit ? -72 : -44),
        gravity: opts.gravity ?? 55,
        text: String(text),
        color: opts.color || "#ffffff",
        crit: Boolean(opts.crit),
        scale: opts.crit ? 1.35 : 1.0,
        life: opts.life || (opts.crit ? 1.15 : 0.85),
        maxLife: opts.life || (opts.crit ? 1.15 : 0.85),
      });
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.life -= dt;
        if (it.life <= 0) { this.items.splice(i, 1); continue; }
        it.vy += it.gravity * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
      }
    }

    render(ctx) {
      for (const it of this.items) {
        const alpha = clamp((it.life / it.maxLife) * 1.4, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = it.crit ? "900 16px 'Segoe UI', sans-serif" : "800 13px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(0,0,0,0.88)";
        ctx.fillText(it.text, it.x + 1.5, it.y + 1.5);
        ctx.fillStyle = it.color;
        ctx.fillText(it.text, it.x, it.y);
        ctx.restore();
      }
    }
  }

  return { ParticleSystem, LightningBolt, TelegraphManager, FloatingTextManager };
})();
