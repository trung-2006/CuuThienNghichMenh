// ============================================================================
// MODULE 18: SPIRIT PET EVOLUTION, FLYING SWORD MOUNTS & XIANXIA FORMATIONS
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Companions = (() => {
  const { Vec2, clamp } = TVK_Math;

  // ==================== 10 SPIRIT PET SPECIES & EVOLUTION STAGES ====================
  const EVOLUTION_STAGES = [
    { stage: 0, name: "Ấu Sinh Kỳ",    minLv: 1,  statMul: 1.0,  auraColor: "#8cd8ff" },
    { stage: 1, name: "Trưởng Thành",  minLv: 15, statMul: 1.45, auraColor: "#52e89d" },
    { stage: 2, name: "Yêu Vương Kỳ",  minLv: 35, statMul: 2.10, auraColor: "#cfa2ff" },
    { stage: 3, name: "Thánh Thú Kỳ",  minLv: 60, statMul: 3.00, auraColor: "#ffd45e" },
    { stage: 4, name: "Thần Thú Chí Tôn", minLv: 90, statMul: 4.40, auraColor: "#ff5560" },
  ];

  const PET_CATALOG = [
    { id: "fox",      name: "Cửu Vĩ Linh Hồ",     element: "Hoa",  role: "dps",     baseAtk: 42, atkCd: 1.4, skill: "Hồ Hỏa Phần Tâm",    passive: { critRate: 0.10 } },
    { id: "dragon",   name: "Thanh Long Bảo Bảo", element: "Loi",  role: "control", baseAtk: 56, atkCd: 1.3, skill: "Lôi Châu Tê Liệt",   passive: { atkPct: 0.18 } },
    { id: "phoenix",  name: "Chu Tước Hỏa Phượng",element: "Hoa",  role: "healer",  baseAtk: 68, atkCd: 1.2, skill: "Niết Bàn Thiên Hỏa", passive: { lifesteal: 0.03 } },
    { id: "qilin",    name: "Thái Cổ Ngọc Kỳ Lân",element: "Tho",  role: "tank",    baseAtk: 50, atkCd: 1.5, skill: "Kỳ Lân Hộ Chủ",      passive: { dmgReduction: 0.10 } },
    { id: "tortoise", name: "Huyền Vũ Thần Quy",  element: "Thuy", role: "tank",    baseAtk: 40, atkCd: 1.6, skill: "Bắc Hải Thần Thuẫn", passive: { maxHp: 500 } },
    { id: "tiger",    name: "Bạch Hổ Sát Thần",   element: "Kim",  role: "dps",     baseAtk: 74, atkCd: 1.1, skill: "Bạch Hổ Xé Không",   passive: { armorPen: 0.12 } },
    { id: "crane",    name: "Thanh Vân Tiên Hạc", element: "Moc",  role: "support", baseAtk: 38, atkCd: 1.4, skill: "Tiên Lộ Thanh Phong",passive: { spd: 35 } },
    { id: "spirit",   name: "Kiếm Linh Bạch Ngọc",element: "Kim",  role: "dps",     baseAtk: 82, atkCd: 1.0, skill: "Vạn Kiếm Đồng Minh", passive: { critDmg: 0.25 } },
  ];

  class SpiritPetController {
    constructor(petId = "fox", initialState = {}) {
      this.species = PET_CATALOG.find((p) => p.id === petId) || PET_CATALOG[0];
      this.level = initialState.level || 1;
      this.exp = initialState.exp || 0;
      this.bond = initialState.bond || 10; // 0..100
      this.pos = new Vec2(initialState.x || 0, initialState.y || 0);
      this.attackTimer = 0;
      this.skillTimer = 4.0;
    }

    getEvolutionStage() {
      let cur = EVOLUTION_STAGES[0];
      for (const s of EVOLUTION_STAGES) if (this.level >= s.minLv) cur = s;
      return cur;
    }

    gainExp(amount) {
      this.exp += amount;
      let leveled = false;
      while (this.exp >= this.level * 120 && this.level < 100) {
        this.exp -= this.level * 120;
        this.level++;
        leveled = true;
      }
      return { leveled, level: this.level, stage: this.getEvolutionStage() };
    }

    feed(bondGain = 12, expGain = 150) {
      this.bond = clamp(this.bond + bondGain, 0, 100);
      return this.gainExp(expGain);
    }

    getEffectiveAtk(ownerAtk = 100) {
      const stg = this.getEvolutionStage();
      const bondMul = 1 + this.bond * 0.005;
      return Math.round((this.species.baseAtk + this.level * 4 + ownerAtk * 0.35) * stg.statMul * bondMul);
    }

    update(dt, ownerPos, ownerDir, nearestEnemy = null, onAttack = null) {
      const offX = ownerDir === "left" ? 46 : -46;
      const targetX = ownerPos.x + offX;
      const targetY = ownerPos.y - 28;
      this.pos.x += (targetX - this.pos.x) * Math.min(1, dt * 6);
      this.pos.y += (targetY - this.pos.y) * Math.min(1, dt * 6);

      if (this.attackTimer > 0) this.attackTimer -= dt;
      if (this.skillTimer > 0) this.skillTimer -= dt;

      if (nearestEnemy && this.attackTimer <= 0) {
        const d = Math.hypot(nearestEnemy.x - this.pos.x, nearestEnemy.y - this.pos.y);
        if (d <= 280) {
          const isSpecial = this.skillTimer <= 0;
          this.attackTimer = this.species.atkCd;
          if (isSpecial) this.skillTimer = 7.5;
          if (onAttack) {
            onAttack({
              petName: this.species.name,
              skillName: isSpecial ? this.species.skill : `${this.species.name} Công Kích`,
              element: this.species.element,
              mult: isSpecial ? 1.85 : 1.0,
              target: nearestEnemy,
              isSpecial,
            });
          }
        }
      }
    }
  }

  // ==================== 8 FLYING SWORDS & IMMORTAL MOUNTS ====================
  const MOUNT_CATALOG = [
    { id: "sword",      name: "Thanh Vân Phi Kiếm",  spd: 125, atk: 15,  hp: 80,   staminaMax: 100, dashBonus: 1.25 },
    { id: "lotus",      name: "Cửu Phẩm Kim Liên",   spd: 155, atk: 28,  hp: 260,  staminaMax: 120, dashBonus: 1.30 },
    { id: "flame",      name: "Xích Diễm Thần Kiếm", spd: 185, atk: 58,  hp: 200,  staminaMax: 130, dashBonus: 1.40 },
    { id: "frost_wolf", name: "Hàn Băng Tuyết Lang", spd: 195, atk: 46,  hp: 380,  staminaMax: 140, dashBonus: 1.35 },
    { id: "gourd",      name: "Thái Cổ Tiên Hồ Lô",  spd: 175, atk: 40,  hp: 450,  staminaMax: 150, dashBonus: 1.30 },
    { id: "cloud",      name: "Cửu Tiêu Tường Vân",  spd: 215, atk: 65,  hp: 520,  staminaMax: 165, dashBonus: 1.45 },
    { id: "phoenix_m",  name: "Thiên Hỏa Loan Phượng",spd: 240, atk: 95, hp: 700,  staminaMax: 180, dashBonus: 1.55 },
    { id: "chaos_drag", name: "Hỗn Nguyên Thần Long",spd: 275, atk: 145, hp: 1100, staminaMax: 220, dashBonus: 1.70 },
  ];

  class FlyingMountController {
    constructor(mountId = "sword") {
      this.mount = MOUNT_CATALOG.find((m) => m.id === mountId) || MOUNT_CATALOG[0];
      this.stars = 1; // 1..10 stars
      this.mounted = false;
      this.stamina = this.mount.staminaMax;
      this.boosting = false;
    }

    selectMount(mountId) {
      const m = MOUNT_CATALOG.find((x) => x.id === mountId);
      if (!m) return false;
      this.mount = m;
      this.stamina = m.staminaMax;
      return true;
    }

    upgradeStar() {
      if (this.stars >= 10) return { ok: false, reason: "MAX_STAR" };
      this.stars++;
      return { ok: true, stars: this.stars, bonusMul: 1 + (this.stars - 1) * 0.14 };
    }

    toggle() {
      this.mounted = !this.mounted;
      if (!this.mounted) this.boosting = false;
      return this.mounted;
    }

    getSpeedBonus() {
      if (!this.mounted) return 0;
      const starMul = 1 + (this.stars - 1) * 0.06;
      return Math.round(this.mount.spd * starMul * (this.boosting ? this.mount.dashBonus : 1.0));
    }

    getPassiveStats() {
      const starMul = 1 + (this.stars - 1) * 0.15;
      return {
        atk: Math.round(this.mount.atk * starMul),
        maxHp: Math.round(this.mount.hp * starMul),
      };
    }

    update(dt, wantsBoost = false) {
      if (this.mounted && wantsBoost && this.stamina > 5) {
        this.boosting = true;
        this.stamina = Math.max(0, this.stamina - 28 * dt);
      } else {
        this.boosting = false;
        this.stamina = Math.min(this.mount.staminaMax, this.stamina + 18 * dt);
      }
    }
  }

  // ==================== ANCIENT XIANXIA FORMATION ARRAYS (TRẬN PHÁP) ====================
  const FORMATION_DEFS = [
    { id: "bagua",     name: "Bát Quái Tụ Linh Trận",   radius: 155, duration: 12, allyBuff: { qiMult: 1.5, mpRegen: 2.0 }, enemyDebuff: null },
    { id: "jiugong",   name: "Cửu Cung Tru Tiên Trận",  radius: 170, duration: 10, allyBuff: { atkPct: 0.22 }, enemyDebuff: { dpsRatio: 0.45, status: "paralyze" } },
    { id: "taiji",     name: "Thái Cực Âm Dương Trận",  radius: 165, duration: 12, allyBuff: { dmgReduction: 0.25 }, enemyDebuff: { spdMult: 0.55 } },
    { id: "six_harm",  name: "Lục Hợp Hồi Xuân Trận",   radius: 150, duration: 10, allyBuff: { hotPct: 0.06 }, enemyDebuff: null },
    { id: "four_gods", name: "Tứ Tượng Thần Thú Đại Trận", radius: 210, duration: 14, allyBuff: { atkPct: 0.30, critRate: 0.18 }, enemyDebuff: { dpsRatio: 0.72, status: "burn" } },
  ];

  class FormationArrayManager {
    constructor() {
      this.activeArrays = [];
    }

    deploy(defId, ownerId, x, y, ownerAtk = 100) {
      const def = FORMATION_DEFS.find((f) => f.id === defId);
      if (!def) return null;
      const arr = {
        uid: `frm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        def, ownerId, x, y, ownerAtk,
        remaining: def.duration,
        tickAcc: 0,
      };
      this.activeArrays.push(arr);
      return arr;
    }

    update(dt, allies = [], enemies = [], callbacks = {}) {
      for (let i = this.activeArrays.length - 1; i >= 0; i--) {
        const arr = this.activeArrays[i];
        arr.remaining -= dt;
        arr.tickAcc += dt;
        if (arr.tickAcc >= 1.0) {
          arr.tickAcc -= 1.0;
          if (arr.def.allyBuff && callbacks.onAllyTick) {
            for (const al of allies) {
              if (Math.hypot(al.x - arr.x, al.y - arr.y) <= arr.def.radius) {
                callbacks.onAllyTick(al, arr.def.allyBuff, arr);
              }
            }
          }
          if (arr.def.enemyDebuff && callbacks.onEnemyTick) {
            for (const en of enemies) {
              if (!en.dead && Math.hypot(en.x - arr.x, en.y - arr.y) <= arr.def.radius) {
                const dmg = Math.round(arr.ownerAtk * (arr.def.enemyDebuff.dpsRatio || 0));
                callbacks.onEnemyTick(en, dmg, arr.def.enemyDebuff, arr);
              }
            }
          }
        }
        if (arr.remaining <= 0) this.activeArrays.splice(i, 1);
      }
    }

    getActiveCount() { return this.activeArrays.length; }
  }

  return {
    EVOLUTION_STAGES, PET_CATALOG, MOUNT_CATALOG, FORMATION_DEFS,
    SpiritPetController, FlyingMountController, FormationArrayManager,
  };
})();
