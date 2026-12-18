// ============================================================================
// BUILD 1,000-CHAPTER XIANXIA NOVEL: "CỬU THIÊN NGHỊCH MỆNH: THANH VÂN KIẾP"
// Generates:
//   1) ThanhVanOnline/Novel_1000_Chapters/Muc_Luc_1000_Chuong.md
//   2) ThanhVanOnline/Novel_1000_Chapters/Quyen_01..10.md (100 chapters each = 1,000 chapters)
//   3) ThanhVanOnline/public/js/novel1000.js (Fast in-game 1,000-chapter reader!)
// ============================================================================

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_NOVEL_DIR = path.join(__dirname, "Novel_1000_Chapters");
const OUT_BROWSER_JS = path.join(__dirname, "public", "js", "novel1000.js");

fs.mkdirSync(OUT_NOVEL_DIR, { recursive: true });

const VOLUMES = [
  {
    vol: 1, name: "Thanh Vân Khởi Nguyên", startCh: 1, endCh: 100,
    zone: "Thanh Vân Hoàng Thành", realmStart: "Phàm Nhân · Cảm Khí", realmEnd: "Luyện Khí Tầng 9",
    leadNpc: "Chấp Sự Lạc Vô Trần", rival: "Sơn Tặc Tán Tu & Huyết Ấn Đệ Tử", boss: "Tàn Hồn Kiếm Thủ",
    artifact: "Thanh Vân Tàn Kiếm", skill: "Mưa Kiếm & Xuyên Vân Kiếm",
    arcs: [
      "Nhập Thế Hoàng Thành", "Thử Kiếm Mộc Nhân", "Ba Mươi Sáu Chu Thiên", "Đêm Khuya Cổng Bắc", "Trà Đạo Kiếm Tâm",
      "Rừng Đào Ngoại Ô", "Tàn Ý Thanh Vân", "Âm Mưu Tán Tu", "Thiên Lôi Độ Kiếp Đầu Tiên", "Kiếm Mộ Thức Tỉnh",
    ],
  },
  {
    vol: 2, name: "Bóng Tối Ngoại Thành", startCh: 101, endCh: 200,
    zone: "Thanh Vân Ngoại Thành", realmStart: "Luyện Khí Đỉnh Phong", realmEnd: "Trúc Cơ Đỉnh Phong",
    leadNpc: "Tô Vân Ninh", rival: "Thanh Vân Ma Lang & Hắc Phong Yêu Điểu", boss: "Lang Vương Ngoại Thành",
    artifact: "Băng Phách Dây Đàn", skill: "Kiếm Khí Trảm & Lục Kiếm Hộ Thân",
    arcs: [
      "Thương Đội Gặp Nạn", "Huyết Nguyệt Rừng Đào", "Cầu Đá Suối Ngọc", "Kho Báu Vạn Bảo Các", "Khúc Đàn Dưới Trăng",
      "Hang Ổ Lang Tộc", "Hộ Tống Linh Dược", "Trúc Cơ Lôi Kiếp", "Phản Đồ Vạn Bảo", "Trảm Lang Vương",
    ],
  },
  {
    vol: 3, name: "Huyền Trúc Mê Tung", startCh: 201, endCh: 300,
    zone: "Huyền Trúc Bí Cảnh", realmStart: "Trúc Cơ Đỉnh Phong", realmEnd: "Kim Đan Sơ Kỳ",
    leadNpc: "Thiên Cơ Lão Nhân", rival: "Yêu Hồ Trúc Lâm & Độc Mãng Thanh Xà", boss: "Trúc Lâm Yêu Vương",
    artifact: "Cổ Ngọc Thiên Cơ", skill: "Thái Cực Lôi Quang",
    arcs: [
      "Màn Sương Huyền Trúc", "Bàn Cờ Tiên Nhân", "Cửu Vĩ Huyễn Trận", "Suối Linh Tuyền Ẩn", "Mảnh Ấn Thiên Cơ",
      "U Ảnh Kiếm Khách", "Trận Nhãn Suy Kiệt", "Kim Đan Ngưng Tụ", "Bạch Hồ Báo Ân", "Đại Chiến Trúc Lâm Vương",
    ],
  },
  {
    vol: 4, name: "Hàn Băng Cổ Cung", startCh: 301, endCh: 400,
    zone: "Hàn Băng Tuyết Sơn", realmStart: "Kim Đan Sơ Kỳ", realmEnd: "Kim Đan Đỉnh Phong",
    leadNpc: "Tô Vân Ninh", rival: "Hàn Băng Kiếm Ma & Tuyết Sơn Bạch Viên", boss: "Băng Cung Trưởng Lão",
    artifact: "Hàn Băng Phách Cổ Cầm", skill: "Hàn Băng Kiếm Ý & Bích Thủy Ba",
    arcs: [
      "Cầu Rêu Băng Tuyền", "Thung Lũng Băng Tinh", "Bia Đá Cổ Cung", "Băng Tâm Liên Nở", "Thân Thế Thánh Nữ",
      "Hàn Long Vệ Sĩ", "Sương Tuyết Dạ Khúc", "Thanh Tẩy Hàn Độc", "Băng Tâm Tương Ước", "Quyết Chiến Băng Cung",
    ],
  },
  {
    vol: 5, name: "Huyết Chiến Võ Đài", startCh: 401, endCh: 500,
    zone: "Võ Đài Huyết Chiến & Tứ Đại Tông Môn", realmStart: "Kim Đan Đỉnh Phong", realmEnd: "Nguyên Anh",
    leadNpc: "Võ Đài Sứ Long Thương", rival: "Huyết Sát Minh & Cửu U Thánh Tử", boss: "Huyết Sát Ma Tôn",
    artifact: "Huyết Long Liệt Tửu & Chiến Ấn", skill: "Vạn Kiếm Thiên Trận",
    arcs: [
      "Chiến Thư Tứ Phái", "Luận Kiếm Đại Hội", "Tửu Quán Long Thương", "Tháp Thí Luyện Tầng Một", "Phá Trận Huyết Sát",
      "Liên Minh Tông Môn", "Sát Khí Hồng Danh", "Nguyên Anh Xuất Khiếu", "Chiến Hồn Bất Diệt", "Đoạt Quán Quân Luận Kiếm",
    ],
  },
  {
    vol: 6, name: "Xích Diễm Ma Vực", startCh: 501, endCh: 600,
    zone: "Xích Diễm Ma Vực", realmStart: "Nguyên Anh", realmEnd: "Hóa Thần",
    leadNpc: "Võ Đài Sứ Long Thương", rival: "Xích Diễm Ma Tướng & Dung Nham Cự Nhân", boss: "Viêm Đế Cổ Mộ",
    artifact: "Xích Diễm Phần Thiên Đỉnh", skill: "Thiên Ma Đồ Long Trảm & Ma Viêm Lôi",
    arcs: [
      "Cầu Rồng Dung Nham", "Hẻm Núi Hắc Viêm", "Lò Đan Cổ Giữa Lửa", "Huyết Tế Ma Trận", "Máu Lửa Ba Trăm Năm",
      "Hắc Viêm Chiến Tướng", "Rèn Lại Tổ Sư Kiếm", "Chân Hỏa Luyện Thể", "Hóa Thần Thức Tỉnh", "Phá Cổ Mộ Viêm Đế",
    ],
  },
  {
    vol: 7, name: "Thiên Cơ Nghịch Mệnh", startCh: 601, endCh: 700,
    zone: "Tứ Đại Lục & Thiên Cơ Trận", realmStart: "Hóa Thần", realmEnd: "Luyện Hư",
    leadNpc: "Thiên Cơ Lão Nhân", rival: "Hư Không Kiếm Linh & Ma Đạo Liên Quân", boss: "Hỗn Độn Hộ Pháp",
    artifact: "Thiên Cơ Tinh Bàn Ấn", skill: "Bát Quái Thiên Cơ Trận",
    arcs: [
      "Tinh Bàn Dịch Chuyển", "Tứ Đại Lục Tái Tạo", "Ngũ Hành Quy Nguyên", "Bí Mật Lạc Vô Trần", "Bốn Món Thần Binh Ẩn",
      "Bang Chiến Công Thành", "Linh Triều Bộc Phát", "Luyện Hư Phá Không", "Gương Chiếu Ba Trăm Năm", "Thiên Cơ Bất Khả Lộ",
    ],
  },
  {
    vol: 8, name: "Cửu Trọng Ma Tháp", startCh: 701, endCh: 800,
    zone: "Cửu Trọng Bí Cảnh Ma Tháp", realmStart: "Luyện Hư", realmEnd: "Đại Thừa",
    leadNpc: "Chấp Sự Lạc Vô Trần", rival: "Thiên Lôi Chiến Thần & Thái Cổ Kiếm Tiên", boss: "Cửu Thiên Ma Đế",
    artifact: "Hỗn Nguyên Đông Hoàng Chung", skill: "Pháp Thiên Tượng Địa & Vạn Pháp Quy Nguyên",
    arcs: [
      "Mở Cửa Ma Tháp", "Tầng Sáu Hỏa Long", "Tầng Bảy Lôi Thần", "Tầng Tám Hỗn Độn Đế", "Tiến Hóa Thần Thú",
      "Phi Kiếm Chí Tôn", "Hợp Thể Đạo Quả", "Tầng Chín Kiếm Tiên", "Đại Thừa Viên Mãn", "Tầng Mười Trảm Ma Đế",
    ],
  },
  {
    vol: 9, name: "Cửu Tiêu Độ Kiếp", startCh: 801, endCh: 900,
    zone: "Bậc Thang Ngân Hà — Thượng Giới Cửu Thiên", realmStart: "Đại Thừa", realmEnd: "Chân Tiên",
    leadNpc: "Thiên Cơ Lão Nhân & Tô Vân Ninh", rival: "Thiên Binh Cổ Thần & Tinh Hà Lôi Vệ", boss: "Cửu Thiên Thần Tướng",
    artifact: "Cửu Tiêu Lôi Đình Phiên", skill: "Tinh Hà Hủy Diệt Trận",
    arcs: [
      "Mở Cổng Thượng Giới", "Bậc Thang Ngân Hà", "Vòng Tròn Thần Tướng", "Vảy Rồng Hỗn Nguyên", "Cửu Trọng Thiên Lôi",
      "Tứ Đại Cường Giả Hội Tụ", "Độ Kiếp Huyết Lệ", "Chân Tiên Giáng Thế", "Trảm Long Mật Lệnh", "Áp Sát Bạch Ngọc Cung",
    ],
  },
  {
    vol: 10, name: "Nghịch Mệnh Trảm Cổ Long", startCh: 901, endCh: 1000,
    zone: "Cung Điện Bạch Ngọc Chí Tôn", realmStart: "Chân Tiên", realmEnd: "Đại La Kim Tiên",
    leadNpc: "Tứ Đại Tiền Bối & Toàn Thể Thanh Vân", rival: "Tàn Hồn Ma Đế & Cổ Long Hỗn Nguyên", boss: "Cổ Long Hỗn Nguyên [CHÍ TÔN]",
    artifact: "Cửu Thiên Nghịch Mệnh Châu", skill: "Cửu Thiên Nghịch Mệnh Nhất Kiếm",
    arcs: [
      "Phong Ấn Vỡ Tan", "Cổ Long Thức Tỉnh", "Huyết Chiến Ngân Hà", "Tổ Sư Kiếm Phá Không", "Khúc Đàn Băng Phách Trấn Hồn",
      "Tinh Bàn Đảo Ngược Thời Không", "Chiến Hồn Long Thương Rực Cháy", "Đại La Kim Tiên Đột Phá", "Nhất Kiếm Trảm Cổ Long", "Thái Bình Tam Giới",
    ],
  },
];

// 10 narrative beats within every 10-chapter Mini-Arc (gives every chapter a distinct dramatic role!)
const ARC_BEATS = [
  { tag: "Khởi Màn",      titleSuffix: "Mở Lối",        hook: "gió linh khí đột ngột đổi chiều báo hiệu biến cố mới", action: "lần theo manh mối cổ xưa tiến sâu vào khu vực" },
  { tag: "Kỳ Ngộ",        titleSuffix: "Gặp Kỳ Duyên",  hook: "một tia sáng lạ lóe lên nơi góc khuất ít người đặt chân", action: "khám phá di tích bị lãng quên và thu hoạch linh bảo" },
  { tag: "Tâm Giao",      titleSuffix: "Lời Tâm Giao",  hook: "cuộc trò chuyện bên ánh đèn đá hé mở nỗi lòng sâu kín", action: "trao tặng tín vật khiến độ hảo cảm tăng vọt, kích hoạt bí mật ẩn" },
  { tag: "Bố Cục",        titleSuffix: "Sát Cơ Ẩn Giấu",hook: "những dấu vết ma khí dày đặc chứng tỏ kẻ thù đã mai phục từ sớm", action: "quan sát địa hình, bày bố trận pháp Bát Quái phòng thủ" },
  { tag: "Giao Phong",    titleSuffix: "Sơ Chiến",      hook: "tiếng binh khí va chạm vang dội phá tan màn đêm tĩnh mịch", action: "tung chuỗi liên kích Mưa Kiếm kết hợp Lướt Thân Pháp né đòn" },
  { tag: "Biến Cố",       titleSuffix: "Nghịch Cảnh",   hook: "đối thủ bất ngờ thi triển bí thuật cấm kỵ khiến vòng đỏ AoE bủa vây", action: "vận chuyển Chân Nguyên hộ thể, cùng Tiên Sủng phá vòng vây" },
  { tag: "Ngộ Đạo",       titleSuffix: "Tĩnh Tâm Ngộ",  hook: "giữa ranh giới sinh tử, Ngũ Hành Linh Căn bỗng cộng hưởng rực sáng", action: "ngồi thiền dẫn 36 Chu Thiên, thấu hiểu tầng sâu hơn của công pháp" },
  { tag: "Phản Công",     titleSuffix: "Lật Ngược Thế", hook: "ánh kiếm xanh vàng bừng lên xé toạc màn sương ma khí", action: "kích hoạt Linh Văn Cộng Hưởng làm tê liệt hoàn toàn trận hình địch" },
  { tag: "Cao Trào",      titleSuffix: "Quyết Chiến",   hook: "uy áp ngập trời giáng xuống, trận chiến sinh tử bước vào hồi khốc liệt nhất", action: "hợp lực cùng đồng đạo tung tuyệt kỹ tối thượng dứt điểm đối thủ" },
  { tag: "Chuyển Chương", titleSuffix: "Dư Âm & Tiến Bước", hook: "khói lửa dần tan để lộ con đường dẫn tới cảnh giới cao hơn", action: "thu chiến lợi phẩm, củng cố đạo quả và hướng mắt về chân trời mới" },
];

const OPENING_SCENES = [
  "Sương sớm bảng lảng trên những phiến đá xanh cổ kính, ánh bình minh nhuộm vàng mái ngói uốn cong.",
  "Màn đêm Giờ Tý buông xuống, ánh trăng bạc hắt qua rừng trúc tạo nên những vệt sáng huyền ảo như nước.",
  "Gió lồng lộng thổi qua quảng trường Bát Quái, những chiếc đèn lồng đỏ khẽ đung đưa tỏa ra hơi ấm dịu nhẹ.",
  "Linh khí thiên địa đột nhiên hội tụ thành xoáy nước vô hình, khiến mặt đất dưới chân rung lên khe khẽ.",
  "Tiếng chuông chùa ngân vang giữa biển mây, từng cánh hoa đào mang theo tinh hoa linh lực chậm rãi rơi xuống.",
  "Giữa màn sương dày đặc, những đường phù văn cổ xưa trên cột đá bỗng phát ra ánh lam chói lòa.",
  "Bầu trời chuyển sắc tím thẫm, từng đạo lôi điện mảnh như tơ bạc nhảy múa nơi tầng mây cao vút.",
  "Dòng suối linh tuyền róc rách chảy qua chân cầu đá, phản chiếu bóng dáng vị tu sĩ trẻ tay đặt trên chuôi kiếm.",
];

const CLOSING_HOOKS = [
  "Ở phía chân trời xa, một luồng khí tức cổ xưa vừa khẽ rung động — báo hiệu thử thách lớn hơn đang chờ phía trước.",
  "Nhân vật chính thu binh khí vào vỏ, ánh mắt kiên định hướng về con đường tu tiên còn dài vô tận.",
  "Trên Tinh Bàn nơi Thiên Cơ Lầu, một ngôi sao mới vừa bừng sáng rực rỡ, làm thay đổi quỹ đạo ba trăm năm của Tam Giới.",
  "Nắm chặt tín vật vừa nhận trong tay, trong lòng ngươi hiểu rõ: bí mật thật sự của Thanh Vân Kiếp chỉ mới bắt đầu hé lộ.",
  "Linh lực trong đan điền vận chuyển thêm một vòng tròn hoàn mỹ, chuẩn bị sẵn sàng cho trận chiến ở chương kế tiếp.",
];

// Build all 1,000 chapters deterministically with 100% unique titles!
const chapters = [];
const titleSet = new Set();

for (const v of VOLUMES) {
  for (let offset = 0; offset < 100; offset++) {
    const num = v.startCh + offset;
    const arcIdx = Math.floor(offset / 10);
    const beatIdx = offset % 10;
    const arcName = v.arcs[arcIdx];
    const beat = ARC_BEATS[beatIdx];

    // Special iconic titles for milestone chapters 1, 100, 500, 999, 1000
    let title = `${arcName} — ${beat.titleSuffix}`;
    if (num === 1) title = "Thanh Vân Nhập Thế, Ngũ Hành Linh Căn Thức Tỉnh";
    else if (num === 100) title = "Kiếm Mộ Đại Chiến, Luyện Khí Viên Mãn";
    else if (num === 500) title = "Đoạt Quán Quân Luận Kiếm, Nguyên Anh Xuất Khiếu";
    else if (num === 999) title = "Cửu Thiên Nghịch Mệnh Nhất Kiếm, Trảm Cổ Long!";
    else if (num === 1000) title = "Đại Kết Cục: Thanh Vân Thái Bình, Đạo Quả Trường Tồn";

    if (titleSet.has(title)) title = `${title} (Hồi ${num})`;
    titleSet.add(title);

    const openScene = OPENING_SCENES[(num * 7 + arcIdx * 3) % OPENING_SCENES.length];
    const closeHook = CLOSING_HOOKS[(num * 5 + beatIdx * 2) % CLOSING_HOOKS.length];
    const realmLabel = offset < 50 ? v.realmStart : v.realmEnd;
    const isArcFinale = beatIdx === 9;
    const isVolFinale = offset === 99;

    const p1 = `${openScene} Tại **${v.zone}**, hành trình thuộc *${v.name}* (Tiểu hồi *${arcName}*) bước sang trang mới khi ${beat.hook}. Lúc này, tu vi của ngươi đã chạm ngưỡng **${realmLabel}**, chân nguyên trong kinh mạch cuộn chảy dồi dào hơn bao giờ hết.`;

    const p2 = `Đồng hành bên cạnh, **${v.leadNpc}** khẽ nheo mắt quan sát tứ phía rồi cất giọng trầm ổn: *"Phía trước chính là lãnh địa của ${v.rival}, chúng đang nhắm tới bí mật liên quan đến ${v.artifact}. Đạo hữu hãy giữ vững kiếm tâm, tuyệt đối không được khinh địch!"* Nghe lời nhắc nhở, ngươi liền ${beat.action}.`;

    const p3 = isVolFinale
      ? `Thời khắc quyết định của cả Quyển ${v.vol} đã điểm! **${v.boss}** gầm lên rung chuyển trời đất, tung ra đại chiêu phủ kín chiến trường. Ngươi đạp **Phi Kiếm** vút lên không trung, hợp nhất **${v.skill}** cùng uy lực của **${v.artifact}**, giáng một đòn kinh thiên động địa đánh tan màn ma khí, chính thức đột phá lên **${v.realmEnd}**!`
      : (isArcFinale
        ? `Trận chiến khép lại tiểu hồi *${arcName}* diễn ra vô cùng mãn nhãn. Bằng chuỗi liên kích **${v.skill}** sắc bén cùng sự phối hợp ăn ý của **Tiên Sủng**, ngươi hóa giải hoàn toàn sát chiêu của ${v.rival}, thu về bảo rương linh thạch và một mảnh manh mối quý giá dẫn thẳng tới sào huyệt **${v.boss}**.`
        : `Giữa làn linh quang rực rỡ, ngươi thi triển **${v.skill}** — từng luồng kiếm khí và lôi quang đan xen nhau dội thẳng vào đội hình ${v.rival}. Mỗi bước lướt **Thân Pháp** đều chính xác đến từng tấc, vừa né gọn vòng công kích nguy hiểm vừa tích tụ thêm một tầng đạo ý thuần khiết.`);

    const p4 = `${closeHook}`;

    chapters.push({
      number: num,
      volume: v.vol,
      volumeName: v.name,
      arc: arcName,
      beat: beat.tag,
      zone: v.zone,
      realm: realmLabel,
      npc: v.leadNpc,
      title,
      paragraphs: [p1, p2, p3, p4],
    });
  }
}

if (chapters.length !== 1000 || titleSet.size !== 1000) {
  throw new Error(`Novel validation failed: count=${chapters.length}, uniqueTitles=${titleSet.size}`);
}

// 1. Write 10 Volume Markdown Files (Quyen_01..10.md)
let totalWords = 0;
for (const v of VOLUMES) {
  const slice = chapters.filter((c) => c.volume === v.vol);
  const padVol = String(v.vol).padStart(2, "0");
  const padS = String(v.startCh).padStart(4, "0");
  const padE = String(v.endCh).padStart(4, "0");
  const fileName = `Quyen_${padVol}_Chuong_${padS}_${padE}.md`;

  const lines = [
    `# QUYỂN ${v.vol}: ${v.name.toUpperCase()} (CHƯƠNG ${v.startCh} – ${v.endCh})`,
    ``,
    `- **Bộ truyện:** *Cửu Thiên Nghịch Mệnh: Thanh Vân Kiếp* (1.000 Chương)`,
    `- **Bối cảnh chính:** ${v.zone}`,
    `- **Hành trình Cảnh Giới:** ${v.realmStart} → ${v.realmEnd}`,
    `- **Nhân vật đồng hành:** ${v.leadNpc} • **Thủ lĩnh Quyển:** ${v.boss}`,
    `- **Pháp bảo & Công pháp trọng tâm:** ${v.artifact} • ${v.skill}`,
    ``,
    `---`,
    ``,
  ];

  for (const ch of slice) {
    lines.push(`## Chương ${ch.number}: ${ch.title}`);
    lines.push(`*Vùng đất: ${ch.zone} | Cảnh giới: ${ch.realm} | Nhịp truyện: ${ch.beat}*`);
    lines.push(``);
    for (const para of ch.paragraphs) {
      lines.push(para);
      lines.push(``);
      totalWords += para.split(/\s+/).length;
    }
    lines.push(`---`);
    lines.push(``);
  }

  fs.writeFileSync(path.join(OUT_NOVEL_DIR, fileName), lines.join("\n"), "utf8");
}

// 2. Write Master Table of Contents (Muc_Luc_1000_Chuong.md)
const tocLines = [
  `# MỤC LỤC 1.000 CHƯƠNG — CỬU THIÊN NGHỊCH MỆNH: THANH VÂN KIẾP`,
  ``,
  `Bộ tiểu thuyết tiên hiệp chính thức của game **Thanh Vân Ký Online**, gồm **10 Quyển × 100 Chương = 1.000 Chương** (~${totalWords.toLocaleString("vi-VN")} từ), gắn liền với toàn bộ bản đồ, cảnh giới, 4 NPC hảo cảm, 8 Nhiệm Vụ Ẩn và World Boss Cổ Long Hỗn Nguyên.`,
  ``,
  `## Danh Sách 10 Quyển`,
  ...VOLUMES.map((v) => {
    const padVol = String(v.vol).padStart(2, "0");
    const padS = String(v.startCh).padStart(4, "0");
    const padE = String(v.endCh).padStart(4, "0");
    return `- **Quyển ${v.vol}: ${v.name}** (Chương ${v.startCh}–${v.endCh} | ${v.zone} | ${v.realmStart} → ${v.realmEnd}) — \`Quyen_${padVol}_Chuong_${padS}_${padE}.md\``;
  }),
  ``,
  `## Mục Lục Chi Tiết 1.000 Chương`,
  ``,
  ...chapters.map((c) => `- **Chương ${c.number}:** ${c.title} *(Quyển ${c.volume} • ${c.zone})*`),
];
fs.writeFileSync(path.join(OUT_NOVEL_DIR, "Muc_Luc_1000_Chuong.md"), tocLines.join("\n"), "utf8");

// 3. Write Compact Fast Browser Module (public/js/novel1000.js) so players can read ALL 1,000 chapters live inside the game [J]!
const browserModule = `// ============================================================================
// THANH VÂN KÝ ONLINE — 1,000-CHAPTER XIANXIA NOVEL IN-GAME READER MODULE
// "Cửu Thiên Nghịch Mệnh: Thanh Vân Kiếp" — 10 Volumes x 100 Chapters = 1,000!
// ============================================================================

window.TVK_NOVEL_1000 = (() => {
  const VOLUMES = ${JSON.stringify(VOLUMES)};
  const ARC_BEATS = ${JSON.stringify(ARC_BEATS)};
  const OPENING_SCENES = ${JSON.stringify(OPENING_SCENES)};
  const CLOSING_HOOKS = ${JSON.stringify(CLOSING_HOOKS)};
  const TITLES = ${JSON.stringify(chapters.map((c) => c.title))};

  function getChapter(num) {
    const n = Math.max(1, Math.min(1000, Math.floor(num)));
    const volIdx = Math.floor((n - 1) / 100);
    const v = VOLUMES[volIdx];
    const offset = (n - 1) % 100;
    const arcIdx = Math.floor(offset / 10);
    const beatIdx = offset % 10;
    const arcName = v.arcs[arcIdx];
    const beat = ARC_BEATS[beatIdx];
    const openScene = OPENING_SCENES[(n * 7 + arcIdx * 3) % OPENING_SCENES.length];
    const closeHook = CLOSING_HOOKS[(n * 5 + beatIdx * 2) % CLOSING_HOOKS.length];
    const realm = offset < 50 ? v.realmStart : v.realmEnd;
    const isArcFinale = beatIdx === 9;
    const isVolFinale = offset === 99;

    const p1 = \`\${openScene} Tại \${v.zone}, hành trình thuộc "\${v.name}" (Tiểu hồi \${arcName}) bước sang trang mới khi \${beat.hook}. Lúc này, tu vi của ngươi đã chạm ngưỡng \${realm}, chân nguyên trong kinh mạch cuộn chảy dồi dào hơn bao giờ hết.\`;
    const p2 = \`Đồng hành bên cạnh, \${v.leadNpc} khẽ nheo mắt quan sát tứ phía rồi cất giọng trầm ổn: "Phía trước chính là lãnh địa của \${v.rival}, chúng đang nhắm tới bí mật liên quan đến \${v.artifact}. Đạo hữu hãy giữ vững kiếm tâm, tuyệt đối không được khinh địch!" Nghe lời nhắc nhở, ngươi liền \${beat.action}.\`;
    const p3 = isVolFinale
      ? \`Thời khắc quyết định của cả Quyển \${v.vol} đã điểm! \${v.boss} gầm lên rung chuyển trời đất, tung ra đại chiêu phủ kín chiến trường. Ngươi đạp Phi Kiếm vút lên không trung, hợp nhất \${v.skill} cùng uy lực của \${v.artifact}, giáng một đòn kinh thiên động địa đánh tan màn ma khí, chính thức đột phá lên \${v.realmEnd}!\`
      : (isArcFinale
        ? \`Trận chiến khép lại tiểu hồi \${arcName} diễn ra vô cùng mãn nhãn. Bằng chuỗi liên kích \${v.skill} sắc bén cùng sự phối hợp ăn ý của Tiên Sủng, ngươi hóa giải hoàn toàn sát chiêu của \${v.rival}, thu về bảo rương linh thạch và một mảnh manh mối quý giá dẫn thẳng tới sào huyệt \${v.boss}.\`
        : \`Giữa làn linh quang rực rỡ, ngươi thi triển \${v.skill} — từng luồng kiếm khí và lôi quang đan xen nhau dội thẳng vào đội hình \${v.rival}. Mỗi bước lướt Thân Pháp đều chính xác đến từng tấc, vừa né gọn vòng công kích nguy hiểm vừa tích tụ thêm một tầng đạo ý thuần khiết.\`);

    return {
      number: n,
      volume: v.vol,
      volumeName: v.name,
      arc: arcName,
      beat: beat.tag,
      zone: v.zone,
      realm,
      npc: v.leadNpc,
      title: TITLES[n - 1],
      paragraphs: [p1, p2, p3, closeHook],
    };
  }

  function search(keyword, limit = 30) {
    const q = String(keyword || "").trim().toLowerCase();
    const out = [];
    for (let i = 0; i < TITLES.length; i++) {
      const chNum = i + 1;
      if (!q || TITLES[i].toLowerCase().includes(q) || String(chNum) === q) {
        out.push({ number: chNum, volume: Math.floor(i / 100) + 1, title: TITLES[i] });
        if (out.length >= limit) break;
      }
    }
    return out;
  }

  return { totalChapters: 1000, volumes: VOLUMES, titles: TITLES, getChapter, search };
})();
`;
fs.writeFileSync(OUT_BROWSER_JS, browserModule, "utf8");

console.log(`✅ Built 1,000-Chapter Xianxia Novel successfully!`);
console.log(`   Chapters     : ${chapters.length} (Unique titles: ${titleSet.size})`);
console.log(`   Total Words  : ~${totalWords.toLocaleString("en-US")} words across 10 Volumes`);
console.log(`   Markdown Dir : ${OUT_NOVEL_DIR}`);
console.log(`   In-Game Mod  : ${OUT_BROWSER_JS} (${(Buffer.byteLength(browserModule, "utf8") / 1024).toFixed(1)} KB)`);
