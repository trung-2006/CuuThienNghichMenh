// ============================================================================
// MODULE 44D: MASTER BALANCE TABLES, SPAWN MATRICES & DROP RATE CALCULATOR
// Complete 15-Tier Forge Table, 6-Biome Spawn Weights & Realm Ascension Curves
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Tables = (() => {
  const { clamp } = TVK_Math;

  // Complete +1 .. +15 Enhancement Progression Table
  const FORGE_TABLE = [
    { plus: 1,  rate: 0.98, cost: 70,    atkMul: 1.14, hpMul: 1.12, glow: "#b8c7e0" },
    { plus: 2,  rate: 0.96, cost: 130,   atkMul: 1.28, hpMul: 1.24, glow: "#b8c7e0" },
    { plus: 3,  rate: 0.94, cost: 200,   atkMul: 1.42, hpMul: 1.36, glow: "#52e89d" },
    { plus: 4,  rate: 0.90, cost: 290,   atkMul: 1.56, hpMul: 1.48, glow: "#52e89d" },
    { plus: 5,  rate: 0.85, cost: 400,   atkMul: 1.70, hpMul: 1.62, glow: "#5ee8ff" },
    { plus: 6,  rate: 0.78, cost: 540,   atkMul: 1.86, hpMul: 1.76, glow: "#5ee8ff" },
    { plus: 7,  rate: 0.72, cost: 710,   atkMul: 2.02, hpMul: 1.92, glow: "#cfa2ff" },
    { plus: 8,  rate: 0.66, cost: 910,   atkMul: 2.20, hpMul: 2.08, glow: "#cfa2ff" },
    { plus: 9,  rate: 0.60, cost: 1150,  atkMul: 2.38, hpMul: 2.26, glow: "#ffd45e" },
    { plus: 10, rate: 0.54, cost: 1440,  atkMul: 2.58, hpMul: 2.46, glow: "#ffd45e" },
    { plus: 11, rate: 0.48, cost: 1790,  atkMul: 2.80, hpMul: 2.68, glow: "#ff9b42" },
    { plus: 12, rate: 0.42, cost: 2210,  atkMul: 3.04, hpMul: 2.92, glow: "#ff9b42" },
    { plus: 13, rate: 0.36, cost: 2710,  atkMul: 3.30, hpMul: 3.18, glow: "#ff5560" },
    { plus: 14, rate: 0.30, cost: 3320,  atkMul: 3.60, hpMul: 3.48, glow: "#ff5560" },
    { plus: 15, rate: 0.25, cost: 4100,  atkMul: 3.95, hpMul: 3.85, glow: "#fff3a6" },
  ];

  // Biome-Specific Monster Spawn Weight Matrices
  const BIOME_SPAWN_MATRICES = {
    0: [{ mobId: "mob_01", weight: 100 }],
    1: [
      { mobId: "mob_02", weight: 42 },
      { mobId: "mob_03", weight: 28 },
      { mobId: "mob_04", weight: 20 },
      { mobId: "mob_05", weight: 10 },
    ],
    2: [
      { mobId: "mob_07", weight: 36 },
      { mobId: "mob_08", weight: 26 },
      { mobId: "mob_09", weight: 20 },
      { mobId: "mob_10", weight: 12 },
      { mobId: "mob_11", weight: 6 },
    ],
    3: [
      { mobId: "mob_13", weight: 34 },
      { mobId: "mob_14", weight: 26 },
      { mobId: "mob_15", weight: 18 },
      { mobId: "mob_16", weight: 14 },
      { mobId: "mob_17", weight: 8 },
    ],
    4: [
      { mobId: "mob_19", weight: 34 },
      { mobId: "mob_20", weight: 24 },
      { mobId: "mob_21", weight: 20 },
      { mobId: "mob_22", weight: 14 },
      { mobId: "mob_23", weight: 8 },
    ],
    5: [
      { mobId: "mob_25", weight: 32 },
      { mobId: "mob_26", weight: 28 },
      { mobId: "mob_27", weight: 22 },
      { mobId: "mob_28", weight: 10 },
      { mobId: "mob_29", weight: 8 },
    ],
  };

  // Drop Rate Formula accounting for Biome, Boss Tier, Weather & Canh Giờ
  function computeDropChances({ tier = "normal", canhGioDropMult = 1.0, weatherId = "clear", luckStat = 0 } = {}) {
    const eclipseBoost = weatherId === "eclipse" ? 1.8 : 1.0;
    const luckMul = 1 + clamp(luckStat * 0.01, 0, 0.75);
    const totalMul = canhGioDropMult * eclipseBoost * luckMul;

    const baseEquip = { normal: 0.42, elite: 0.78, boss: 1.0, tower: 1.0, worldboss: 1.0 }[tier] || 0.42;
    const baseMythic = { normal: 0.01, elite: 0.045, boss: 0.16, tower: 0.24, worldboss: 0.55 }[tier] || 0.01;
    const baseGift = { normal: 0.28, elite: 0.48, boss: 0.75, tower: 0.65, worldboss: 1.0 }[tier] || 0.28;

    return {
      equipChance: clamp(baseEquip * totalMul, 0, 1),
      mythicChance: clamp(baseMythic * totalMul, 0, 0.95),
      giftChance: clamp(baseGift * totalMul, 0, 1),
      gemChance: clamp(0.18 * totalMul, 0, 0.9),
    };
  }

  function getForgeRow(plus) {
    return FORGE_TABLE[clamp(plus - 1, 0, FORGE_TABLE.length - 1)] || FORGE_TABLE[0];
  }

  function pickBiomeSpawn(biomeId, rng) {
    const list = BIOME_SPAWN_MATRICES[biomeId] || BIOME_SPAWN_MATRICES[1];
    let sum = 0;
    for (const x of list) sum += x.weight;
    let r = (rng ? rng.next() : Math.random()) * sum;
    for (const x of list) {
      r -= x.weight;
      if (r <= 0) return x.mobId;
    }
    return list[0].mobId;
  }

  // Comprehensive World Lore & Realm Timeline Milestones (300 Years of Thanh Van History)
  const WORLD_CHRONICLE = [
    { year: -300, era: "Hỗn Nguyên Sơ Kiếp",   event: "Cổ Long Hỗn Nguyên xé rách hư không giáng lâm Thượng Giới Cửu Thiên." },
    { year: -299, era: "Tứ Cường Liên Minh",   event: "Lạc Vô Trần, Hàn Băng Thánh Nữ, Thiên Cơ Lão Nhân và Long Thương hợp lực lập Thiên Cơ Bát Quái Trận." },
    { year: -298, era: "Phong Ấn Cổ Long",     event: "Cổ Long bị phong ấn trên Cung Điện Bạch Ngọc; bản mệnh kiếm của Lạc Vô Trần bị gãy đôi." },
    { year: -260, era: "Kiến Lập Hoàng Thành", event: "Thanh Vân Hoàng Thành được dựng trên trận nhãn trung tâm để trấn giữ linh mạch." },
    { year: -180, era: "Hàn Băng Biến Cố",     event: "Hàn Băng Cổ Cung chìm trong băng phong; Tô Vân Ninh ẩn danh mở Vạn Bảo Các tại Hoàng Thành." },
    { year: -120, era: "Xích Diễm Chia Cắt",   event: "Huyết Sát Minh và Cửu U Ma Giáo trỗi dậy tại Xích Diễm Ma Vực & Huyền Trúc Bí Cảnh." },
    { year: -45,  era: "Võ Đài Chiêu Hiền",    event: "Long Thương dựng Võ Đài Huyết Chiến tìm kiếm cường giả kế thừa Trảm Long Lệnh." },
    { year: 0,    era: "Thanh Vân Khởi Nguyên",event: "Phong ấn rạn nứt — nhân vật chính mang Ngũ Hành Linh Căn dị biệt bước vào Hoàng Thành!" },
  ];

  // Utility: Format large Xianxia Combat Power numbers cleanly (e.g., 125.4K, 3.2M)
  function formatCombatPower(val) {
    const n = Number(val || 0);
    if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
    if (n >= 10000) return `${(n / 1000).toFixed(1)}K`;
    return Math.round(n).toLocaleString("vi-VN");
  }

  // Utility: Evaluate Total Character Rating (S+, S, A, B, C)
  function evaluateCultivatorGrade(power, realmIdx, towerBest) {
    const score = power / 500 + realmIdx * 18 + towerBest * 22;
    if (score >= 420) return { grade: "SSS", title: "Cửu Thiên Chí Tôn", color: "#ff5560" };
    if (score >= 280) return { grade: "SS",  title: "Nhất Đại Kiếm Thánh", color: "#ffd45e" };
    if (score >= 170) return { grade: "S",   title: "Tông Môn Trụ Cột", color: "#cfa2ff" };
    if (score >= 95)  return { grade: "A",   title: "Tuấn Kiệt Thanh Vân", color: "#5ee8ff" };
    if (score >= 45)  return { grade: "B",   title: "Tân Tú Nhập Đạo", color: "#52e89d" };
    return { grade: "C", title: "Phàm Trần Sơ Nhập", color: "#b6c2d4" };
  }

  // Element Vietnamese Display Metadata
  const ELEMENT_META = {
    Kim:       { name: "Kim",        color: "#ffd45e", icon: "⚔", counters: "Moc" },
    Moc:       { name: "Mộc",        color: "#52e89d", icon: "❀", counters: "Tho" },
    Thuy:      { name: "Thủy",       color: "#5ee8ff", icon: "❄", counters: "Hoa" },
    Hoa:       { name: "Hỏa",        color: "#ff6652", icon: "🔥", counters: "Kim" },
    Tho:       { name: "Thổ",        color: "#d99b52", icon: "⛰", counters: "Thuy" },
    Loi:       { name: "Lôi",        color: "#cfa2ff", icon: "⚡", counters: "Thuy" },
    HonNguyen: { name: "Hỗn Nguyên", color: "#ff82cf", icon: "☯", counters: "Loi" },
  };

  return {
    FORGE_TABLE, BIOME_SPAWN_MATRICES, WORLD_CHRONICLE, ELEMENT_META,
    computeDropChances, getForgeRow, pickBiomeSpawn, formatCombatPower, evaluateCultivatorGrade,
  };
})();
