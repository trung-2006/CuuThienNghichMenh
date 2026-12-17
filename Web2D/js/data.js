// ============================================================================
// CỬU THIÊN NGHỊCH MỆNH 2D — COMPLETE LORE, 10 ZONES, GUILDS, LOOT & ROLES
// ============================================================================

window.CT_DATA = (() => {
  const ROLES = [
    {
      id: "KiemTu",
      name: "Kiếm Tu",
      short: "Kiếm Khí",
      tag: "CẬN CHIẾN DPS / VẠN KIẾM QUY TÔNG",
      stars: "4/5 (Cân bằng)",
      color: "#4cd8f0",
      skill1Name: "Vạn Kiếm",
      weapon: "Thanh Vân Tiên Kiếm",
      relic: "Tam Phi Kiếm Ấn",
      hp: 460, mp: 160, atk: 54, def: 22, spd: 255,
      radar: [0.88, 0.62, 0.92, 0.74, 0.94, 0.64],
    },
    {
      id: "DaoTu",
      name: "Đao Tu",
      short: "Huyết Đao",
      tag: "SÁT THƯƠNG BẠO / TRẢM SÁT DIỆN RỘNG",
      stars: "3/5 (Dễ làm quen)",
      color: "#ff5c5c",
      skill1Name: "Huyết Trảm",
      weapon: "Huyết Sát Cuồng Đao",
      relic: "Sát Thần Đao Lệnh",
      hp: 540, mp: 145, atk: 62, def: 28, spd: 238,
      radar: [0.96, 0.76, 0.72, 0.56, 0.88, 0.68],
    },
    {
      id: "PhapTu",
      name: "Pháp Tu",
      short: "Lôi Hỏa",
      tag: "PHÁP THUẬT TẦM XA / HỦY DIỆT AOE",
      stars: "4/5 (Bùng nổ)",
      color: "#ffbe42",
      skill1Name: "Thiên Hỏa",
      weapon: "Cửu Tiêu Pháp Trượng",
      relic: "Hỏa Linh Châu",
      hp: 410, mp: 210, atk: 68, def: 18, spd: 242,
      radar: [0.95, 0.48, 0.74, 0.96, 0.90, 0.80],
    },
    {
      id: "TheTu",
      name: "Thể Tu",
      short: "Bất Diệt",
      tag: "ĐỠ ĐÒN KHỐNG CHẾ / BĂNG SƠN KÍCH",
      stars: "2/5 (Trâu bò)",
      color: "#e6a84c",
      skill1Name: "Băng Sơn",
      weapon: "Huyền Thiết Trọng Quyền",
      relic: "Bất Diệt Kim Chung",
      hp: 700, mp: 140, atk: 48, def: 42, spd: 232,
      radar: [0.74, 0.98, 0.66, 0.58, 0.68, 0.92],
    },
    {
      id: "LinhTu",
      name: "Linh Tu",
      short: "Trận Pháp",
      tag: "HỒI PHỤC & TRẬN PHÁP / LINH ĐĂNG",
      stars: "5/5 (Toàn năng)",
      color: "#46df9b",
      skill1Name: "Linh Trói",
      weapon: "Thanh Ngọc Linh Đăng",
      relic: "Bát Quái Tụ Linh Bàn",
      hp: 490, mp: 195, atk: 52, def: 26, spd: 250,
      radar: [0.76, 0.74, 0.84, 0.94, 0.72, 0.96],
    },
  ];

  const ORIGINS = [
    { id: "TanTu", code: "I", name: "Tán Tu", desc: "Tự do không chỗ dựa, tự tìm cơ duyên giữa giang hồ.", bonus: "+8% Bạo Kích • +5% Tốc Chạy", crit: 0.08, goldBonus: 0, qiBonus: 0 },
    { id: "DeTuTheGia", code: "II", name: "Thế Gia", desc: "Xuất thân gia tộc tu tiên giàu tài nguyên từ nhỏ.", bonus: "Khởi đầu +350 Bạc • +10 Công", crit: 0.04, goldBonus: 350, qiBonus: 0 },
    { id: "CoNhi", code: "III", name: "Cô Nhi", desc: "Lớn lên trong khổ nạn, ý chí nghịch thiên kiên định.", bonus: "+120 Huyết Khí • +6 Phòng Thủ", crit: 0.04, goldBonus: 0, qiBonus: 0 },
    { id: "NguoiBiTruySat", code: "IV", name: "Truy Sát", desc: "Mang bí mật huyết ấn bị Tông môn truy đuổi khắp nơi.", bonus: "+14 Công Kích • +6% Bạo Kích", crit: 0.06, goldBonus: 0, qiBonus: 0 },
    { id: "HauDueCoToc", code: "V", name: "Cổ Tộc", desc: "Trong huyết mạch chảy dòng linh lực thượng cổ.", bonus: "Khởi đầu +55 Linh Khí • +40 MP", crit: 0.05, goldBonus: 0, qiBonus: 55 },
    { id: "PhamNhan", code: "VI", name: "Phàm Nhân", desc: "Không linh căn trời ban nhưng càng đánh càng mạnh.", bonus: "+20% EXP & Linh Khí từ quái", crit: 0.05, goldBonus: 100, qiBonus: 20 },
  ];

  const PRESETS = [
    { name: "Thanh Vân Bạch Y", filter: "none" },
    { name: "Nguyệt Ảnh Lam Y", filter: "hue-rotate(15deg) saturate(1.18)" },
    { name: "Huyết Sát Hồng Y", filter: "hue-rotate(-25deg) saturate(1.22)" },
    { name: "Kim Tiêu Hoàng Bào", filter: "sepia(0.28) saturate(1.35) brightness(1.06)" },
  ];

  const REALMS = [
    "Luyện Thể • Sơ Kỳ", "Luyện Thể • Trung Kỳ", "Luyện Thể • Hậu Kỳ", "Luyện Thể • Đỉnh Phong",
    "Luyện Khí • Sơ Kỳ", "Luyện Khí • Trung Kỳ", "Luyện Khí • Hậu Kỳ", "Luyện Khí • Đỉnh Phong",
    "Trúc Cơ • Sơ Kỳ",   "Trúc Cơ • Trung Kỳ",   "Trúc Cơ • Hậu Kỳ",   "Trúc Cơ • Đỉnh Phong",
    "Kim Đan • Sơ Kỳ",   "Kim Đan • Trung Kỳ",   "Kim Đan • Hậu Kỳ",   "Kim Đan • Đỉnh Phong",
    "Nguyên Anh • Sơ Kỳ","Hóa Thần • Đại Thành", "Đại Thừa • Viên Mãn","Chân Tiên • Cửu Thiên",
  ];

  // 10 Monster Zones matching exact progression: Level 100 -> 350, then Đỉnh 1 -> Đỉnh 400!
  const ZONES = [
    {
      id: 0, name: "Thanh Vân Trấn", levelTag: "Cấp 100 - 130", minLevel: 100, isPeak: false,
      tint: "rgba(18, 32, 52, 0.06)", particleColor: "#78e6ff",
      mobName: "Tu Sĩ Huyết Ấn", beastName: "Yêu Thú Trúc Lâm", bossName: "Thủ Lĩnh Huyền Thiên",
      mobHp: 190, mobAtk: 15, bossHp: 780, bossAtk: 34, exp: 55, gold: 48, minRarity: 0, maxRarity: 3,
      storyZone: true, desc: "Quê nhà cốt truyện Huyết Ấn Thanh Vân — Tô Vân Ninh & Lạc Vô Trần."
    },
    {
      id: 1, name: "Rừng Trúc Hắc Ám", levelTag: "Cấp 130 - 160", minLevel: 130, isPeak: false,
      tint: "rgba(14, 58, 38, 0.16)", particleColor: "#6bf7b0",
      mobName: "Ám Ảnh Trúc Yêu", beastName: "Hắc Lang Độc Nha", bossName: "Trúc Lâm Yêu Vương",
      mobHp: 320, mobAtk: 24, bossHp: 1350, bossAtk: 50, exp: 95, gold: 80, minRarity: 1, maxRarity: 3,
      storyZone: false, desc: "Rừng trúc dày đặc chướng khí, rớt nhiều trang bị Lam & Tím."
    },
    {
      id: 2, name: "Suối Linh Băng Cốc", levelTag: "Cấp 160 - 200", minLevel: 160, isPeak: false,
      tint: "rgba(22, 85, 130, 0.22)", particleColor: "#a8ecff",
      mobName: "Hàn Băng Kiếm Sĩ", beastName: "Băng Tinh Yêu Hồ", bossName: "Băng Cung Trưởng Lão",
      mobHp: 490, mobAtk: 34, bossHp: 2100, bossAtk: 68, exp: 145, gold: 120, minRarity: 1, maxRarity: 4,
      storyZone: false, desc: "Thung lũng băng tuyết lạnh giá, tỷ lệ cao rớt trang bị Hoàng Kim."
    },
    {
      id: 3, name: "Huyết Sát Cổ Mộ", levelTag: "Cấp 200 - 240", minLevel: 200, isPeak: false,
      tint: "rgba(115, 22, 32, 0.22)", particleColor: "#ff7272",
      mobName: "Huyết Sát Cuồng Sĩ", beastName: "Cổ Thi Thiết Giáp", bossName: "Huyết Y Ma Tướng",
      mobHp: 740, mobAtk: 46, bossHp: 3200, bossAtk: 92, exp: 220, gold: 175, minRarity: 2, maxRarity: 4,
      storyZone: false, desc: "Mộ cổ đẫm huyết khí, nơi tu luyện sát đạo và săn đồ Tím - Hoàng Kim."
    },
    {
      id: 4, name: "Vân Vụ Tiên Sơn", levelTag: "Cấp 240 - 280", minLevel: 240, isPeak: false,
      tint: "rgba(75, 58, 128, 0.18)", particleColor: "#d9b3ff",
      mobName: "Cổ Kiếm Linh Hồn", beastName: "Vân Hạc Thần Thú", bossName: "Thanh Tiêu Kiếm Tôn",
      mobHp: 1080, mobAtk: 62, bossHp: 4600, bossAtk: 118, exp: 310, gold: 245, minRarity: 2, maxRarity: 4,
      storyZone: false, desc: "Đỉnh núi mây mù linh khí nồng đậm, thử thách đột phá Kim Đan."
    },
    {
      id: 5, name: "Hỏa Ngục Địa Tâm", levelTag: "Cấp 280 - 350", minLevel: 280, isPeak: false,
      tint: "rgba(145, 58, 12, 0.24)", particleColor: "#ffae4d",
      mobName: "Viêm Ma Hộ Vệ", beastName: "Hỏa Kỳ Lân Con", bossName: "Địa Tâm Viêm Đế",
      mobHp: 1550, mobAtk: 80, bossHp: 6400, bossAtk: 150, exp: 440, gold: 340, minRarity: 3, maxRarity: 5,
      storyZone: false, desc: "Nấc thang cuối trước khi lên Đỉnh — bắt đầu rớt trang bị Đỏ Thần Thoại!"
    },
    {
      id: 6, name: "Bí Cảnh Cổ Thần", levelTag: "Đỉnh 1 - 100", minLevel: 351, isPeak: true,
      tint: "rgba(140, 108, 22, 0.20)", particleColor: "#ffe47a",
      mobName: "Cổ Thần Chiến Khôi", beastName: "Kim Giáp Thần Thú", bossName: "Cổ Thần Bí Cảnh",
      mobHp: 2250, mobAtk: 102, bossHp: 9200, bossAtk: 195, exp: 650, gold: 490, minRarity: 3, maxRarity: 5,
      storyZone: false, desc: "Khu Đỉnh sơ cấp — di tích cổ thần chứa pháp bảo cực phẩm."
    },
    {
      id: 7, name: "U Minh Ma Vực", levelTag: "Đỉnh 100 - 200", minLevel: 450, isPeak: true,
      tint: "rgba(74, 16, 98, 0.26)", particleColor: "#df7aff",
      mobName: "Cửu U Ma Sứ", beastName: "U Minh Huyết Sói", bossName: "Tàn Hồn Ma Đế",
      mobHp: 3200, mobAtk: 130, bossHp: 13500, bossAtk: 245, exp: 920, gold: 680, minRarity: 4, maxRarity: 5,
      storyZone: false, desc: "Lãnh địa Ma Đế cổ đại, 100% rớt đồ Hoàng Kim trở lên."
    },
    {
      id: 8, name: "Thiên Đình Phế Tích", levelTag: "Đỉnh 200 - 300", minLevel: 550, isPeak: true,
      tint: "rgba(28, 92, 118, 0.24)", particleColor: "#75f7ff",
      mobName: "Thiên Binh Bất Tử", beastName: "Lôi Đình Thần Sư", bossName: "Vô Thiên Thần Tướng",
      mobHp: 4600, mobAtk: 165, bossHp: 19000, bossAtk: 310, exp: 1320, gold: 960, minRarity: 4, maxRarity: 5,
      storyZone: false, desc: "Tàn tích Thiên Đình nơi giam giữ ký ức Tô Vân Ninh."
    },
    {
      id: 9, name: "Cửu Thiên Hỗn Nguyên Điện", levelTag: "Đỉnh 300 - 400", minLevel: 650, isPeak: true,
      tint: "rgba(130, 32, 84, 0.24)", particleColor: "#ffd966",
      mobName: "Hỗn Nguyên Đạo Linh", beastName: "Cổ Long Hộ Pháp", bossName: "Cổ Long Hỗn Nguyên [WORLD BOSS]",
      mobHp: 6400, mobAtk: 210, bossHp: 28000, bossAtk: 390, exp: 1900, gold: 1450, minRarity: 4, maxRarity: 5,
      storyZone: false, desc: "Đỉnh cao Cửu Giới — Săn trang bị Đỏ Thần Thoại tối thượng!"
    },
  ];

  // 4 Guilds with distinct colors, buffs & exclusive guild gear prefix!
  const GUILDS = [
    {
      id: "ThanhVan", name: "Thanh Vân Tông", tag: "Thanh Vân", color: "#4cd8f0",
      bonusDesc: "+15% Công Kích Kiếm/Pháp • Tiên Y Thanh Vân Quang Hoàn",
      gearPrefix: "Thanh Vân", atkPct: 0.15, hpPct: 0.05,
    },
    {
      id: "HuyetSat", name: "Huyết Sát Minh", tag: "Huyết Sát", color: "#ff5454",
      bonusDesc: "+12% Bạo Kích • +10% Hút Máu • Chiến Giáp Huyết Quang",
      gearPrefix: "Huyết Sát", atkPct: 0.12, hpPct: 0.08,
    },
    {
      id: "HuyenThien", name: "Huyền Thiên Điện", tag: "Huyền Thiên", color: "#f5c44d",
      bonusDesc: "+20% Huyết Khí Tối Đa • +15% Phòng Thủ • Kim Quang Hộ Thể",
      gearPrefix: "Huyền Thiên", atkPct: 0.06, hpPct: 0.20,
    },
    {
      id: "CuuU", name: "Cửu U Ma Giáo", tag: "Cửu U", color: "#c575ff",
      bonusDesc: "+18% Sát Thương Kỹ Năng • +25% Bạc rơi • Ma Khí Tử Quang",
      gearPrefix: "Cửu U", atkPct: 0.16, hpPct: 0.06,
    },
  ];

  const RARITIES = [
    { id: 0, name: "Phàm Phẩm", color: "#b6c2d4", mult: 1.0 },
    { id: 1, name: "Linh Phẩm", color: "#46df8a", mult: 1.35 },
    { id: 2, name: "Huyền Phẩm", color: "#49b2ff", mult: 1.85 },
    { id: 3, name: "Địa Phẩm", color: "#c26eff", mult: 2.5 },
    { id: 4, name: "Hoàng Kim", color: "#ffbe3b", mult: 3.4 },
    { id: 5, name: "Thần Thoại", color: "#ff4d5a", mult: 4.8 },
  ];

  const EQUIP_SLOTS = [
    { key: "weapon", label: "Vũ Khí", icon: "/assets/ui/icon_attack.png" },
    { key: "armor", label: "Tiên Bào", icon: "/assets/ui/icon_tuido.png" },
    { key: "helm", label: "Mũ / Trâm", icon: "/assets/ui/icon_manhlen.png" },
    { key: "pendant", label: "Ngọc Bội", icon: "/assets/ui/icon_nhanthuong.png" },
    { key: "relic", label: "Pháp Bảo", icon: "/assets/ui/icon_dokiep.png" },
    { key: "ring", label: "Kiếm Tâm", icon: "/assets/ui/icon_skill3.png" },
  ];

  function formatLevel(rawLevel) {
    if (rawLevel <= 350) return `Lv.${rawLevel}`;
    return `Đỉnh ${Math.min(400, rawLevel - 350)}`;
  }

  function makeEquipment(slotKey, rarityId, level, roleId, isFemale, guild) {
    const rar = RARITIES[Math.max(0, Math.min(5, rarityId))];
    const scale = (1 + (level - 100) * 0.022) * rar.mult;
    const prefix = guild ? guild.gearPrefix : (rarityId >= 4 ? "Cửu Thiên" : "Thanh Vân");
    const genderArmor = isFemale ? "Tiên Nghê Thường" : "Huyền Giáp Bào";
    const genderHelm = isFemale ? "Phượng Vũ Ngọc Trâm" : "Bạch Ngọc Đạo Quan";
    const roleObj = ROLES.find((r) => r.id === roleId) || ROLES[0];

    let name = `${prefix} Pháp Bảo`;
    let atk = 0, hp = 0, def = 0;
    if (slotKey === "weapon") { name = `${prefix} ${roleObj.weapon.split(" ").slice(-2).join(" ")}`; atk = Math.round(18 * scale); hp = Math.round(35 * scale); }
    else if (slotKey === "armor") { name = `${prefix} ${genderArmor}`; hp = Math.round(130 * scale); def = Math.round(9 * scale); }
    else if (slotKey === "helm") { name = `${prefix} ${genderHelm}`; hp = Math.round(80 * scale); def = Math.round(6 * scale); atk = Math.round(5 * scale); }
    else if (slotKey === "pendant") { name = `${prefix} Ngọc Bội`; hp = Math.round(95 * scale); atk = Math.round(8 * scale); }
    else if (slotKey === "relic") { name = `${prefix} ${roleObj.relic}`; atk = Math.round(14 * scale); def = Math.round(7 * scale); }
    else { name = `${prefix} Kiếm Tâm Giới`; atk = Math.round(12 * scale); hp = Math.round(65 * scale); }

    const slotMeta = EQUIP_SLOTS.find((s) => s.key === slotKey) || EQUIP_SLOTS[0];
    return {
      uid: `eq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind: "equip",
      slot: slotKey,
      name,
      rarity: rar.id,
      level,
      plus: 0,
      atk,
      hp,
      def,
      icon: slotMeta.icon,
      guildTag: guild ? guild.tag : "",
      genderTag: isFemale ? "Nữ" : "Nam",
    };
  }

  const CONSUMABLES = {
    tukhi: { id: "tukhi", kind: "consumable", name: "Tụ Khí Đan", desc: "+120 Linh Khí & EXP Tu Vi", rarity: 3, icon: "/assets/ui/icon_dokiep.png", cost: 80 },
    hoihuyet: { id: "hoihuyet", kind: "consumable", name: "Hồi Huyết Đan", desc: "Hồi ngay 60% Huyết Khí", rarity: 1, icon: "/assets/ui/icon_phucloi.png", cost: 45 },
    hoilinh: { id: "hoilinh", kind: "consumable", name: "Hồi Linh Đan", desc: "Hồi đầy 100% Chân Nguyên", rarity: 2, icon: "/assets/ui/icon_skill1.png", cost: 45 },
    cuonghoa: { id: "cuonghoa", kind: "consumable", name: "Cường Hóa Thạch", desc: "Dùng nâng cấp trang bị +1..+15", rarity: 4, icon: "/assets/ui/icon_nhanthuong.png", cost: 110 },
    kiemy: { id: "kiemy", kind: "consumable", name: "Kiếm Ý Phù", desc: "Tăng vĩnh viễn +15 Công Kích", rarity: 4, icon: "/assets/ui/icon_attack.png", cost: 200 },
    hothe: { id: "hothe", kind: "consumable", name: "Hộ Thể Phù", desc: "Tăng vĩnh viễn +110 Max HP", rarity: 4, icon: "/assets/ui/icon_manhlen.png", cost: 180 },
  };

  return { ROLES, ORIGINS, PRESETS, REALMS, ZONES, GUILDS, RARITIES, EQUIP_SLOTS, CONSUMABLES, formatLevel, makeEquipment };
})();
