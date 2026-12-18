// ============================================================================
// MODULE 41: CONTEXT-AWARE NPC CONVERSATION, RUMOR MILL & DYNAMIC GREETINGS
// Reacts live to Realm, Affinity Tier, Time of Day (Night Secrets) & Weather!
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_NpcSpeech = (() => {
  const { PRNG } = TVK_Math;

  const GREETING_BANKS = {
    tanmoc: {
      low: [
        "Đạo hữu mới nhập môn, nhớ luyện chiêu trên Mộc Nhân để nắm vững nhịp xuất kiếm.",
        "Thanh Vân Hoàng Thành tuy yên bình, nhưng ngoài cổng Bắc Ma Lang đã bắt đầu lộng hành.",
        "Kiếm đạo cốt ở chữ Tĩnh. Đừng ham sát phạt mà quên tích 36 Chu Thiên Cảm Khí.",
      ],
      mid: [
        "Khí tức trên người đạo hữu đã tinh thuần hơn trước rất nhiều! Hôm nào rảnh ta cùng uống chén Trà Thanh Vân nhé.",
        "Mỗi khi gió lạnh thổi từ Huyền Trúc về, vết thương cũ trên thanh tàn kiếm của ta lại nhói lên...",
        "Đạo hữu có thấy trên thanh kiếm của ta khắc hai chữ 'Nghịch Mệnh'? Đợi ngươi đạt Sinh Tử Chi Giao, ta sẽ kể ngọn ngành.",
      ],
      high: [
        "Gặp được truyền nhân như đạo hữu, ba trăm năm ẩn cư tại Hoàng Thành này quả không uổng phí!",
        "Nếu Cổ Long thực sự phá ấn, thanh Thanh Vân Tổ Sư Kiếm này nhất định sẽ đồng hành cùng ngươi chiến tới hơi thở cuối cùng!",
      ],
      night: [
        "(Đêm khuya) Gió đêm Giờ Tý mang theo hàn khí từ Cửu Thiên... Đạo hữu cũng không ngủ được sao?",
      ],
    },
    vanbao: {
      low: [
        "Hoan nghênh quang lâm Vạn Bảo Các! Đan dược, bảo rương hay quà tặng hảo cảm đều có đủ cả.",
        "Nếu săn được trang bị dư thừa, đạo hữu có thể mang lên Hoán Bảo Đài [G] giao dịch cùng tu sĩ toàn khu.",
      ],
      mid: [
        "A, là đạo hữu! Ta vừa giữ lại mấy bình Băng Tâm Liên Trà ngon nhất, mời đạo hữu ngồi nghỉ chân một lát.",
        "Đạo hữu từng tới Di Tích Hàn Băng Cổ Cung chưa? Nếu nhặt được mảnh dây đàn cổ nào, xin hãy báo cho ta biết nhé...",
      ],
      high: [
        "Ở Hoàng Thành đông đúc này, chỉ khi nói chuyện cùng đạo hữu ta mới thấy lòng bình yên như trở về cố hương.",
        "Tín vật Băng Cung ta đã giao cho đạo hữu rồi. Dù đại kiếp ập đến, Vạn Bảo Các mãi là hậu phương vững chắc của ngươi!",
      ],
      night: [
        "(Đêm khuya trên cầu đá) Ánh trăng phản chiếu xuống suối ngọc... rất giống mặt hồ đóng băng ở cố hương năm xưa.",
      ],
    },
    thienco: {
      low: [
        "Thiên cơ bất khả lộ, nhưng Tinh Bàn xoay chuyển đã báo hiệu thời đại mới bắt đầu.",
        "Bấm [M] để quan sát Tứ Đại Lục — khi cần thiết, ta có thể xoay chuyển Seed tạo lại toàn bộ địa mạch!",
      ],
      mid: [
        "Thú vị thay! Quỹ đạo sao mệnh của đạo hữu hoàn toàn thoát khỏi số mệnh vốn có của Tam Giới!",
        "Trong Cửu Trọng Bí Cảnh [F] ẩn giấu 10 tầng thử thách, mỗi tầng đều là một mảnh ghép ký ức của trận chiến 300 năm trước.",
      ],
      high: [
        "Quả nhiên ngươi chính là 'Nghịch Mệnh Giả' mà ta chờ đợi suốt ba kỷ nguyên! Tinh Bàn này nay phó thác cho ngươi.",
      ],
      night: [
        "(Đêm khuya quan tinh) Nhìn kìa! Sao Phá Quân đang rực đỏ phía Thượng Giới — Cổ Long sắp thức tỉnh hoàn toàn rồi!",
      ],
    },
    vodai: {
      low: [
        "Muốn mạnh lên thì đừng chỉ ngồi trong thành! Ra Võ Đài khiêu chiến PK hoặc bước vào Tháp Thí Luyện ngay!",
        "Gia nhập một trong Tứ Đại Tông Môn sẽ giúp lực chiến của ngươi tăng vọt!",
      ],
      mid: [
        "Khá lắm! Đòn đánh vừa rồi trên Mộc Nhân của ngươi có lực sát thương khiến cả Võ Đài phải ngoái nhìn!",
        "Có mang theo Huyết Long Liệt Tửu không? Uống một chén rồi ta chỉ ngươi cách né vòng đỏ AoE của Boss!",
      ],
      high: [
        "Ha ha ha! Từ nay ngươi là huynh đệ sinh tử của Long Thương ta! Ra trận Xích Diễm hay Thượng Giới, ta luôn kề vai sát cánh!",
      ],
      night: [
        "(Đêm khuya tửu quán) Ba trăm năm trước, anh em Huyết Chiến Đường đã ngã xuống giữ cửa Xích Diễm... Chén rượu này ta kính họ!",
      ],
    },
  };

  const TAVERN_RUMORS = [
    "Nghe đồn vào Giờ Tý, Lạc Vô Trần thường ra cổng Bắc canh gác và tiết lộ bí mật về thanh tàn kiếm.",
    "Tô Vân Ninh rất thích Băng Tâm Liên Hoa — tặng đúng quà yêu thích giúp tăng vọt +35 điểm Hảo Cảm!",
    "Đạt Hảo Cảm 100 (Sinh Tử Chi Giao) với cả 4 NPC sẽ mở khóa 4 món Trang Bị Thần Thoại ẩn không thể mua ở bất kỳ đâu!",
    "Khi Boss hiện vòng tròn đỏ trên mặt đất, hãy bấm nhanh [Shift] để Lướt né toàn bộ sát thương chí mạng!",
    "Bấm [V] để Ngự Kiếm Phi Hành tăng tốc độ di chuyển cực nhanh khi đi mở Rương Bảo Vật trên bản đồ!",
    "Tổ hợp chiêu [1 → 3 → 5] kích hoạt Thanh Vân Kiếm Trận Cộng Hưởng gây thêm +35% sát thương!",
  ];

  class NpcConversationEngine {
    constructor(seed = 1234) {
      this.rng = new PRNG(seed);
    }

    getContextualGreeting(npcId, { affinity = 10, hour = 10, weatherId = "clear" } = {}) {
      const bank = GREETING_BANKS[npcId] || GREETING_BANKS.tanmoc;
      const isNight = hour >= 21 || hour < 5;
      if (isNight && bank.night && this.rng.chance(0.65)) {
        return { text: this.rng.pick(bank.night), isNightSecret: true };
      }
      const pool = affinity >= 100 ? bank.high : (affinity >= 30 ? bank.mid : bank.low);
      let line = this.rng.pick(pool);
      if (weatherId === "eclipse") line += " (Cẩn thận! Huyết Nguyệt đang lên, ma khí ngoài thành tăng mạnh!)";
      return { text: line, isNightSecret: false };
    }

    getRandomRumor() {
      return this.rng.pick(TAVERN_RUMORS);
    }
  }

  return { GREETING_BANKS, TAVERN_RUMORS, NpcConversationEngine };
})();
