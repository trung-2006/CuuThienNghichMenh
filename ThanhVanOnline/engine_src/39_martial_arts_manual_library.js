// ============================================================================
// MODULE 39: TÀNG KINH CÁC — 24 ANCIENT XIANXIA MANUALS & COMPREHENSION ENGINE
// Mastery Tiers (Sơ Nhập -> Viên Mãn -> Đăng Phong Tạo Cực) & Dual Synergies
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Manuals = (() => {
  const { clamp } = TVK_Math;

  const MASTERY_TIERS = [
    { tier: 0, name: "Chưa Nhập Môn",      minExp: 0,    mult: 0.0 },
    { tier: 1, name: "Sơ Nhập Tầng 1",     minExp: 100,  mult: 1.0 },
    { tier: 2, name: "Tiểu Thành",         minExp: 350,  mult: 1.45 },
    { tier: 3, name: "Đại Thành",          minExp: 800,  mult: 2.05 },
    { tier: 4, name: "Viên Mãn",           minExp: 1600, mult: 2.85 },
    { tier: 5, name: "Đăng Phong Tạo Cực", minExp: 3000, mult: 4.00 },
  ];

  const MANUAL_LIBRARY = [
    { id: "man_01", name: "Thanh Vân Kiếm Điển",       grade: "Thiên", elem: "Kim",  role: "KiemTu", bonus: { atk: 24, critRate: 0.03 } },
    { id: "man_02", name: "Cửu Tiêu Ngự Kiếm Chân Quyết", grade: "Thần", elem: "Loi", role: "KiemTu", bonus: { atk: 34, critDmg: 0.12 } },
    { id: "man_03", name: "Vạn Kiếm Quy Tông Bí Lục",  grade: "Thần", elem: "Kim",  role: "KiemTu", bonus: { atk: 42, armorPen: 0.06 } },
    { id: "man_04", name: "Thái Cực Kiếm Tâm Kinh",    grade: "Địa",  elem: "Thuy", role: "KiemTu", bonus: { def: 18, maxHp: 180 } },
    { id: "man_05", name: "Huyết Sát Bá Đao Phổ",      grade: "Thiên", elem: "Hoa", role: "DaoTu",  bonus: { atk: 28, lifesteal: 0.015 } },
    { id: "man_06", name: "Thiên Ma Đồ Long Đao Quyết",grade: "Thần", elem: "Hoa",  role: "DaoTu",  bonus: { atk: 44, critDmg: 0.14 } },
    { id: "man_07", name: "Liệt Diễm Cuồng Đao Kinh",  grade: "Địa",  elem: "Hoa",  role: "DaoTu",  bonus: { atk: 22, critRate: 0.03 } },
    { id: "man_08", name: "Tu La Chiến Ý Tâm Pháp",    grade: "Thiên", elem: "Hoa", role: "DaoTu",  bonus: { maxHp: 240, atk: 20 } },
    { id: "man_09", name: "Ngũ Hành Hỗn Nguyên Quyết", grade: "Thần", elem: "HonNguyen", role: "PhapTu", bonus: { atk: 40, maxMp: 120 } },
    { id: "man_10", name: "Hàn Băng Tuyết Cung Kinh",  grade: "Thiên", elem: "Thuy",role: "PhapTu", bonus: { maxMp: 100, def: 22 } },
    { id: "man_11", name: "Tinh Hà Cửu Chuyển Pháp",   grade: "Thần", elem: "Loi",  role: "PhapTu", bonus: { atk: 38, critRate: 0.05 } },
    { id: "man_12", name: "Phần Thiên Chu Tước Quyết", grade: "Địa",  elem: "Hoa",  role: "PhapTu", bonus: { atk: 26, critDmg: 0.08 } },
    { id: "man_13", name: "Bất Diệt Kim Thân Quyết",   grade: "Thần", elem: "Tho",  role: "TheTu",  bonus: { maxHp: 460, def: 32 } },
    { id: "man_14", name: "Huyền Thiết Bát Quái Quyền",grade: "Thiên", elem: "Kim", role: "TheTu",  bonus: { atk: 26, def: 20 } },
    { id: "man_15", name: "Pháp Thiên Tượng Địa Kinh", grade: "Thần", elem: "Tho",  role: "TheTu",  bonus: { maxHp: 520, dmgReduction: 0.06 } },
    { id: "man_16", name: "Long Tượng Bàn Nhược Công", grade: "Địa",  elem: "Tho",  role: "TheTu",  bonus: { maxHp: 260, atk: 18 } },
    { id: "man_17", name: "Thanh Liên Tạo Hóa Quyết",  grade: "Thần", elem: "Moc",  role: "LinhTu", bonus: { maxHp: 320, spd: 24 } },
    { id: "man_18", name: "Bát Quái Thiên Cơ Trận Phổ",grade: "Thần", elem: "Loi",  role: "LinhTu", bonus: { atk: 32, maxMp: 140 } },
    { id: "man_19", name: "Cửu U Linh Đăng Bí Điển",   grade: "Thiên", elem: "Thuy",role: "LinhTu", bonus: { dodge: 0.04, atk: 22 } },
    { id: "man_20", name: "Trường Xuân Bất Lão Công",  grade: "Địa",  elem: "Moc",  role: "LinhTu", bonus: { maxHp: 280, def: 16 } },
    { id: "man_21", name: "Lăng Ba Ngự Phong Bộ",      grade: "Thiên", elem: "Moc", role: "All",    bonus: { spd: 32, dodge: 0.04 } },
    { id: "man_22", name: "Thái Cổ Đạo Tâm Kinh",      grade: "Thần", elem: "HonNguyen", role: "All", bonus: { atk: 30, maxHp: 300, def: 20 } },
    { id: "man_23", name: "Hỗn Độn Thôn Thiên Quyết",  grade: "Thần", elem: "HonNguyen", role: "All", bonus: { lifesteal: 0.025, atk: 36 } },
    { id: "man_24", name: "Cửu Thiên Nghịch Mệnh Lục", grade: "Tiên", elem: "HonNguyen", role: "All", bonus: { atk: 58, maxHp: 500, critRate: 0.06 } },
  ];

  // Dual-Manual Resonance Synergies (Equipping 2 matching manuals gives bonus!)
  const MANUAL_SYNERGIES = [
    { id: "syn_sword_god",   name: "Kiếm Thần Hợp Nhất",   pair: ["man_01", "man_03"], bonus: { atk: 45, critDmg: 0.15 } },
    { id: "syn_ice_thunder", name: "Băng Lôi Giao Hòa",    pair: ["man_10", "man_11"], bonus: { atk: 42, maxMp: 180 } },
    { id: "syn_blood_demon", name: "Huyết Ma Vô Địch",     pair: ["man_05", "man_06"], bonus: { atk: 50, lifesteal: 0.03 } },
    { id: "syn_titan_body",  name: "Kim Thân Bất Tử",      pair: ["man_13", "man_15"], bonus: { maxHp: 750, dmgReduction: 0.08 } },
    { id: "syn_destiny",     name: "Nghịch Thiên Đạo Tổ",  pair: ["man_22", "man_24"], bonus: { atk: 80, maxHp: 650, critRate: 0.08 } },
  ];

  class ManualLibraryEngine {
    constructor() {
      this.masteryExp = new Map(); // manualId -> exp
      this.equippedSlots = [null, null, null, null]; // Up to 4 active manuals!
    }

    learn(manualId, initialExp = 100) {
      const m = MANUAL_LIBRARY.find((x) => x.id === manualId);
      if (!m) return false;
      this.masteryExp.set(manualId, Math.max(this.masteryExp.get(manualId) || 0, initialExp));
      return true;
    }

    comprehend(manualId, expGain = 120) {
      if (!this.masteryExp.has(manualId)) this.learn(manualId, 0);
      const next = Math.min(5000, (this.masteryExp.get(manualId) || 0) + expGain);
      this.masteryExp.set(manualId, next);
      return { manualId, exp: next, tier: this.getTier(manualId) };
    }

    getTier(manualId) {
      const exp = this.masteryExp.get(manualId) || 0;
      let cur = MASTERY_TIERS[0];
      for (const t of MASTERY_TIERS) if (exp >= t.minExp) cur = t;
      return cur;
    }

    equip(slotIdx, manualId) {
      if (slotIdx < 0 || slotIdx >= 4) return false;
      if (manualId && !this.masteryExp.has(manualId)) return false;
      this.equippedSlots[slotIdx] = manualId;
      return true;
    }

    getActiveSynergies() {
      const eq = new Set(this.equippedSlots.filter(Boolean));
      return MANUAL_SYNERGIES.filter((s) => s.pair.every((id) => eq.has(id)));
    }

    applyToStatSheet(statSheet) {
      statSheet.removeBySource("manuals");
      for (const id of this.equippedSlots) {
        if (!id) continue;
        const m = MANUAL_LIBRARY.find((x) => x.id === id);
        if (!m) continue;
        const tier = this.getTier(id);
        for (const [stat, val] of Object.entries(m.bonus)) {
          statSheet.addModifier({ stat, type: "flat", value: val * tier.mult, source: "manuals" });
        }
      }
      for (const syn of this.getActiveSynergies()) {
        for (const [stat, val] of Object.entries(syn.bonus)) {
          statSheet.addModifier({ stat, type: "flat", value: val, source: "manuals" });
        }
      }
    }
  }

  return { MASTERY_TIERS, MANUAL_LIBRARY, MANUAL_SYNERGIES, ManualLibraryEngine };
})();
