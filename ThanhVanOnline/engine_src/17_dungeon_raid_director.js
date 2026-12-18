// ============================================================================
// MODULE 17: DUNGEON INSTANCE, 10-FLOOR TOWER & MULTI-PHASE RAID BOSS DIRECTOR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Dungeon = (() => {
  const { Vec2, PRNG, clamp } = TVK_Math;

  // ==================== 5 SECRET REALM DUNGEONS + 10-FLOOR TOWER ====================
  const DUNGEON_TEMPLATES = [
    {
      id: "dg_thanhvan_crypt",
      name: "Thanh Vân Kiếm Mộ",
      recommendedLv: 110,
      timeLimitSec: 300,
      waves: [
        { mobs: [{ kind: "wolf", count: 4, lv: 110 }, { kind: "slime", count: 3, lv: 108 }] },
        { mobs: [{ kind: "fox", count: 4, lv: 115 }, { kind: "wolf", count: 3, lv: 118 }] },
        { boss: { id: "boss_kiemmo", name: "Tàn Hồn Kiếm Thủ", lv: 125, hp: 6500, atk: 58, element: "Kim" } },
      ],
      rewards: { gold: 450, exp: 600, minRarity: 3, maxRarity: 4 },
    },
    {
      id: "dg_huyentruc_palace",
      name: "Hàn Băng Cổ Cung",
      recommendedLv: 180,
      timeLimitSec: 360,
      waves: [
        { mobs: [{ kind: "fox", count: 5, lv: 175 }, { kind: "ice", count: 3, lv: 180 }] },
        { mobs: [{ kind: "ice", count: 6, lv: 188 }] },
        { boss: { id: "boss_bangcung", name: "Băng Hoàng Ma Ảnh", lv: 200, hp: 14500, atk: 96, element: "Thuy" } },
      ],
      rewards: { gold: 980, exp: 1350, minRarity: 3, maxRarity: 5 },
    },
    {
      id: "dg_xichdiem_abyss",
      name: "Xích Diễm Luyện Ngục",
      recommendedLv: 260,
      timeLimitSec: 420,
      waves: [
        { mobs: [{ kind: "fire", count: 6, lv: 255 }] },
        { mobs: [{ kind: "fire", count: 5, lv: 268 }, { kind: "void", count: 2, lv: 272 }] },
        { boss: { id: "boss_viemde", name: "Viêm Đế Hỏa Tôn", lv: 290, hp: 28000, atk: 145, element: "Hoa" } },
      ],
      rewards: { gold: 1850, exp: 2600, minRarity: 4, maxRarity: 5 },
    },
    {
      id: "dg_cuuthien_altar",
      name: "Cửu Thiên Thái Cổ Đàn",
      recommendedLv: 360,
      timeLimitSec: 480,
      waves: [
        { mobs: [{ kind: "void", count: 6, lv: 360 }] },
        { mobs: [{ kind: "void", count: 5, lv: 380 }, { kind: "fire", count: 4, lv: 385 }] },
        { boss: { id: "boss_colong", name: "Cổ Long Hỗn Nguyên [BÍ CẢNH]", lv: 420, hp: 58000, atk: 215, element: "HonNguyen" } },
      ],
      rewards: { gold: 3600, exp: 5200, minRarity: 4, maxRarity: 5 },
    },
    {
      id: "dg_thien_co_labyrinth",
      name: "Thiên Cơ Tinh Bàn Mê Trận",
      recommendedLv: 450,
      timeLimitSec: 540,
      waves: [
        { mobs: [{ kind: "ice", count: 4, lv: 440 }, { kind: "fire", count: 4, lv: 440 }] },
        { mobs: [{ kind: "void", count: 7, lv: 465 }] },
        { boss: { id: "boss_made", name: "Tàn Hồn Ma Đế [CHÍ TÔN]", lv: 520, hp: 92000, atk: 280, element: "HonNguyen" } },
      ],
      rewards: { gold: 6500, exp: 9400, minRarity: 5, maxRarity: 5 },
    },
  ];

  // ==================== BOSS ENCOUNTER MECHANIC SCRIPT ====================
  class BossEncounterScript {
    constructor(bossConfig, callbacks = {}) {
      this.boss = { ...bossConfig, maxHp: bossConfig.hp };
      this.callbacks = callbacks;
      this.phase = 1;
      this.elapsed = 0;
      this.enrageTime = bossConfig.enrageTime || 180;
      this.enraged = false;
      this.shieldPillars = [];
      this.mechanics = [
        { id: "crimson_slam",  name: "Huyết Long Chấn Địa",  cd: 6.5,  timer: 3.0, minPhase: 1, radius: 95,  mult: 1.75 },
        { id: "meteor_barrage",name: "Thiên Hỏa Vẫn Thạch",  cd: 11.0, timer: 6.5, minPhase: 1, count: 4,   radius: 68, mult: 1.5 },
        { id: "void_donut",    name: "Hỗn Độn Vòng Xoáy",    cd: 14.0, timer: 9.0, minPhase: 2, innerR: 75, outerR: 185, mult: 2.1 },
        { id: "summon_adds",   name: "Triệu Hồi Ma Binh",    cd: 22.0, timer: 14.0, minPhase: 2, count: 3 },
        { id: "cataclysm",     name: "Cửu Thiên Hủy Diệt",   cd: 19.0, timer: 10.0, minPhase: 3, radius: 220, mult: 2.65 },
      ];
    }

    get hpRatio() {
      return clamp(this.boss.hp / Math.max(1, this.boss.maxHp), 0, 1);
    }

    damageBoss(amount) {
      if (this.shieldPillars.some((p) => p.hp > 0)) {
        // Active Spirit Pillars reduce damage by 75% until destroyed!
        amount = Math.max(1, Math.round(amount * 0.25));
      }
      this.boss.hp = Math.max(0, this.boss.hp - amount);
      this._checkPhaseTransitions();
      return { applied: amount, hp: this.boss.hp, phase: this.phase, dead: this.boss.hp <= 0 };
    }

    damagePillar(pillarId, amount) {
      const p = this.shieldPillars.find((x) => x.id === pillarId);
      if (!p || p.hp <= 0) return false;
      p.hp = Math.max(0, p.hp - amount);
      if (p.hp <= 0 && this.callbacks.onPillarDestroyed) {
        this.callbacks.onPillarDestroyed(p);
      }
      return true;
    }

    _checkPhaseTransitions() {
      const r = this.hpRatio;
      if (this.phase === 1 && r <= 0.65) {
        this.phase = 2;
        this._spawnShieldPillars(2);
        if (this.callbacks.onPhaseChange) this.callbacks.onPhaseChange(2, "Boss bước vào Giai Đoạn 2 — Phá hủy 2 Trụ Hộ Pháp!");
      } else if (this.phase <= 2 && r <= 0.30) {
        this.phase = 3;
        this._spawnShieldPillars(3);
        if (this.callbacks.onPhaseChange) this.callbacks.onPhaseChange(3, "Boss bước vào Giai Đoạn CUỐI — Cửu Thiên Cuồng Nộ!");
      }
    }

    _spawnShieldPillars(count) {
      this.shieldPillars = [];
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        this.shieldPillars.push({
          id: `pil_${this.phase}_${i}`,
          x: (this.boss.x || 0) + Math.cos(ang) * 145,
          y: (this.boss.y || 0) + Math.sin(ang) * 110,
          hp: Math.round(this.boss.maxHp * 0.08),
          maxHp: Math.round(this.boss.maxHp * 0.08),
        });
      }
      if (this.callbacks.onPillarsSpawned) this.callbacks.onPillarsSpawned(this.shieldPillars);
    }

    update(dt, targetPos) {
      if (this.boss.hp <= 0) return [];
      this.elapsed += dt;
      if (!this.enraged && this.elapsed >= this.enrageTime) {
        this.enraged = true;
        this.boss.atk = Math.round(this.boss.atk * 1.65);
        if (this.callbacks.onEnrage) this.callbacks.onEnrage(this.boss);
      }
      const triggered = [];
      for (const m of this.mechanics) {
        if (this.phase < m.minPhase) continue;
        m.timer -= dt;
        if (m.timer <= 0) {
          m.timer = m.cd * (this.enraged ? 0.72 : 1.0);
          const ev = { ...m, targetX: targetPos.x, targetY: targetPos.y, damage: Math.round(this.boss.atk * (m.mult || 1.2)) };
          triggered.push(ev);
          if (this.callbacks.onMechanic) this.callbacks.onMechanic(ev);
        }
      }
      return triggered;
    }
  }

  // ==================== INSTANCED DUNGEON SESSION ====================
  class DungeonInstance {
    constructor(templateId, arenaCenter = { x: 1200, y: 1200 }) {
      this.template = DUNGEON_TEMPLATES.find((d) => d.id === templateId) || DUNGEON_TEMPLATES[0];
      this.arenaCenter = new Vec2(arenaCenter.x, arenaCenter.y);
      this.waveIndex = 0;
      this.remainingTime = this.template.timeLimitSec;
      this.elapsed = 0;
      this.state = "active"; // "active" | "victory" | "failed"
      this.entities = [];
      this.bossScript = null;
      this.damageContributors = new Map(); // playerId -> totalDmg
      this._rng = new PRNG(Date.now() & 0xFFFF);
      this._spawnCurrentWave();
    }

    _spawnCurrentWave() {
      this.entities.length = 0;
      const wave = this.template.waves[this.waveIndex];
      if (!wave) {
        this.state = "victory";
        return;
      }
      if (wave.mobs) {
        for (const grp of wave.mobs) {
          for (let i = 0; i < grp.count; i++) {
            const ang = this._rng.range(0, Math.PI * 2);
            const dist = this._rng.range(90, 210);
            this.entities.push({
              uid: `dg_m_${this.waveIndex}_${grp.kind}_${i}`,
              kind: grp.kind,
              level: grp.lv,
              isBoss: false,
              x: this.arenaCenter.x + Math.cos(ang) * dist,
              y: this.arenaCenter.y + Math.sin(ang) * dist,
              hp: Math.round(450 + grp.lv * 18),
              maxHp: Math.round(450 + grp.lv * 18),
              atk: Math.round(18 + grp.lv * 0.45),
              dead: false,
            });
          }
        }
      }
      if (wave.boss) {
        const b = {
          uid: `dg_b_${wave.boss.id}`,
          ...wave.boss,
          isBoss: true,
          x: this.arenaCenter.x,
          y: this.arenaCenter.y - 60,
          maxHp: wave.boss.hp,
          dead: false,
        };
        this.entities.push(b);
        this.bossScript = new BossEncounterScript(b);
      }
    }

    recordDamage(playerId, entityUid, amount) {
      if (this.state !== "active") return null;
      const ent = this.entities.find((e) => e.uid === entityUid && !e.dead);
      if (!ent) return null;
      let applied = amount;
      if (ent.isBoss && this.bossScript) {
        const res = this.bossScript.damageBoss(amount);
        applied = res.applied;
        ent.hp = res.hp;
      } else {
        ent.hp = Math.max(0, ent.hp - amount);
      }
      this.damageContributors.set(playerId, (this.damageContributors.get(playerId) || 0) + applied);
      if (ent.hp <= 0) {
        ent.dead = true;
        this._checkWaveClear();
      }
      return { applied, remainingHp: ent.hp, dead: ent.dead, dungeonState: this.state };
    }

    _checkWaveClear() {
      if (this.entities.every((e) => e.dead)) {
        this.waveIndex++;
        if (this.waveIndex >= this.template.waves.length) {
          this.state = "victory";
        } else {
          this._spawnCurrentWave();
        }
      }
    }

    update(dt, targetPos = { x: 0, y: 0 }) {
      if (this.state !== "active") return null;
      this.elapsed += dt;
      this.remainingTime = Math.max(0, this.remainingTime - dt);
      if (this.remainingTime <= 0) {
        this.state = "failed";
        return { state: "failed" };
      }
      const mechanics = this.bossScript ? this.bossScript.update(dt, targetPos) : [];
      return { state: this.state, wave: this.waveIndex + 1, totalWaves: this.template.waves.length, remainingTime: this.remainingTime, mechanics };
    }

    getGrade() {
      if (this.state !== "victory") return "F";
      const ratio = this.elapsed / this.template.timeLimitSec;
      if (ratio <= 0.35) return "SSS";
      if (ratio <= 0.55) return "S";
      if (ratio <= 0.75) return "A";
      return "B";
    }

    getContributionRanking() {
      return Array.from(this.damageContributors.entries())
        .map(([playerId, dmg]) => ({ playerId, dmg }))
        .sort((a, b) => b.dmg - a.dmg);
    }
  }

  // ==================== RAID LOOT AUCTION (NEED / GREED / PASS) ====================
  class RaidLootRoller {
    constructor() {
      this.activeRolls = new Map(); // rollId -> { item, votes: Map<playerId, { mode, value }>, expiresAt }
      this._rng = new PRNG(9991);
    }

    startRoll(item, durationMs = 20000) {
      const id = `roll_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const entry = { id, item, votes: new Map(), expiresAt: Date.now() + durationMs, resolved: false };
      this.activeRolls.set(id, entry);
      return entry;
    }

    vote(rollId, playerId, mode = "need") {
      const entry = this.activeRolls.get(rollId);
      if (!entry || entry.resolved) return null;
      const value = mode === "pass" ? 0 : this._rng.int(1, 100);
      entry.votes.set(playerId, { mode, value });
      return { playerId, mode, value };
    }

    resolve(rollId) {
      const entry = this.activeRolls.get(rollId);
      if (!entry) return null;
      entry.resolved = true;
      const priority = { need: 2, greed: 1, pass: 0 };
      let winner = null;
      for (const [pid, v] of entry.votes.entries()) {
        if (v.mode === "pass") continue;
        if (!winner || priority[v.mode] > priority[winner.mode] || (priority[v.mode] === priority[winner.mode] && v.value > winner.value)) {
          winner = { playerId: pid, ...v };
        }
      }
      this.activeRolls.delete(rollId);
      return { item: entry.item, winner };
    }
  }

  // ==================== SPEEDRUN LEADERBOARD ====================
  class DungeonLeaderboard {
    constructor() {
      this.records = new Map(); // dungeonId -> [{ playerName, timeSec, grade, ts }]
    }

    submit(dungeonId, playerName, timeSec, grade) {
      if (!this.records.has(dungeonId)) this.records.set(dungeonId, []);
      const list = this.records.get(dungeonId);
      list.push({ playerName, timeSec: Number(timeSec.toFixed(2)), grade, ts: Date.now() });
      list.sort((a, b) => a.timeSec - b.timeSec);
      if (list.length > 20) list.length = 20;
      return list.findIndex((r) => r.playerName === playerName && r.timeSec === Number(timeSec.toFixed(2))) + 1;
    }

    getTop(dungeonId, limit = 10) {
      return (this.records.get(dungeonId) || []).slice(0, limit);
    }
  }

  return {
    DUNGEON_TEMPLATES, BossEncounterScript, DungeonInstance, RaidLootRoller, DungeonLeaderboard,
  };
})();
