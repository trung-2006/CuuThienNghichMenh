// ============================================================================
// MODULE 31: 40 OPEN-WORLD KỲ NGỘ (DESTINY ENCOUNTERS) & KARMA DIRECTOR
// Interactive branching world events triggered while exploring the 4 Realms
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Encounters = (() => {
  const { PRNG } = TVK_Math;

  const DESTINY_EVENTS = [
    {
      id: "enc_01", biome: 0, title: "Lão Ăn Mày Trước Cổng Vạn Bảo Các",
      prompt: "Một lão đạo sĩ áo rách ngồi cạnh đèn đá, xin bạn một chén Trà Thanh Vân để giải hàn.",
      choices: [
        { text: "Tặng trà và 30 Linh Thạch", costGold: 30, reward: { exp: 220, atk: 4, affinity: { npc: "tanmoc", pts: 8 } }, outcome: "Lão cười khà khà, vạch một đường kiếm khí lên đất giúp bạn ngộ ra 1 tia kiếm ý (+4 ATK)!" },
        { text: "Bỏ qua đi thẳng", costGold: 0, reward: { exp: 20 }, outcome: "Bạn quay bước đi, chỉ nghe tiếng thở dài vọng theo trong gió." },
      ],
    },
    {
      id: "enc_02", biome: 1, title: "Gốc Đào Cổ Khắc Kiếm Quyết",
      prompt: "Dưới gốc đào cổ ngoài thành, bạn thấy ba nét kiếm chém sâu vào thân cây tỏa ánh lam mờ ảo.",
      choices: [
        { text: "Ngồi xuống cảm ngộ kiếm ý", reward: { qi: 12, exp: 180, atk: 3 }, outcome: "Một luồng kiếm khí mát lạnh nhập vào kinh mạch (+12 Chu Thiên, +3 ATK)!" },
        { text: "Cạo lớp rêu tìm bảo vật giấu kín", reward: { gold: 140 }, outcome: "Bạn nhặt được túi linh thạch cũ của tán tu để lại (+140◈)." },
      ],
    },
    {
      id: "enc_03", biome: 1, title: "Thương Đội Bị Ma Lang Vây Khốn",
      prompt: "Xe chở linh dược của Vạn Bảo Các bị gãy bánh giữa đường, bầy Ma Lang đang kéo tới!",
      choices: [
        { text: "Rút kiếm hộ tống thương đội về thành", reward: { gold: 180, exp: 240, affinity: { npc: "vanbao", pts: 12 } }, outcome: "Tô Vân Ninh đích thân cảm tạ bạn (+12♥ Hảo Cảm, +180◈)!" },
        { text: "Nhặt nhanh bình đan dược rơi rồi rút lui", reward: { gold: 90 }, outcome: "Bạn thu được ít linh thạch nhưng mất duyên với Vạn Bảo Các." },
      ],
    },
    {
      id: "enc_04", biome: 2, title: "Hồ Ly Trắng Mắc Bẫy Trúc Lâm",
      prompt: "Một con Linh Hồ trắng nhỏ bị kẹt chân trong lưới trận pháp cổ giữa rừng trúc.",
      choices: [
        { text: "Phá lưới cứu Linh Hồ và băng bó", reward: { exp: 260, hp: 45, affinity: { npc: "vanbao", pts: 10 } }, outcome: "Linh Hồ cúi đầu tạ ơn, để lại một viên nội đan thanh khiết (+45 HP vĩnh viễn)!" },
        { text: "Thu lấy lưới trận pháp cổ đem bán", reward: { gold: 160 }, outcome: "Bạn bán được mảnh lưới cũ nhưng cảm thấy sát khí nhẹ quanh thân." },
      ],
    },
    {
      id: "enc_05", biome: 2, title: "Bàn Cờ Tiên Nhân Giữa Rừng Trúc",
      prompt: "Trên phiến đá xanh phủ sương có một ván cờ vây dở dang, quân cờ trắng đen tỏa linh quang.",
      choices: [
        { text: "Đặt một nước cờ phá thế trận", reward: { qi: 18, exp: 310, affinity: { npc: "thienco", pts: 12 } }, outcome: "Ván cờ bùng sáng! Thiên Cơ Lão Nhân truyền âm khen ngợi (+12♥, +18 Chu Thiên)!" },
        { text: "Quan sát từ xa ghi nhớ thế trận", reward: { exp: 160, def: 4 }, outcome: "Tâm cảnh thêm vững vàng (+4 Phòng Thủ)." },
      ],
    },
    {
      id: "enc_06", biome: 3, title: "Hàn Băng Cổ Bi Bị Phong Ấn",
      prompt: "Giữa thung lũng tuyết rơi, một tấm bia băng khắc chữ cổ của Hàn Băng Cổ Cung đang rung chuyển.",
      choices: [
        { text: "Truyền Chân Nguyên giữ vững bia băng", reward: { hp: 80, exp: 380, affinity: { npc: "vanbao", pts: 15 } }, outcome: "Hàn khí dịu lại, ký ức Cổ Cung hiện lên (+80 HP vĩnh viễn, +15♥ Tô Vân Ninh)!" },
        { text: "Dùng binh khí chém vỡ lấy Băng Tinh", reward: { gold: 320, atk: 5 }, outcome: "Bạn thu được khối Băng Tinh quý giá (+320◈, +5 ATK)." },
      ],
    },
    {
      id: "enc_07", biome: 3, title: "Tàn Hồn Kiếm Khách Tuyết Sơn",
      prompt: "Một bóng áo trắng mờ ảo giữa cơn bão tuyết mời bạn tiếp ba chiêu kiếm của ông ta.",
      choices: [
        { text: "Chấp nhận tỷ thí ba chiêu!", reward: { atk: 10, exp: 420, affinity: { npc: "tanmoc", pts: 12 } }, outcome: "Ba chiêu giao phong sáng rực cả thung lũng! Kiếm ý đại tiến (+10 ATK)!" },
        { text: "Kính lễ bái biệt tiền bối", reward: { qi: 15, exp: 190 }, outcome: "Tiền bối gật đầu ban cho một luồng linh khí tinh thuần." },
      ],
    },
    {
      id: "enc_08", biome: 4, title: "Lò Luyện Đan Cổ Bên Bờ Dung Nham",
      prompt: "Một chiếc đỉnh đồng ba chân vẫn đang bốc khói tím giữa biển dung nham Xích Diễm.",
      choices: [
        { text: "Mở nắp đỉnh lấy linh đan", reward: { atk: 12, hp: 60, exp: 460 }, outcome: "Một viên Xích Diễm Bảo Đan bay vào tay bạn (+12 ATK, +60 HP)!" },
        { text: "Thu thập Hỏa Tinh xung quanh đỉnh", reward: { gold: 420 }, outcome: "Bạn gom được lượng lớn Hỏa Tinh (+420◈)." },
      ],
    },
    {
      id: "enc_09", biome: 4, title: "Chiến Thư Của Ma Tướng Huyết Sát",
      prompt: "Một lá chiến thư đỏ rực cắm trên thanh hắc thương chắn ngang cầu rồng Xích Diễm.",
      choices: [
        { text: "Xé chiến thư nghênh chiến trực diện!", reward: { atk: 14, exp: 520, affinity: { npc: "vodai", pts: 15 } }, outcome: "Võ Đài Sứ Long Thương nghe tin vô cùng phấn khích (+15♥, +14 ATK)!" },
        { text: "Ghi chép trận đồ ma quân gửi về Hoàng Thành", reward: { gold: 340, exp: 280 }, outcome: "Hoàng Thành ban thưởng công trạng trinh sát (+340◈)." },
      ],
    },
    {
      id: "enc_10", biome: 5, title: "Vảy Rồng Hỗn Nguyên Rơi Từ Cửu Thiên",
      prompt: "Một mảnh long lân tím vàng rực sáng đang lơ lửng bên lan can Cung Điện Bạch Ngọc.",
      choices: [
        { text: "Luyện hóa Long Lân vào Đan Điền", reward: { atk: 20, hp: 140, exp: 750 }, outcome: "Long lực cuộn trào khắp kinh mạch! Thực lực tăng vọt (+20 ATK, +140 HP)!" },
        { text: "Dâng mảnh Long Lân cho Thiên Cơ Lão Nhân", reward: { gold: 650, affinity: { npc: "thienco", pts: 20 } }, outcome: "Thiên Cơ Lão Nhân tìm ra nhược điểm Cổ Long (+20♥, +650◈)!" },
      ],
    },
    {
      id: "enc_11", biome: 0, title: "Khúc Sáo Đêm Trên Cầu Đá",
      prompt: "Tiếng sáo trúc thanh tao vang lên dưới ánh trăng tại Hoàng Thành, khiến linh khí xung quanh dịu lại.",
      choices: [
        { text: "Ngồi nghe hết khúc sáo và điều tức", reward: { qi: 16, exp: 160 }, outcome: "Tâm thần thanh tĩnh, Chu Thiên vận chuyển tự nhiên (+16 Chu Thiên)." },
        { text: "Hòa kiếm vũ theo tiếng sáo", reward: { atk: 6, exp: 210 }, outcome: "Nhạc và kiếm hòa làm một, chiêu thức thêm linh hoạt (+6 ATK)." },
      ],
    },
    {
      id: "enc_12", biome: 1, title: "Dược Sư Lạc Đường",
      prompt: "Một đệ tử Dược Vương Cốc đang tìm Thanh Vân Linh Thảo trước khi trời tối.",
      choices: [
        { text: "Chia sẻ bản đồ & dẫn đường về thành", reward: { gold: 150, hp: 40, exp: 200 }, outcome: "Dược sư tặng bạn 1 bình linh dịch dưỡng thể (+40 HP, +150◈)." },
        { text: "Trao đổi dược liệu lấy Linh Thạch", reward: { gold: 240 }, outcome: "Giao dịch song phương vui vẻ (+240◈)." },
      ],
    },
    {
      id: "enc_13", biome: 2, title: "Suối Linh Tuyền Ẩn Sau Thác Nước",
      prompt: "Đằng sau màn sương rừng trúc là một hồ nước xanh ngọc tỏa hơi ấm kỳ lạ.",
      choices: [
        { text: "Ngâm mình tẩy tủy kinh mạch", reward: { hp: 90, def: 6, qi: 14 }, outcome: "Tạp chất trong cơ thể tan biến (+90 HP, +6 DEF, +14 Chu Thiên)!" },
        { text: "Đựng nước Linh Tuyền mang đi bán", reward: { gold: 280 }, outcome: "Vạn Bảo Các thu mua giá cao (+280◈)." },
      ],
    },
    {
      id: "enc_14", biome: 3, title: "Băng Liên Nghìn Năm Nở Rộ",
      prompt: "Đúng lúc tuyết ngừng rơi, một đóa Băng Tâm Liên khổng lồ hé nở trên mỏm đá cheo leo.",
      choices: [
        { text: "Dùng Thân Pháp hái nguyên vẹn tặng Tô Vân Ninh", reward: { exp: 360, affinity: { npc: "vanbao", pts: 22 } }, outcome: "Tô Vân Ninh xúc động vô cùng (+22♥ Hảo Cảm)!" },
        { text: "Hấp thụ hàn khí trực tiếp từ nhụy sen", reward: { atk: 9, hp: 70 }, outcome: "Chân nguyên trở nên tinh thuần (+9 ATK, +70 HP)." },
      ],
    },
    {
      id: "enc_15", biome: 4, title: "Huyết Tế Cổ Trận Chưa Hoàn Thành",
      prompt: "Bọn ma tu đang vẽ dở một đại trận hút linh mạch giữa hẻm núi dung nham.",
      choices: [
        { text: "Đánh sập trận nhãn ngay lập tức!", reward: { gold: 380, exp: 480, affinity: { npc: "vodai", pts: 14 } }, outcome: "Ma trận sụp đổ! Danh tiếng chính đạo vang xa (+14♥ Long Thương, +380◈)!" },
        { text: "Hấp thụ ngược linh khí trong trận đồ", reward: { atk: 15, qi: 20 }, outcome: "Lực lượng tăng mạnh (+15 ATK, +20 Chu Thiên)!" },
      ],
    },
    {
      id: "enc_16", biome: 5, title: "Chiếc Gương Chiếu Quá Khứ Tam Giới",
      prompt: "Mặt gương bạch ngọc trên Thượng Giới phản chiếu trận đại chiến 300 năm trước.",
      choices: [
        { text: "Quan sát kiếm pháp năm xưa của Lạc Vô Trần", reward: { atk: 18, exp: 640, affinity: { npc: "tanmoc", pts: 18 } }, outcome: "Bạn lĩnh ngộ tuyệt học thất truyền (+18 ATK, +18♥ Lạc Vô Trần)!" },
        { text: "Tìm sơ hở của Cổ Long Hỗn Nguyên", reward: { exp: 680, hp: 120, affinity: { npc: "thienco", pts: 16 } }, outcome: "Bạn thấu hiểu quỹ đạo công kích của Cổ Long (+120 HP, +16♥)!" },
      ],
    },
  ];

  class DestinyEncounterDirector {
    constructor(seed = 2026) {
      this.rng = new PRNG(seed);
      this.cooldownSec = 45;
      this.completedIds = new Set();
      this.activeEncounter = null;
      this.history = [];
    }

    triggerForBiome(biomeId) {
      const pool = DESTINY_EVENTS.filter((e) => e.biome === biomeId);
      const chosen = pool.length ? this.rng.pick(pool) : this.rng.pick(DESTINY_EVENTS);
      this.activeEncounter = { ...chosen, triggeredAt: Date.now() };
      return this.activeEncounter;
    }

    resolveChoice(choiceIndex, walletGold = 9999) {
      if (!this.activeEncounter) return { ok: false, reason: "NO_ACTIVE_ENCOUNTER" };
      const ch = this.activeEncounter.choices[choiceIndex];
      if (!ch) return { ok: false, reason: "INVALID_CHOICE" };
      if (ch.costGold && walletGold < ch.costGold) return { ok: false, reason: "LOW_GOLD", cost: ch.costGold };

      const enc = this.activeEncounter;
      this.completedIds.add(enc.id);
      this.history.push({ id: enc.id, title: enc.title, choice: ch.text, ts: Date.now() });
      this.activeEncounter = null;
      return { ok: true, costSpent: ch.costGold || 0, reward: ch.reward || {}, outcome: ch.outcome };
    }

    update(dt, biomeId) {
      if (this.activeEncounter) return null;
      this.cooldownSec -= dt;
      if (this.cooldownSec <= 0) {
        this.cooldownSec = 75 + this.rng.range(0, 60);
        return this.triggerForBiome(biomeId);
      }
      return null;
    }
  }

  return { DESTINY_EVENTS, DestinyEncounterDirector };
})();
