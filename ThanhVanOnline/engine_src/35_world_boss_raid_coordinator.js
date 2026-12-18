// ============================================================================
// MODULE 35: WORLD BOSS RAID COORDINATOR, DYNAMIC SCALING & REWARD TIERS
// 6 Rotating Ancient World Bosses, Player-Count Scaling & Contribution Chests
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_WorldBoss = (() => {
  const { clamp } = TVK_Math;

  const WORLD_BOSS_ROSTER = [
    {
      id: "wb_colong",
      name: "Cổ Long Hỗn Nguyên",
      title: "Thái Cổ Hỗn Độn Long Đế",
      zone: "Thượng Giới Cửu Thiên",
      element: "HonNguyen",
      baseHp: 45000,
      baseAtk: 240,
      baseDef: 85,
      enrageSec: 300,
      respawnSec: 180,
      skills: [
        { id: "dragon_breath", name: "Hỗn Nguyên Long Tức", cd: 8.5, mult: 1.9, radius: 190, shape: "cone", status: "burn" },
        { id: "sky_shatter",   name: "Cửu Thiên Băng Liệt", cd: 14.0, mult: 2.4, radius: 220, shape: "circle", status: "paralyze" },
        { id: "tail_sweep",    name: "Long Vĩ Quét Ngang",  cd: 6.0, mult: 1.5, radius: 140, shape: "ring", status: "armorBreak" },
      ],
      dropTable: ["art_honnguyen", "art_nghichmenh", "long_huyet", "gift_jade"],
    },
    {
      id: "wb_made",
      name: "Tàn Hồn Ma Đế",
      title: "Xích Diễm Luyện Ngục Chí Tôn",
      zone: "Xích Diễm Ma Vực",
      element: "Hoa",
      baseHp: 52000,
      baseAtk: 265,
      baseDef: 78,
      enrageSec: 300,
      respawnSec: 180,
      skills: [
        { id: "blood_nova",    name: "Huyết Hải Bạo Phát",  cd: 9.0, mult: 2.0, radius: 180, shape: "circle", status: "bleed" },
        { id: "hell_pillars",  name: "Địa Ngục Hỏa Trụ",    cd: 12.5, mult: 2.2, radius: 150, shape: "circle", status: "burn" },
        { id: "demon_curse",   name: "Vạn Ma Phệ Tâm Chú",  cd: 16.0, mult: 1.6, radius: 240, shape: "circle", status: "curse" },
      ],
      dropTable: ["art_lietdiem", "art_tramlong", "long_huyet", "gift_wine"],
    },
    {
      id: "wb_banghoang",
      name: "Băng Phách Tuyết Hoàng",
      title: "Hàn Băng Cổ Cung Thủ Hộ Thần",
      zone: "Hàn Băng Tuyết Sơn",
      element: "Thuy",
      baseHp: 48000,
      baseAtk: 225,
      baseDef: 105,
      enrageSec: 320,
      respawnSec: 180,
      skills: [
        { id: "absolute_zero", name: "Tuyệt Đối Hàn Băng",  cd: 11.0, mult: 1.9, radius: 200, shape: "circle", status: "freeze" },
        { id: "glacier_lance", name: "Băng Thương Xuyên Tâm",cd: 7.0, mult: 1.7, radius: 240, shape: "beam", status: "slow" },
      ],
      dropTable: ["art_bangcam", "gift_lotus", "tinh_thach"],
    },
    {
      id: "wb_loiung",
      name: "Thái Cổ Cửu Tiêu Lôi Ưng",
      title: "Chúa Tể Lôi Đình Cửu Giới",
      zone: "Huyền Trúc Bí Cảnh",
      element: "Loi",
      baseHp: 42000,
      baseAtk: 275,
      baseDef: 70,
      enrageSec: 270,
      respawnSec: 160,
      skills: [
        { id: "thunder_dive",  name: "Cửu Tiêu Lôi Kích",   cd: 7.5, mult: 2.1, radius: 170, shape: "circle", status: "paralyze" },
        { id: "storm_feathers",name: "Vạn Vũ Lôi Vũ",       cd: 11.0, mult: 1.8, radius: 210, shape: "ring", status: "silence" },
      ],
      dropTable: ["art_cuutieu", "art_tinhban", "gift_tea"],
    },
    {
      id: "wb_kiemto",
      name: "Vạn Kiếm Cổ Tôn Ảnh",
      title: "Kiếm Ý Bất Diệt Thượng Cổ",
      zone: "Thanh Vân Ngoại Thành",
      element: "Kim",
      baseHp: 46000,
      baseAtk: 255,
      baseDef: 90,
      enrageSec: 300,
      respawnSec: 180,
      skills: [
        { id: "tenk_blades",   name: "Vạn Kiếm Tru Tiên",   cd: 10.0, mult: 2.3, radius: 215, shape: "circle", status: "bleed" },
        { id: "sword_domain",  name: "Kiếm Vực Trấn Áp",    cd: 15.0, mult: 1.8, radius: 240, shape: "ring", status: "armorBreak" },
      ],
      dropTable: ["art_thanhvan", "art_vankiem", "gift_tea"],
    },
    {
      id: "wb_u_long",
      name: "Vạn Độc U Minh Long",
      title: "Cửu U Ma Uyên Thần Thú",
      zone: "Huyền Trúc Bí Cảnh",
      element: "Moc",
      baseHp: 50000,
      baseAtk: 235,
      baseDef: 92,
      enrageSec: 300,
      respawnSec: 180,
      skills: [
        { id: "venom_tide",    name: "Vạn Độc Triều Dâng",  cd: 9.0, mult: 1.85, radius: 200, shape: "circle", status: "poison" },
        { id: "abyss_coil",    name: "U Minh Quấn Thân",    cd: 13.0, mult: 2.1, radius: 165, shape: "circle", status: "weakness" },
      ],
      dropTable: ["art_thanhlien", "gift_lotus", "herb_linh"],
    },
  ];

  class WorldBossRaidCoordinator {
    constructor(bus = null) {
      this.bus = bus;
      this.rotationIdx = 0;
      this.activeBoss = null;
      this.contributors = new Map(); // playerId -> { playerId, name, guildId, damage, hits, lastHitAt }
      this.respawnRemaining = 0;
      this.killHistory = [];
      this.spawnBoss(WORLD_BOSS_ROSTER[0].id, 1);
    }

    spawnBoss(bossId = null, onlinePlayers = 1) {
      const tpl = bossId
        ? WORLD_BOSS_ROSTER.find((b) => b.id === bossId) || WORLD_BOSS_ROSTER[0]
        : WORLD_BOSS_ROSTER[this.rotationIdx % WORLD_BOSS_ROSTER.length];
      const scale = 1 + Math.max(0, onlinePlayers - 1) * 0.45;
      const maxHp = Math.round(tpl.baseHp * scale);

      this.activeBoss = {
        ...tpl,
        maxHp,
        hp: maxHp,
        alive: true,
        elapsed: 0,
        enraged: false,
        skillTimers: tpl.skills.map((s) => ({ ...s, timer: s.cd * 0.5 })),
      };
      this.contributors.clear();
      this.respawnRemaining = 0;
      if (this.bus) this.bus.emit("worldboss:spawned", this.getSnapshot());
      return this.activeBoss;
    }

    applyPlayerHit(playerId, playerName, guildId, rawDmg) {
      if (!this.activeBoss || !this.activeBoss.alive) return { ok: false, reason: "BOSS_DEAD" };
      const dmg = clamp(Math.round(rawDmg), 1, 25000);
      this.activeBoss.hp = Math.max(0, this.activeBoss.hp - dmg);

      if (!this.contributors.has(playerId)) {
        this.contributors.set(playerId, { playerId, name: playerName, guildId: guildId || "", damage: 0, hits: 0, lastHitAt: Date.now() });
      }
      const c = this.contributors.get(playerId);
      c.damage += dmg;
      c.hits++;
      c.lastHitAt = Date.now();

      if (this.activeBoss.hp <= 0) {
        return this._finalizeKill(playerId, playerName);
      }
      return { ok: true, alive: true, hp: this.activeBoss.hp, maxHp: this.activeBoss.maxHp, totalPlayerDmg: c.damage };
    }

    _finalizeKill(killerId, killerName) {
      this.activeBoss.alive = false;
      this.respawnRemaining = this.activeBoss.respawnSec;
      const ranking = this.getContributionRanking();
      const rewards = ranking.map((entry, idx) => {
        const rank = idx + 1;
        const tier = rank === 1 ? "RANK_1" : (rank <= 3 ? "TOP_3" : (rank <= 10 ? "TOP_10" : "PARTICIPANT"));
        const gold = rank === 1 ? 1500 : (rank <= 3 ? 1050 : (rank <= 10 ? 700 : 400));
        const exp = rank === 1 ? 2200 : (rank <= 3 ? 1550 : (rank <= 10 ? 1000 : 600));
        const isLastHit = entry.playerId === killerId;
        return {
          playerId: entry.playerId,
          name: entry.name,
          rank,
          tier,
          gold: gold + (isLastHit ? 350 : 0),
          exp: exp + (isLastHit ? 500 : 0),
          mythicChest: rank <= 3 || isLastHit,
          lastHitBonus: isLastHit,
        };
      });

      const report = {
        bossId: this.activeBoss.id,
        bossName: this.activeBoss.name,
        killerId,
        killerName,
        durationSec: Math.round(this.activeBoss.elapsed),
        rewards,
        ts: Date.now(),
      };
      this.killHistory.unshift(report);
      if (this.killHistory.length > 20) this.killHistory.pop();
      this.rotationIdx++;
      if (this.bus) this.bus.emit("worldboss:defeated", report);
      return { ok: true, alive: false, report };
    }

    update(dt, onlinePlayers = 1) {
      if (!this.activeBoss) return null;
      if (!this.activeBoss.alive) {
        this.respawnRemaining -= dt;
        if (this.respawnRemaining <= 0) {
          this.spawnBoss(null, onlinePlayers);
        }
        return { alive: false, respawnSec: Math.max(0, Math.ceil(this.respawnRemaining)) };
      }

      this.activeBoss.elapsed += dt;
      if (!this.activeBoss.enraged && this.activeBoss.elapsed >= this.activeBoss.enrageSec) {
        this.activeBoss.enraged = true;
        this.activeBoss.baseAtk = Math.round(this.activeBoss.baseAtk * 1.5);
      }

      const firedSkills = [];
      for (const sk of this.activeBoss.skillTimers) {
        sk.timer -= dt;
        if (sk.timer <= 0) {
          sk.timer = sk.cd * (this.activeBoss.enraged ? 0.75 : 1.0);
          firedSkills.push({ ...sk, damage: Math.round(this.activeBoss.baseAtk * sk.mult) });
        }
      }
      return { alive: true, hp: this.activeBoss.hp, maxHp: this.activeBoss.maxHp, firedSkills };
    }

    getContributionRanking(limit = 20) {
      return Array.from(this.contributors.values())
        .sort((a, b) => b.damage - a.damage)
        .slice(0, limit);
    }

    getSnapshot() {
      if (!this.activeBoss) return null;
      return {
        id: this.activeBoss.id,
        name: this.activeBoss.name,
        title: this.activeBoss.title,
        zone: this.activeBoss.zone,
        hp: this.activeBoss.hp,
        maxHp: this.activeBoss.maxHp,
        alive: this.activeBoss.alive,
        enraged: this.activeBoss.enraged,
        respawnSec: Math.max(0, Math.ceil(this.respawnRemaining)),
        top: this.getContributionRanking(5),
      };
    }
  }

  return { WORLD_BOSS_ROSTER, WorldBossRaidCoordinator };
})();
