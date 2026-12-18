// ============================================================================
// MODULE 28: TAOIST TALISMAN CRAFTING, GEM SOCKETING & RUNE SYNTHESIS ENGINE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Crafting = (() => {
  const { PRNG, clamp } = TVK_Math;

  const TALISMAN_CATALOG = [
    { id: "tal_thunder",  name: "Lôi Kiếm Phù",       cost: 55,  effect: "aoe_dmg",   power: 2.1,  radius: 160, desc: "Phóng Thiên Lôi diện rộng gây 210% ATK & +2 Tê Liệt." },
    { id: "tal_shield",   name: "Kim Quang Hộ Thân Phù", cost: 65, effect: "shield",  power: 0.45, duration: 8, desc: "Tạo lớp thuẫn hấp thụ 45% Huyết Khí tối đa trong 8s." },
    { id: "tal_haste",    name: "Thần Hành Thiên Lý Phù", cost: 45, effect: "haste",  power: 0.40, duration: 10, desc: "Tăng +40% Tốc Độ di chuyển trong 10 giây." },
    { id: "tal_stealth",  name: "Ẩn Thân Huyễn Ảnh Phù", cost: 75, effect: "stealth", power: 0.35, duration: 7,  desc: "Ẩn thân tăng +35% Né Tránh, đòn tiếp theo chắc chắn Bạo Kích." },
    { id: "tal_cleanse",  name: "Thanh Tâm Giải Độc Phù",cost: 50, effect: "cleanse", power: 1.0,  duration: 0,  desc: "Xóa sạch toàn bộ trạng thái bất lợi & hồi 20% HP." },
    { id: "tal_trib",     name: "Độ Kiếp Hộ Tâm Phù",  cost: 180, effect: "trib_up",  power: 0.25, duration: 0,  desc: "Tăng +25% tỷ lệ thành công khi Độ Kiếp Đột Phá." },
    { id: "tal_berserk",  name: "Huyết Sát Cuồng Bạo Phù",cost: 95, effect: "berserk",power: 0.35, duration: 9,  desc: "Tăng +35% Công Kích & +15% Bạo Kích trong 9 giây." },
    { id: "tal_teleport", name: "Hồi Thành Truyền Tống Phù",cost: 30, effect: "recall", power: 1.0, duration: 0,  desc: "Đưa đạo hữu quay về Thanh Vân Hoàng Thành ngay lập tức." },
  ];

  const SPIRIT_GEMS = [
    { id: "gem_kim",   name: "Kim Cương Bảo Thạch",  stat: "atk",          baseVal: 18, color: "#ffd45e" },
    { id: "gem_huyet", name: "Huyết Long Ngọc",      stat: "maxHp",        baseVal: 165,color: "#ff5560" },
    { id: "gem_loi",   name: "Cửu Tiêu Lôi Châu",    stat: "critRate",     baseVal: 0.025, color: "#cfa2ff" },
    { id: "gem_bang",  name: "Hàn Băng Tinh Thạch",  stat: "def",          baseVal: 14, color: "#5ee8ff" },
    { id: "gem_moc",   name: "Thanh Liên Sinh Ngọc", stat: "lifesteal",    baseVal: 0.012, color: "#52e89d" },
    { id: "gem_hon",   name: "Hỗn Nguyên Đạo Tinh",  stat: "critDmg",      baseVal: 0.09, color: "#ff8c42" },
  ];

  // Gem Synthesis: 3 Gems of Tier N -> 1 Gem of Tier N+1 (up to Tier 10!)
  class GemSocketEngine {
    constructor() {
      this.gemBag = new Map(); // "gem_kim:1" -> count
      this.socketsBySlot = new Map(); // equipSlot -> [ { gemId, tier } | null ] (up to 4 sockets)
    }

    _k(gemId, tier) { return `${gemId}:${tier}`; }

    addGem(gemId, tier = 1, qty = 1) {
      const k = this._k(gemId, clamp(tier, 1, 10));
      this.gemBag.set(k, (this.gemBag.get(k) || 0) + qty);
      return this.gemBag.get(k);
    }

    getGemCount(gemId, tier = 1) {
      return this.gemBag.get(this._k(gemId, tier)) || 0;
    }

    synthesize(gemId, tier = 1) {
      if (tier >= 10) return { ok: false, reason: "MAX_TIER" };
      const k = this._k(gemId, tier);
      const count = this.gemBag.get(k) || 0;
      if (count < 3) return { ok: false, reason: "NEED_3_GEMS", have: count };
      this.gemBag.set(k, count - 3);
      const nextTier = tier + 1;
      this.addGem(gemId, nextTier, 1);
      return { ok: true, gemId, newTier: nextTier };
    }

    socketGem(equipSlot, socketIdx, gemId, tier = 1) {
      if (socketIdx < 0 || socketIdx >= 4) return { ok: false, reason: "INVALID_SOCKET" };
      const k = this._k(gemId, tier);
      if ((this.gemBag.get(k) || 0) <= 0) return { ok: false, reason: "NO_GEM" };
      if (!this.socketsBySlot.has(equipSlot)) this.socketsBySlot.set(equipSlot, [null, null, null, null]);
      const arr = this.socketsBySlot.get(equipSlot);
      // Return previous gem to bag
      if (arr[socketIdx]) this.addGem(arr[socketIdx].gemId, arr[socketIdx].tier, 1);
      this.gemBag.set(k, this.gemBag.get(k) - 1);
      arr[socketIdx] = { gemId, tier };
      return { ok: true, sockets: arr };
    }

    applyToStatSheet(statSheet) {
      statSheet.removeBySource("spirit_gems");
      for (const arr of this.socketsBySlot.values()) {
        for (const s of arr) {
          if (!s) continue;
          const def = SPIRIT_GEMS.find((g) => g.id === s.gemId);
          if (!def) continue;
          const val = def.baseVal * Math.pow(1.48, s.tier - 1);
          statSheet.addModifier({ stat: def.stat, type: "flat", value: val, source: "spirit_gems" });
        }
      }
    }
  }

  // ==================== SOUL INFUSION FOR MYTHIC WEAPONS (CHÚ HỒN THẦN BINH) ====================
  class SoulInfusionForge {
    constructor(seed = 31415) {
      this.rng = new PRNG(seed);
    }

    infuse(item, soulEssenceCount) {
      if (!item || item.kind !== "equip") return { ok: false, reason: "NOT_EQUIP" };
      const curLv = item.soulLevel || 0;
      if (curLv >= 10) return { ok: false, reason: "MAX_SOUL" };
      const cost = 2 + curLv * 2;
      if (soulEssenceCount < cost) return { ok: false, reason: "LOW_ESSENCE", cost };
      item.soulLevel = curLv + 1;
      item.atk = Math.round((item.atk || 0) * 1.07 + 8);
      item.hp = Math.round((item.hp || 0) * 1.05 + 35);
      return { ok: true, soulLevel: item.soulLevel, costSpent: cost, item };
    }
  }

  return { TALISMAN_CATALOG, SPIRIT_GEMS, GemSocketEngine, SoulInfusionForge };
})();
