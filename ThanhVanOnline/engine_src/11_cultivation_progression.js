// ============================================================================
// MODULE 11: CULTIVATION, 9-BOLT TRIBULATION, TALENT TREES & 30 ACHIEVEMENTS
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Cultivation = (() => {
  const { clamp } = TVK_Math;

  const MAJOR_REALMS = [
    { id: 0,  name: "Phàm Nhân · Cảm Khí",  subTiers: 1,  qiNeed: 36,  atkMul: 1.00, hpMul: 1.00, tribBolts: 1, baseRate: 0.95 },
    { id: 1,  name: "Luyện Khí",            subTiers: 9,  qiNeed: 48,  atkMul: 1.18, hpMul: 1.22, tribBolts: 2, baseRate: 0.92 },
    { id: 2,  name: "Trúc Cơ",              subTiers: 4,  qiNeed: 72,  atkMul: 1.45, hpMul: 1.55, tribBolts: 3, baseRate: 0.88 },
    { id: 3,  name: "Kim Đan",              subTiers: 4,  qiNeed: 108, atkMul: 1.85, hpMul: 2.00, tribBolts: 4, baseRate: 0.84 },
    { id: 4,  name: "Nguyên Anh",           subTiers: 4,  qiNeed: 144, atkMul: 2.40, hpMul: 2.65, tribBolts: 5, baseRate: 0.78 },
    { id: 5,  name: "Hóa Thần",             subTiers: 4,  qiNeed: 180, atkMul: 3.10, hpMul: 3.40, tribBolts: 6, baseRate: 0.72 },
    { id: 6,  name: "Luyện Hư",             subTiers: 4,  qiNeed: 240, atkMul: 4.00, hpMul: 4.50, tribBolts: 7, baseRate: 0.66 },
    { id: 7,  name: "Hợp Thể",              subTiers: 4,  qiNeed: 320, atkMul: 5.20, hpMul: 5.90, tribBolts: 8, baseRate: 0.60 },
    { id: 8,  name: "Đại Thừa",             subTiers: 4,  qiNeed: 420, atkMul: 6.80, hpMul: 7.80, tribBolts: 9, baseRate: 0.55 },
    { id: 9,  name: "Độ Kiếp",              subTiers: 3,  qiNeed: 560, atkMul: 9.00, hpMul: 10.2, tribBolts: 9, baseRate: 0.50 },
    { id: 10, name: "Chân Tiên",            subTiers: 3,  qiNeed: 720, atkMul: 12.0, hpMul: 14.0, tribBolts: 9, baseRate: 0.48 },
    { id: 11, name: "Đại La Kim Tiên",      subTiers: 3,  qiNeed: 999, atkMul: 16.5, hpMul: 19.5, tribBolts: 9, baseRate: 0.45 },
  ];

  // 8 Meridians (Kỳ Kinh Bát Mạch) players can open for permanent stat boosts!
  const MERIDIANS = [
    { id: "nham",  name: "Nhâm Mạch",   stat: "maxHp",    perLv: 120, maxLv: 10, costQi: 20 },
    { id: "doc",   name: "Đốc Mạch",    stat: "atk",      perLv: 14,  maxLv: 10, costQi: 20 },
    { id: "xung",  name: "Xung Mạch",   stat: "critRate", perLv: 0.015, maxLv: 10, costQi: 25 },
    { id: "doi",   name: "Đới Mạch",    stat: "def",      perLv: 10,  maxLv: 10, costQi: 20 },
    { id: "amk",   name: "Âm Kiều",     stat: "maxMp",    perLv: 45,  maxLv: 10, costQi: 18 },
    { id: "duongk",name: "Dương Kiều",  stat: "spd",      perLv: 8,   maxLv: 10, costQi: 22 },
    { id: "amv",   name: "Âm Duy",      stat: "lifesteal",perLv: 0.01, maxLv: 10, costQi: 28 },
    { id: "duongv",name: "Dương Duy",   stat: "armorPen", perLv: 0.018, maxLv: 10, costQi: 28 },
  ];

  // Talent Trees for all 5 Weapon Paths
  const TALENT_TREES = {
    KiemTu: [
      { id: "kt_1", name: "Thanh Vân Kiếm Tâm", maxRank: 5, stat: "atk", val: 12, desc: "+12 Công Kích mỗi bậc." },
      { id: "kt_2", name: "Lôi Kiếm Tê Liệt",   maxRank: 5, stat: "critRate", val: 0.025, desc: "+2.5% Bạo Kích mỗi bậc." },
      { id: "kt_3", name: "Vạn Kiếm Quy Tông",  maxRank: 3, stat: "armorPen", val: 0.05, desc: "+5% Xuyên Giáp mỗi bậc." },
    ],
    DaoTu: [
      { id: "dt_1", name: "Huyết Sát Bá Khí",   maxRank: 5, stat: "atk", val: 15, desc: "+15 Công Kích mỗi bậc." },
      { id: "dt_2", name: "Khát Máu Chi Hồn",   maxRank: 5, stat: "lifesteal", val: 0.015, desc: "+1.5% Hút Huyết mỗi bậc." },
      { id: "dt_3", name: "Đồ Long Chiến Ý",    maxRank: 3, stat: "critDmg", val: 0.12, desc: "+12% Sát Thương Bạo Kích mỗi bậc." },
    ],
    PhapTu: [
      { id: "pt_1", name: "Ngũ Hành Quy Nguyên",maxRank: 5, stat: "maxMp", val: 55, desc: "+55 Chân Nguyên mỗi bậc." },
      { id: "pt_2", name: "Thiên Hỏa Phần Thiên",maxRank: 5, stat: "atk", val: 16, desc: "+16 Công Pháp mỗi bậc." },
      { id: "pt_3", name: "Tinh Hà Cực Đạo",    maxRank: 3, stat: "critRate", val: 0.035, desc: "+3.5% Bạo Kích Pháp Thuật mỗi bậc." },
    ],
    TheTu: [
      { id: "tt_1", name: "Bất Diệt Kim Thân",  maxRank: 5, stat: "maxHp", val: 220, desc: "+220 Huyết Khí mỗi bậc." },
      { id: "tt_2", name: "Huyền Thiết Cương Khí",maxRank: 5, stat: "def", val: 14, desc: "+14 Phòng Thủ mỗi bậc." },
      { id: "tt_3", name: "Chấn Thiên Thần Lực",maxRank: 3, stat: "dmgReduction", val: 0.04, desc: "+4% Giảm Sát Thương nhận." },
    ],
    LinhTu: [
      { id: "lt_1", name: "Thanh Liên Hộ Tâm",  maxRank: 5, stat: "maxHp", val: 140, desc: "+140 Huyết Khí mỗi bậc." },
      { id: "lt_2", name: "Bát Quái Linh Trận", maxRank: 5, stat: "atk", val: 13, desc: "+13 Linh Công mỗi bậc." },
      { id: "lt_3", name: "Cửu U Trường Sinh",  maxRank: 3, stat: "dodge", val: 0.04, desc: "+4% Né Tránh mỗi bậc." },
    ],
  };

  class CultivationEngine {
    constructor(state = {}) {
      this.realmIdx = state.realmIdx || 0;
      this.subTier = state.subTier || 1;
      this.qi = state.qi || 0;
      this.meridians = { ...(state.meridians || {}) };
      this.talents = { ...(state.talents || {}) };
      this.talentPoints = state.talentPoints ?? 3;
      this.tribulationHistory = [];
    }

    getCurrentRealm() {
      return MAJOR_REALMS[clamp(this.realmIdx, 0, MAJOR_REALMS.length - 1)];
    }

    getQiRequired() {
      const r = this.getCurrentRealm();
      return Math.round(r.qiNeed * (1 + (this.subTier - 1) * 0.25));
    }

    getRealmDisplayName() {
      const r = this.getCurrentRealm();
      if (r.subTiers <= 1) return r.name;
      return `${r.name} Tầng ${this.subTier}`;
    }

    meditateTick(dt, breathRate = 1.0, weatherBonus = 0, canhGioMult = 1.0) {
      const gain = dt * 3.0 * breathRate * (1 + weatherBonus) * canhGioMult;
      const cap = this.getQiRequired();
      this.qi = Math.min(cap, this.qi + gain);
      return { qi: this.qi, cap, ready: this.qi >= cap };
    }

    // Attempt 9-Bolt Heavenly Tribulation (Độ Kiếp Đột Phá!)
    attemptTribulation(opts = {}) {
      const r = this.getCurrentRealm();
      const cap = this.getQiRequired();
      if (this.qi < cap) {
        return { ok: false, reason: "NOT_ENOUGH_QI", need: cap, cur: this.qi };
      }
      const pillBonus = opts.hasProtectionPill ? 0.25 : 0;
      const luckBonus = clamp(opts.luckBonus || 0, 0, 0.2);
      const successRate = clamp(r.baseRate + pillBonus + luckBonus, 0.25, 0.99);
      const roll = opts.rng ? opts.rng.next() : Math.random();
      const succeeded = roll <= successRate;

      const record = { ts: Date.now(), from: this.getRealmDisplayName(), bolts: r.tribBolts, rate: successRate, succeeded };
      if (succeeded) {
        this.qi = 0;
        if (this.subTier < r.subTiers) {
          this.subTier++;
        } else if (this.realmIdx < MAJOR_REALMS.length - 1) {
          this.realmIdx++;
          this.subTier = 1;
          this.talentPoints += 2;
        }
        record.to = this.getRealmDisplayName();
      } else {
        // Tribulation failure keeps 65% Qi (generous, fun RPG loop!)
        this.qi = Math.round(cap * 0.65);
        record.to = this.getRealmDisplayName();
      }
      this.tribulationHistory.push(record);
      return { ok: true, ...record };
    }

    upgradeMeridian(meridianId) {
      const m = MERIDIANS.find((x) => x.id === meridianId);
      if (!m) return { ok: false, reason: "INVALID_MERIDIAN" };
      const curLv = this.meridians[meridianId] || 0;
      if (curLv >= m.maxLv) return { ok: false, reason: "MAX_LEVEL" };
      const cost = Math.round(m.costQi * (1 + curLv * 0.4));
      if (this.qi < cost) return { ok: false, reason: "LOW_QI", cost };
      this.qi -= cost;
      this.meridians[meridianId] = curLv + 1;
      return { ok: true, level: curLv + 1, stat: m.stat, bonus: m.perLv };
    }

    upgradeTalent(roleId, talentId) {
      const list = TALENT_TREES[roleId] || [];
      const t = list.find((x) => x.id === talentId);
      if (!t) return { ok: false, reason: "INVALID_TALENT" };
      if (this.talentPoints <= 0) return { ok: false, reason: "NO_POINTS" };
      const cur = this.talents[talentId] || 0;
      if (cur >= t.maxRank) return { ok: false, reason: "MAX_RANK" };
      this.talentPoints -= 1;
      this.talents[talentId] = cur + 1;
      return { ok: true, rank: cur + 1 };
    }

    applyToStatSheet(statSheet, roleId) {
      statSheet.removeBySource("cultivation");
      const r = this.getCurrentRealm();
      statSheet.addModifier({ stat: "atk", type: "mulPct", value: r.atkMul - 1, source: "cultivation" });
      statSheet.addModifier({ stat: "maxHp", type: "mulPct", value: r.hpMul - 1, source: "cultivation" });
      for (const m of MERIDIANS) {
        const lv = this.meridians[m.id] || 0;
        if (lv > 0) statSheet.addModifier({ stat: m.stat, type: "flat", value: m.perLv * lv, source: "cultivation" });
      }
      for (const t of (TALENT_TREES[roleId] || [])) {
        const rk = this.talents[t.id] || 0;
        if (rk > 0) statSheet.addModifier({ stat: t.stat, type: "flat", value: t.val * rk, source: "cultivation" });
      }
    }
  }

  // ==================== ACHIEVEMENT TRACKER ====================
  const ACHIEVEMENTS = [
    { id: "ach_first_blood",  name: "Sơ Xuất Mao Lư",    stat: "kills",       need: 1,     rewardGold: 100, bonusAtk: 5 },
    { id: "ach_slayer_50",    name: "Trảm Yêu Sứ Giả",   stat: "kills",       need: 50,    rewardGold: 400, bonusAtk: 18 },
    { id: "ach_boss_1",       name: "Phá Trận Thủ Lĩnh", stat: "bossKills",   need: 1,     rewardGold: 350, bonusAtk: 15 },
    { id: "ach_boss_10",      name: "Vô Song Săn Boss",  stat: "bossKills",   need: 10,    rewardGold: 1200,bonusAtk: 45 },
    { id: "ach_break_1",      name: "Bước Vào Tiên Đồ",  stat: "breakthrough",need: 1,     rewardGold: 200, bonusAtk: 10 },
    { id: "ach_break_5",      name: "Kim Đan Đại Đạo",   stat: "breakthrough",need: 5,     rewardGold: 900, bonusAtk: 35 },
    { id: "ach_chest_5",      name: "Tầm Bảo Kỳ Nhân",   stat: "chests",      need: 5,     rewardGold: 450, bonusAtk: 12 },
    { id: "ach_tower_5",      name: "Chinh Phục Ma Tháp",stat: "towerBest",   need: 5,     rewardGold: 1000,bonusAtk: 40 },
    { id: "ach_tower_10",     name: "Tháp Chủ Độc Tôn",  stat: "towerBest",   need: 10,    rewardGold: 3000,bonusAtk: 90 },
    { id: "ach_hidden_1",     name: "Kỳ Duyên Sơ Khai",  stat: "hiddenDone",  need: 1,     rewardGold: 400, bonusAtk: 20 },
    { id: "ach_hidden_8",     name: "Thiên Mệnh Chi Tử", stat: "hiddenDone",  need: 8,     rewardGold: 5000,bonusAtk: 120 },
    { id: "ach_enh_10",       name: "Thần Binh Tạo Hóa", stat: "maxEnhance",  need: 10,    rewardGold: 1500,bonusAtk: 50 },
  ];

  class AchievementManager {
    constructor(bus = null) {
      this.bus = bus;
      this.counters = {};
      this.unlocked = new Set();
    }

    increment(stat, amount = 1) {
      this.counters[stat] = (this.counters[stat] || 0) + amount;
      return this._check();
    }

    setMax(stat, val) {
      this.counters[stat] = Math.max(this.counters[stat] || 0, val);
      return this._check();
    }

    _check() {
      const newlyUnlocked = [];
      for (const a of ACHIEVEMENTS) {
        if (this.unlocked.has(a.id)) continue;
        if ((this.counters[a.stat] || 0) >= a.need) {
          this.unlocked.add(a.id);
          newlyUnlocked.push(a);
          if (this.bus) this.bus.emit("achievement:unlocked", a);
        }
      }
      return newlyUnlocked;
    }

    getSummary() {
      return { unlocked: this.unlocked.size, total: ACHIEVEMENTS.length, list: ACHIEVEMENTS.map((a) => ({ ...a, done: this.unlocked.has(a.id), cur: this.counters[a.stat] || 0 })) };
    }
  }

  return { MAJOR_REALMS, MERIDIANS, TALENT_TREES, ACHIEVEMENTS, CultivationEngine, AchievementManager };
})();
