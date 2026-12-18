// ============================================================================
// MODULE 10: RPG STAT MODIFIERS, NGŨ HÀNH ELEMENTS, 20 STATUS EFFECTS & COMBAT
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Combat = (() => {
  const { clamp } = TVK_Math;

  // ==================== FIVE ELEMENTS (NGŨ HÀNH TƯƠNG SINH TƯƠNG KHẮC) ====================
  const ELEMENTS = ["Kim", "Moc", "Thuy", "Hoa", "Tho", "Loi", "HonNguyen"];

  // Tương Khắc: Kim > Mộc > Thổ > Thủy > Hỏa > Kim (+22% Damage!)
  const COUNTER_MAP = {
    Kim: "Moc",
    Moc: "Tho",
    Tho: "Thuy",
    Thuy: "Hoa",
    Hoa: "Kim",
    Loi: "Thuy",
    HonNguyen: "Loi",
  };

  // Tương Sinh: Kim -> Thủy -> Mộc -> Hỏa -> Thổ -> Kim (+12% Synergy!)
  const SYNERGY_MAP = {
    Kim: "Thuy",
    Thuy: "Moc",
    Moc: "Hoa",
    Hoa: "Tho",
    Tho: "Kim",
  };

  function getElementalMultiplier(atkElem, defElem) {
    if (!atkElem || !defElem) return 1.0;
    if (COUNTER_MAP[atkElem] === defElem) return 1.22;
    if (COUNTER_MAP[defElem] === atkElem) return 0.85;
    return 1.0;
  }

  function hasElementalSynergy(elemA, elemB) {
    return SYNERGY_MAP[elemA] === elemB || SYNERGY_MAP[elemB] === elemA;
  }

  // ==================== STAT MODIFIER CONTAINER (DIRTY-FLAG CACHED) ====================
  class StatSheet {
    constructor(baseStats = {}) {
      this._base = {
        maxHp: 500, maxMp: 200, atk: 60, def: 25, spd: 200,
        critRate: 0.15, critDmg: 1.65, armorPen: 0.05, lifesteal: 0,
        dodge: 0.05, block: 0.05, dmgReduction: 0,
        resKim: 0.10, resMoc: 0.10, resThuy: 0.10, resHoa: 0.10, resTho: 0.10, resLoi: 0.10,
        ...baseStats,
      };
      this._mods = []; // { id, stat, type: 'flat'|'addPct'|'mulPct', value, source }
      this._cache = null;
      this._dirty = true;
    }

    setBase(stat, val) {
      this._base[stat] = val;
      this._dirty = true;
    }

    addModifier(mod) {
      this._mods.push({
        id: mod.id || `mod_${Math.random().toString(36).slice(2, 7)}`,
        stat: mod.stat,
        type: mod.type || "flat",
        value: Number(mod.value || 0),
        source: mod.source || "unknown",
      });
      this._dirty = true;
    }

    removeBySource(source) {
      const before = this._mods.length;
      this._mods = this._mods.filter((m) => m.source !== source);
      if (this._mods.length !== before) this._dirty = true;
    }

    removeById(id) {
      const before = this._mods.length;
      this._mods = this._mods.filter((m) => m.id !== id);
      if (this._mods.length !== before) this._dirty = true;
    }

    compute() {
      if (!this._dirty && this._cache) return this._cache;
      const out = { ...this._base };
      const flat = {};
      const addPct = {};
      const mulPct = {};

      for (const m of this._mods) {
        if (m.type === "flat") flat[m.stat] = (flat[m.stat] || 0) + m.value;
        else if (m.type === "addPct") addPct[m.stat] = (addPct[m.stat] || 0) + m.value;
        else if (m.type === "mulPct") mulPct[m.stat] = (mulPct[m.stat] || 1) * (1 + m.value);
      }

      for (const stat of Object.keys(out)) {
        const b = (out[stat] || 0) + (flat[stat] || 0);
        const a = 1 + (addPct[stat] || 0);
        const mu = mulPct[stat] || 1;
        out[stat] = b * a * mu;
      }

      out.critRate = clamp(out.critRate, 0, 0.95);
      out.dodge = clamp(out.dodge, 0, 0.65);
      out.block = clamp(out.block, 0, 0.65);
      out.dmgReduction = clamp(out.dmgReduction, -0.5, 0.75);
      out.maxHp = Math.max(10, Math.round(out.maxHp));
      out.maxMp = Math.max(10, Math.round(out.maxMp));
      out.atk = Math.max(1, Math.round(out.atk));
      out.def = Math.max(0, Math.round(out.def));
      out.combatPower = Math.round(
        out.atk * 14 + out.maxHp * 1.4 + out.def * 12 + out.critRate * 1800 + out.critDmg * 600
      );

      this._cache = out;
      this._dirty = false;
      return out;
    }
  }

  // ==================== 20 XIANXIA STATUS EFFECTS (BUFFS & DEBUFFS) ====================
  const STATUS_DEFS = {
    paralyze:    { id: "paralyze",    name: "Tê Liệt",       kind: "debuff", maxStacks: 8, dmgTakenPerStack: 0.05, spdMult: 0.88, color: "#cfa2ff" },
    burn:        { id: "burn",        name: "Thiêu Đốt",     kind: "debuff", maxStacks: 5, dotRatio: 0.03, color: "#ff6b3b" },
    freeze:      { id: "freeze",      name: "Đóng Băng",     kind: "debuff", maxStacks: 1, stunned: true, spdMult: 0, color: "#7ceeff" },
    poison:      { id: "poison",      name: "Kịch Độc",      kind: "debuff", maxStacks: 6, dotRatio: 0.025, healMult: 0.6, color: "#52e89d" },
    bleed:       { id: "bleed",       name: "Xuất Huyết",    kind: "debuff", maxStacks: 5, dotRatio: 0.028, color: "#ff4d5a" },
    silence:     { id: "silence",     name: "Trầm Mặc",      kind: "debuff", maxStacks: 1, silenced: true, color: "#9c82ff" },
    armorBreak:  { id: "armorBreak",  name: "Phá Giáp",      kind: "debuff", maxStacks: 3, defMult: 0.72, color: "#f0a448" },
    slow:        { id: "slow",        name: "Trì Hoãn",      kind: "debuff", maxStacks: 1, spdMult: 0.65, color: "#69b8ff" },
    weakness:    { id: "weakness",    name: "Suy Nhược",     kind: "debuff", maxStacks: 3, atkMult: 0.85, color: "#a89bb8" },
    curse:       { id: "curse",       name: "Ma Chú",        kind: "debuff", maxStacks: 3, dmgTakenPerStack: 0.08, color: "#b648ff" },
    shield:      { id: "shield",      name: "Hộ Thân Thuẫn", kind: "buff",   maxStacks: 1, absorbShield: true, color: "#ffd45e" },
    berserk:     { id: "berserk",     name: "Cuồng Bạo",     kind: "buff",   maxStacks: 1, atkMult: 1.32, critBonus: 0.15, color: "#ff5560" },
    haste:       { id: "haste",       name: "Thần Hành",     kind: "buff",   maxStacks: 1, spdMult: 1.38, color: "#5ee8ff" },
    regen:       { id: "regen",       name: "Xuân Phong Hồi",kind: "buff",   maxStacks: 3, hotRatio: 0.04, color: "#52e89d" },
    invincible:  { id: "invincible",  name: "Kim Thân Bất Hoại", kind: "buff", maxStacks: 1, immune: true, color: "#ffe999" },
    swordIntent: { id: "swordIntent", name: "Kiếm Ý Đỉnh",   kind: "buff",   maxStacks: 5, atkPerStack: 0.08, color: "#6befff" },
    thorns:      { id: "thorns",      name: "Phản Chấn",     kind: "buff",   maxStacks: 1, reflectPct: 0.25, color: "#f0be4d" },
    manaSurge:   { id: "manaSurge",   name: "Linh Khí Bùng", kind: "buff",   maxStacks: 1, mpRegenMult: 2.2, color: "#4db8ff" },
    stealth:     { id: "stealth",     name: "Ẩn Thân Thuật", kind: "buff",   maxStacks: 1, dodgeBonus: 0.35, color: "#8c9eb8" },
    dragonMight: { id: "dragonMight", name: "Long Uy",       kind: "buff",   maxStacks: 1, atkMult: 1.25, defMult: 1.25, color: "#ffd45e" },
  };

  class StatusEffectManager {
    constructor(ownerId = "entity") {
      this.ownerId = ownerId;
      this.active = new Map(); // id -> { def, stacks, remaining, tickAcc, shieldHp, sourceAtk }
    }

    apply(id, durationSec = 5.0, stacks = 1, extra = {}) {
      const def = STATUS_DEFS[id];
      if (!def) return null;
      const cur = this.active.get(id);
      if (cur) {
        cur.stacks = Math.min(def.maxStacks, cur.stacks + stacks);
        cur.remaining = Math.max(cur.remaining, durationSec);
        if (extra.shieldHp) cur.shieldHp = Math.max(cur.shieldHp || 0, extra.shieldHp);
        return cur;
      }
      const entry = {
        id, def,
        stacks: Math.min(def.maxStacks, stacks),
        remaining: durationSec,
        tickAcc: 0,
        shieldHp: extra.shieldHp || 0,
        sourceAtk: extra.sourceAtk || 100,
      };
      this.active.set(id, entry);
      return entry;
    }

    remove(id) { return this.active.delete(id); }

    cleanseDebuffs() {
      let cleared = 0;
      for (const [id, e] of Array.from(this.active.entries())) {
        if (e.def.kind === "debuff") { this.active.delete(id); cleared++; }
      }
      return cleared;
    }

    has(id) { return this.active.has(id); }
    getStacks(id) { return this.active.get(id)?.stacks || 0; }
    isStunned() { return Array.from(this.active.values()).some((e) => e.def.stunned); }
    isSilenced() { return Array.from(this.active.values()).some((e) => e.def.silenced); }
    isImmune() { return Array.from(this.active.values()).some((e) => e.def.immune); }

    absorbDamageWithShield(rawDmg) {
      const sh = this.active.get("shield");
      if (!sh || sh.shieldHp <= 0) return { remaining: rawDmg, absorbed: 0 };
      const absorbed = Math.min(sh.shieldHp, rawDmg);
      sh.shieldHp -= absorbed;
      if (sh.shieldHp <= 0) this.active.delete("shield");
      return { remaining: rawDmg - absorbed, absorbed };
    }

    getCombatModifiers() {
      let dmgTakenMult = 1, atkMult = 1, defMult = 1, spdMult = 1, critBonus = 0, reflectPct = 0;
      for (const e of this.active.values()) {
        if (e.def.dmgTakenPerStack) dmgTakenMult += e.def.dmgTakenPerStack * e.stacks;
        if (e.def.atkMult) atkMult *= e.def.atkMult;
        if (e.def.atkPerStack) atkMult += e.def.atkPerStack * e.stacks;
        if (e.def.defMult) defMult *= e.def.defMult;
        if (e.def.spdMult !== undefined) spdMult *= e.def.spdMult;
        if (e.def.critBonus) critBonus += e.def.critBonus;
        if (e.def.reflectPct) reflectPct += e.def.reflectPct;
      }
      return { dmgTakenMult, atkMult, defMult, spdMult, critBonus, reflectPct };
    }

    update(dt, maxHp = 1000, onTick = null) {
      for (const [id, e] of Array.from(this.active.entries())) {
        e.remaining -= dt;
        e.tickAcc += dt;
        if (e.tickAcc >= 1.0) {
          e.tickAcc -= 1.0;
          if (e.def.dotRatio && onTick) {
            const dotDmg = Math.max(5, Math.round((maxHp * e.def.dotRatio + e.sourceAtk * 0.25) * e.stacks));
            onTick({ type: "dot", id, name: e.def.name, value: dotDmg, color: e.def.color });
          }
          if (e.def.hotRatio && onTick) {
            const heal = Math.max(5, Math.round(maxHp * e.def.hotRatio * e.stacks));
            onTick({ type: "hot", id, name: e.def.name, value: heal, color: e.def.color });
          }
        }
        if (e.remaining <= 0) this.active.delete(id);
      }
    }
  }

  // ==================== DAMAGE PIPELINE & DPS TELEMETRY ====================
  const DamagePipeline = {
    resolve(opts) {
      const atkStats = opts.attackerStats;
      const defStats = opts.defenderStats || { def: 20, dodge: 0.03, block: 0.02, dmgReduction: 0 };
      const atkStatus = opts.attackerStatus ? opts.attackerStatus.getCombatModifiers() : { atkMult: 1, critBonus: 0 };
      const defStatus = opts.defenderStatus ? opts.defenderStatus.getCombatModifiers() : { dmgTakenMult: 1, defMult: 1, reflectPct: 0 };

      if (opts.defenderStatus && opts.defenderStatus.isImmune()) {
        return { damage: 0, isCrit: false, isDodged: false, isBlocked: false, isImmune: true, absorbed: 0, reflected: 0, lifesteal: 0, elemMult: 1 };
      }

      const roll = opts.rng ? opts.rng.next() : Math.random();
      if (!opts.cannotDodge && roll < (defStats.dodge || 0)) {
        return { damage: 0, isCrit: false, isDodged: true, isBlocked: false, isImmune: false, absorbed: 0, reflected: 0, lifesteal: 0, elemMult: 1 };
      }

      const skillMult = opts.skillMult ?? 1.0;
      const rawAtk = atkStats.atk * atkStatus.atkMult * skillMult;
      const effDef = Math.max(0, (defStats.def || 0) * defStatus.defMult * (1 - (atkStats.armorPen || 0)));
      const defMitigation = 100 / (100 + effDef * 1.45);
      const elemMult = getElementalMultiplier(opts.attackElement, opts.defenderElement);

      const critRoll = opts.rng ? opts.rng.next() : Math.random();
      const isCrit = critRoll < clamp((atkStats.critRate || 0.15) + atkStatus.critBonus, 0, 0.95);
      const critMult = isCrit ? (atkStats.critDmg || 1.65) : 1.0;

      const blockRoll = opts.rng ? opts.rng.next() : Math.random();
      const isBlocked = !isCrit && blockRoll < (defStats.block || 0);
      const blockMult = isBlocked ? 0.55 : 1.0;

      const variance = 0.94 + (opts.rng ? opts.rng.next() : Math.random()) * 0.12;
      let finalDmg = Math.max(1, Math.round(
        rawAtk * defMitigation * elemMult * critMult * blockMult * (1 - (defStats.dmgReduction || 0)) * defStatus.dmgTakenMult * variance
      ));

      let absorbed = 0;
      if (opts.defenderStatus) {
        const shRes = opts.defenderStatus.absorbDamageWithShield(finalDmg);
        finalDmg = shRes.remaining;
        absorbed = shRes.absorbed;
      }

      const reflected = defStatus.reflectPct > 0 ? Math.round(finalDmg * defStatus.reflectPct) : 0;
      const lifesteal = (atkStats.lifesteal || 0) > 0 ? Math.round(finalDmg * atkStats.lifesteal) : 0;

      return { damage: finalDmg, isCrit, isDodged: false, isBlocked, isImmune: false, absorbed, reflected, lifesteal, elemMult };
    },
  };

  class DpsTelemetry {
    constructor(windowSec = 12) {
      this.windowSec = windowSec;
      this.reset();
    }

    reset() {
      this.targetName = "";
      this.totalDamage = 0;
      this.hitCount = 0;
      this.critCount = 0;
      this.peakHit = 0;
      this.startTime = 0;
      this.lastTime = 0;
      this.bySkill = new Map();
    }

    record(targetName, skillName, damage, isCrit = false, nowMs = Date.now()) {
      if (this.startTime === 0 || (nowMs - this.lastTime) > this.windowSec * 1000) {
        this.reset();
        this.startTime = nowMs;
      }
      this.lastTime = nowMs;
      this.targetName = targetName;
      this.totalDamage += damage;
      this.hitCount++;
      if (isCrit) this.critCount++;
      if (damage > this.peakHit) this.peakHit = damage;
      const prev = this.bySkill.get(skillName) || { damage: 0, hits: 0, crits: 0 };
      prev.damage += damage;
      prev.hits++;
      if (isCrit) prev.crits++;
      this.bySkill.set(skillName, prev);
    }

    getReport(nowMs = Date.now()) {
      const elapsed = Math.max(1, ((this.lastTime || nowMs) - (this.startTime || nowMs)) / 1000);
      const breakdown = Array.from(this.bySkill.entries())
        .map(([skill, d]) => ({
          skill,
          damage: d.damage,
          hits: d.hits,
          pct: this.totalDamage > 0 ? Math.round((d.damage / this.totalDamage) * 100) : 0,
        }))
        .sort((a, b) => b.damage - a.damage);
      return {
        targetName: this.targetName,
        totalDamage: this.totalDamage,
        dps: Math.round(this.totalDamage / elapsed),
        critRatePct: this.hitCount > 0 ? Math.round((this.critCount / this.hitCount) * 100) : 0,
        peakHit: this.peakHit,
        breakdown,
      };
    }
  }

  return {
    ELEMENTS, COUNTER_MAP, SYNERGY_MAP, STATUS_DEFS,
    getElementalMultiplier, hasElementalSynergy,
    StatSheet, StatusEffectManager, DamagePipeline, DpsTelemetry,
  };
})();
