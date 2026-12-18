// ============================================================================
// MODULE 26: SECT TERRITORY SIEGE WAR ENGINE (BANG CHIẾN CÔNG THÀNH)
// 6 Imperial Strongholds, Capture Rings, Banner Carriers, Dividends & MVP
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_TerritoryWar = (() => {
  const { clamp } = TVK_Math;

  const STRONGHOLDS = [
    { id: "sh_thanhvan",  name: "Thanh Vân Hoàng Môn",  x: 896,  y: 1380, radius: 130, dailyTax: 1200, buffDesc: "+10% Công Kích toàn Bang" },
    { id: "sh_ngoai",     name: "Bắc Quan Ngoại Thành", x: 896,  y: 520,  radius: 120, dailyTax: 850,  buffDesc: "+12% EXP Đánh Quái" },
    { id: "sh_huyentruc", name: "Huyền Trúc Trận Đàn",  x: 2680, y: 1250, radius: 125, dailyTax: 1100, buffDesc: "+15% Tốc Độ Cảm Khí" },
    { id: "sh_hanbang",   name: "Hàn Băng Tuyết Đài",   x: 2680, y: 490,  radius: 125, dailyTax: 1350, buffDesc: "+15% Phòng Thủ & Kháng Băng" },
    { id: "sh_xichdiem",  name: "Xích Diễm Ma Quan",    x: 896,  y: 2680, radius: 135, dailyTax: 1600, buffDesc: "+12% Bạo Kích & Hỏa Công" },
    { id: "sh_cuuthien",  name: "Cửu Thiên Chí Tôn Đỉnh",x: 2680, y: 2680, radius: 150, dailyTax: 2500, buffDesc: "+18% Toàn Thuộc Tính Hoàng Đế" },
  ];

  class TerritoryWarEngine {
    constructor(bus = null) {
      this.bus = bus;
      this.active = false;
      this.remainingSec = 0;
      this.strongholds = new Map();
      this.guildPoints = new Map();
      this.playerStats = new Map(); // playerId -> { name, guildId, kills, assists, captures, damage }
      this._initStrongholds();
    }

    _initStrongholds() {
      const defaultOwners = ["ThanhVan", "ThanhVan", "CuuU", "HuyenThien", "HuyetSat", null];
      STRONGHOLDS.forEach((sh, i) => {
        this.strongholds.set(sh.id, {
          ...sh,
          ownerGuild: defaultOwners[i],
          capturingGuild: null,
          progress: defaultOwners[i] ? 100 : 0, // 0..100
          contested: false,
        });
      });
    }

    startWar(durationSec = 900) {
      this.active = true;
      this.remainingSec = durationSec;
      this.guildPoints.clear();
      this.playerStats.clear();
      if (this.bus) this.bus.emit("war:started", { durationSec });
      return true;
    }

    endWar() {
      this.active = false;
      const rankings = this.getGuildRankings();
      const mvp = this.getMvpLeaderboard(1)[0] || null;
      const summary = { winnerGuild: rankings[0]?.guildId || null, rankings, mvp };
      if (this.bus) this.bus.emit("war:ended", summary);
      return summary;
    }

    recordCombatAction(playerId, name, guildId, { kills = 0, assists = 0, damage = 0 } = {}) {
      if (!this.playerStats.has(playerId)) {
        this.playerStats.set(playerId, { playerId, name, guildId, kills: 0, assists: 0, captures: 0, damage: 0 });
      }
      const p = this.playerStats.get(playerId);
      p.kills += kills;
      p.assists += assists;
      p.damage += damage;
      if (kills > 0 && guildId) {
        this.guildPoints.set(guildId, (this.guildPoints.get(guildId) || 0) + kills * 15);
      }
    }

    // Update capture progress based on all players standing inside Stronghold circles
    update(dt, players = []) {
      if (!this.active) return null;
      this.remainingSec = Math.max(0, this.remainingSec - dt);
      if (this.remainingSec <= 0) return this.endWar();

      for (const sh of this.strongholds.values()) {
        const guildCounts = new Map();
        for (const pl of players) {
          if (pl.dead || !pl.guildId) continue;
          if (Math.hypot(pl.x - sh.x, pl.y - sh.y) <= sh.radius) {
            guildCounts.set(pl.guildId, (guildCounts.get(pl.guildId) || 0) + 1);
          }
        }

        const presentGuilds = Array.from(guildCounts.entries()).sort((a, b) => b[1] - a[1]);
        if (presentGuilds.length === 0) {
          sh.contested = false;
        } else if (presentGuilds.length >= 2 && presentGuilds[0][1] === presentGuilds[1][1]) {
          sh.contested = true;
        } else {
          sh.contested = false;
          const [domGuild, count] = presentGuilds[0];
          const speed = (12 + Math.min(4, count - 1) * 5) * dt;
          if (sh.ownerGuild === domGuild) {
            sh.progress = Math.min(100, sh.progress + speed);
          } else {
            sh.progress -= speed;
            if (sh.progress <= 0) {
              sh.ownerGuild = domGuild;
              sh.progress = 100;
              this.guildPoints.set(domGuild, (this.guildPoints.get(domGuild) || 0) + 120);
              for (const pl of players) {
                if (!pl.dead && pl.guildId === domGuild && Math.hypot(pl.x - sh.x, pl.y - sh.y) <= sh.radius) {
                  this.recordCombatAction(pl.id, pl.name, domGuild, {});
                  this.playerStats.get(pl.id).captures++;
                }
              }
              if (this.bus) this.bus.emit("war:strongholdCaptured", { stronghold: sh.name, guildId: domGuild });
            }
          }
        }

        // Passive points per second for owned strongholds
        if (sh.ownerGuild) {
          this.guildPoints.set(sh.ownerGuild, (this.guildPoints.get(sh.ownerGuild) || 0) + 2.5 * dt);
        }
      }
      return { active: true, remainingSec: this.remainingSec };
    }

    getDailyDividendsForGuild(guildId) {
      let total = 0;
      const owned = [];
      for (const sh of this.strongholds.values()) {
        if (sh.ownerGuild === guildId) {
          total += sh.dailyTax;
          owned.push(sh.name);
        }
      }
      return { guildId, totalGold: total, ownedStrongholds: owned };
    }

    getGuildRankings() {
      return Array.from(this.guildPoints.entries())
        .map(([guildId, pts]) => ({ guildId, points: Math.round(pts) }))
        .sort((a, b) => b.points - a.points);
    }

    getMvpLeaderboard(limit = 10) {
      return Array.from(this.playerStats.values())
        .map((p) => ({ ...p, score: p.kills * 100 + p.captures * 150 + p.assists * 40 + Math.round(p.damage / 120) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
    }
  }

  return { STRONGHOLDS, TerritoryWarEngine };
})();
