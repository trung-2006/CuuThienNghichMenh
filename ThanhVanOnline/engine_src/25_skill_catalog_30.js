// ============================================================================
// MODULE 25: COMPLETE 30-SKILL EXECUTION CATALOG & COMBO RESONANCE ENGINE
// 5 Weapon Paths x 6 Skills with Frame Timelines, 3 Linh Văn & Combo Chains
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_SkillCatalog = (() => {
  const SKILL_DATABASE = {
    // ==================== KIẾM TU (SWORD CULTIVATOR) ====================
    kt_1: {
      id: "kt_1", role: "KiemTu", slot: 1, name: "Mưa Kiếm", element: "Kim", mp: 14, cd: 2.5, duration: 0.55,
      timeline: [
        { at: 0.06, atTarget: true, type: "circle", radius: 110, mult: 0.65, status: "paralyze", stacks: 1 },
        { at: 0.22, atTarget: true, type: "circle", radius: 115, mult: 0.80, status: "paralyze", stacks: 1 },
      ],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "paralyze", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Triệu hồi hai đợt mưa phi kiếm vàng dội xuống vùng mục tiêu.",
    },
    kt_2: {
      id: "kt_2", role: "KiemTu", slot: 2, name: "Xuyên Vân Kiếm", element: "Loi", mp: 18, cd: 3.3, duration: 0.42,
      timeline: [
        { at: 0.05, atTarget: false, type: "beam", length: 290, halfWidth: 34, mult: 1.75, status: "armorBreak", stacks: 1 },
      ],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.25 } },
      levelScale: 0.15, desc: "Phóng chùm kiếm khí xuyên vân tốc độ cực cao phá giáp địch.",
    },
    kt_3: {
      id: "kt_3", role: "KiemTu", slot: 3, name: "Kiếm Khí Trảm", element: "Kim", mp: 15, cd: 2.4, duration: 0.38,
      timeline: [
        { at: 0.04, atTarget: false, type: "cone", radius: 130, spread: 1.65, mult: 0.85 },
        { at: 0.18, atTarget: false, type: "cone", radius: 145, spread: 1.85, mult: 0.90, status: "bleed", stacks: 1 },
      ],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Song trảm nguyệt kiếm khí quét ngang tiền phương.",
    },
    kt_4: {
      id: "kt_4", role: "KiemTu", slot: 4, name: "Lục Kiếm Hộ Thân", element: "Kim", mp: 22, cd: 6.4, duration: 0.35,
      timeline: [
        { at: 0.05, atTarget: false, type: "ring", innerR: 20, outerR: 125, mult: 0.95, selfBuff: "swordIntent" },
      ],
      orbitDuration: 6.2,
      runes: { hoa: { dmgPct: 0.26 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.20 } },
      levelScale: 0.13, desc: "Triệu hồi 6 thanh phi kiếm hộ thân xoay quanh gây sát thương liên tục.",
    },
    kt_5: {
      id: "kt_5", role: "KiemTu", slot: 5, name: "Thái Cực Lôi Quang", element: "Loi", mp: 26, cd: 4.9, duration: 0.60,
      timeline: [
        { at: 0.08, atTarget: true, type: "circle", radius: 135, mult: 1.05, status: "paralyze", stacks: 2 },
        { at: 0.28, atTarget: true, type: "circle", radius: 145, mult: 1.25, status: "paralyze", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.32 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.16, desc: "Mở trận Thái Cực giáng hai đạo Thiên Lôi gây Tê Liệt diện rộng.",
    },
    kt_6: {
      id: "kt_6", role: "KiemTu", slot: 6, name: "Vạn Kiếm Thiên Trận", element: "Kim", mp: 34, cd: 8.8, duration: 0.85,
      timeline: [
        { at: 0.10, atTarget: true, type: "circle", radius: 175, mult: 1.05, status: "paralyze", stacks: 1 },
        { at: 0.32, atTarget: true, type: "circle", radius: 185, mult: 1.15, status: "armorBreak", stacks: 2 },
        { at: 0.56, atTarget: true, type: "circle", radius: 195, mult: 1.45, status: "paralyze", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.35 }, loi: { extraStatus: "paralyze", stacks: 3 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.18, desc: "Tuyệt kỹ tối thượng triệu gọi 12 thần kiếm cửu thiên hủy diệt toàn trường.",
    },

    // ==================== ĐAO TU (BLADE CULTIVATOR) ====================
    dt_1: {
      id: "dt_1", role: "DaoTu", slot: 1, name: "Huyết Đao Trảm", element: "Hoa", mp: 14, cd: 2.4, duration: 0.40,
      timeline: [{ at: 0.06, atTarget: false, type: "cone", radius: 128, spread: 1.75, mult: 1.55, status: "bleed", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "armorBreak", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.15, desc: "Vung đao huyết sắc xé toạc phòng tuyến địch.",
    },
    dt_2: {
      id: "dt_2", role: "DaoTu", slot: 2, name: "Liệt Diễm Đao Khí", element: "Hoa", mp: 18, cd: 3.2, duration: 0.44,
      timeline: [{ at: 0.05, atTarget: false, type: "beam", length: 270, halfWidth: 42, mult: 1.80, status: "burn", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.32 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.15, desc: "Phóng 3 luồng đao hỏa thiêu đốt kẻ địch theo đường thẳng.",
    },
    dt_3: {
      id: "dt_3", role: "DaoTu", slot: 3, name: "Bá Đao Phá Địa", element: "Tho", mp: 16, cd: 2.8, duration: 0.48,
      timeline: [{ at: 0.12, atTarget: true, type: "circle", radius: 130, mult: 1.75, status: "armorBreak", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "slow", stacks: 1 }, toc: { cdrPct: 0.20 } },
      levelScale: 0.15, desc: "Bổ đao nứt đất chấn áp kẻ địch trong bán kính.",
    },
    dt_4: {
      id: "dt_4", role: "DaoTu", slot: 4, name: "Huyết Sát Hộ Thể", element: "Hoa", mp: 22, cd: 6.5, duration: 0.35,
      timeline: [{ at: 0.05, atTarget: false, type: "circle", radius: 120, mult: 1.0, selfBuff: "berserk" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "bleed", stacks: 2 }, toc: { cdrPct: 0.20 } },
      levelScale: 0.14, desc: "Kích phát Huyết Sát tăng Cuồng Bạo & chém mọi kẻ áp sát.",
    },
    dt_5: {
      id: "dt_5", role: "DaoTu", slot: 5, name: "Ma Viêm Cuồng Lôi", element: "Hoa", mp: 26, cd: 5.0, duration: 0.58,
      timeline: [
        { at: 0.08, atTarget: true, type: "circle", radius: 140, mult: 1.15, status: "burn", stacks: 2 },
        { at: 0.28, atTarget: true, type: "circle", radius: 150, mult: 1.30, status: "paralyze", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.34 }, loi: { extraStatus: "paralyze", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.16, desc: "Bùng nổ lôi hỏa ma viêm thiêu cháy chiến trường.",
    },
    dt_6: {
      id: "dt_6", role: "DaoTu", slot: 6, name: "Thiên Ma Đồ Long Trảm", element: "Hoa", mp: 34, cd: 9.0, duration: 0.85,
      timeline: [
        { at: 0.12, atTarget: true, type: "cone", radius: 195, spread: 2.2, mult: 1.75, status: "bleed", stacks: 3 },
        { at: 0.42, atTarget: true, type: "circle", radius: 190, mult: 2.05, status: "burn", stacks: 3 },
      ],
      runes: { hoa: { dmgPct: 0.36 }, loi: { extraStatus: "armorBreak", stacks: 3 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.19, desc: "Đao trận huyết ma chém đứt cả long mạch!",
    },

    // ==================== PHÁP TU (ELEMENTAL MAGE) ====================
    pt_1: {
      id: "pt_1", role: "PhapTu", slot: 1, name: "Thiên Hỏa Vũ", element: "Hoa", mp: 16, cd: 2.5, duration: 0.55,
      timeline: [
        { at: 0.08, atTarget: true, type: "circle", radius: 125, mult: 0.80, status: "burn", stacks: 1 },
        { at: 0.26, atTarget: true, type: "circle", radius: 130, mult: 0.90, status: "burn", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.32 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.15, desc: "Gọi mưa thiên hỏa thiêu đốt diện rộng.",
    },
    pt_2: {
      id: "pt_2", role: "PhapTu", slot: 2, name: "Hàn Băng Tiễn", element: "Thuy", mp: 16, cd: 2.8, duration: 0.40,
      timeline: [{ at: 0.05, atTarget: false, type: "beam", length: 320, halfWidth: 30, mult: 1.70, status: "slow", stacks: 1 }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.15, desc: "Bắn loạt băng tiễn xuyên phá làm chậm và đóng băng kẻ thù.",
    },
    pt_3: {
      id: "pt_3", role: "PhapTu", slot: 3, name: "Liệt Diễm Hoàn", element: "Hoa", mp: 18, cd: 3.0, duration: 0.42,
      timeline: [{ at: 0.06, atTarget: false, type: "ring", innerR: 25, outerR: 155, mult: 1.65, status: "burn", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "silence", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Quét vòng lửa rực cháy đẩy lùi mọi mục tiêu xung quanh.",
    },
    pt_4: {
      id: "pt_4", role: "PhapTu", slot: 4, name: "Ngũ Hành Pháp Cầu", element: "Loi", mp: 24, cd: 6.4, duration: 0.35,
      timeline: [{ at: 0.05, atTarget: false, type: "circle", radius: 130, mult: 1.05, selfBuff: "manaSurge" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "6 pháp cầu ngũ hành hộ thân, tăng tốc hồi Chân Nguyên.",
    },
    pt_5: {
      id: "pt_5", role: "PhapTu", slot: 5, name: "Cửu Tiêu Thần Lôi", element: "Loi", mp: 28, cd: 4.8, duration: 0.55,
      timeline: [{ at: 0.10, atTarget: true, type: "circle", radius: 150, mult: 2.45, status: "paralyze", stacks: 3 }],
      runes: { hoa: { dmgPct: 0.34 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.17, desc: "Giáng Cửu Tiêu Thần Lôi cực đại lên đầu kẻ địch.",
    },
    pt_6: {
      id: "pt_6", role: "PhapTu", slot: 6, name: "Tinh Hà Hủy Diệt Trận", element: "HonNguyen", mp: 38, cd: 9.0, duration: 0.90,
      timeline: [
        { at: 0.12, atTarget: true, type: "circle", radius: 195, mult: 1.35, status: "burn", stacks: 2 },
        { at: 0.40, atTarget: true, type: "circle", radius: 205, mult: 1.45, status: "paralyze", stacks: 2 },
        { at: 0.68, atTarget: true, type: "circle", radius: 215, mult: 1.55, status: "curse", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.36 }, loi: { extraStatus: "curse", stacks: 3 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.19, desc: "Kéo dải sao băng cửu thiên nghiền nát toàn bộ chiến trường!",
    },

    // ==================== THỂ TU (BODY / TITAN CULTIVATOR) ====================
    tt_1: {
      id: "tt_1", role: "TheTu", slot: 1, name: "Băng Sơn Chấn", element: "Tho", mp: 14, cd: 2.6, duration: 0.45,
      timeline: [{ at: 0.10, atTarget: true, type: "circle", radius: 135, mult: 1.50, status: "slow", stacks: 1 }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "armorBreak", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Nện quyền chấn động mặt đất làm chậm địch.",
    },
    tt_2: {
      id: "tt_2", role: "TheTu", slot: 2, name: "Phá Không Quyền", element: "Kim", mp: 16, cd: 3.0, duration: 0.40,
      timeline: [{ at: 0.06, atTarget: false, type: "beam", length: 240, halfWidth: 44, mult: 1.65, status: "armorBreak", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.15, desc: "Tung quyền kình xé gió xuyên phá giáp địch.",
    },
    tt_3: {
      id: "tt_3", role: "TheTu", slot: 3, name: "Kim Cương Toàn Phong", element: "Kim", mp: 16, cd: 2.5, duration: 0.45,
      timeline: [
        { at: 0.06, atTarget: false, type: "circle", radius: 120, mult: 0.85 },
        { at: 0.22, atTarget: false, type: "circle", radius: 125, mult: 0.85, selfBuff: "thorns" },
      ],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "weakness", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Xoay thân tung quyền phong hộ thể và phản sát thương.",
    },
    tt_4: {
      id: "tt_4", role: "TheTu", slot: 4, name: "Bất Diệt Kim Chung", element: "Tho", mp: 20, cd: 6.0, duration: 0.35,
      timeline: [{ at: 0.05, atTarget: false, type: "circle", radius: 115, mult: 0.90, selfBuff: "shield" }],
      runes: { hoa: { dmgPct: 0.25 }, loi: { extraStatus: "slow", stacks: 1 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.14, desc: "Ngưng tụ Kim Chung Hộ Thuẫn hấp thụ sát thương cực lớn.",
    },
    tt_5: {
      id: "tt_5", role: "TheTu", slot: 5, name: "Lôi Đình Hổ Khiếu", element: "Loi", mp: 24, cd: 4.9, duration: 0.50,
      timeline: [{ at: 0.08, atTarget: false, type: "circle", radius: 155, mult: 2.15, status: "paralyze", stacks: 3, selfBuff: "dragonMight" }],
      runes: { hoa: { dmgPct: 0.32 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.16, desc: "Hổ gầm lôi đình chấn choáng toàn bộ kẻ địch xung quanh.",
    },
    tt_6: {
      id: "tt_6", role: "TheTu", slot: 6, name: "Pháp Thiên Tượng Địa", element: "Tho", mp: 32, cd: 8.5, duration: 0.80,
      timeline: [
        { at: 0.15, atTarget: true, type: "circle", radius: 185, mult: 1.65, status: "armorBreak", stacks: 3 },
        { at: 0.45, atTarget: true, type: "circle", radius: 200, mult: 1.85, status: "paralyze", stacks: 3, selfBuff: "invincible" },
      ],
      runes: { hoa: { dmgPct: 0.35 }, loi: { extraStatus: "weakness", stacks: 3 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.18, desc: "Hóa thân cổ thần kim thân nghiền nát yêu ma!",
    },

    // ==================== LINH TU (SPIRIT / ARRAY CULTIVATOR) ====================
    lt_1: {
      id: "lt_1", role: "LinhTu", slot: 1, name: "Thanh Liên Vũ", element: "Moc", mp: 14, cd: 2.5, duration: 0.50,
      timeline: [{ at: 0.08, atTarget: true, type: "circle", radius: 125, mult: 1.45, status: "poison", stacks: 2, selfBuff: "regen" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Mưa cánh sen thanh linh gây độc cho địch và hồi huyết cho bản thân.",
    },
    lt_2: {
      id: "lt_2", role: "LinhTu", slot: 2, name: "Linh Quang Tiễn", element: "Moc", mp: 16, cd: 3.0, duration: 0.40,
      timeline: [{ at: 0.05, atTarget: false, type: "beam", length: 300, halfWidth: 32, mult: 1.65, status: "weakness", stacks: 1 }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "silence", stacks: 1 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.15, desc: "Phóng chùm linh quang truy kích làm suy yếu mục tiêu.",
    },
    lt_3: {
      id: "lt_3", role: "LinhTu", slot: 3, name: "Bích Thủy Ba", element: "Thuy", mp: 15, cd: 2.4, duration: 0.42,
      timeline: [{ at: 0.06, atTarget: false, type: "cone", radius: 140, spread: 1.8, mult: 1.55, status: "slow", stacks: 1, selfBuff: "regen" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Sóng ngọc bích quét ngang làm chậm địch và hồi phục sinh lực.",
    },
    lt_4: {
      id: "lt_4", role: "LinhTu", slot: 4, name: "Bát Quái Linh Đăng", element: "Moc", mp: 22, cd: 6.2, duration: 0.35,
      timeline: [{ at: 0.05, atTarget: false, type: "ring", innerR: 20, outerR: 130, mult: 0.95, selfBuff: "haste" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "poison", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "6 linh đăng xoay quanh hộ thân, tăng tốc Thần Hành.",
    },
    lt_5: {
      id: "lt_5", role: "LinhTu", slot: 5, name: "Cửu U Trói Buộc", element: "Thuy", mp: 24, cd: 4.8, duration: 0.55,
      timeline: [{ at: 0.10, atTarget: true, type: "circle", radius: 145, mult: 2.10, status: "freeze", stacks: 1 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "paralyze", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.16, desc: "Lôi trận thanh ngọc đóng băng trói chân kẻ địch.",
    },
    lt_6: {
      id: "lt_6", role: "LinhTu", slot: 6, name: "Vạn Pháp Quy Nguyên", element: "HonNguyen", mp: 34, cd: 8.8, duration: 0.85,
      timeline: [
        { at: 0.12, atTarget: true, type: "circle", radius: 180, mult: 1.55, status: "poison", stacks: 3 },
        { at: 0.45, atTarget: true, type: "circle", radius: 195, mult: 1.95, status: "curse", stacks: 2, selfBuff: "regen" },
      ],
      runes: { hoa: { dmgPct: 0.35 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.18, desc: "Mở đại trận thanh liên hủy diệt toàn khu vực và hồi sinh đồng đội!",
    },
  };

  // ==================== COMBO RESONANCE DETECTOR ====================
  // Casting specific 3-skill combos triggers an extra Elemental Resonance Explosion!
  const COMBO_RESONANCES = [
    { id: "res_sword_storm", name: "Thanh Vân Kiếm Trận Cộng Hưởng", seq: [1, 3, 5], bonusMult: 0.35, color: "#5ee8ff" },
    { id: "res_thunder_ult", name: "Cửu Tiêu Lôi Đình Cộng Hưởng",   seq: [4, 5, 6], bonusMult: 0.48, color: "#ffd45e" },
    { id: "res_pierce_rush", name: "Xuyên Vân Phá Giáp Liên Kích",    seq: [2, 1, 3], bonusMult: 0.30, color: "#cfa2ff" },
  ];

  class ComboResonanceEngine {
    constructor(windowMs = 6000) {
      this.windowMs = windowMs;
      this.recentSlots = []; // [{ slot, ts }]
    }

    recordCast(slotNum, nowMs = Date.now()) {
      this.recentSlots.push({ slot: slotNum, ts: nowMs });
      this.recentSlots = this.recentSlots.filter((e) => nowMs - e.ts <= this.windowMs).slice(-6);
      for (const r of COMBO_RESONANCES) {
        if (this.recentSlots.length < r.seq.length) continue;
        const tail = this.recentSlots.slice(-r.seq.length).map((e) => e.slot);
        if (tail.every((v, idx) => v === r.seq[idx])) {
          this.recentSlots.length = 0; // consume combo!
          return r;
        }
      }
      return null;
    }
  }

  function getSkillsForRole(roleId) {
    return Object.values(SKILL_DATABASE).filter((s) => s.role === roleId).sort((a, b) => a.slot - b.slot);
  }

  function computeEffectiveSkill(skillId, level = 1, runeId = "hoa") {
    const base = SKILL_DATABASE[skillId];
    if (!base) return null;
    const rMod = (base.runes && base.runes[runeId]) || {};
    const lvMul = 1 + Math.max(0, level - 1) * (base.levelScale || 0.14);
    const dmgMul = lvMul * (1 + (rMod.dmgPct || 0));
    const cd = Number(Math.max(0.6, base.cd * (1 - (rMod.cdrPct || 0))).toFixed(2));
    return {
      ...base,
      effectiveCd: cd,
      dmgMultiplier: Number(dmgMul.toFixed(3)),
      extraStatus: rMod.extraStatus || null,
      extraStacks: rMod.stacks || 0,
    };
  }

  return { SKILL_DATABASE, COMBO_RESONANCES, ComboResonanceEngine, getSkillsForRole, computeEffectiveSkill };
})();
