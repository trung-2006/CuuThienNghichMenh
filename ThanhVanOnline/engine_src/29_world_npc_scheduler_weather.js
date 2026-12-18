// ============================================================================
// MODULE 29: LIVING WORLD NPC DAILY SCHEDULES, WEATHER MODIFIERS & BOUNTY BOARD
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_LivingWorld = (() => {
  const { PRNG } = TVK_Math;

  // Each core NPC follows a daily 24-hour routine across Thanh Vân Hoàng Thành!
  const NPC_SCHEDULES = {
    tanmoc: [
      { from: 5,  to: 11, loc: "Quảng Trường Mộc Nhân", x: 760, y: 1300, activity: "Chỉ điểm đệ tử luyện kiếm", mood: "nghiêm nghị" },
      { from: 11, to: 16, loc: "Trà Đình Thanh Vân",    x: 820, y: 1360, activity: "Thưởng Trà Thanh Vân Tuyết", mood: "thư thái" },
      { from: 16, to: 21, loc: "Đài Bát Quái Hoàng Thành", x: 896, y: 1390, activity: "Tọa thiền dưỡng kiếm ý", mood: "trầm mặc" },
      { from: 21, to: 29, loc: "Cổng Bắc Thanh Vân",    x: 896, y: 1210, activity: "Canh gác vết nứt phong ấn (Mở đối thoại đêm!)", mood: "cảnh giác", secretNightTalk: true },
    ],
    vanbao: [
      { from: 6,  to: 18, loc: "Lầu Vạn Bảo Các",       x: 670, y: 1470, activity: "Tiếp đón thương khách & đấu giá", mood: "ân cần" },
      { from: 18, to: 22, loc: "Cầu Đá Suối Ngọc",      x: 860, y: 1180, activity: "Ngắm trăng nhớ Hàn Băng Cổ Cung", mood: "ưu tư", secretNightTalk: true },
      { from: 22, to: 30, loc: "Hậu Viện Vạn Bảo Các",  x: 640, y: 1490, activity: "Kiểm kê linh dược & cổ cầm", mood: "tĩnh lặng" },
    ],
    thienco: [
      { from: 0,  to: 8,  loc: "Tinh Bàn Quan Thiên Đài", x: 1040, y: 1290, activity: "Chiêm tinh đo lường vận mệnh Cửu Thiên", mood: "thần bí", secretNightTalk: true },
      { from: 8,  to: 18, loc: "Truyền Tống Trận Trung Tâm", x: 1020, y: 1360, activity: "Duy trì kết giới 4 Đại Lục", mood: "điềm đạm" },
      { from: 18, to: 24, loc: "Thiên Cơ Lầu",          x: 1060, y: 1280, activity: "Bấm quẻ Thiên Cơ Bất Khả Lộ", mood: "thâm trầm" },
    ],
    vodai: [
      { from: 6,  to: 19, loc: "Võ Đài Huyết Chiến",    x: 1130, y: 1470, activity: "Giám sát tỷ võ & khiêu chiến PK", mood: "hào sảng" },
      { from: 19, to: 30, loc: "Tửu Quán Long Thương",   x: 1100, y: 1420, activity: "Uống Huyết Long Liệt Tửu bàn chuyện trảm Long", mood: "phóng khoáng", secretNightTalk: true },
    ],
  };

  class NpcScheduleEngine {
    constructor() {
      this.schedules = NPC_SCHEDULES;
    }

    getNpcSlotAtHour(npcId, hour0to24) {
      const list = this.schedules[npcId];
      if (!list) return null;
      const h = ((hour0to24 % 24) + 24) % 24;
      for (const s of list) {
        if ((h >= s.from && h < s.to) || (h + 24 >= s.from && h + 24 < s.to)) {
          return s;
        }
      }
      return list[0];
    }

    getAllNpcPositions(hour0to24) {
      const out = {};
      for (const npcId of Object.keys(this.schedules)) {
        out[npcId] = this.getNpcSlotAtHour(npcId, hour0to24);
      }
      return out;
    }
  }

  // ==================== WEATHER COMBAT ELEMENT INTERACTION ====================
  const WEATHER_COMBAT_MODS = {
    clear:   { Kim: 1.0,  Moc: 1.05, Thuy: 1.0,  Hoa: 1.05, Tho: 1.0,  Loi: 1.0 },
    sakura:  { Kim: 1.05, Moc: 1.18, Thuy: 1.05, Hoa: 1.0,  Tho: 1.0,  Loi: 1.05 },
    storm:   { Kim: 1.12, Moc: 1.0,  Thuy: 1.15, Hoa: 0.85, Tho: 1.0,  Loi: 1.28 },
    frost:   { Kim: 1.05, Moc: 0.90, Thuy: 1.25, Hoa: 0.82, Tho: 1.05, Loi: 1.05 },
    eclipse: { Kim: 1.15, Moc: 1.10, Thuy: 1.10, Hoa: 1.22, Tho: 1.10, Loi: 1.22, HonNguyen: 1.35 },
  };

  function getWeatherElementMultiplier(weatherId, element) {
    const table = WEATHER_COMBAT_MODS[weatherId] || WEATHER_COMBAT_MODS.clear;
    return table[element] || 1.0;
  }

  // ==================== DYNAMIC DAILY BOUNTY BOARD ====================
  class BountyBoardEngine {
    constructor(seed = 2026) {
      this.rng = new PRNG(seed);
      this.bounties = [];
      this.refresh(100);
    }

    refresh(playerLevel = 100) {
      const templates = [
        { title: "Truy Nã Lang Vương Ngoại Thành", targetType: "kill", need: 8,  baseGold: 320, baseExp: 380, rank: "B" },
        { title: "Thanh Tẩy Ma Khí Trúc Lâm",      targetType: "kill", need: 12, baseGold: 480, baseExp: 560, rank: "A" },
        { title: "Tầm Bảo Rương Cổ Đại Lục",       targetType: "chest",need: 3,  baseGold: 520, baseExp: 500, rank: "A" },
        { title: "Chinh Phạt Thủ Lĩnh Khu Vực",    targetType: "boss", need: 1,  baseGold: 780, baseExp: 880, rank: "S" },
        { title: "Hiệp Lực Trảm Cổ Long",          targetType: "worldboss_dmg", need: 4000, baseGold: 1350, baseExp: 1600, rank: "SS" },
      ];
      const scale = 1 + Math.max(0, playerLevel - 100) * 0.015;
      this.bounties = this.rng.shuffle(templates).slice(0, 4).map((t, i) => ({
        id: `bty_${Date.now()}_${i}`,
        ...t,
        rewardGold: Math.round(t.baseGold * scale),
        rewardExp: Math.round(t.baseExp * scale),
        progress: 0,
        accepted: false,
        claimed: false,
      }));
      return this.bounties;
    }

    accept(bountyId) {
      const b = this.bounties.find((x) => x.id === bountyId);
      if (!b || b.accepted) return false;
      b.accepted = true;
      return true;
    }

    reportProgress(eventType, amount = 1) {
      const ready = [];
      for (const b of this.bounties) {
        if (!b.accepted || b.claimed || b.targetType !== eventType) continue;
        b.progress = Math.min(b.need, b.progress + amount);
        if (b.progress >= b.need) ready.push(b);
      }
      return ready;
    }

    claim(bountyId) {
      const b = this.bounties.find((x) => x.id === bountyId);
      if (!b || !b.accepted || b.claimed || b.progress < b.need) return { ok: false };
      b.claimed = true;
      return { ok: true, gold: b.rewardGold, exp: b.rewardExp };
    }
  }

  return { NPC_SCHEDULES, WEATHER_COMBAT_MODS, NpcScheduleEngine, getWeatherElementMultiplier, BountyBoardEngine };
})();
