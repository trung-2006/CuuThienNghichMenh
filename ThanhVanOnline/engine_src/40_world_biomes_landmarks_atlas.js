// ============================================================================
// MODULE 40: 20-LANDMARK OPEN-WORLD ATLAS, WAYPOINTS & EXPLORATION DISCOVERY
// Complete Xianxia Geography spanning all 4 Painted Continents
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_WorldAtlas = (() => {
  const LANDMARKS = [
    { id: "lm_01", biome: 0, name: "Quảng Trường Bát Quái Hoàng Thành", x: 896,  y: 1390, lv: 100, tpCost: 0,   safe: true,  lore: "Trái tim của Thanh Vân Hoàng Thành, nơi đặt Truyền Tống Trận thông tứ hải." },
    { id: "lm_02", biome: 0, name: "Lầu Vạn Bảo Các",                   x: 665,  y: 1470, lv: 100, tpCost: 0,   safe: true,  lore: "Tụ hội bảo vật thiên hạ do Tô Vân Ninh chưởng quản." },
    { id: "lm_03", biome: 0, name: "Võ Đài Huyết Chiến",                x: 1130, y: 1470, lv: 100, tpCost: 0,   safe: true,  lore: "Nơi Long Thương tuyển chọn anh hào và tổ chức tỷ võ Bang Hội." },
    { id: "lm_04", biome: 0, name: "Cổng Bí Cảnh Cửu Trọng",            x: 1110, y: 1295, lv: 105, tpCost: 0,   safe: true,  lore: "Khe nứt hư không dẫn thẳng vào Tháp Thí Luyện 10 Tầng." },
    { id: "lm_05", biome: 1, name: "Cầu Đá Suối Ngọc Thanh Vân",        x: 896,  y: 1020, lv: 110, tpCost: 15,  safe: false, lore: "Cây cầu cổ bắc qua dòng linh tuyền nối nội thành với rừng trúc." },
    { id: "lm_06", biome: 1, name: "Rừng Đào Ngoại Thành",              x: 540,  y: 680,  lv: 120, tpCost: 20,  safe: false, lore: "Hoa đào rơi quanh năm nhưng ẩn giấu bầy Thanh Vân Ma Lang." },
    { id: "lm_07", biome: 1, name: "Tế Đàn Độ Kiếp Cổ Xưa",             x: 896,  y: 340,  lv: 145, tpCost: 25,  safe: false, lore: "Đài đá tám cột trên đỉnh núi, nơi các tiền bối dẫn Thiên Lôi Độ Kiếp." },
    { id: "lm_08", biome: 1, name: "Hang Ổ Lang Vương",                 x: 1380, y: 540,  lv: 160, tpCost: 30,  safe: false, lore: "Lãnh địa của Lang Vương Ngoại Thành." },

    { id: "lm_09", biome: 2, name: "Cổng Đá Huyền Trúc Bí Cảnh",        x: 2680, y: 1540, lv: 165, tpCost: 35,  safe: false, lore: "Màn sương xanh dày đặc bao phủ khu rừng trúc cổ nghìn năm." },
    { id: "lm_10", biome: 2, name: "Cầu Rêu Băng Tuyền",                x: 2680, y: 1120, lv: 185, tpCost: 40,  safe: false, lore: "Ranh giới chuyển giao giữa rừng trúc xanh và thung lũng băng giá." },
    { id: "lm_11", biome: 2, name: "Hồ Ly Mê Trận",                     x: 2240, y: 1280, lv: 205, tpCost: 45,  safe: false, lore: "Nơi Yêu Hồ Trúc Lâm giăng ảo ảnh mê hoặc tán tu lạc bước." },
    { id: "lm_12", biome: 3, name: "Thung Lũng Băng Tinh",              x: 3120, y: 740,  lv: 235, tpCost: 55,  safe: false, lore: "Tinh thể băng nghìn năm phát sáng màu lam dịu dưới ánh sao." },
    { id: "lm_13", biome: 3, name: "Di Tích Hàn Băng Cổ Cung",          x: 2680, y: 380,  lv: 270, tpCost: 65,  safe: false, lore: "Cố hương thất lạc của Tô Vân Ninh, nơi Băng Cung Trưởng Lão canh giữ." },

    { id: "lm_14", biome: 4, name: "Cầu Rồng Dung Nham",                x: 896,  y: 2680, lv: 295, tpCost: 75,  safe: false, lore: "Cây cầu đá khắc rồng bắc ngang biển dung nham sôi sục." },
    { id: "lm_15", biome: 4, name: "Đài Bát Quái Xích Diễm",            x: 896,  y: 2180, lv: 325, tpCost: 85,  safe: false, lore: "Trận đồ hỏa ma khổng lồ nơi Viêm Đế Cổ Mộ ngự trị." },
    { id: "lm_16", biome: 4, name: "Hẻm Núi Hắc Viêm",                  x: 420,  y: 2880, lv: 345, tpCost: 90,  safe: false, lore: "Nơi rèn nên những thanh Huyết Sát Đao khét tiếng giang hồ." },

    { id: "lm_17", biome: 5, name: "Bậc Thang Ngân Hà Cửu Thiên",       x: 2680, y: 3250, lv: 360, tpCost: 110, safe: false, lore: "Con đường bạch ngọc lơ lửng giữa biển mây và dải ngân hà." },
    { id: "lm_18", biome: 5, name: "Vòng Tròn Thần Tướng",              x: 2680, y: 2740, lv: 420, tpCost: 130, safe: false, lore: "Nơi Thiên Binh Cổ Thần tuần tra ngăn kẻ phàm bước lên thiên đình." },
    { id: "lm_19", biome: 5, name: "Cung Điện Bạch Ngọc Chí Tôn",       x: 2680, y: 2320, lv: 520, tpCost: 150, safe: false, lore: "Ngai vàng Cửu Thiên và trận địa quyết chiến Cổ Long Hỗn Nguyên!" },
    { id: "lm_20", biome: 5, name: "Đài Quan Tinh Hỗn Nguyên",          x: 3180, y: 2220, lv: 600, tpCost: 180, safe: false, lore: "Điểm cao nhất của Tam Giới, tương truyền chạm tới cánh cửa Đại La." },
  ];

  class WorldAtlasEngine {
    constructor() {
      this.discovered = new Set(["lm_01", "lm_02", "lm_03", "lm_04"]);
    }

    checkDiscovery(x, y, radius = 160) {
      const newly = [];
      for (const lm of LANDMARKS) {
        if (this.discovered.has(lm.id)) continue;
        if (Math.hypot(lm.x - x, lm.y - y) <= radius) {
          this.discovered.add(lm.id);
          newly.push(lm);
        }
      }
      return newly;
    }

    getNearestLandmark(x, y) {
      let best = LANDMARKS[0], bestD = Infinity;
      for (const lm of LANDMARKS) {
        const d = Math.hypot(lm.x - x, lm.y - y);
        if (d < bestD) { bestD = d; best = lm; }
      }
      return { landmark: best, distance: Math.round(bestD) };
    }

    getFastTravelList() {
      return LANDMARKS.map((lm) => ({ ...lm, unlocked: this.discovered.has(lm.id) }));
    }

    getDiscoveryProgress() {
      return {
        discovered: this.discovered.size,
        total: LANDMARKS.length,
        pct: Math.round((this.discovered.size / LANDMARKS.length) * 100),
      };
    }
  }

  return { LANDMARKS, WorldAtlasEngine };
})();
