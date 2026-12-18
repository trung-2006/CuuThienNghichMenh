// ============================================================================
// MODULE 12: PROCEDURAL LOOT AFFIXES, SET BONUSES, FORGE (+1..+15) & ALCHEMY
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Economy = (() => {
  const { PRNG, clamp } = TVK_Math;

  const PREFIXES = [
    { name: "Thanh Vân",  stat: "atk",      val: 14, elem: "Kim" },
    { name: "Huyền Băng", stat: "def",      val: 10, elem: "Thuy" },
    { name: "Xích Diễm",  stat: "critRate", val: 0.04, elem: "Hoa" },
    { name: "Thái Cổ",    stat: "maxHp",    val: 160, elem: "Tho" },
    { name: "Cửu Tiêu",   stat: "armorPen", val: 0.05, elem: "Loi" },
    { name: "Hỗn Nguyên", stat: "critDmg",  val: 0.16, elem: "HonNguyen" },
  ];

  const SUFFIXES = [
    { name: "chi Kiếm Ý", stat: "atk",       val: 12 },
    { name: "chi Bất Diệt",stat: "maxHp",    val: 140 },
    { name: "chi Lôi Đình",stat: "critRate", val: 0.03 },
    { name: "chi Trường Sinh", stat: "lifesteal", val: 0.02 },
    { name: "chi Thần Hành",   stat: "spd",      val: 16 },
  ];

  // Equipment Set Bonuses (2-piece, 4-piece, 6-piece!)
  const ITEM_SETS = {
    ThanhVan: {
      id: "ThanhVan", name: "Bộ Thanh Vân Kiếm Thánh",
      bonuses: {
        2: { desc: "2 món: +12% Công Kích", stat: "atk", type: "addPct", value: 0.12 },
        4: { desc: "4 món: +10% Bạo Kích",  stat: "critRate", type: "flat", value: 0.10 },
        6: { desc: "6 món: +25% Sát Thương Bạo Kích & +500 HP", stat: "critDmg", type: "flat", value: 0.25 },
      },
    },
    BangHoang: {
      id: "BangHoang", name: "Bộ Hàn Băng Phượng Hoàng",
      bonuses: {
        2: { desc: "2 món: +450 Huyết Khí", stat: "maxHp", type: "flat", value: 450 },
        4: { desc: "4 món: +18% Phòng Thủ", stat: "def", type: "addPct", value: 0.18 },
        6: { desc: "6 món: +15% Giảm Sát Thương Nhận", stat: "dmgReduction", type: "flat", value: 0.15 },
      },
    },
    TramLong: {
      id: "TramLong", name: "Bộ Chiến Thần Trảm Long",
      bonuses: {
        2: { desc: "2 món: +15% Xuyên Giáp", stat: "armorPen", type: "flat", value: 0.15 },
        4: { desc: "4 món: +20% Công Kích",  stat: "atk", type: "addPct", value: 0.20 },
        6: { desc: "6 món: +6% Hút Huyết & +25% Bạo Kích", stat: "lifesteal", type: "flat", value: 0.06 },
      },
    },
  };

  // Alchemy Pill Recipes (Lò Luyện Đan Bát Quái)
  const ALCHEMY_RECIPES = [
    { id: "rec_hp",     name: "Cửu Chuyển Hồi Huyết Đan", goldCost: 50,  materials: { herb_linh: 2 }, successRate: 0.95, output: { id: "hoihuyet", qty: 3 } },
    { id: "rec_mp",     name: "Tụ Linh Bảo Đan",          goldCost: 50,  materials: { herb_linh: 2 }, successRate: 0.95, output: { id: "hoilinh",  qty: 3 } },
    { id: "rec_qi",     name: "Cảm Khí Trúc Cơ Đan",      goldCost: 110, materials: { herb_linh: 3, tinh_thach: 1 }, successRate: 0.85, output: { id: "tukhi", qty: 2 } },
    { id: "rec_atk",    name: "Kiếm Ý Thần Đan (+15 ATK)",goldCost: 260, materials: { herb_linh: 4, long_huyet: 1 }, successRate: 0.72, output: { id: "kiemy", qty: 1 } },
    { id: "rec_prot",   name: "Hộ Kiếp Kim Đan (+25% Độ Kiếp)", goldCost: 300, materials: { tinh_thach: 3, long_huyet: 1 }, successRate: 0.80, output: { id: "hokiep", qty: 1 } },
  ];

  class LootGenerator {
    constructor(seed = 2026) {
      this.rng = new PRNG(seed);
    }

    rollItem({ level = 100, minRarity = 0, maxRarity = 5, slot = null, setId = null } = {}) {
      const slots = ["weapon", "armor", "helm", "pendant", "relic", "ring"];
      const chosenSlot = slot || this.rng.pick(slots);
      const rarity = this.rng.int(minRarity, maxRarity);
      const rarMult = [1.0, 1.35, 1.85, 2.5, 3.4, 4.8][clamp(rarity, 0, 5)];
      const lvScale = (1 + Math.max(0, level - 100) * 0.024) * rarMult;

      const pref = this.rng.pick(PREFIXES);
      const suff = rarity >= 3 ? this.rng.pick(SUFFIXES) : null;
      const baseNames = { weapon: "Tiên Kiếm", armor: "Tiên Giáp", helm: "Ngọc Quán", pendant: "Linh Bội", relic: "Pháp Ấn", ring: "Linh Giới" };
      const name = `${pref.name} ${baseNames[chosenSlot]}${suff ? " " + suff.name : ""}`;

      const affixes = [];
      const affixCount = Math.min(4, Math.max(1, rarity));
      for (let i = 0; i < affixCount; i++) {
        const src = i % 2 === 0 ? this.rng.pick(PREFIXES) : this.rng.pick(SUFFIXES);
        affixes.push({ stat: src.stat, value: Number((src.val * (0.85 + this.rng.next() * 0.35) * (1 + rarity * 0.15)).toFixed(3)) });
      }

      const assignedSet = setId || (rarity >= 4 ? this.rng.pick(Object.keys(ITEM_SETS)) : null);
      return {
        uid: `loot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        kind: "equip",
        slot: chosenSlot,
        name,
        rarity,
        level,
        plus: 0,
        element: pref.elem,
        setId: assignedSet,
        atk: chosenSlot === "weapon" || chosenSlot === "relic" || chosenSlot === "ring" ? Math.round(22 * lvScale) : Math.round(6 * lvScale),
        hp:  chosenSlot === "armor"  || chosenSlot === "helm"  || chosenSlot === "pendant" ? Math.round(135 * lvScale) : Math.round(45 * lvScale),
        def: chosenSlot === "armor"  || chosenSlot === "helm" ? Math.round(11 * lvScale) : Math.round(4 * lvScale),
        affixes,
      };
    }
  }

  // ==================== ENHANCEMENT FORGE (+1..+15) & REFORGING ====================
  class EnhancementForge {
    constructor(seed = 8888) {
      this.rng = new PRNG(seed);
    }

    getEnhanceCost(item) {
      const p = item.plus || 0;
      return Math.round(65 + p * 60 + p * p * 14);
    }

    getSuccessRate(item, useProtectionCharm = false) {
      const p = item.plus || 0;
      const base = p < 5 ? 0.95 : (p < 9 ? 0.78 - (p - 5) * 0.06 : 0.52 - (p - 9) * 0.05);
      return clamp(base + (useProtectionCharm ? 0.15 : 0), 0.2, 0.99);
    }

    enhance(item, walletGold, useProtectionCharm = false) {
      const p = item.plus || 0;
      if (p >= 15) return { ok: false, reason: "MAX_ENHANCE" };
      const cost = this.getEnhanceCost(item);
      if (walletGold < cost) return { ok: false, reason: "INSUFFICIENT_GOLD", cost };

      const rate = this.getSuccessRate(item, useProtectionCharm);
      const success = this.rng.next() <= rate;
      if (success) {
        item.plus = p + 1;
        return { ok: true, succeeded: true, newPlus: item.plus, costSpent: cost, rate };
      }
      // On failure above +10 without protection, drop 1 level (never destroy item!)
      if (!useProtectionCharm && p >= 10) item.plus = p - 1;
      return { ok: true, succeeded: false, newPlus: item.plus, costSpent: cost, rate };
    }

    reforgeAffixes(item, walletGold) {
      const cost = 90 + (item.rarity || 1) * 45;
      if (walletGold < cost) return { ok: false, reason: "INSUFFICIENT_GOLD", cost };
      const count = Math.max(1, (item.affixes || []).length);
      item.affixes = [];
      for (let i = 0; i < count; i++) {
        const src = i % 2 === 0 ? this.rng.pick(PREFIXES) : this.rng.pick(SUFFIXES);
        item.affixes.push({ stat: src.stat, value: Number((src.val * (0.9 + this.rng.next() * 0.45)).toFixed(3)) });
      }
      return { ok: true, costSpent: cost, affixes: item.affixes };
    }
  }

  // ==================== EQUIPMENT SET EVALUATOR & ALCHEMY ====================
  function evaluateSetBonuses(equippedMap, statSheet) {
    const counts = {};
    for (const item of Object.values(equippedMap || {})) {
      if (item && item.setId) counts[item.setId] = (counts[item.setId] || 0) + 1;
    }
    const activeBonuses = [];
    if (statSheet) statSheet.removeBySource("set_bonus");
    for (const [setId, count] of Object.entries(counts)) {
      const setDef = ITEM_SETS[setId];
      if (!setDef) continue;
      for (const req of [2, 4, 6]) {
        if (count >= req && setDef.bonuses[req]) {
          const b = setDef.bonuses[req];
          activeBonuses.push({ setId, setName: setDef.name, pieces: req, desc: b.desc });
          if (statSheet) statSheet.addModifier({ stat: b.stat, type: b.type, value: b.value, source: "set_bonus" });
        }
      }
    }
    return activeBonuses;
  }

  class AlchemyFurnace {
    constructor(seed = 777) {
      this.rng = new PRNG(seed);
      this.alchemyLevel = 1;
      this.alchemyExp = 0;
    }

    craft(recipeId, materialsBag, walletGold) {
      const rec = ALCHEMY_RECIPES.find((r) => r.id === recipeId);
      if (!rec) return { ok: false, reason: "UNKNOWN_RECIPE" };
      if (walletGold < rec.goldCost) return { ok: false, reason: "LOW_GOLD", cost: rec.goldCost };
      for (const [mat, qty] of Object.entries(rec.materials)) {
        if ((materialsBag[mat] || 0) < qty) return { ok: false, reason: "MISSING_MATERIAL", missing: mat };
      }
      for (const [mat, qty] of Object.entries(rec.materials)) materialsBag[mat] -= qty;

      const rate = clamp(rec.successRate + (this.alchemyLevel - 1) * 0.03, 0.2, 0.99);
      const succeeded = this.rng.next() <= rate;
      this.alchemyExp += succeeded ? 25 : 10;
      if (this.alchemyExp >= this.alchemyLevel * 100) {
        this.alchemyExp -= this.alchemyLevel * 100;
        this.alchemyLevel++;
      }
      return { ok: true, succeeded, costSpent: rec.goldCost, output: succeeded ? rec.output : null, alchemyLevel: this.alchemyLevel };
    }
  }

  return {
    PREFIXES, SUFFIXES, ITEM_SETS, ALCHEMY_RECIPES,
    LootGenerator, EnhancementForge, evaluateSetBonuses, AlchemyFurnace,
  };
})();
