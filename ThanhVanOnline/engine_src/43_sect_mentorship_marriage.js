// ============================================================================
// MODULE 43: MENTORSHIP (SƯ ĐỒ) & IMMORTAL DAO COMPANION (ĐẠO LỮ SONG TU)
// Master-Disciple Graduation, Dual Cultivation Qi Bonus & Ring Teleport
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Bonds = (() => {
  const { clamp } = TVK_Math;

  const MENTOR_MILESTONES = [
    { id: "ms_1", name: "Đệ Tử Đạt Lv.130",    reqLv: 130, masterGold: 300, discipleGold: 450, masterPts: 50 },
    { id: "ms_2", name: "Đệ Tử Đạt Trúc Cơ",   reqRealm: 2, masterGold: 500, discipleGold: 700, masterPts: 90 },
    { id: "ms_3", name: "Đệ Tử Vượt Tháp T3",  reqTower: 3, masterGold: 750, discipleGold: 950, masterPts: 140 },
    { id: "ms_4", name: "Xuất Sư Đại Lễ",      reqLv: 220, masterGold: 1500, discipleGold: 2000, masterPts: 300 },
  ];

  class MentorshipEngine {
    constructor() {
      this.pairs = new Map(); // pairId -> { masterId, discipleId, createdAt, claimedMilestones: Set, graduated }
      this.mentorPoints = new Map(); // masterId -> points
    }

    bind(masterId, discipleId) {
      if (masterId === discipleId) return { ok: false, reason: "SELF_MENTOR" };
      const id = `ment_${masterId}_${discipleId}`;
      if (this.pairs.has(id)) return { ok: false, reason: "ALREADY_BOUND" };
      const pair = { id, masterId, discipleId, createdAt: Date.now(), claimedMilestones: new Set(), graduated: false };
      this.pairs.set(id, pair);
      return { ok: true, pair };
    }

    evaluateMilestones(pairId, discipleStats) {
      const p = this.pairs.get(pairId);
      if (!p) return [];
      const unlocked = [];
      for (const m of MENTOR_MILESTONES) {
        if (p.claimedMilestones.has(m.id)) continue;
        const okLv = !m.reqLv || (discipleStats.level || 100) >= m.reqLv;
        const okRm = !m.reqRealm || (discipleStats.realmIdx || 0) >= m.reqRealm;
        const okTw = !m.reqTower || (discipleStats.towerBest || 0) >= m.reqTower;
        if (okLv && okRm && okTw) {
          p.claimedMilestones.add(m.id);
          this.mentorPoints.set(p.masterId, (this.mentorPoints.get(p.masterId) || 0) + m.masterPts);
          if (m.id === "ms_4") p.graduated = true;
          unlocked.push(m);
        }
      }
      return unlocked;
    }

    getMentorRank(masterId) {
      const pts = this.mentorPoints.get(masterId) || 0;
      if (pts >= 1000) return "Nhất Đại Tông Sư";
      if (pts >= 450)  return "Thanh Vân Danh Sư";
      if (pts >= 150)  return "Truyền Đạo Trưởng Lão";
      return "Sơ Nhập Sư Đạo";
    }
  }

  // ==================== IMMORTAL DAO COMPANION (ĐẠO LỮ SONG TU) ====================
  const BOND_TIERS = [
    { lv: 1, name: "Tâm Đầu Ý Hợp",    minPts: 0,    qiBonus: 0.20, atkBonus: 15,  hpBonus: 150 },
    { lv: 2, name: "Song Kiếm Hợp Bích",minPts: 200,  qiBonus: 0.30, atkBonus: 35,  hpBonus: 320 },
    { lv: 3, name: "Bạch Thủ Đồng Tâm", minPts: 600,  qiBonus: 0.42, atkBonus: 65,  hpBonus: 580 },
    { lv: 4, name: "Tam Sinh Tam Thế",  minPts: 1400, qiBonus: 0.58, atkBonus: 110, hpBonus: 950 },
    { lv: 5, name: "Cửu Thiên Đạo Lữ",  minPts: 2800, qiBonus: 0.80, atkBonus: 175, hpBonus: 1600 },
  ];

  class DaoCompanionEngine {
    constructor() {
      this.couples = new Map(); // coupleId -> { aId, bId, bondPoints, ringLevel, dualCultivating, startedAt }
    }

    formBond(playerAId, playerBId) {
      if (playerAId === playerBId) return { ok: false, reason: "SELF_BOND" };
      const id = playerAId < playerBId ? `cpl_${playerAId}_${playerBId}` : `cpl_${playerBId}_${playerAId}`;
      if (this.couples.has(id)) return { ok: false, reason: "ALREADY_COUPLED" };
      const c = { id, aId: playerAId, bId: playerBId, bondPoints: 100, ringLevel: 1, dualCultivating: false, startedAt: Date.now() };
      this.couples.set(id, c);
      return { ok: true, couple: c };
    }

    getBondTier(coupleId) {
      const c = this.couples.get(coupleId);
      if (!c) return null;
      let cur = BOND_TIERS[0];
      for (const t of BOND_TIERS) if (c.bondPoints >= t.minPts) cur = t;
      return cur;
    }

    addBondPoints(coupleId, pts) {
      const c = this.couples.get(coupleId);
      if (!c) return null;
      c.bondPoints = clamp(c.bondPoints + pts, 0, 99999);
      return { bondPoints: c.bondPoints, tier: this.getBondTier(coupleId) };
    }

    // Dual Cultivation (Song Tu) grants huge Qi multiplier when both partners meditate within 180px!
    evaluateDualCultivation(coupleId, posA, posB, bothMeditating) {
      const c = this.couples.get(coupleId);
      if (!c) return { active: false, qiMultiplier: 1.0 };
      const dist = Math.hypot(posA.x - posB.x, posA.y - posB.y);
      c.dualCultivating = Boolean(bothMeditating && dist <= 180);
      const tier = this.getBondTier(coupleId);
      return {
        active: c.dualCultivating,
        qiMultiplier: c.dualCultivating ? (1 + tier.qiBonus) : 1.0,
        tier,
      };
    }
  }

  return { MENTOR_MILESTONES, BOND_TIERS, MentorshipEngine, DaoCompanionEngine };
})();
