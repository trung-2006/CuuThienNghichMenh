// ============================================================================
// MODULE 19: SKILL TIMELINE, HITBOX SHAPES & ADVANCED PROJECTILE CONTROLLER
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Skills = (() => {
  const { Vec2, clamp, wrapAngle } = TVK_Math;

  // ==================== GEOMETRIC HITBOX QUERIES ====================
  const HitboxQuery = {
    inCircle(originX, originY, radius, targets) {
      const hits = [];
      const rSq = radius * radius;
      for (const t of targets) {
        if (t.dead) continue;
        const dx = t.x - originX, dy = t.y - originY;
        if (dx * dx + dy * dy <= rSq) hits.push(t);
      }
      return hits;
    },

    inRing(originX, originY, innerR, outerR, targets) {
      const hits = [];
      const iSq = innerR * innerR, oSq = outerR * outerR;
      for (const t of targets) {
        if (t.dead) continue;
        const dx = t.x - originX, dy = t.y - originY;
        const dSq = dx * dx + dy * dy;
        if (dSq >= iSq && dSq <= oSq) hits.push(t);
      }
      return hits;
    },

    inCone(originX, originY, radius, aimAngle, spreadRad, targets) {
      const hits = [];
      const half = spreadRad * 0.5;
      const rSq = radius * radius;
      for (const t of targets) {
        if (t.dead) continue;
        const dx = t.x - originX, dy = t.y - originY;
        const dSq = dx * dx + dy * dy;
        if (dSq > rSq) continue;
        const ang = Math.atan2(dy, dx);
        if (Math.abs(wrapAngle(ang - aimAngle)) <= half) hits.push(t);
      }
      return hits;
    },

    inBeam(originX, originY, aimAngle, length, halfWidth, targets) {
      const hits = [];
      const dirX = Math.cos(aimAngle), dirY = Math.sin(aimAngle);
      for (const t of targets) {
        if (t.dead) continue;
        const rx = t.x - originX, ry = t.y - originY;
        const along = rx * dirX + ry * dirY;
        if (along < 0 || along > length) continue;
        const perp = Math.abs(-rx * dirY + ry * dirX);
        if (perp <= halfWidth) hits.push(t);
      }
      return hits;
    },
  };

  // ==================== COOLDOWN & CHARGE STACK MANAGER ====================
  class CooldownManager {
    constructor() {
      this._slots = new Map(); // skillId -> { charges, maxCharges, cdDuration, remaining }
    }

    register(skillId, cdDuration, maxCharges = 1) {
      this._slots.set(skillId, { charges: maxCharges, maxCharges, cdDuration, remaining: 0 });
    }

    canCast(skillId) {
      const s = this._slots.get(skillId);
      return !s || s.charges > 0;
    }

    consume(skillId, cdrPct = 0) {
      const s = this._slots.get(skillId);
      if (!s || s.charges <= 0) return false;
      s.charges--;
      if (s.remaining <= 0) {
        s.remaining = Math.max(0.3, s.cdDuration * (1 - clamp(cdrPct, 0, 0.65)));
      }
      return true;
    }

    reduceAll(seconds) {
      for (const s of this._slots.values()) {
        if (s.remaining > 0) {
          s.remaining = Math.max(0, s.remaining - seconds);
          if (s.remaining <= 0 && s.charges < s.maxCharges) s.charges++;
        }
      }
    }

    update(dt) {
      for (const s of this._slots.values()) {
        if (s.charges >= s.maxCharges) { s.remaining = 0; continue; }
        s.remaining -= dt;
        if (s.remaining <= 0) {
          s.charges++;
          s.remaining = s.charges < s.maxCharges ? s.cdDuration : 0;
        }
      }
    }

    getState(skillId) {
      return this._slots.get(skillId) || { charges: 1, maxCharges: 1, cdDuration: 0, remaining: 0 };
    }
  }

  // ==================== MULTI-PHASE SKILL TIMELINE EXECUTOR ====================
  class SkillTimelineExecutor {
    constructor() {
      this.activeCasts = [];
    }

    // timeline: [{ at: 0.08, type: 'cone'|'circle'|'beam'|'ring', mult: 1.4, radius: 110, status: 'paralyze' }]
    startCast(caster, skillDef, aimAngle, targetPos, onHitEvent) {
      const cast = {
        uid: `cast_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        caster,
        skillDef,
        aimAngle,
        targetPos: new Vec2(targetPos.x, targetPos.y),
        elapsed: 0,
        duration: skillDef.duration || 0.45,
        events: (skillDef.timeline || [{ at: 0.05, type: "circle", radius: 110, mult: skillDef.mult || 1.5 }]).map((e) => ({ ...e, fired: false })),
        onHitEvent,
        cancelled: false,
      };
      this.activeCasts.push(cast);
      return cast;
    }

    cancelFor(casterId) {
      for (const c of this.activeCasts) {
        if (c.caster.id === casterId) c.cancelled = true;
      }
    }

    update(dt, targetPool = []) {
      for (let i = this.activeCasts.length - 1; i >= 0; i--) {
        const c = this.activeCasts[i];
        if (c.cancelled) { this.activeCasts.splice(i, 1); continue; }
        c.elapsed += dt;
        for (const ev of c.events) {
          if (ev.fired || c.elapsed < ev.at) continue;
          ev.fired = true;
          const ox = ev.atTarget ? c.targetPos.x : c.caster.x;
          const oy = ev.atTarget ? c.targetPos.y : c.caster.y;
          let hitTargets = [];
          if (ev.type === "cone") hitTargets = HitboxQuery.inCone(ox, oy, ev.radius || 120, c.aimAngle, ev.spread || 1.4, targetPool);
          else if (ev.type === "beam") hitTargets = HitboxQuery.inBeam(ox, oy, c.aimAngle, ev.length || 240, ev.halfWidth || 34, targetPool);
          else if (ev.type === "ring") hitTargets = HitboxQuery.inRing(ox, oy, ev.innerR || 55, ev.outerR || 150, targetPool);
          else hitTargets = HitboxQuery.inCircle(ox, oy, ev.radius || 115, targetPool);

          if (c.onHitEvent) c.onHitEvent({ cast: c, event: ev, hitTargets, originX: ox, originY: oy });
        }
        if (c.elapsed >= c.duration) this.activeCasts.splice(i, 1);
      }
    }
  }

  // ==================== ADVANCED PROJECTILE ENGINE (HOMING, PIERCE, CHAIN, BOOMERANG) ====================
  class ProjectileManager {
    constructor(maxProjectiles = 400) {
      this.maxProjectiles = maxProjectiles;
      this.projectiles = [];
    }

    spawn(cfg) {
      if (this.projectiles.length >= this.maxProjectiles) this.projectiles.shift();
      const p = {
        uid: `prj_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        ownerId: cfg.ownerId || "hero",
        mode: cfg.mode || "linear", // "linear" | "homing" | "boomerang" | "chain"
        x: cfg.x || 0, y: cfg.y || 0,
        originX: cfg.x || 0, originY: cfg.y || 0,
        vx: cfg.vx || 0, vy: cfg.vy || 0,
        speed: cfg.speed || Math.hypot(cfg.vx || 0, cfg.vy || 0) || 420,
        turnRate: cfg.turnRate || 6.5,
        radius: cfg.radius || 16,
        pierceLeft: cfg.pierce ?? 1,
        bouncesLeft: cfg.bounces ?? 0,
        life: cfg.life || 1.2,
        maxLife: cfg.life || 1.2,
        color: cfg.color || "#5ee8ff",
        target: cfg.target || null,
        damage: cfg.damage || 100,
        skillName: cfg.skillName || "Phi Kiếm",
        hitSet: new Set(),
        returning: false,
      };
      this.projectiles.push(p);
      return p;
    }

    update(dt, targets = [], ownerPos = null, onHit = null) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.life -= dt;
        if (p.life <= 0) { this.projectiles.splice(i, 1); continue; }

        if (p.mode === "homing" && p.target && !p.target.dead) {
          const desired = Math.atan2(p.target.y - p.y, p.target.x - p.x);
          const cur = Math.atan2(p.vy, p.vx);
          const nextAng = cur + clamp(wrapAngle(desired - cur), -p.turnRate * dt, p.turnRate * dt);
          p.vx = Math.cos(nextAng) * p.speed;
          p.vy = Math.sin(nextAng) * p.speed;
        } else if (p.mode === "boomerang") {
          if (!p.returning && p.life <= p.maxLife * 0.5) {
            p.returning = true;
            p.hitSet.clear(); // Boomerang hits again on return!
          }
          if (p.returning && ownerPos) {
            const ang = Math.atan2(ownerPos.y - p.y, ownerPos.x - p.x);
            p.vx = Math.cos(ang) * p.speed * 1.15;
            p.vy = Math.sin(ang) * p.speed * 1.15;
            if (Math.hypot(ownerPos.x - p.x, ownerPos.y - p.y) < 28) {
              this.projectiles.splice(i, 1);
              continue;
            }
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        let destroyed = false;
        for (const t of targets) {
          if (t.dead || p.hitSet.has(t.uid || t.id)) continue;
          const hitR = p.radius + (t.radius || 22);
          if (Math.hypot(t.x - p.x, t.y - p.y) <= hitR) {
            p.hitSet.add(t.uid || t.id);
            if (onHit) onHit(p, t);

            if (p.mode === "chain" && p.bouncesLeft > 0) {
              p.bouncesLeft--;
              const nextT = targets.find((o) => !o.dead && !p.hitSet.has(o.uid || o.id) && Math.hypot(o.x - p.x, o.y - p.y) < 260);
              if (nextT) {
                const ang = Math.atan2(nextT.y - p.y, nextT.x - p.x);
                p.vx = Math.cos(ang) * p.speed;
                p.vy = Math.sin(ang) * p.speed;
                break;
              } else {
                destroyed = true;
                break;
              }
            }

            p.pierceLeft--;
            if (p.pierceLeft <= 0) { destroyed = true; break; }
          }
        }
        if (destroyed) this.projectiles.splice(i, 1);
      }
    }

    get activeCount() { return this.projectiles.length; }
  }

  return { HitboxQuery, CooldownManager, SkillTimelineExecutor, ProjectileManager };
})();
