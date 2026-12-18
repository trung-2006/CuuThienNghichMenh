// ============================================================================
// THANH VÂN KÝ ONLINE — COMPLETE STORYLINE, NPC AFFINITY & 8 HIDDEN QUESTS
// 5 Main Story Chapters (10 Main Quests) + 4 Core NPCs + Affinity Gifts +
// Heart-to-Heart Choices + 8 Secret Affinity-Gated Quests!
// ============================================================================

window.TVK_STORY = (() => {
  const AFFINITY_TIERS = [
    { min: 0,   name: "Sơ Quen",          color: "#96a5be" },
    { min: 30,  name: "Thân Thiện",       color: "#52e89d" },
    { min: 60,  name: "Tri Kỷ",           color: "#5ee8ff" },
    { min: 100, name: "Sinh Tử Chi Giao", color: "#ffd45e" },
    { min: 150, name: "Truyền Nhân / Đạo Lữ", color: "#ff78c4" },
  ];

  function getAffinityTier(val) {
    let cur = AFFINITY_TIERS[0];
    for (const t of AFFINITY_TIERS) if (val >= t.min) cur = t;
    return cur;
  }

  // 4 Affinity Gifts (dropped from monsters/bosses & sold at Vạn Bảo Các!)
  const GIFTS = [
    { id: "gift_tea",    kind: "gift", name: "Trà Thanh Vân Tuyết", desc: "Danh trà ủ sương sớm Thanh Vân (+20 Hảo Cảm; +35 cho Lạc Vô Trần)", rarity: 2, icon: "mpPot",    cost: 65, basePts: 20, favNpc: "tanmoc" },
    { id: "gift_lotus",  kind: "gift", name: "Băng Tâm Liên Hoa",   desc: "Sen băng nghìn năm tỏa hương thanh khiết (+20 Hảo Cảm; +35 cho Tô Vân Ninh)", rarity: 3, icon: "lotus",    cost: 85, basePts: 20, favNpc: "vanbao" },
    { id: "gift_jade",   kind: "gift", name: "Cổ Ngọc Thiên Cơ",    desc: "Mảnh ngọc khắc tinh đồ thượng cổ (+20 Hảo Cảm; +35 cho Thiên Cơ Lão Nhân)", rarity: 3, icon: "pendant",  cost: 85, basePts: 20, favNpc: "thienco" },
    { id: "gift_wine",   kind: "gift", name: "Huyết Long Liệt Tửu", desc: "Rượu mạnh ủ từ linh quả Xích Diễm (+20 Hảo Cảm; +35 cho Võ Đài Sứ)", rarity: 3, icon: "hpPot",    cost: 85, basePts: 20, favNpc: "vodai" },
  ];

  // 4 Core Story NPCs with Deep Lore, Favorite Gifts & Interactive Dialogue Choices
  const NPC_PROFILES = {
    tanmoc: {
      id: "tanmoc",
      name: "Chấp Sự Lạc Vô Trần",
      title: "Ẩn Thế Kiếm Thủ • Thanh Vân Tông",
      portrait: "/assets/portraits/NPC_LacVoTran.png",
      favGift: "gift_tea",
      bio: "Từng là Đại Sư Huynh kiếm đạo số một của Thanh Vân Tông. Ba trăm năm trước, vì phong ấn vết nứt Cổ Long mà gãy bản mệnh kiếm, ẩn cư làm Chấp Sự dẫn dắt hậu bối.",
      talkQuestion: "Theo đạo hữu, điều gì tạo nên một thanh Tiên Kiếm chân chính?",
      talkChoices: [
        { text: "Kiếm tâm kiên định, giữ đạo bảo vệ thương sinh.", pts: 15, reply: "Ha ha! Đúng ý ta lắm! Kiếm sắc đến đâu mà mất tâm cũng chỉ là sắt vụn. (+15 Hảo Cảm)" },
        { text: "Sát lực vô song, chém hết kẻ ngáng đường.", pts: 6, reply: "Sát khí quá nặng dễ nhập ma... nhưng chí khí cũng không tệ. (+6 Hảo Cảm)" },
      ],
    },
    vanbao: {
      id: "vanbao",
      name: "Tô Vân Ninh",
      title: "Chủ Vạn Bảo Các • Hậu Duệ Băng Cung",
      portrait: "/assets/portraits/NPC_ToVanNinh.png",
      favGift: "gift_lotus",
      bio: "Chưởng quỹ tài sắc vẹn toàn của Vạn Bảo Các. Ít ai biết nàng là Thánh Nữ cuối cùng của Hàn Băng Cổ Cung, ẩn mình giữa Hoàng Thành để tìm lại Cổ Cầm Băng Phách.",
      talkQuestion: "Đạo hữu có tin trên đời có bảo vật quý hơn vạn viên Linh Thạch không?",
      talkChoices: [
        { text: "Đó là tấm lòng tri kỷ và lời hẹn không đổi dưới ánh trăng.", pts: 15, reply: "Tô Vân Ninh khẽ mỉm cười, má ửng hồng: 'Đạo hữu thật khác với những kẻ chỉ biết tranh đoạt...' (+15 Hảo Cảm)" },
        { text: "Chỉ có trang bị Thần Thoại +15 mới là quý nhất!", pts: 6, reply: "Hì, đúng là phong cách của tu sĩ thực dụng! (+6 Hảo Cảm)" },
      ],
    },
    thienco: {
      id: "thienco",
      name: "Thiên Cơ Lão Nhân",
      title: "Người Giữ Thiên Cơ Trận • Cửu Thiên",
      portrait: "/assets/portraits/NPC_ThienCoTu.png",
      favGift: "gift_jade",
      bio: "Lão giả thần bí sống qua ba kỷ nguyên tu chân. Ông nắm giữ Tinh Bàn điều khiển sự dịch chuyển của 4 Đại Lục và canh giữ bí mật về sự thức tỉnh của Cổ Long Hỗn Nguyên.",
      talkQuestion: "Thiên mệnh đã định sẵn hay do chính tay tu sĩ nghịch chuyển?",
      talkChoices: [
        { text: "Tu tiên vốn là nghịch thiên cải mệnh, mệnh tại ta bất tại thiên!", pts: 15, reply: "Lão nhân vuốt râu cười lớn: 'Tốt! Quả nhiên ngươi là biến số mà Tinh Bàn báo mộng!' (+15 Hảo Cảm)" },
        { text: "Thuận theo tự nhiên, không cưỡng cầu.", pts: 8, reply: "Tâm cảnh an hòa cũng là một đại đạo, nhưng đại kiếp sắp tới khó đứng ngoài cuộc. (+8 Hảo Cảm)" },
      ],
    },
    vodai: {
      id: "vodai",
      name: "Võ Đài Sứ Long Thương",
      title: "Chiến Thần Phá Trận • Huyết Chiến Đường",
      portrait: "/assets/portraits/NPC_LongThuong.png",
      favGift: "gift_wine",
      bio: "Chiến tướng từng một thương chặn vạn yêu ma tại Xích Diễm Ma Vực. Ông lập Võ Đài tại Hoàng Thành để tuyển chọn cường giả đủ sức cùng ông trảm Cổ Long.",
      talkQuestion: "Nếu trước mặt là ba đại cao thủ vây công, ngươi sẽ làm gì?",
      talkChoices: [
        { text: "Rút kiếm nghênh chiến, lấy máu lửa tôi luyện chiến ý!", pts: 15, reply: "Hảo hán! Khí phách này mới xứng uống chung chén Huyết Long Liệt Tửu với ta! (+15 Hảo Cảm)" },
        { text: "Dùng Thân Pháp [Shift] rút lui chờ thời cơ.", pts: 7, reply: "Biết tiến biết thoái cũng khôn ngoan, nhưng đôi khi phải liều mới đột phá được! (+7 Hảo Cảm)" },
      ],
    },
  };

  // ==================== 5-CHAPTER MAIN STORYLINE (10 QUESTS) ====================
  const MAIN_CHAPTERS = [
    {
      chapter: 1,
      name: "Chương I: Thanh Vân Nhập Thế",
      zone: "Thanh Vân Hoàng Thành",
      summary: "Thiên địa linh khí bỗng loạn động, ấn ký phong ấn Cổ Long rạn nứt. Bạn bước chân vào Thanh Vân Hoàng Thành, bái kiến Chấp Sự Lạc Vô Trần và bắt đầu con đường nghịch mệnh tu tiên.",
      quests: [
        {
          id: "mq_1", title: "1.1 Khai Tâm Thử Kiếm", npc: "tanmoc",
          desc: "Tập luyện 5 chiêu thức lên Mộc Nhân Hoàng Thành để kiểm tra căn cốt.",
          lore: "Lạc Vô Trần nhìn thanh binh khí trong tay bạn: 'Linh căn ngươi rất dị biệt, hãy thử vài chiêu lên Mộc Nhân xem uy lực ra sao!'",
          type: "dummy", need: 5, rewardGold: 180, rewardExp: 180, rewardAffinity: 10,
        },
        {
          id: "mq_2", title: "1.2 Cảm Khí 36 Chu Thiên", npc: "tanmoc",
          desc: "Ngồi thiền [X] hoặc dùng Cảm Khí Đan, sau đó Độ Kiếp đột phá 1 Cảnh Giới.",
          lore: "Lạc Vô Trần truyền khẩu quyết thổ nạp: 'Phàm nhân muốn bước vào tiên đồ, trước hết phải dẫn khí nhập đan điền, vượt qua Thiên Lôi Độ Kiếp đầu tiên!'",
          type: "breakthrough", need: 1, rewardGold: 260, rewardExp: 260, rewardAffinity: 15,
        },
      ],
    },
    {
      chapter: 2,
      name: "Chương II: Bóng Tối Ngoại Thành",
      zone: "Thanh Vân Ngoại Thành",
      summary: "Ma khí từ khe nứt địa mạch tràn ra khiến Yêu Lang nổi loạn ngoài thành, đe dọa đoàn thương buôn của Vạn Bảo Các. Tô Vân Ninh cầu viện bạn ra tay thanh trừ.",
      quests: [
        {
          id: "mq_3", title: "2.1 Thanh Trừ Yêu Lang", npc: "vanbao",
          desc: "Tiêu diệt 6 Yêu Thú tại Thanh Vân Ngoại Thành.",
          lore: "Tô Vân Ninh lo lắng: 'Đoàn xe chở linh dược bị Ma Lang phục kích ngoài cổng Bắc, mong đạo hữu ra tay giải vây!'",
          type: "kill", need: 6, rewardGold: 320, rewardExp: 340, rewardAffinity: 15,
        },
        {
          id: "mq_4", title: "2.2 Thu Hồi Bảo Rương Thất Lạc", npc: "vanbao",
          desc: "Tìm và mở 2 Rương Bảo Vật trên bản đồ Thế Giới Mở.",
          lore: "Tô Vân Ninh cảm kích: 'Vẫn còn hai rương linh thạch rơi lại dọc sông, xin đạo hữu giúp ta thu hồi — bảo vật bên trong toàn bộ tặng đạo hữu!'",
          type: "chest", need: 2, rewardGold: 380, rewardExp: 380, rewardAffinity: 15,
        },
      ],
    },
    {
      chapter: 3,
      name: "Chương III: Huyền Trúc Hàn Băng",
      zone: "Huyền Trúc & Hàn Băng Bí Cảnh",
      summary: "Manh mối về nguồn ma khí dẫn thẳng về Huyền Trúc Bí Cảnh và Hàn Băng Tuyết Sơn. Thiên Cơ Lão Nhân phát hiện trận pháp cổ nơi đây đang bị Yêu Vương phá hủy.",
      quests: [
        {
          id: "mq_5", title: "3.1 Dẹp Loạn Bí Cảnh", npc: "thienco",
          desc: "Hạ gục 8 Yêu Thú bất kỳ để thu thập tàn hồn tinh thạch.",
          lore: "Thiên Cơ Lão Nhân bấm quẻ: 'Linh mạch Huyền Trúc đang suy kiệt, hãy trừ bớt yêu ma để ổn định trận nhãn!'",
          type: "kill", need: 8, rewardGold: 460, rewardExp: 520, rewardAffinity: 15,
        },
        {
          id: "mq_6", title: "3.2 Trảm Thủ Lĩnh Khu Vực", npc: "thienco",
          desc: "Tiêu diệt 1 Thủ Lĩnh Boss Khu Vực trên Thế Giới Mở.",
          lore: "Thiên Cơ Lão Nhân nghiêm giọng: 'Kẻ đứng sau sự hỗn loạn chính là Thủ Lĩnh Yêu Vương! Đạo hữu hãy cẩn thận vòng đỏ AoE và dùng [Shift] lướt né!'",
          type: "boss", need: 1, rewardGold: 620, rewardExp: 680, rewardAffinity: 20,
        },
      ],
    },
    {
      chapter: 4,
      name: "Chương IV: Huyết Chiến Xích Diễm",
      zone: "Xích Diễm Ma Vực & Tháp Thí Luyện",
      summary: "Cửa ngõ Xích Diễm Ma Vực mở toang, ma tu các tông phái tà đạo kéo tới khiêu chiến. Võ Đài Sứ Long Thương kêu gọi bạn bước vào Tháp Thí Luyện và đánh bại kẻ địch PK.",
      quests: [
        {
          id: "mq_7", title: "4.1 Thí Luyện Ma Tháp", npc: "vodai",
          desc: "Vượt qua ít nhất Tầng 1 của Tháp Thí Luyện [F].",
          lore: "Long Thương vỗ vai bạn: 'Muốn sống sót ở Xích Diễm Ma Vực, trước tiên hãy bước vào Cửu Trọng Bí Cảnh [F] thử sức với Ma Tháp!'",
          type: "tower", need: 1, rewardGold: 750, rewardExp: 850, rewardAffinity: 20,
        },
        {
          id: "mq_8", title: "4.2 Đẩy Lùi Ma Tu Tà Đạo", npc: "vodai",
          desc: "Hạ 3 Cao Thủ PK (Thách đấu trong bảng Bang Hội) hoặc hạ 10 Quái Ma Vực.",
          lore: "Long Thương chỉ về phía Võ Đài: 'Đám ma tu Huyết Sát đang khiêu khích ngoài cửa thành, hãy cho chúng biết uy danh của đạo hữu!'",
          type: "pk_or_kill", need: 3, rewardGold: 920, rewardExp: 1050, rewardAffinity: 20,
        },
      ],
    },
    {
      chapter: 5,
      name: "Chương V: Cửu Thiên Nghịch Mệnh",
      zone: "Thượng Giới Cửu Thiên",
      summary: "Phong ấn nghìn năm vỡ tan! Cổ Long Hỗn Nguyên tỉnh giấc trên Cung Điện Bạch Ngọc Thượng Giới. Toàn bộ tu sĩ Thanh Vân hợp lực quyết chiến định đoạt vận mệnh Tam Giới!",
      quests: [
        {
          id: "mq_9", title: "5.1 Phá Cổng Thượng Giới", npc: "thienco",
          desc: "Chinh phục ít nhất Tầng 3 Tháp Thí Luyện [F] để mở khóa ấn ký Cửu Thiên.",
          lore: "Thiên Cơ Lão Nhân truyền đạo lực: 'Chỉ cường giả vượt qua 3 tầng thí luyện mới chịu nổi uy áp của Thượng Giới Cửu Thiên!'",
          type: "tower3", need: 1, rewardGold: 1200, rewardExp: 1500, rewardAffinity: 20,
        },
        {
          id: "mq_10", title: "5.2 Quyết Chiến Cổ Long Hỗn Nguyên", npc: "tanmoc",
          desc: "Gây ít nhất 3.000 sát thương lên World Boss Cổ Long Hỗn Nguyên [F]!",
          lore: "Lạc Vô Trần rút tàn kiếm, ánh mắt rực sáng: 'Ba trăm năm trước ta chỉ có thể phong ấn nó. Hôm nay, hãy để thanh kiếm của ngươi viết lại lịch sử Cửu Thiên!'",
          type: "worldboss_dmg", need: 3000, rewardGold: 2500, rewardExp: 3200, rewardAffinity: 30,
          rewardEquip: { slot: "weapon", rarity: 5, name: "Cửu Thiên Nghịch Mệnh Kiếm [Thần Thoại]" },
        },
      ],
    },
  ];

  // ==================== 8 HIDDEN AFFINITY-GATED SECRET QUESTS ====================
  const HIDDEN_QUESTS = [
    {
      id: "hq_lac_1", npc: "tanmoc", reqAffinity: 30,
      title: "[Ẩn] Tàn Ý Thanh Vân Kiếm",
      hook: "Lạc Vô Trần cảm nhận kiếm tâm đồng điệu với bạn, lặng lẽ truyền lại 1 thức tàn kiếm thất truyền.",
      desc: "Thi triển 12 chiêu thức chuẩn xác lên Mộc Nhân hoặc Yêu Thú.",
      type: "dummy_or_kill", need: 12,
      rewardText: "+30 Công Kích vĩnh viễn & +350 Linh Thạch",
      bonus: { atk: 30, gold: 350, exp: 420 },
    },
    {
      id: "hq_lac_2", npc: "tanmoc", reqAffinity: 100,
      title: "[Ẩn] Bí Mật Thanh Vân Môn Chủ",
      hook: "Đạt mức Sinh Tử Chi Giao! Lạc Vô Trần tiết lộ ông chính là tiền nhiệm Kiếm Chủ và giao phó di vật trấn môn.",
      desc: "Chinh phục Tầng 3 Tháp Thí Luyện [F] để chứng minh tư cách kế thừa.",
      type: "tower3", need: 1,
      rewardText: "Vũ Khí Thần Thoại [Thanh Vân Tổ Sư Kiếm] & +50 Công vĩnh viễn",
      bonus: { atk: 50, gold: 800, exp: 950, equip: { slot: "weapon", rarity: 5, name: "Thanh Vân Tổ Sư Kiếm [Ẩn]" } },
    },
    {
      id: "hq_to_1", npc: "vanbao", reqAffinity: 30,
      title: "[Ẩn] Khúc Đàn Dưới Trăng",
      hook: "Tô Vân Ninh mở lòng kể về chiếc Cổ Cầm Băng Phách bị đánh cắp năm xưa.",
      desc: "Mở 2 Rương Bảo Vật trên Thế Giới Mở để tìm lại dây đàn Băng Phách.",
      type: "chest", need: 2,
      rewardText: "+550 Linh Thạch & +200 Huyết Khí vĩnh viễn",
      bonus: { hp: 200, gold: 550, exp: 460 },
    },
    {
      id: "hq_to_2", npc: "vanbao", reqAffinity: 100,
      title: "[Ẩn] Băng Tâm Tương Ước",
      hook: "Đạt mức Sinh Tử Chi Giao! Tô Vân Ninh trao tín vật Hàn Băng Cổ Cung, ước hẹn đồng hành cùng bạn.",
      desc: "Tiêu diệt 1 Thủ Lĩnh Boss Khu Vực để thanh tẩy hàn độc trên tín vật.",
      type: "boss", need: 1,
      rewardText: "Tiên Giáp Thần Thoại [Băng Hoàng Nghê Thường] & +400 HP vĩnh viễn",
      bonus: { hp: 400, gold: 900, exp: 1000, equip: { slot: "armor", rarity: 5, name: "Băng Hoàng Nghê Thường [Ẩn]" } },
    },
    {
      id: "hq_thien_1", npc: "thienco", reqAffinity: 40,
      title: "[Ẩn] Nghịch Chuyển Tinh Bàn",
      hook: "Thiên Cơ Lão Nhân thấy ngươi có duyên với Tinh Bàn, chỉ điểm bí thuật hấp thụ linh khí gấp bội.",
      desc: "Độ Kiếp Đột Phá 1 lần để hòa hợp với thiên địa linh mạch.",
      type: "breakthrough", need: 1,
      rewardText: "+6 Điểm Tiềm Năng & 5 Cảm Khí Đan",
      bonus: { pot: 6, gold: 400, exp: 500, item: { id: "tukhi", qty: 5 } },
    },
    {
      id: "hq_thien_2", npc: "thienco", reqAffinity: 100,
      title: "[Ẩn] Thiên Cơ Bất Khả Lộ",
      hook: "Đạt mức Sinh Tử Chi Giao! Thiên Cơ Lão Nhân giao phó mảnh ấn ký cổ xưa phong ấn Xích Diễm Ma Vực.",
      desc: "Tiêu diệt 10 Yêu Thú hoặc Ma Tướng để nạp đầy linh lực cho Pháp Ấn.",
      type: "kill", need: 10,
      rewardText: "Pháp Bảo Thần Thoại [Thiên Cơ Tinh Bàn Ấn] & +10 Điểm Tiềm Năng",
      bonus: { pot: 10, gold: 950, exp: 1100, equip: { slot: "relic", rarity: 5, name: "Thiên Cơ Tinh Bàn Ấn [Ẩn]" } },
    },
    {
      id: "hq_vo_1", npc: "vodai", reqAffinity: 40,
      title: "[Ẩn] Chiến Hồn Bất Diệt",
      hook: "Võ Đài Sứ Long Thương khâm phục chiến ý của bạn, mở trận thí luyện đặc biệt của Huyết Chiến Đường.",
      desc: "Hạ 3 đối thủ PK (gọi trong bảng Bang Hội) hoặc hạ 8 Yêu Ma.",
      type: "pk_or_kill", need: 3,
      rewardText: "+450 Linh Thạch & +35 Công Kích vĩnh viễn",
      bonus: { atk: 35, gold: 450, exp: 550 },
    },
    {
      id: "hq_vo_2", npc: "vodai", reqAffinity: 120,
      title: "[Ẩn] Trảm Long Mật Lệnh",
      hook: "Đạt mức Truyền Nhân! Long Thương trao chiếc nhẫn chiến thần của bản thân để cùng bạn nghênh chiến Cổ Long.",
      desc: "Gây 5.000 sát thương lên World Boss Cổ Long Hỗn Nguyên [F]!",
      type: "worldboss_dmg", need: 5000,
      rewardText: "Linh Giới Thần Thoại [Chiến Thần Trảm Long Giới] & +70 Công vĩnh viễn",
      bonus: { atk: 70, gold: 1500, exp: 1800, equip: { slot: "ring", rarity: 5, name: "Chiến Thần Trảm Long Giới [Ẩn]" } },
    },
  ];

  // Flatten main quests for sequential tracking
  const ALL_MAIN_QUESTS = MAIN_CHAPTERS.flatMap((ch) => ch.quests.map((q) => ({ ...q, chapter: ch.chapter, chapterName: ch.name })));

  return { AFFINITY_TIERS, getAffinityTier, GIFTS, NPC_PROFILES, MAIN_CHAPTERS, ALL_MAIN_QUESTS, HIDDEN_QUESTS };
})();
