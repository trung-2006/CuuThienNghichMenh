// ============================================================================
// MODULE 33: PROGRESSION CURVE (LV.100-350 & ĐỈNH 1-400), PITY & DUEL SIMULATOR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Balance = (() => {
  const { PRNG, clamp } = TVK_Math;

  // Exact Leveling & Paragon (Đỉnh 1..400) Curve Formula
  const ProgressionCurve = {
    MAX_BASE_LEVEL: 350,
    MAX_PARAGON: 400,
    MAX_TOTAL_LEVEL: 750,

    formatLevel(totalLv) {
      const lv = clamp(Math.floor(totalLv), 100, 750);
      return lv <= 350 ? `Lv.${lv}` : `Đỉnh ${lv - 350}`;
    },

    expRequiredFor(totalLv) {
      const delta = Math.max(0, totalLv - 100);
      if (totalLv <= 350) {
        return Math.round(240 * Math.pow(1.032, delta) + delta * 35);
      }
      const p = totalLv - 350;
      return Math.round(980000 + p * p * 420 + p * 8500);
    },

    expectedMonsterStats(totalLv, tier = "normal") {
      const delta = Math.max(0, totalLv - 100);
      const tierMul = { normal: 1.0, elite: 2.2, boss: 5.5, tower: 6.8, worldboss: 24.0 }[tier] || 1.0;
      const hp = Math.round((220 + delta * 34 + delta * delta * 0.14) * tierMul);
      const atk = Math.round((16 + delta * 0.95) * (tier === "worldboss" ? 2.4 : (tier === "boss" ? 1.65 : 1.0)));
      const exp = Math.round((55 + delta * 4.5) * (tier === "boss" ? 4.5 : (tier === "elite" ? 2.0 : 1.0)));
      const gold = Math.round((45 + delta * 3.2) * (tier === "boss" ? 4.2 : (tier === "elite" ? 1.8 : 1.0)));
      return { level: totalLv, tier, hp, atk, exp, gold };
    },
  };

  // ==================== ANTI-BAD-LUCK PITY SYSTEM (BẢO ĐÁY RƠI ĐỒ THẦN THOẠI) ====================
  class LootPityTracker {
    constructor(hardPity = 12, softPityStart = 7) {
      this.hardPity = hardPity;
      this.softPityStart = softPityStart;
      this.missCount = 0;
      this.totalRolls = 0;
      this.mythicsWon = 0;
      this._rng = new PRNG(20260);
    }

    rollMythic(baseChance = 0.08) {
      this.totalRolls++;
      this.missCount++;
      let chance = baseChance;
      if (this.missCount >= this.hardPity) {
        chance = 1.0;
      } else if (this.missCount >= this.softPityStart) {
        chance = clamp(baseChance + (this.missCount - this.softPityStart + 1) * 0.14, 0, 0.98);
      }
      const hit = this._rng.next() <= chance;
      if (hit) {
        const pityUsed = this.missCount;
        this.missCount = 0;
        this.mythicsWon++;
        return { isMythic: true, chance, pityCount: pityUsed };
      }
      return { isMythic: false, chance, pityCount: this.missCount };
    }
  }

  // ==================== 5-CLASS COMBAT BALANCE & DUEL SIMULATOR ====================
  class BalanceSimulator {
    constructor(seed = 4242) {
      this.rng = new PRNG(seed);
    }

    simulateFighterStats(roleId, level = 150, realmIdx = 3) {
      const profiles = {
        KiemTu: { hp: 460, atk: 58, def: 22, crit: 0.22, elem: "Kim" },
        DaoTu:  { hp: 540, atk: 64, def: 28, crit: 0.20, elem: "Hoa" },
        PhapTu: { hp: 410, atk: 72, def: 18, crit: 0.24, elem: "Loi" },
        TheTu:  { hp: 700, atk: 50, def: 44, crit: 0.14, elem: "Tho" },
        LinhTu: { hp: 500, atk: 55, def: 26, crit: 0.18, elem: "Moc" },
      };
      const base = profiles[roleId] || profiles.KiemTu;
      const lvMul = 1 + Math.max(0, level - 100) * 0.025 + realmIdx * 0.22;
      return {
        roleId,
        maxHp: Math.round(base.hp * lvMul * 1.8),
        atk: Math.round(base.atk * lvMul * 1.4),
        def: Math.round(base.def * lvMul),
        critRate: base.crit,
        critDmg: 1.65,
        armorPen: 0.08,
        dodge: 0.05,
        block: roleId === "TheTu" ? 0.14 : 0.04,
        dmgReduction: roleId === "TheTu" ? 0.12 : 0.02,
        element: base.elem,
      };
    }

    simulateDuel(roleA, roleB, level = 160, realmIdx = 3) {
      const a = this.simulateFighterStats(roleA, level, realmIdx);
      const b = this.simulateFighterStats(roleB, level, realmIdx);
      let hpA = a.maxHp, hpB = b.maxHp;
      let rounds = 0;

      while (hpA > 0 && hpB > 0 && rounds < 120) {
        rounds++;
        const hitAB = TVK_Combat.DamagePipeline.resolve({
          attackerStats: a, defenderStats: b, skillMult: rounds % 3 === 0 ? 1.8 : 1.15,
          attackElement: a.element, defenderElement: b.element, rng: this.rng,
        });
        hpB -= hitAB.damage;
        if (hpB <= 0) break;

        const hitBA = TVK_Combat.DamagePipeline.resolve({
          attackerStats: b, defenderStats: a, skillMult: rounds % 3 === 0 ? 1.8 : 1.15,
          attackElement: b.element, defenderElement: a.element, rng: this.rng,
        });
        hpA -= hitBA.damage;
      }
      return {
        winner: hpA >= hpB ? roleA : roleB,
        rounds,
        remainingHpA: Math.max(0, hpA),
        remainingHpB: Math.max(0, hpB),
      };
    }

    benchmarkAllClasses(level = 180) {
      const roles = ["KiemTu", "DaoTu", "PhapTu", "TheTu", "LinhTu"];
      const dummy = { def: 35, dodge: 0, block: 0, dmgReduction: 0, element: "Tho" };
      return roles.map((r) => {
        const st = this.simulateFighterStats(r, level, 4);
        let total = 0;
        for (let i = 0; i < 20; i++) {
          const res = TVK_Combat.DamagePipeline.resolve({
            attackerStats: st, defenderStats: dummy, skillMult: i % 4 === 0 ? 2.1 : 1.25,
            attackElement: st.element, defenderElement: dummy.element, rng: this.rng,
          });
          total += res.damage;
        }
        return { role: r, avgHit: Math.round(total / 20), simulatedDps: Math.round(total / 10), maxHp: st.maxHp };
      });
    }
  }

  return { ProgressionCurve, LootPityTracker, BalanceSimulator };
})();
