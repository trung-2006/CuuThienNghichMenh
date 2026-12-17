// ============================================================================
// THANH VÂN KÝ ONLINE — HD-2D PIXEL TU TIÊN OPEN-WORLD GAME DATA
// 5 Weapon Paths x 6 Active Skills + 3 Linh Văn (Khiếu) + 13 Realms + 6 Biomes
// ============================================================================

window.TVK_DATA = (() => {
  const LINH_VAN = [
    { id: "hoa", name: "Hỏa Văn Đỏ", desc: "+28% Uy lực chiêu thức", dmgMult: 0.28, cdMult: 0, stun: false, color: "#ff5c5c" },
    { id: "loi", name: "Lôi Văn Tím", desc: "+1 tầng [Tê Liệt] (+6% ST nhận)", dmgMult: 0.12, cdMult: 0, stun: true, color: "#b67aff" },
    { id: "toc", name: "Phong Văn Lam", desc: "-22% thời gian hồi chiêu", dmgMult: 0.08, cdMult: 0.22, stun: false, color: "#57e0f5" },
  ];

  const ROLES = [
    {
      id: "KiemTu", name: "Kiếm Tu", tag: "Kiếm đạo • Hệ Kim · Lôi", color: "#5ee8ff",
      robe: "#dce9f7", robeDark: "#9eb4cf", trim: "#2d7ec9", weapon: "Thanh Vân Kiếm",
      hp: 460, mp: 190, atk: 56, def: 22, spd: 205,
      passive: "Mỗi tầng [Tê Liệt] khiến địch nhận thêm +5% sát thương; đòn thường hồi 4% Linh Lực.",
      skills: [
        { key: "1", name: "Mưa Kiếm", icon: "rainSword", mp: 14, cd: 2.5, mult: 1.45, type: "rain", desc: "Triệu hồi mưa kiếm vàng công kích vùng mục tiêu (+1 Tê)." },
        { key: "2", name: "Xuyên Vân Kiếm", icon: "pierce", mp: 18, cd: 3.3, mult: 1.75, type: "proj", desc: "Phóng 3 tia kiếm khí xuyên vân tốc độ cực cao." },
        { key: "3", name: "Kiếm Khí Trảm", icon: "slashWave", mp: 15, cd: 2.4, mult: 1.60, type: "arc", desc: "Chém song nguyệt kiếm khí diện rộng trước mặt." },
        { key: "4", name: "Lục Kiếm Hộ Thân", icon: "orbit", mp: 22, cd: 6.4, mult: 0.95, type: "orbit", desc: "Triệu hồi 6 thanh phi kiếm xoay quanh thân 6 giây gây sát thương liên tục." },
        { key: "5", name: "Thái Cực Lôi Quang", icon: "thunder", mp: 26, cd: 4.9, mult: 2.25, type: "thunder", desc: "Triệu trận Thái Cực giáng chuỗi sét Lôi Quang (+2 Tê)." },
        { key: "6", name: "Vạn Kiếm Thiên Trận", icon: "ultimate", mp: 34, cd: 8.8, mult: 3.40, type: "ult", desc: "Đại trận 12 kiếm từ cửu thiên trút xuống hủy diệt toàn vùng!" },
      ],
    },
    {
      id: "DaoTu", name: "Đao Tu", tag: "Bá đao • Hệ Hỏa · Sát", color: "#ff6666",
      robe: "#3d242e", robeDark: "#24131a", trim: "#d93442", weapon: "Huyết Sát Đao",
      hp: 540, mp: 165, atk: 64, def: 28, spd: 194,
      passive: "Đòn bạo kích hồi 6% Huyết Khí tối đa; sát thương tăng mạnh khi áp sát.",
      skills: [
        { key: "1", name: "Huyết Đao Trảm", icon: "slashWave", mp: 14, cd: 2.4, mult: 1.55, type: "arc", desc: "Chém sóng huyết đao càn quét kẻ địch trước mặt." },
        { key: "2", name: "Liệt Diễm Đao Khí", icon: "pierce", mp: 18, cd: 3.2, mult: 1.80, type: "proj", desc: "Phóng 3 lưỡi đao lửa xuyên thấu hàng ngũ địch." },
        { key: "3", name: "Bá Đao Phá Địa", icon: "rainSword", mp: 16, cd: 2.8, mult: 1.75, type: "rain", desc: "Nện đao chấn động mặt đất gây sát thương vùng." },
        { key: "4", name: "Huyết Sát Hộ Thể", icon: "orbit", mp: 22, cd: 6.5, mult: 1.0, type: "orbit", desc: "Vòng đao khí đỏ xoay quanh thân chém mọi mục tiêu lại gần." },
        { key: "5", name: "Ma Viêm Cuồng Lôi", icon: "thunder", mp: 26, cd: 5.0, mult: 2.35, type: "thunder", desc: "Bùng nổ lôi hỏa thiêu đốt xung quanh." },
        { key: "6", name: "Thiên Ma Đồ Long Trảm", icon: "ultimate", mp: 34, cd: 9.0, mult: 3.65, type: "ult", desc: "Đao trận huyết sắc hủy thiên diệt địa!" },
      ],
    },
    {
      id: "PhapTu", name: "Pháp Tu", tag: "Ngũ Hành • Hệ Hỏa · Băng", color: "#ffbe42",
      robe: "#2e2454", robeDark: "#1b1436", trim: "#f0be4d", weapon: "Cửu Tiêu Trượng",
      hp: 410, mp: 240, atk: 70, def: 18, spd: 196,
      passive: "Tăng +15% uy lực pháp thuật vùng; hồi Chân Nguyên nhanh hơn 30%.",
      skills: [
        { key: "1", name: "Thiên Hỏa Vũ", icon: "rainSword", mp: 16, cd: 2.5, mult: 1.60, type: "rain", desc: "Gọi mưa thiên hỏa dội xuống khu vực mục tiêu." },
        { key: "2", name: "Hàn Băng Tiễn", icon: "pierce", mp: 16, cd: 2.8, mult: 1.70, type: "proj", desc: "Bắn loạt băng tiễn xuyên phá (+1 Tê Liệt)." },
        { key: "3", name: "Liệt Diễm Hoàn", icon: "slashWave", mp: 18, cd: 3.0, mult: 1.65, type: "arc", desc: "Quét vòng lửa rực cháy đẩy lùi kẻ địch." },
        { key: "4", name: "Ngũ Hành Pháp Cầu", icon: "orbit", mp: 24, cd: 6.4, mult: 1.05, type: "orbit", desc: "6 pháp cầu ngũ hành xoay quanh hộ thân." },
        { key: "5", name: "Cửu Tiêu Thần Lôi", icon: "thunder", mp: 28, cd: 4.8, mult: 2.45, type: "thunder", desc: "Giáng thiên lôi cực đại lên đầu kẻ địch." },
        { key: "6", name: "Tinh Hà Hủy Diệt Trận", icon: "ultimate", mp: 38, cd: 9.0, mult: 3.80, type: "ult", desc: "Triệu gọi sao băng cửu thiên thiêu rụi chiến trường!" },
      ],
    },
    {
      id: "TheTu", name: "Thể Tu", tag: "Kim Thân • Hệ Thổ · Kim", color: "#f0a448",
      robe: "#5c432a", robeDark: "#382616", trim: "#f0be4d", weapon: "Huyền Thiết Quyền",
      hp: 700, mp: 155, atk: 50, def: 42, spd: 188,
      passive: "Giảm 15% sát thương nhận vào; phòng thủ càng cao đòn đánh càng mạnh.",
      skills: [
        { key: "1", name: "Băng Sơn Chấn", icon: "rainSword", mp: 14, cd: 2.6, mult: 1.50, type: "rain", desc: "Đấm nứt đất đá gây chấn động diện rộng." },
        { key: "2", name: "Phá Không Quyền", icon: "pierce", mp: 16, cd: 3.0, mult: 1.65, type: "proj", desc: "Tung kình khí quyền phong xuyên thẳng." },
        { key: "3", name: "Kim Cương Toàn Phong", icon: "slashWave", mp: 16, cd: 2.5, mult: 1.60, type: "arc", desc: "Xoay thân tung quyền phong hộ thể." },
        { key: "4", name: "Bất Diệt Kim Chung", icon: "orbit", mp: 20, cd: 6.0, mult: 0.90, type: "orbit", desc: "6 kim ấn hộ thân phản sát thương liên tục." },
        { key: "5", name: "Lôi Đình Hổ Khiếu", icon: "thunder", mp: 24, cd: 4.9, mult: 2.15, type: "thunder", desc: "Hổ gầm lôi đình gây choáng tê liệt." },
        { key: "6", name: "Pháp Thiên Tượng Địa", icon: "ultimate", mp: 32, cd: 8.5, mult: 3.35, type: "ult", desc: "Giáng kim thân cổ thần nghiền nát mọi yêu ma!" },
      ],
    },
    {
      id: "LinhTu", name: "Linh Tu", tag: "Trận Pháp • Hệ Mộc · Thủy", color: "#52e89d",
      robe: "#1e5245", robeDark: "#12332b", trim: "#62f0b0", weapon: "Thanh Ngọc Đăng",
      hp: 500, mp: 225, atk: 54, def: 26, spd: 200,
      passive: "Thi triển kỹ năng hồi nhẹ 4% Huyết Khí; khống chế địch bền bỉ.",
      skills: [
        { key: "1", name: "Thanh Liên Vũ", icon: "rainSword", mp: 14, cd: 2.5, mult: 1.45, type: "rain", desc: "Mưa cánh sen thanh linh công kích vùng (+1 Tê)." },
        { key: "2", name: "Linh Quang Tiễn", icon: "pierce", mp: 16, cd: 3.0, mult: 1.65, type: "proj", desc: "Phóng 3 tia linh quang truy kích." },
        { key: "3", name: "Bích Thủy Ba", icon: "slashWave", mp: 15, cd: 2.4, mult: 1.55, type: "arc", desc: "Sóng ngọc bích quét ngang hồi sinh lực." },
        { key: "4", name: "Bát Quái Linh Đăng", icon: "orbit", mp: 22, cd: 6.2, mult: 0.95, type: "orbit", desc: "6 linh đăng xoay quanh hộ thân & công kích." },
        { key: "5", name: "Cửu U Trói Buộc", icon: "thunder", mp: 24, cd: 4.8, mult: 2.10, type: "thunder", desc: "Lôi trận thanh ngọc trói chân mục tiêu (+2 Tê)." },
        { key: "6", name: "Vạn Pháp Quy Nguyên", icon: "ultimate", mp: 34, cd: 8.8, mult: 3.45, type: "ult", desc: "Mở đại trận thanh liên hủy diệt toàn khu vực!" },
      ],
    },
  ];

  const BREATHING_ARTS = [
    { id: "truongxuan", name: "Trường Xuân Công (Mộc)", desc: "+25% tốc độ Cảm Khí • +80 Huyết Khí", qiRate: 1.25, hp: 80, atk: 4 },
    { id: "thanhvan", name: "Thanh Vân Dẫn Khí Quyết (Kim)", desc: "+12 Công Kích • +15% tốc độ Cảm Khí", qiRate: 1.15, hp: 30, atk: 12 },
    { id: "huyenbang", name: "Huyền Băng Tâm Pháp (Thủy)", desc: "+50 Chân Nguyên • +10 Phòng Thủ", qiRate: 1.15, hp: 40, atk: 8 },
    { id: "lietdiem", name: "Liệt Diễm Phần Thiên (Hỏa)", desc: "+18 Công Kích • +6% Bạo Kích", qiRate: 1.10, hp: 20, atk: 18 },
    { id: "haunho", name: "Hậu Thổ Kim Thân (Thổ)", desc: "+140 Huyết Khí • +14 Phòng Thủ", qiRate: 1.12, hp: 140, atk: 5 },
  ];

  const REALMS = [
    "Phàm Nhân · Cảm Khí", "Luyện Khí Tầng 1", "Luyện Khí Tầng 5", "Luyện Khí Tầng 9", "Luyện Khí Đỉnh Phong",
    "Trúc Cơ Sơ Kỳ", "Trúc Cơ Đỉnh Phong", "Kim Đan Sơ Kỳ", "Kim Đan Đỉnh Phong",
    "Nguyên Anh", "Hóa Thần", "Luyện Hư", "Hợp Thể", "Đại Thừa", "Độ Kiếp", "Chân Tiên", "Đại La Kim Tiên",
  ];

  const BIOMES = [
    { id: 0, key: "city",   name: "Thanh Vân Hoàng Thành", lvTag: "An Toàn • Lv.100", minLv: 100, mapCol: "#7d899e", mob: "slime", mobName: "Linh Khí Slime", bossName: "Mộc Nhân Hộ Thành", hp: 160, atk: 12, exp: 55, gold: 45, minR: 0, maxR: 2 },
    { id: 1, key: "meadow", name: "Thanh Vân Ngoại Thành", lvTag: "Cấp 100 - 160",    minLv: 110, mapCol: "#4da858", mob: "wolf",  mobName: "Thanh Vân Ma Lang", bossName: "Lang Vương Ngoại Thành", hp: 260, atk: 20, exp: 85, gold: 70, minR: 0, maxR: 3 },
    { id: 2, key: "bamboo", name: "Huyền Trúc Bí Cảnh",    lvTag: "Cấp 160 - 220",    minLv: 160, mapCol: "#257a5a", mob: "fox",   mobName: "Yêu Hồ Trúc Lâm", bossName: "Trúc Lâm Yêu Vương", hp: 480, atk: 34, exp: 150, gold: 120, minR: 1, maxR: 4 },
    { id: 3, key: "snow",   name: "Hàn Băng Tuyết Sơn",    lvTag: "Cấp 220 - 290",    minLv: 220, mapCol: "#9fd8f0", mob: "ice",   mobName: "Hàn Băng Kiếm Ma", bossName: "Băng Cung Trưởng Lão", hp: 860, atk: 54, exp: 250, gold: 195, minR: 2, maxR: 4 },
    { id: 4, key: "lava",   name: "Xích Diễm Ma Vực",      lvTag: "Cấp 290 - 350",    minLv: 290, mapCol: "#d9552b", mob: "fire",  mobName: "Xích Diễm Ma Tướng", bossName: "Viêm Đế Cổ Mộ", hp: 1500, atk: 85, exp: 410, gold: 320, minR: 3, maxR: 5 },
    { id: 5, key: "void",   name: "Thượng Giới Cửu Thiên", lvTag: "Đỉnh 1 - 400",     minLv: 351, mapCol: "#8a4ee0", mob: "void",  mobName: "Thiên Binh Cổ Thần", bossName: "Cổ Long Hỗn Nguyên [WORLD BOSS]", hp: 2800, atk: 132, exp: 740, gold: 560, minR: 4, maxR: 5 },
  ];

  const GUILDS = [
    { id: "ThanhVan", name: "Thanh Vân Tông", tag: "Thanh Vân", color: "#57e0f5", desc: "+15% Công Kích • Đệ Tử Chính Đạo", atkPct: 0.15, hpPct: 0.05 },
    { id: "HuyetSat", name: "Huyết Sát Minh", tag: "Huyết Sát", color: "#ff5560", desc: "+12% Bạo Kích • +10% Công Kích", atkPct: 0.10, hpPct: 0.08, crit: 0.12 },
    { id: "HuyenThien", name: "Huyền Thiên Điện", tag: "Huyền Thiên", color: "#ffd45e", desc: "+22% Huyết Khí • +15% Phòng Thủ", atkPct: 0.06, hpPct: 0.22 },
    { id: "CuuU", name: "Cửu U Ma Giáo", tag: "Cửu U", color: "#c975ff", desc: "+18% Công Kỹ Năng • +25% Linh Thạch", atkPct: 0.16, hpPct: 0.06, goldPct: 0.25 },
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
    { key: "armor", label: "Tiên Giáp", icon: "armor" },
    { key: "helm", label: "Quán Mão", icon: "helm" },
    { key: "pendant", label: "Ngọc Bội", icon: "pendant" },
    { key: "relic", label: "Pháp Bảo", icon: "relic" },
    { key: "ring", label: "Linh Giới", icon: "ring" },
  ];

  const CONSUMABLES = {
    hoihuyet: { id: "hoihuyet", kind: "consumable", name: "Hồi Huyết Đan", desc: "Hồi ngay 60% Huyết Khí [Phím Q]", rarity: 1, icon: "hpPot", cost: 40 },
    hoilinh:  { id: "hoilinh",  kind: "consumable", name: "Tụ Linh Đan",   desc: "Hồi đầy 100% Chân Nguyên [Phím E]", rarity: 2, icon: "mpPot", cost: 40 },
    tukhi:    { id: "tukhi",    kind: "consumable", name: "Cảm Khí Đan",   desc: "+12 Chu Thiên Cảm Khí & +120 EXP", rarity: 3, icon: "lotus", cost: 75 },
    phudanh:  { id: "phudanh",  kind: "consumable", name: "Lôi Kiếm Phù",  desc: "Phóng sét công kích diện rộng [Phím Z]", rarity: 3, icon: "talisman", cost: 55 },
    kiemy:    { id: "kiemy",    kind: "consumable", name: "Kiếm Ý Tiên Phù", desc: "Tăng vĩnh viễn +15 Công Kích", rarity: 4, icon: "rainSword", cost: 190 },
  };

  function formatLevel(lv) { return lv <= 350 ? `Lv.${lv}` : `Đỉnh ${Math.min(400, lv - 350)}`; }

  function makeEquip(slot, rarity, level, roleId, isFemale, guild) {
    const rar = RARITIES[Math.max(0, Math.min(5, rarity))];
    const role = ROLES.find((r) => r.id === roleId) || ROLES[0];
    const scale = (1 + Math.max(0, level - 100) * 0.022) * rar.mult;
    const pref = guild ? guild.tag : (rarity >= 4 ? "Cửu Thiên" : "Thanh Vân");

    let name = `${pref} Bảo Vật`, atk = 0, hp = 0, def = 0;
    if (slot === "weapon") { name = role.weapon.startsWith(pref) ? role.weapon : `${pref} ${role.weapon}`; atk = Math.round(20 * scale); hp = Math.round(35 * scale); }
    else if (slot === "armor") { name = `${pref} ${isFemale ? "Tiên Nghê Thường" : "Huyền Giáp"}`; hp = Math.round(135 * scale); def = Math.round(10 * scale); }
    else if (slot === "helm") { name = `${pref} ${isFemale ? "Phượng Vũ Trâm" : "Bạch Ngọc Quán"}`; hp = Math.round(85 * scale); def = Math.round(7 * scale); atk = Math.round(6 * scale); }
    else if (slot === "pendant") { name = `${pref} Ngọc Bội`; hp = Math.round(100 * scale); atk = Math.round(9 * scale); }
    else if (slot === "relic") { name = `${pref} Pháp Ấn`; atk = Math.round(16 * scale); def = Math.round(7 * scale); }
    else { name = `${pref} Linh Giới`; atk = Math.round(13 * scale); hp = Math.round(70 * scale); }

    const sMeta = EQUIP_SLOTS.find((s) => s.key === slot) || EQUIP_SLOTS[0];
    return {
      uid: `eq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind: "equip", slot, name, rarity: rar.id, level, plus: 0,
      atk, hp, def, icon: sMeta.icon,
      guildTag: guild ? guild.tag : "",
      genderTag: isFemale ? "Nữ" : "Nam",
    };
  }

  const PETS = [
    { id: "fox",    name: "Cửu Vĩ Linh Hồ",   color: "#ff8fb8", cost: 0,   atkPct: 0.42, interval: 1.5, desc: "Bắn hồ hỏa truy kích kẻ địch (+10% Bạo Kích)." },
    { id: "dragon", name: "Thanh Long Bảo Bảo", color: "#5ee8ff", cost: 420, atkPct: 0.65, interval: 1.3, desc: "Phun lôi châu gây 1 tầng [Tê Liệt] & +18% Công Kích." },
    { id: "phoenix",name: "Chu Tước Hỏa Phượng",color: "#ff8c3b", cost: 880, atkPct: 0.92, interval: 1.15,desc: "Bắn thiên hỏa diện rộng & hồi 3% HP mỗi đòn." },
  ];

  const MOUNTS = [
    { id: "sword",  name: "Thanh Vân Phi Kiếm", color: "#5ee8ff", cost: 0,   spdBonus: 125, atkBonus: 12, desc: "Ngự Kiếm Phi Hành [Phím V] • +125 Tốc Độ & +12 Công." },
    { id: "lotus",  name: "Cửu Phẩm Kim Liên",  color: "#ffd45e", cost: 380, spdBonus: 155, atkBonus: 28, desc: "Đài sen phát sáng lướt gió • +155 Tốc Độ & +28 Công." },
    { id: "flame",  name: "Xích Diễm Thần Kiếm",color: "#ff5560", cost: 760, spdBonus: 185, atkBonus: 55, desc: "Kiếm lửa chí tôn • +185 Tốc Độ & +55 Công Kích." },
  ];

  const TOWER_FLOORS = [
    { floor: 1,  name: "Hắc Lang Yêu Tướng",      lv: 110, hp: 1400,  atk: 32,  gold: 220,  exp: 240,  rar: 2, mob: "wolf" },
    { floor: 2,  name: "Bạch Cốt Đạo Nhân",       lv: 135, hp: 2200,  atk: 45,  gold: 300,  exp: 340,  rar: 2, mob: "fox" },
    { floor: 3,  name: "Trúc Lâm Kiếm Ma",        lv: 165, hp: 3300,  atk: 58,  gold: 410,  exp: 460,  rar: 3, mob: "fox" },
    { floor: 4,  name: "Hàn Băng Tuyết Vương",    lv: 195, hp: 4800,  atk: 74,  gold: 540,  exp: 600,  rar: 3, mob: "ice" },
    { floor: 5,  name: "Huyết Sát Ma Tôn",        lv: 230, hp: 6800,  atk: 92,  gold: 700,  exp: 820,  rar: 4, mob: "fire" },
    { floor: 6,  name: "Xích Diễm Hỏa Long",      lv: 270, hp: 9400,  atk: 115, gold: 890,  exp: 1050, rar: 4, mob: "fire" },
    { floor: 7,  name: "Thiên Lôi Chiến Thần",    lv: 310, hp: 12800, atk: 140, gold: 1150, exp: 1350, rar: 4, mob: "void" },
    { floor: 8,  name: "Hỗn Độn Cổ Đế",           lv: 350, hp: 17000, atk: 168, gold: 1450, exp: 1750, rar: 5, mob: "void" },
    { floor: 9,  name: "Thái Cổ Kiếm Tiên",       lv: 420, hp: 23000, atk: 198, gold: 1850, exp: 2250, rar: 5, mob: "void" },
    { floor: 10, name: "Cửu Thiên Ma Đế [TẦNG 10]",lv: 520, hp: 32000, atk: 240, gold: 2800, exp: 3400, rar: 5, mob: "void" },
  ];

  return { LINH_VAN, ROLES, BREATHING_ARTS, REALMS, BIOMES, GUILDS, RARITIES, EQUIP_SLOTS, CONSUMABLES, PETS, MOUNTS, TOWER_FLOORS, formatLevel, makeEquip };
})();
