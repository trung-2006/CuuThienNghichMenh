// ============================================================================
// MODULE 38: 2D CANVAS SHADER UTILITIES, COLOR SPACE, 9-SLICE & DELAYED HP BAR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_CanvasFX = (() => {
  const { clamp, lerp } = TVK_Math;

  // ==================== COLOR RGBA / HSL ENGINE ====================
  class ColorRGBA {
    constructor(r = 255, g = 255, b = 255, a = 1) {
      this.r = clamp(Math.round(r), 0, 255);
      this.g = clamp(Math.round(g), 0, 255);
      this.b = clamp(Math.round(b), 0, 255);
      this.a = clamp(a, 0, 1);
    }

    static fromHex(hex, a = 1) {
      const clean = String(hex).replace("#", "");
      const num = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
      return new ColorRGBA((num >> 16) & 255, (num >> 8) & 255, num & 255, a);
    }

    static fromHSL(h, s, l, a = 1) {
      const hh = ((h % 360) + 360) % 360 / 360;
      if (s === 0) return new ColorRGBA(l * 255, l * 255, l * 255, a);
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      const hue2rgb = (t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      return new ColorRGBA(hue2rgb(hh + 1 / 3) * 255, hue2rgb(hh) * 255, hue2rgb(hh - 1 / 3) * 255, a);
    }

    static lerp(c1, c2, t) {
      return new ColorRGBA(lerp(c1.r, c2.r, t), lerp(c1.g, c2.g, t), lerp(c1.b, c2.b, t), lerp(c1.a, c2.a, t));
    }

    toCSS() {
      return `rgba(${this.r}, ${this.g}, ${this.b}, ${this.a.toFixed(3)})`;
    }
  }

  // ==================== AAA FIGHTING-GAME DELAYED CATCH-UP HEALTH BAR ====================
  class DelayedHealthBar {
    constructor(maxHp = 1000) {
      this.maxHp = maxHp;
      this.currentHp = maxHp;
      this.trailHp = maxHp;
      this.shieldHp = 0;
      this.holdTimer = 0;
    }

    setValues(hp, maxHp, shieldHp = 0) {
      if (hp < this.currentHp) this.holdTimer = 0.35;
      this.currentHp = clamp(hp, 0, Math.max(1, maxHp));
      this.maxHp = Math.max(1, maxHp);
      this.shieldHp = Math.max(0, shieldHp);
    }

    update(dt) {
      if (this.trailHp > this.currentHp) {
        if (this.holdTimer > 0) this.holdTimer -= dt;
        else this.trailHp = Math.max(this.currentHp, this.trailHp - this.maxHp * 0.55 * dt);
      } else {
        this.trailHp = this.currentHp;
      }
    }

    render(ctx, x, y, w, h, fillColor = "#e63946") {
      const curPct = this.currentHp / this.maxHp;
      const trPct = this.trailHp / this.maxHp;
      const shPct = Math.min(1, this.shieldHp / this.maxHp);

      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 22, 0.88)";
      ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      // White/amber catch-up trail showing recent burst damage!
      ctx.fillStyle = "#ffe599";
      ctx.fillRect(x, y, w * trPct, h);
      // Main HP fill
      ctx.fillStyle = fillColor;
      ctx.fillRect(x, y, w * curPct, h);
      // Shield overlay
      if (shPct > 0) {
        ctx.fillStyle = "rgba(255, 224, 122, 0.72)";
        ctx.fillRect(x, y, w * shPct, Math.max(2, h * 0.45));
      }
      ctx.strokeStyle = "rgba(200, 160, 85, 0.85)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
      ctx.restore();
    }
  }

  // ==================== ORNATE XIANXIA 9-SLICE PANEL & RADIAL COOLDOWN SWEEP ====================
  const CanvasWidgets = {
    drawXianxiaFrame(ctx, x, y, w, h, opts = {}) {
      const bg = opts.bg || "rgba(11, 18, 30, 0.92)";
      const gold = opts.border || "#c8a055";
      const corner = opts.corner || 10;
      ctx.save();
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = "rgba(245, 214, 138, 0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);

      // Four antique-gold corner brackets
      ctx.strokeStyle = "#f5d68a";
      ctx.lineWidth = 2.2;
      const pts = [
        [[x, y + corner], [x, y], [x + corner, y]],
        [[x + w - corner, y], [x + w, y], [x + w, y + corner]],
        [[x, y + h - corner], [x, y + h], [x + corner, y + h]],
        [[x + w - corner, y + h], [x + w, y + h], [x + w, y + h - corner]],
      ];
      for (const poly of pts) {
        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        ctx.lineTo(poly[1][0], poly[1][1]);
        ctx.lineTo(poly[2][0], poly[2][1]);
        ctx.stroke();
      }
      ctx.restore();
    },

    drawRadialCooldown(ctx, cx, cy, radius, ratio0to1) {
      if (ratio0to1 <= 0.001) return;
      ctx.save();
      ctx.fillStyle = "rgba(6, 10, 18, 0.72)";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(ratio0to1, 0, 1));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },

    drawBaguaSeal(ctx, cx, cy, radius, rotation = 0, color = "#ffd45e") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fillRect(-radius * 0.14, -radius * 0.92, radius * 0.28, 2.5);
        ctx.fillRect(-radius * 0.14, -radius * 0.84, i % 2 === 0 ? radius * 0.28 : radius * 0.11, 2.5);
        if (i % 2 !== 0) ctx.fillRect(radius * 0.03, -radius * 0.84, radius * 0.11, 2.5);
        ctx.restore();
      }
      ctx.restore();
    },
  };

  return { ColorRGBA, DelayedHealthBar, CanvasWidgets };
})();
