// ============================================================================
// MODULE 44B: BULLET-HELL BOSS DANMAKU & PATTERN SCRIPTING ENGINE
// Spiral Barrages, Cross Lasers, Homing Orbs & Safe-Spot Arena Patterns
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_BossPatterns = (() => {
  const { Vec2, TWO_PI } = TVK_Math;

  class DanmakuPatternEmitter {
    constructor() {
      this.activePatterns = [];
    }

    // Spawn a multi-wave rotating spiral bullet barrage (for World Boss Cổ Long & Ma Đế!)
    emitSpiralBarrage(origin, { arms = 6, waves = 4, waveInterval = 0.35, speed = 260, rotPerWave = 0.28, color = "#ff6670" } = {}) {
      const pat = {
        type: "spiral",
        origin: new Vec2(origin.x, origin.y),
        arms, wavesLeft: waves, waveInterval, timer: 0, speed, rotPerWave, angle: 0, color,
      };
      this.activePatterns.push(pat);
      return pat;
    }

    // Spawn expanding shockwave ring with a safe directional gap!
    emitSafeGapRing(origin, { projectileCount = 16, gapIndex = 0, gapWidth = 3, speed = 240, color = "#cfa2ff" } = {}) {
      const bullets = [];
      for (let i = 0; i < projectileCount; i++) {
        const distFromGap = Math.abs(i - gapIndex);
        if (distFromGap < gapWidth) continue;
        const a = (i / projectileCount) * TWO_PI;
        bullets.push({
          x: origin.x, y: origin.y,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          color, radius: 10, life: 2.2,
        });
      }
      return bullets;
    }

    // Spawn X-pattern or +-pattern crossing celestial sword beams
    emitCrossBeams(origin, { diagonal = false, length = 320, width = 36, warnSec = 1.1, damage = 220 } = {}) {
      const baseAngle = diagonal ? Math.PI * 0.25 : 0;
      const beams = [];
      for (let i = 0; i < 4; i++) {
        beams.push({
          originX: origin.x, originY: origin.y,
          angle: baseAngle + i * (Math.PI * 0.5),
          length, halfWidth: width * 0.5,
          warnSec, elapsed: 0, fired: false, damage,
        });
      }
      this.activePatterns.push({ type: "beams", beams });
      return beams;
    }

    update(dt, onSpawnBullet = null, onFireBeam = null) {
      for (let i = this.activePatterns.length - 1; i >= 0; i--) {
        const pat = this.activePatterns[i];
        if (pat.type === "spiral") {
          pat.timer -= dt;
          if (pat.timer <= 0) {
            pat.timer = pat.waveInterval;
            pat.wavesLeft--;
            for (let a = 0; a < pat.arms; a++) {
              const ang = pat.angle + (a / pat.arms) * TWO_PI;
              const b = {
                x: pat.origin.x, y: pat.origin.y,
                vx: Math.cos(ang) * pat.speed, vy: Math.sin(ang) * pat.speed,
                color: pat.color, radius: 9, life: 2.0,
              };
              if (onSpawnBullet) onSpawnBullet(b);
            }
            pat.angle += pat.rotPerWave;
            if (pat.wavesLeft <= 0) this.activePatterns.splice(i, 1);
          }
        } else if (pat.type === "beams") {
          let allDone = true;
          for (const bm of pat.beams) {
            if (bm.fired) continue;
            allDone = false;
            bm.elapsed += dt;
            if (bm.elapsed >= bm.warnSec) {
              bm.fired = true;
              if (onFireBeam) onFireBeam(bm);
            }
          }
          if (allDone) this.activePatterns.splice(i, 1);
        }
      }
    }

    get activeCount() { return this.activePatterns.length; }
  }

  return { DanmakuPatternEmitter };
})();
