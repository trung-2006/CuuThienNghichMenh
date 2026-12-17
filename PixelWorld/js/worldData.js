// ============================================================================
// CỬU GIỚI KÝ — OPEN-WORLD PIXEL RPG DATA (BIOMES, STORY, ROLES, GUILDS, LOOT)
// ============================================================================

window.PX_DATA = (() => {
  const ROLES = [
    { id: "KiemTu", name: "Kiếm Tu", short: "Kiếm Khí", desc: "Cận chiến tốc độ cao • Vạn Kiếm Quy Tông", color: "#57e0f5", robe: "#dce8f5", trim: "#46a8e8", weapon: "Tiên Kiếm", skill1: "Vạn Kiếm", hp: 460, mp: 160, atk: 54, def: 22, spd: 195 },
    { id: "DaoTu",  name: "Đao Tu",  short: "Huyết Đao", desc: "Sát thương bạo kích • Huyết Đao Trảm", color: "#ff5c66", robe: "#36222c", trim: "#d93442", weapon: "Huyết Đao", skill1: "Huyết Trảm", hp: 540, mp: 145, atk: 62, def: 28, spd: 184 },
    { id: "PhapTu", name: "Pháp Tu", short: "Lôi Hỏa",  desc: "Pháp thuật tầm xa • Thiên Hỏa Cầu", color: "#ffbe42", robe: "#332259", trim: "#f0be4d", weapon: "Pháp Trượng", skill1: "Thiên Hỏa", hp: 410, mp: 210, atk: 68, def: 18, spd: 188 },
    { id: "TheTu",  name: "Thể Tu",  short: "Bất Diệt", desc: "Phòng thủ kiên cố • Băng Sơn Kích", color: "#f0a448", robe: "#5c4128", trim: "#e6b850", weapon: "Trọng Quyền", skill1: "Băng Sơn", hp: 700, mp: 140, atk: 48, def: 42, spd: 178 },
    { id: "LinhTu", name: "Linh Tu", short: "Trận Pháp", desc: "Khống chế & Hồi phục • Thanh Ngọc Đăng", color: "#52e89d", robe: "#1e5245", trim: "#62f0b0", weapon: "Linh Đăng", skill1: "Linh Trói", hp: 490, mp: 195, atk: 52, def: 26, spd: 192 },
  ];

  const ORIGINS = [
    { id: "TanTu", name: "Tán Tu", bonus: "+8% Bạo Kích • +8% Tốc Chạy", crit: 0.08, gold: 0, hp: 0, atk: 0 },
    { id: "TheGia", name: "Thế Gia", bonus: "Khởi đầu +350 Bạc • +10 Công", crit: 0.03, gold: 350, hp: 0, atk: 10 },
    { id: "CoNhi", name: "Cô Nhi", bonus: "+120 Max HP • +8 Phòng Thủ", crit: 0.04, gold: 0, hp: 120, atk: 0 },
    { id: "CoToc", name: "Cổ Tộc", bonus: "+60 Linh Khí đầu • +40 MP", crit: 0.05, gold: 100, hp: 40, atk: 6 },
  ];

  const SKIN_TINTS = [
    { name: "Nguyên Bản", robeOverride: null },
    { name: "Lam Nguyệt", robeOverride: "#2d4c85" },
    { name: "Huyết Y", robeOverride: "#781d2b" },
    { name: "Kim Hoàng", robeOverride: "#8a661e" },
  ];

  const REALMS = [
    "Luyện Thể Sơ Kỳ", "Luyện Thể Trung Kỳ", "Luyện Thể Hậu Kỳ", "Luyện Thể Đỉnh Phong",
    "Luyện Khí Sơ Kỳ", "Luyện Khí Trung Kỳ", "Luyện Khí Hậu Kỳ", "Luyện Khí Đỉnh Phong",
    "Trúc Cơ Sơ Kỳ", "Trúc Cơ Trung Kỳ", "Trúc Cơ Hậu Kỳ", "Trúc Cơ Đỉnh Phong",
    "Kim Đan Sơ Kỳ", "Kim Đan Đỉnh Phong", "Nguyên Anh", "Hóa Thần", "Đại Thừa", "Chân Tiên",
  ];

  // 6 Seamless Open-World Biomes spanning Lv 100-350 & Đỉnh 1-400!
  const BIOMES = [
    { id: 0, key: "town",   name: "Thanh Thảo Thôn",     lvTag: "An Toàn • Lv.100", minLv: 100, color: "#4e8a4c", mapCol: "#67b85c", mob: "slime",   mobName: "Linh Khí Slime",  bossName: "Hộ Thôn Mộc Tinh",      hp: 150, atk: 12, exp: 50,  gold: 40,  minR: 0, maxR: 2 },
    { id: 1, key: "meadow", name: "Đồng Cỏ Thanh Vân",   lvTag: "Cấp 100 - 160",    minLv: 110, color: "#3d7a47", mapCol: "#4da656", mob: "wolf",    mobName: "Thanh Vân Ma Lang", bossName: "Lang Vương Thanh Thảo", hp: 240, atk: 20, exp: 80,  gold: 65,  minR: 0, maxR: 3 },
    { id: 2, key: "bamboo", name: "Huyền Trúc Lâm",      lvTag: "Cấp 160 - 220",    minLv: 160, color: "#215946", mapCol: "#277d5c", mob: "fox",     mobName: "Yêu Hồ Trúc Lâm",  bossName: "Trúc Lâm Yêu Vương",    hp: 460, atk: 34, exp: 140, gold: 115, minR: 1, maxR: 4 },
    { id: 3, key: "snow",   name: "Hàn Băng Tuyết Cốc",  lvTag: "Cấp 220 - 290",    minLv: 220, color: "#9ac6db", mapCol: "#a8dcf0", mob: "ice",     mobName: "Hàn Băng Kiếm Ma", bossName: "Băng Cung Trưởng Lão",  hp: 820, atk: 54, exp: 230, gold: 185, minR: 2, maxR: 4 },
    { id: 4, key: "lava",   name: "Hỏa Ngục Dung Nham",  lvTag: "Cấp 290 - 350",    minLv: 290, color: "#4a2321", mapCol: "#d9532b", mob: "fire",    mobName: "Địa Tâm Viêm Quỷ", bossName: "Địa Tâm Viêm Đế",       hp: 1450, atk: 84, exp: 380, gold: 300, minR: 3, maxR: 5 },
    { id: 5, key: "void",   name: "Cửu Thiên Hư Không",  lvTag: "Đỉnh 1 - 400",     minLv: 351, color: "#2d1c47", mapCol: "#8d4de0", mob: "void",    mobName: "Thiên Binh Cổ Thần", bossName: "Cổ Long Hỗn Nguyên",  hp: 2600, atk: 128, exp: 680, gold: 520, minR: 4, maxR: 5 },
  ];

  const GUILDS = [
    { id: "ThanhVan", name: "Thanh Vân Tông", tag: "Thanh Vân", color: "#57e0f5", desc: "+15% Công Kích • Quang Hoàn Thanh Vân", atkPct: 0.15, hpPct: 0.05 },
    { id: "HuyetSat", name: "Huyết Sát Minh", tag: "Huyết Sát", color: "#ff5560", desc: "+12% Bạo Kích • +10% Công Kích Huyết Sát", atkPct: 0.10, hpPct: 0.08, crit: 0.12 },
    { id: "HuyenThien", name: "Huyền Thiên Điện", tag: "Huyền Thiên", color: "#ffd45e", desc: "+22% Huyết Khí • +15% Phòng Thủ Kim Quang", atkPct: 0.06, hpPct: 0.22 },
    { id: "CuuU", name: "Cửu U Ma Giáo", tag: "Cửu U", color: "#c975ff", desc: "+18% Công Kỹ Năng • +25% Bạc rơi", atkPct: 0.16, hpPct: 0.06, goldPct: 0.25 },
  ];

  const RARITIES = [
    { id: 0, name: "Phàm", color: "#b6c2d4", mult: 1.0 },
    { id: 1, name: "Linh", color: "#46df8a", mult: 1.35 },
    { id: 2, name: "Huyền", color: "#49b2ff", mult: 1.85 },
    { id: 3, name: "Địa", color: "#c26eff", mult: 2.5 },
    { id: 4, name: "Hoàng Kim", color: "#ffbe3b", mult: 3.4 },
    { id: 5, name: "Thần Thoại", color: "#ff4d5a", mult: 4.8 },
  ];

  const EQUIP_SLOTS = [
    { key: "weapon", label: "Vũ Khí", icon: "sword" },
    { key: "armor", label: "Chiến Bào", icon: "armor" },
    { key: "helm", label: "Mũ / Trâm", icon: "helm" },
    { key: "pendant", label: "Ngọc Bội", icon: "pendant" },
    { key: "relic", label: "Pháp Bảo", icon: "relic" },
    { key: "ring", label: "Linh Giới", icon: "ring" },
  ];

  const CONSUMABLES = {
    hoihuyet: { id: "hoihuyet", kind: "consumable", name: "Hồi Huyết Đan", desc: "Hồi ngay 60% Huyết Khí [Phím E]", rarity: 1, icon: "hpPot", cost: 40 },
    hoilinh:  { id: "hoilinh",  kind: "consumable", name: "Hồi Linh Đan",  desc: "Hồi đầy 100% Chân Nguyên (MP)", rarity: 2, icon: "mpPot", cost: 40 },
    tukhi:    { id: "tukhi",    kind: "consumable", name: "Tụ Khí Đan",    desc: "+130 Linh Khí & EXP Tu Vi", rarity: 3, icon: "lotus", cost: 75 },
    kiemy:    { id: "kiemy",    kind: "consumable", name: "Kiếm Ý Phù",    desc: "Tăng vĩnh viễn +15 Công Kích", rarity: 4, icon: "skill1", cost: 190 },
    hothe:    { id: "hothe",    kind: "consumable", name: "Hộ Thể Phù",    desc: "Tăng vĩnh viễn +110 Max HP", rarity: 4, icon: "armor", cost: 170 },
  };

  function formatLevel(lv) {
    return lv <= 350 ? `Lv.${lv}` : `Đỉnh ${Math.min(400, lv - 350)}`;
  }

  function makeEquip(slot, rarity, level, roleId, isFemale, guild) {
    const rar = RARITIES[Math.max(0, Math.min(5, rarity))];
    const role = ROLES.find((r) => r.id === roleId) || ROLES[0];
    const scale = (1 + Math.max(0, level - 100) * 0.022) * rar.mult;
    const pref = guild ? guild.tag : (rarity >= 4 ? "Cửu Thiên" : "Thanh Vân");

    let name = `${pref} Bảo Vật`, atk = 0, hp = 0, def = 0;
    if (slot === "weapon") { name = `${pref} ${role.weapon}`; atk = Math.round(18 * scale); hp = Math.round(35 * scale); }
    else if (slot === "armor") { name = `${pref} ${isFemale ? "Nghê Thường" : "Huyền Giáp"}`; hp = Math.round(130 * scale); def = Math.round(9 * scale); }
    else if (slot === "helm") { name = `${pref} ${isFemale ? "Phượng Trâm" : "Đạo Quan"}`; hp = Math.round(80 * scale); def = Math.round(6 * scale); atk = Math.round(5 * scale); }
    else if (slot === "pendant") { name = `${pref} Ngọc Bội`; hp = Math.round(95 * scale); atk = Math.round(8 * scale); }
    else if (slot === "relic") { name = `${pref} Pháp Bảo`; atk = Math.round(14 * scale); def = Math.round(7 * scale); }
    else { name = `${pref} Linh Giới`; atk = Math.round(12 * scale); hp = Math.round(65 * scale); }

    const sMeta = EQUIP_SLOTS.find((s) => s.key === slot) || EQUIP_SLOTS[0];
    return {
      uid: `eq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind: "equip", slot, name, rarity: rar.id, level, plus: 0,
      atk, hp, def, icon: sMeta.icon,
      guildTag: guild ? guild.tag : "",
      genderTag: isFemale ? "Nữ" : "Nam",
    };
  }

  // Original Open-World Story Chapters (auto-guided + dynamic endless quests!)
  const STORY_CHAPTERS = [
    { id: 0, title: "[Chương 1] La Bàn Thiên Cơ", desc: "Gặp Trưởng Lão Mặc Vân tại Thanh Thảo Thôn [F] để đánh thức La Bàn.", target: "npc_elder" },
    { id: 1, title: "[Chương 1] Thanh Tẩy Đồng Cỏ", desc: "Hạ 5 quái ngoài Đồng Cỏ Thanh Vân & mở 1 Rương Báu cổ.", target: "biome_1", reqKills: 5 },
    { id: 2, title: "[Chương 2] Huyền Trúc Sương Mù", desc: "Tiến vào Huyền Trúc Lâm (Đông/Bắc) đánh bại Boss Trúc Lâm Yêu Vương!", target: "boss_2" },
    { id: 3, title: "[Chương 3] Băng Hỏa Song Tuyệt", desc: "Chinh phục Hàn Băng Tuyết Cốc hoặc Hỏa Ngục Dung Nham & Độ Kiếp 1 lần [B].", target: "biome_3" },
    { id: 4, title: "[Chương 4] Tranh Bá Bang Hội", desc: "Mở Bang Hội [G], gia nhập 1 Tông Môn & thắng 1 trận PK Bang Chiến!", target: "pk" },
    { id: 5, title: "[Chương 5] Vô Tận Thiên Cơ", desc: "Thế giới mở tự cập nhật liên tục! Chinh phục Cửu Thiên Hư Không (Đỉnh 1-400) & tạo Map Thế Giới mới [M]!", target: "boss_5" },
  ];

  return { ROLES, ORIGINS, SKIN_TINTS, REALMS, BIOMES, GUILDS, RARITIES, EQUIP_SLOTS, CONSUMABLES, STORY_CHAPTERS, formatLevel, makeEquip };
})();
