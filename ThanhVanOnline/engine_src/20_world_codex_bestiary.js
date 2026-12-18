// ============================================================================
// MODULE 20: WORLD BESTIARY (36 XIANXIA MONSTERS/BOSSES) & ARTIFACT CODEX
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Codex = (() => {
  // Complete 36-Entry Xianxia Bestiary across all 6 Regions (Lv.100 -> Đỉnh 400)
  const BESTIARY_ENTRIES = [
    { id: "mob_01", name: "Linh Khí Slime",         biome: 0, tier: "normal", lv: 100, elem: "Moc",  hp: 220,   atk: 14,  codexStat: "maxHp", val: 25 },
    { id: "mob_02", name: "Thanh Vân Ma Lang",      biome: 1, tier: "normal", lv: 112, elem: "Kim",  hp: 360,   atk: 24,  codexStat: "atk",   val: 4 },
    { id: "mob_03", name: "Hắc Phong Yêu Điểu",      biome: 1, tier: "normal", lv: 124, elem: "Moc",  hp: 420,   atk: 28,  codexStat: "spd",   val: 3 },
    { id: "mob_04", name: "Sơn Tặc Tán Tu",         biome: 1, tier: "normal", lv: 136, elem: "Tho",  hp: 510,   atk: 32,  codexStat: "def",   val: 3 },
    { id: "mob_05", name: "Thiết Bì Dã Trư",        biome: 1, tier: "elite",  lv: 148, elem: "Tho",  hp: 860,   atk: 42,  codexStat: "maxHp", val: 50 },
    { id: "mob_06", name: "Lang Vương Ngoại Thành", biome: 1, tier: "boss",   lv: 160, elem: "Kim",  hp: 2600,  atk: 64,  codexStat: "atk",   val: 12 },

    { id: "mob_07", name: "Yêu Hồ Trúc Lâm",        biome: 2, tier: "normal", lv: 165, elem: "Hoa",  hp: 680,   atk: 44,  codexStat: "critRate", val: 0.006 },
    { id: "mob_08", name: "Trúc Yêu Thanh Giáp",    biome: 2, tier: "normal", lv: 176, elem: "Moc",  hp: 790,   atk: 48,  codexStat: "def",   val: 5 },
    { id: "mob_09", name: "U Ảnh Kiếm Khách",       biome: 2, tier: "normal", lv: 188, elem: "Kim",  hp: 890,   atk: 55,  codexStat: "atk",   val: 6 },
    { id: "mob_10", name: "Độc Mãng Thanh Xà",      biome: 2, tier: "normal", lv: 198, elem: "Moc",  hp: 960,   atk: 58,  codexStat: "maxHp", val: 65 },
    { id: "mob_11", name: "Cửu Vĩ Huyễn Hồ",        biome: 2, tier: "elite",  lv: 210, elem: "Hoa",  hp: 1650,  atk: 72,  codexStat: "critDmg", val: 0.04 },
    { id: "mob_12", name: "Trúc Lâm Yêu Vương",     biome: 2, tier: "boss",   lv: 220, elem: "Moc",  hp: 5200,  atk: 98,  codexStat: "atk",   val: 18 },

    { id: "mob_13", name: "Hàn Băng Kiếm Ma",       biome: 3, tier: "normal", lv: 228, elem: "Thuy", hp: 1240,  atk: 74,  codexStat: "def",   val: 7 },
    { id: "mob_14", name: "Tuyết Sơn Bạch Viên",    biome: 3, tier: "normal", lv: 240, elem: "Tho",  hp: 1480,  atk: 82,  codexStat: "maxHp", val: 95 },
    { id: "mob_15", name: "Băng Tinh Khôi Lỗi",     biome: 3, tier: "normal", lv: 254, elem: "Thuy", hp: 1650,  atk: 88,  codexStat: "resThuy", val: 0.02 },
    { id: "mob_16", name: "Sương Tuyết Nữ Yêu",     biome: 3, tier: "normal", lv: 268, elem: "Thuy", hp: 1820,  atk: 94,  codexStat: "maxMp", val: 30 },
    { id: "mob_17", name: "Hàn Long Vệ Sĩ",         biome: 3, tier: "elite",  lv: 280, elem: "Thuy", hp: 3100,  atk: 112, codexStat: "def",   val: 12 },
    { id: "mob_18", name: "Băng Cung Trưởng Lão",   biome: 3, tier: "boss",   lv: 290, elem: "Thuy", hp: 9800,  atk: 145, codexStat: "maxHp", val: 180 },

    { id: "mob_19", name: "Xích Diễm Ma Tướng",     biome: 4, tier: "normal", lv: 298, elem: "Hoa",  hp: 2400,  atk: 118, codexStat: "atk",   val: 10 },
    { id: "mob_20", name: "Dung Nham Hỏa Cự Nhân",  biome: 4, tier: "normal", lv: 310, elem: "Hoa",  hp: 2900,  atk: 126, codexStat: "maxHp", val: 130 },
    { id: "mob_21", name: "Huyết Ấn Ma Tu",         biome: 4, tier: "normal", lv: 322, elem: "Hoa",  hp: 3150,  atk: 138, codexStat: "lifesteal", val: 0.005 },
    { id: "mob_22", name: "Luyện Ngục Hỏa Phượng",  biome: 4, tier: "normal", lv: 334, elem: "Hoa",  hp: 3420,  atk: 148, codexStat: "critRate", val: 0.01 },
    { id: "mob_23", name: "Hắc Viêm Chiến Tướng",   biome: 4, tier: "elite",  lv: 345, elem: "Hoa",  hp: 5800,  atk: 172, codexStat: "atk",   val: 18 },
    { id: "mob_24", name: "Viêm Đế Cổ Mộ",          biome: 4, tier: "boss",   lv: 350, elem: "Hoa",  hp: 18500, atk: 215, codexStat: "atk",   val: 28 },

    { id: "mob_25", name: "Thiên Binh Cổ Thần",     biome: 5, tier: "normal", lv: 365, elem: "Kim",  hp: 4600,  atk: 185, codexStat: "def",   val: 14 },
    { id: "mob_26", name: "Tinh Hà Lôi Vệ",         biome: 5, tier: "normal", lv: 390, elem: "Loi",  hp: 5400,  atk: 205, codexStat: "atk",   val: 16 },
    { id: "mob_27", name: "Hư Không Kiếm Linh",     biome: 5, tier: "normal", lv: 420, elem: "Kim",  hp: 6300,  atk: 228, codexStat: "armorPen", val: 0.015 },
    { id: "mob_28", name: "Cửu Thiên Thần Tướng",   biome: 5, tier: "elite",  lv: 460, elem: "Loi",  hp: 11200, atk: 265, codexStat: "maxHp", val: 240 },
    { id: "mob_29", name: "Hỗn Độn Hộ Pháp",        biome: 5, tier: "elite",  lv: 510, elem: "HonNguyen", hp: 14800, atk: 295, codexStat: "atk", val: 24 },
    { id: "mob_30", name: "Cổ Long Hỗn Nguyên",     biome: 5, tier: "worldboss", lv: 650, elem: "HonNguyen", hp: 45000, atk: 340, codexStat: "atk", val: 45 },

    { id: "mob_31", name: "Hắc Lang Yêu Tướng",     biome: 1, tier: "tower",  lv: 110, elem: "Kim",  hp: 1400,  atk: 32,  codexStat: "atk",   val: 6 },
    { id: "mob_32", name: "Bạch Cốt Đạo Nhân",      biome: 2, tier: "tower",  lv: 135, elem: "Thuy", hp: 2200,  atk: 45,  codexStat: "def",   val: 6 },
    { id: "mob_33", name: "Huyết Sát Ma Tôn",       biome: 4, tier: "tower",  lv: 230, elem: "Hoa",  hp: 6800,  atk: 92,  codexStat: "atk",   val: 15 },
    { id: "mob_34", name: "Thiên Lôi Chiến Thần",   biome: 5, tier: "tower",  lv: 310, elem: "Loi",  hp: 12800, atk: 140, codexStat: "critRate", val: 0.015 },
    { id: "mob_35", name: "Thái Cổ Kiếm Tiên",      biome: 5, tier: "tower",  lv: 420, elem: "Kim",  hp: 23000, atk: 198, codexStat: "critDmg", val: 0.08 },
    { id: "mob_36", name: "Cửu Thiên Ma Đế",        biome: 5, tier: "tower",  lv: 520, elem: "HonNguyen", hp: 32000, atk: 240, codexStat: "maxHp", val: 400 },
  ];

  // 10 Legendary Ancient Xianxia Artifacts (Thập Đại Tiên Khí)
  const ANCIENT_ARTIFACTS = [
    { id: "art_thanhvan", name: "Thanh Vân Tổ Sư Kiếm",   elem: "Kim",  bonus: { atk: 65, critRate: 0.08 }, lore: "Bản mệnh kiếm của Tổ Sư Thanh Vân, một kiếm chém rách hư không." },
    { id: "art_bangcam",  name: "Hàn Băng Phách Cổ Cầm",  elem: "Thuy", bonus: { maxHp: 450, def: 35 },    lore: "Tín vật Thánh Nữ Hàn Băng Cổ Cung, tiếng đàn đóng băng vạn dặm." },
    { id: "art_tinhban",  name: "Thiên Cơ Tinh Bàn",      elem: "Loi",  bonus: { maxMp: 180, critDmg: 0.22 }, lore: "Pháp bảo thượng cổ đo lường vận mệnh Tứ Đại Lục." },
    { id: "art_tramlong", name: "Long Thương Trảm Long Ấn",elem: "Hoa", bonus: { atk: 75, armorPen: 0.12 }, lore: "Chiến ấn thấm máu Cổ Long của Võ Đài Sứ Long Thương." },
    { id: "art_honnguyen",name: "Hỗn Nguyên Đông Hoàng Chung", elem: "Tho", bonus: { maxHp: 650, dmgReduction: 0.10 }, lore: "Một hồi chuông chấn áp tà ma, hộ thân bất hoại." },
    { id: "art_lietdiem", name: "Xích Diễm Phần Thiên Đỉnh", elem: "Hoa", bonus: { atk: 80, lifesteal: 0.03 }, lore: "Lò luyện đan tối thượng ẩn chứa Thái Dương Chân Hỏa." },
    { id: "art_thanhlien",name: "Tạo Hóa Thanh Liên Đài", elem: "Moc",  bonus: { maxHp: 520, spd: 32 },    lore: "Đài sen thanh ngọc sinh sinh bất tức, hồi phục vô tận." },
    { id: "art_cuutieu",  name: "Cửu Tiêu Lôi Đình Phiên",elem: "Loi",  bonus: { atk: 70, critRate: 0.10 }, lore: "Lá cờ triệu hồi Cửu Tiêu Thần Lôi giáng xuống chiến trường." },
    { id: "art_vankiem",  name: "Vạn Kiếm Quy Tông Hạp",  elem: "Kim",  bonus: { atk: 90, critDmg: 0.18 }, lore: "Kiếm hạp phong ấn một vạn linh kiếm thượng cổ." },
    { id: "art_nghichmenh",name: "Cửu Thiên Nghịch Mệnh Châu", elem: "HonNguyen", bonus: { atk: 120, maxHp: 800, critRate: 0.12 }, lore: "Chí bảo cuối cùng dung hợp Ngũ Hành Linh Căn, nghịch thiên cải mệnh." },
  ];

  class BestiaryCodex {
    constructor() {
      this.killCounts = new Map(); // mobId -> number
      this.unlockedArtifacts = new Set();
    }

    recordKill(mobIdOrName) {
      const entry = BESTIARY_ENTRIES.find((m) => m.id === mobIdOrName || m.name === mobIdOrName);
      if (!entry) return null;
      const next = (this.killCounts.get(entry.id) || 0) + 1;
      this.killCounts.set(entry.id, next);
      const milestone = next === 1 || next === 10 || next === 50;
      return { entry, kills: next, milestone };
    }

    unlockArtifact(artifactId) {
      const art = ANCIENT_ARTIFACTS.find((a) => a.id === artifactId);
      if (!art) return false;
      this.unlockedArtifacts.add(art.id);
      return true;
    }

    applyCodexBonuses(statSheet) {
      statSheet.removeBySource("codex");
      for (const entry of BESTIARY_ENTRIES) {
        const k = this.killCounts.get(entry.id) || 0;
        if (k <= 0) continue;
        const mult = k >= 50 ? 3 : (k >= 10 ? 2 : 1);
        statSheet.addModifier({ stat: entry.codexStat, type: "flat", value: entry.val * mult, source: "codex" });
      }
      for (const artId of this.unlockedArtifacts) {
        const art = ANCIENT_ARTIFACTS.find((a) => a.id === artId);
        if (!art) continue;
        for (const [stat, val] of Object.entries(art.bonus)) {
          statSheet.addModifier({ stat, type: "flat", value: val, source: "codex" });
        }
      }
    }

    getCompletionStats() {
      const discovered = Array.from(this.killCounts.values()).filter((v) => v > 0).length;
      return {
        monstersDiscovered: discovered,
        monstersTotal: BESTIARY_ENTRIES.length,
        artifactsUnlocked: this.unlockedArtifacts.size,
        artifactsTotal: ANCIENT_ARTIFACTS.length,
      };
    }
  }

  return { BESTIARY_ENTRIES, ANCIENT_ARTIFACTS, BestiaryCodex };
})();
