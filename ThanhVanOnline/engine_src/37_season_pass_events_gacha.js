// ============================================================================
// MODULE 37: SEASON BATTLE PASS (TIÊN LỘ CHIẾN LỆNH), 7-DAY LOGIN & SUMMONING
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_LiveOps = (() => {
  const { PRNG, clamp } = TVK_Math;

  // ==================== 50-TIER SEASON PASS (TIÊN LỘ CHIẾN LỆNH) ====================
  class SeasonPassEngine {
    constructor(seasonName = "Mùa 1: Thanh Vân Khởi Nguyên") {
      this.seasonName = seasonName;
      this.maxLevel = 50;
      this.expPerLevel = 500;
      this.exp = 0;
      this.level = 1;
      this.premiumUnlocked = false;
      this.claimedFree = new Set();
      this.claimedPremium = new Set();
      this.tiers = this._buildTiers();
    }

    _buildTiers() {
      const list = [];
      for (let lv = 1; lv <= this.maxLevel; lv++) {
        list.push({
          level: lv,
          freeReward: lv % 5 === 0
            ? { type: "gift", id: "gift_lotus", qty: 2, label: "2× Băng Tâm Liên Hoa" }
            : { type: "gold", qty: 80 + lv * 12, label: `${80 + lv * 12} Linh Thạch` },
          premiumReward: lv % 10 === 0
            ? { type: "mythic_box", rarity: 5, label: `Rương Thần Thoại Mùa 1 (Tầng ${lv})` }
            : { type: "gold", qty: 180 + lv * 20, label: `${180 + lv * 20} Linh Thạch` },
        });
      }
      return list;
    }

    addSeasonExp(amount) {
      this.exp += Math.max(0, Math.round(amount));
      while (this.exp >= this.expPerLevel && this.level < this.maxLevel) {
        this.exp -= this.expPerLevel;
        this.level++;
      }
      return { level: this.level, exp: this.exp, nextExp: this.expPerLevel };
    }

    claimTier(lv, track = "free") {
      if (lv < 1 || lv > this.level) return { ok: false, reason: "LOCKED" };
      if (track === "premium" && !this.premiumUnlocked) return { ok: false, reason: "NEED_PREMIUM" };
      const set = track === "premium" ? this.claimedPremium : this.claimedFree;
      if (set.has(lv)) return { ok: false, reason: "ALREADY_CLAIMED" };
      set.add(lv);
      const tier = this.tiers[lv - 1];
      return { ok: true, reward: track === "premium" ? tier.premiumReward : tier.freeReward };
    }

    claimAllAvailable() {
      const claimed = [];
      for (let lv = 1; lv <= this.level; lv++) {
        const f = this.claimTier(lv, "free");
        if (f.ok) claimed.push({ level: lv, track: "free", reward: f.reward });
        if (this.premiumUnlocked) {
          const p = this.claimTier(lv, "premium");
          if (p.ok) claimed.push({ level: lv, track: "premium", reward: p.reward });
        }
      }
      return claimed;
    }
  }

  // ==================== 7-DAY NEWBIE LOGIN CALENDAR ====================
  const SEVEN_DAY_REWARDS = [
    { day: 1, name: "Thanh Vân Khởi Đầu Lễ", gold: 300, giftId: "gift_tea",   qty: 2 },
    { day: 2, name: "Hành Trang Bổ Sung",    gold: 450, itemId: "tukhi",      qty: 5 },
    { day: 3, name: "Tiên Sủng Ấu Sinh",     gold: 500, petId:  "dragon",     qty: 1 },
    { day: 4, name: "Ngự Kiếm Phi Hành Lễ",  gold: 650, mountId:"lotus",      qty: 1 },
    { day: 5, name: "Băng Tâm Kỳ Duyên",     gold: 800, giftId: "gift_lotus", qty: 3 },
    { day: 6, name: "Tinh Thiết Cường Hóa",  gold: 1000,gemId:  "gem_kim",    qty: 3 },
    { day: 7, name: "Thần Binh Cửu Thiên",   gold: 1800,mythicSlot: "weapon", qty: 1 },
  ];

  class LoginCalendarEngine {
    constructor() {
      this.loginDays = 1;
      this.claimedDays = new Set();
    }

    claimDay(dayNum) {
      if (dayNum < 1 || dayNum > this.loginDays || dayNum > 7) return { ok: false, reason: "NOT_REACHED" };
      if (this.claimedDays.has(dayNum)) return { ok: false, reason: "CLAIMED" };
      this.claimedDays.add(dayNum);
      return { ok: true, reward: SEVEN_DAY_REWARDS[dayNum - 1] };
    }
  }

  // ==================== VẠN BẢO TRIỆU HOÁN (TRANSPARENT PITY SUMMON ENGINE) ====================
  class RelicSummonEngine {
    constructor(seed = 5555) {
      this.rng = new PRNG(seed);
      this.pityCounter = 0;
      this.hardPity = 50;
      this.history = [];
    }

    pullOne() {
      this.pityCounter++;
      let rarity = 2;
      if (this.pityCounter >= this.hardPity) {
        rarity = 5;
      } else {
        const r = this.rng.next();
        if (r < 0.03) rarity = 5;
        else if (r < 0.16) rarity = 4;
        else if (r < 0.45) rarity = 3;
        else rarity = 2;
      }
      if (rarity === 5) this.pityCounter = 0;
      const result = {
        rarity,
        label: ["Phàm", "Linh", "Huyền", "Địa", "Hoàng Kim", "Thần Thoại"][rarity],
        pityAfter: this.pityCounter,
        ts: Date.now(),
      };
      this.history.unshift(result);
      if (this.history.length > 100) this.history.pop();
      return result;
    }

    pullTen() {
      const results = [];
      for (let i = 0; i < 10; i++) results.push(this.pullOne());
      // Guarantee at least one Hoàng Kim (rarity 4) or higher in every 10-pull!
      if (!results.some((x) => x.rarity >= 4)) {
        results[9].rarity = 4;
        results[9].label = "Hoàng Kim";
      }
      return results;
    }
  }

  return { SEVEN_DAY_REWARDS, SeasonPassEngine, LoginCalendarEngine, RelicSummonEngine };
})();
