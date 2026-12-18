// ============================================================================
// MODULE 13: GUILDS, PARTY SYSTEM, PVP ELO / KARMA PK & CHAT CHANNEL ENGINE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Social = (() => {
  const { clamp } = TVK_Math;

  // ==================== PARTY SYSTEM (UP TO 5 CULTIVATORS) ====================
  class PartyManager {
    constructor(maxSize = 5) {
      this.maxSize = maxSize;
      this.leaderId = null;
      this.members = new Map(); // id -> { id, name, roleId, level, hp, maxHp, x, y }
      this.lootRule = "round_robin"; // "round_robin" | "leader" | "free"
      this._rrIndex = 0;
    }

    create(leader) {
      this.members.clear();
      this.leaderId = leader.id;
      this.members.set(leader.id, { ...leader });
      return true;
    }

    addMember(member) {
      if (this.members.size >= this.maxSize) return { ok: false, reason: "PARTY_FULL" };
      if (!this.leaderId) this.leaderId = member.id;
      this.members.set(member.id, { ...member });
      return { ok: true, size: this.members.size };
    }

    removeMember(id) {
      this.members.delete(id);
      if (this.leaderId === id) {
        const next = this.members.keys().next();
        this.leaderId = next.done ? null : next.value;
      }
    }

    // Shared EXP with synergy bonus (+10% per extra member nearby!)
    distributeExp(baseExp, killerPos, shareRadius = 650) {
      const eligible = [];
      for (const m of this.members.values()) {
        const d = Math.hypot((m.x || 0) - killerPos.x, (m.y || 0) - killerPos.y);
        if (d <= shareRadius) eligible.push(m);
      }
      if (eligible.length === 0) return {};
      const synergy = 1 + (eligible.length - 1) * 0.12;
      const each = Math.round((baseExp * synergy) / eligible.length);
      const out = {};
      for (const m of eligible) out[m.id] = each;
      return out;
    }

    pickLootRecipient() {
      const list = Array.from(this.members.keys());
      if (!list.length) return null;
      if (this.lootRule === "leader") return this.leaderId;
      const id = list[this._rrIndex % list.length];
      this._rrIndex++;
      return id;
    }
  }

  // ==================== GUILD & SECT WAR MANAGER ====================
  class GuildSystem {
    constructor() {
      this.guilds = new Map();
      this._seedDefaultSects();
    }

    _seedDefaultSects() {
      const presets = [
        { id: "ThanhVan",   name: "Thanh Vân Tông",   level: 5, exp: 0, funds: 12000, territory: "Thanh Vân Hoàng Thành", buffStat: "atk", buffVal: 0.15 },
        { id: "HuyetSat",   name: "Huyết Sát Minh",   level: 5, exp: 0, funds: 11500, territory: "Xích Diễm Ma Vực",      buffStat: "critRate", buffVal: 0.12 },
        { id: "HuyenThien", name: "Huyền Thiên Điện", level: 5, exp: 0, funds: 11800, territory: "Hàn Băng Tuyết Sơn",    buffStat: "maxHp", buffVal: 0.22 },
        { id: "CuuU",       name: "Cửu U Ma Giáo",    level: 5, exp: 0, funds: 11200, territory: "Huyền Trúc Bí Cảnh",    buffStat: "atk", buffVal: 0.16 },
      ];
      for (const g of presets) {
        this.guilds.set(g.id, { ...g, members: new Map(), warScore: 0 });
      }
    }

    joinGuild(guildId, player) {
      const g = this.guilds.get(guildId);
      if (!g) return false;
      for (const other of this.guilds.values()) other.members.delete(player.id);
      g.members.set(player.id, { id: player.id, name: player.name, contribution: 0, rank: "Đệ Tử" });
      return true;
    }

    donate(guildId, playerId, goldAmount) {
      const g = this.guilds.get(guildId);
      if (!g) return { ok: false };
      const mem = g.members.get(playerId);
      if (!mem) return { ok: false };
      g.funds += goldAmount;
      g.exp += Math.round(goldAmount * 0.5);
      mem.contribution += goldAmount;
      if (mem.contribution >= 5000) mem.rank = "Trưởng Lão";
      else if (mem.contribution >= 1500) mem.rank = "Hộ Pháp";
      else if (mem.contribution >= 400) mem.rank = "Tinh Anh";

      while (g.exp >= g.level * 2500) {
        g.exp -= g.level * 2500;
        g.level++;
      }
      return { ok: true, guildLevel: g.level, rank: mem.rank, contribution: mem.contribution };
    }

    recordWarKill(guildId, points = 25) {
      const g = this.guilds.get(guildId);
      if (g) g.warScore += points;
    }

    getWarStandings() {
      return Array.from(this.guilds.values())
        .map((g) => ({ id: g.id, name: g.name, level: g.level, warScore: g.warScore, territory: g.territory, memberCount: g.members.size }))
        .sort((a, b) => b.warScore - a.warScore);
    }
  }

  // ==================== PVP ARENA ELO & KARMA (HỒNG DANH) SYSTEM ====================
  const PVP_RANKS = [
    { minElo: 0,    name: "Thanh Đồng Kiếm Sĩ" },
    { minElo: 1100, name: "Bạch Ngân Đạo Sư" },
    { minElo: 1300, name: "Hoàng Kim Chân Nhân" },
    { minElo: 1550, name: "Bạch Kim Tông Sư" },
    { minElo: 1850, name: "Cửu Thiên Chiến Thần" },
    { minElo: 2200, name: "Độc Cô Cầu Bại" },
  ];

  class PvpEngine {
    constructor() {
      this.records = new Map(); // playerId -> { elo, wins, losses, streak, karma, bounty }
    }

    getRecord(id) {
      if (!this.records.has(id)) {
        this.records.set(id, { id, elo: 1000, wins: 0, losses: 0, streak: 0, karma: 0, bounty: 0 });
      }
      return this.records.get(id);
    }

    getRankTitle(elo) {
      let cur = PVP_RANKS[0];
      for (const r of PVP_RANKS) if (elo >= r.minElo) cur = r;
      return cur.name;
    }

    // Standard K=32 Elo + Open-world Karma (Hồng Danh) update
    recordDuel(winnerId, loserId, isOpenWorldPk = false) {
      const w = this.getRecord(winnerId);
      const l = this.getRecord(loserId);
      const expectedW = 1 / (1 + Math.pow(10, (l.elo - w.elo) / 400));
      const delta = Math.max(8, Math.round(32 * (1 - expectedW)));
      w.elo += delta;
      l.elo = Math.max(600, l.elo - Math.round(delta * 0.8));
      w.wins++;
      w.streak++;
      l.losses++;
      l.streak = 0;

      if (isOpenWorldPk) {
        if (l.karma >= 50) {
          // Killing a Red-Name player rewards bounty and reduces own karma!
          const bountyClaimed = l.bounty;
          l.bounty = 0;
          l.karma = Math.max(0, l.karma - 40);
          w.karma = Math.max(0, w.karma - 15);
          return { delta, bountyClaimed, isRedName: w.karma >= 50 };
        } else {
          w.karma += 25;
          w.bounty += 120;
        }
      }
      return { delta, bountyClaimed: 0, isRedName: w.karma >= 50 };
    }
  }

  // ==================== MULTI-CHANNEL CHAT & ANTI-SPAM ENGINE ====================
  class ChatEngine {
    constructor(opts = {}) {
      this.channels = ["Tất cả", "Khu", "Thế giới", "Bang", "Tổ Đội", "Hệ thống"];
      this.messages = [];
      this.maxMessages = opts.maxMessages || 150;
      this.rateLimitMs = opts.rateLimitMs || 900;
      this._lastSent = new Map();
    }

    post(senderId, senderName, channel, text, color = "#5ee8ff") {
      const now = Date.now();
      if (senderId !== "system") {
        const last = this._lastSent.get(senderId) || 0;
        if (now - last < this.rateLimitMs) return { ok: false, reason: "RATE_LIMITED" };
        this._lastSent.set(senderId, now);
      }
      const clean = String(text || "").trim().slice(0, 180);
      if (!clean) return { ok: false, reason: "EMPTY" };
      const entry = {
        id: `msg_${now}_${Math.random().toString(36).slice(2, 5)}`,
        ts: now, channel: this.channels.includes(channel) ? channel : "Thế giới",
        senderId, senderName, text: clean, color,
      };
      this.messages.push(entry);
      if (this.messages.length > this.maxMessages) this.messages.shift();
      return { ok: true, entry };
    }

    getByChannel(channel, limit = 30) {
      const list = channel === "Tất cả" ? this.messages : this.messages.filter((m) => m.channel === channel);
      return list.slice(-limit);
    }
  }

  return { PVP_RANKS, PartyManager, GuildSystem, PvpEngine, ChatEngine };
})();
