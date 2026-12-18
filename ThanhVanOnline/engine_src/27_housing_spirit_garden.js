// ============================================================================
// MODULE 27: PERSONAL CULTIVATION CAVE (ĐỘNG PHỦ) & 12-PLOT SPIRIT HERB GARDEN
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_SpiritCave = (() => {
  const { clamp } = TVK_Math;

  const CAVE_TIERS = [
    { level: 1, name: "Phàm Trần Thạch Động", qiBonusPct: 0.10, plots: 4,  upgradeCost: 300,  veinRatePerMin: 12 },
    { level: 2, name: "Thanh Vân Linh Động",  qiBonusPct: 0.22, plots: 6,  upgradeCost: 650,  veinRatePerMin: 24 },
    { level: 3, name: "Bát Quái Phúc Địa",    qiBonusPct: 0.36, plots: 8,  upgradeCost: 1300, veinRatePerMin: 42 },
    { level: 4, name: "Cửu Tiêu Tiên Phủ",    qiBonusPct: 0.55, plots: 10, upgradeCost: 2600, veinRatePerMin: 68 },
    { level: 5, name: "Hỗn Nguyên Đạo Cung",  qiBonusPct: 0.80, plots: 12, upgradeCost: 0,    veinRatePerMin: 110 },
  ];

  const HERB_SEEDS = [
    { id: "seed_linh",  name: "Thanh Vân Linh Thảo", growSec: 45,  cost: 25,  yieldMat: "herb_linh",  yieldQty: 3, rarity: 1 },
    { id: "seed_lotus", name: "Băng Tâm Liên Tử",    growSec: 90,  cost: 55,  yieldMat: "gift_lotus", yieldQty: 1, rarity: 3 },
    { id: "seed_tea",   name: "Tuyết Đỉnh Trà Mầm",  growSec: 75,  cost: 45,  yieldMat: "gift_tea",   yieldQty: 1, rarity: 2 },
    { id: "seed_flame", name: "Xích Diễm Long Quả",  growSec: 120, cost: 85,  yieldMat: "long_huyet", yieldQty: 1, rarity: 4 },
    { id: "seed_star",  name: "Cửu Diệp Tinh Chi",   growSec: 150, cost: 110, yieldMat: "tinh_thach", yieldQty: 2, rarity: 4 },
  ];

  class SpiritCaveEngine {
    constructor(state = {}) {
      this.caveLevel = clamp(state.caveLevel || 1, 1, CAVE_TIERS.length);
      this.spiritVeinPool = state.spiritVeinPool || 0;
      this.veinCap = 1200;
      this.plots = [];
      for (let i = 0; i < 12; i++) {
        this.plots.push(state.plots?.[i] || { idx: i, seedId: null, elapsed: 0, watered: false, ready: false });
      }
    }

    getTier() {
      return CAVE_TIERS[this.caveLevel - 1] || CAVE_TIERS[0];
    }

    upgradeCave(walletGold) {
      const cur = this.getTier();
      if (this.caveLevel >= CAVE_TIERS.length) return { ok: false, reason: "MAX_LEVEL" };
      if (walletGold < cur.upgradeCost) return { ok: false, reason: "LOW_GOLD", cost: cur.upgradeCost };
      this.caveLevel++;
      return { ok: true, costSpent: cur.upgradeCost, newTier: this.getTier() };
    }

    plant(plotIdx, seedId, walletGold) {
      const tier = this.getTier();
      if (plotIdx < 0 || plotIdx >= tier.plots) return { ok: false, reason: "PLOT_LOCKED" };
      const plot = this.plots[plotIdx];
      if (plot.seedId) return { ok: false, reason: "OCCUPIED" };
      const seed = HERB_SEEDS.find((s) => s.id === seedId);
      if (!seed) return { ok: false, reason: "INVALID_SEED" };
      if (walletGold < seed.cost) return { ok: false, reason: "LOW_GOLD", cost: seed.cost };

      plot.seedId = seed.id;
      plot.elapsed = 0;
      plot.watered = false;
      plot.ready = false;
      return { ok: true, costSpent: seed.cost, seed };
    }

    waterPlot(plotIdx) {
      const plot = this.plots[plotIdx];
      if (!plot || !plot.seedId || plot.watered) return false;
      plot.watered = true;
      return true;
    }

    harvest(plotIdx) {
      const plot = this.plots[plotIdx];
      if (!plot || !plot.seedId || !plot.ready) return { ok: false, reason: "NOT_READY" };
      const seed = HERB_SEEDS.find((s) => s.id === plot.seedId);
      const bonusQty = plot.watered ? 1 : 0;
      plot.seedId = null;
      plot.elapsed = 0;
      plot.watered = false;
      plot.ready = false;
      return { ok: true, material: seed.yieldMat, qty: seed.yieldQty + bonusQty, herbName: seed.name };
    }

    collectSpiritVein() {
      const amt = Math.floor(this.spiritVeinPool);
      this.spiritVeinPool -= amt;
      return amt;
    }

    update(dt) {
      const tier = this.getTier();
      this.spiritVeinPool = Math.min(this.veinCap, this.spiritVeinPool + (tier.veinRatePerMin / 60) * dt);

      const newlyReady = [];
      for (let i = 0; i < tier.plots; i++) {
        const p = this.plots[i];
        if (!p.seedId || p.ready) continue;
        const seed = HERB_SEEDS.find((s) => s.id === p.seedId);
        if (!seed) continue;
        const speedMul = p.watered ? 1.45 : 1.0;
        p.elapsed += dt * speedMul;
        if (p.elapsed >= seed.growSec) {
          p.elapsed = seed.growSec;
          p.ready = true;
          newlyReady.push({ plotIdx: i, seed });
        }
      }
      return newlyReady;
    }

    getStatus() {
      const tier = this.getTier();
      return {
        tier,
        spiritVeinGold: Math.floor(this.spiritVeinPool),
        activePlots: this.plots.slice(0, tier.plots).map((p) => {
          const s = p.seedId ? HERB_SEEDS.find((x) => x.id === p.seedId) : null;
          return {
            idx: p.idx,
            herbName: s ? s.name : null,
            progressPct: s ? Math.min(100, Math.round((p.elapsed / s.growSec) * 100)) : 0,
            watered: p.watered,
            ready: p.ready,
          };
        }),
      };
    }
  }

  return { CAVE_TIERS, HERB_SEEDS, SpiritCaveEngine };
})();
