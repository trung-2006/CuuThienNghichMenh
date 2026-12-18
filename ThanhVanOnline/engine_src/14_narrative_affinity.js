// ============================================================================
// MODULE 14: NARRATIVE DIALOGUE GRAPH, NPC AFFINITY & HIDDEN QUEST ENGINE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Narrative = (() => {
  const { clamp } = TVK_Math;

  // ==================== BRANCHING DIALOGUE GRAPH ENGINE ====================
  class DialogueGraph {
    constructor(id, nodes = {}) {
      this.id = id;
      this.nodes = nodes; // nodeId -> { speaker, text, choices: [{ text, next, condition?, effect? }] }
    }

    getNode(nodeId) {
      return this.nodes[nodeId] || null;
    }

    evaluateChoices(nodeId, context) {
      const node = this.getNode(nodeId);
      if (!node) return [];
      return (node.choices || []).filter((ch) => !ch.condition || ch.condition(context));
    }

    step(nodeId, choiceIndex, context) {
      const valid = this.evaluateChoices(nodeId, context);
      const picked = valid[choiceIndex];
      if (!picked) return { ended: true, node: null };
      if (picked.effect) picked.effect(context);
      const nextNode = picked.next ? this.getNode(picked.next) : null;
      return { ended: !nextNode, node: nextNode, picked };
    }
  }

  // ==================== NPC AFFINITY & MEMORY ENGINE ====================
  class AffinityEngine {
    constructor(bus = null) {
      this.bus = bus;
      this.scores = new Map();    // npcId -> number (0..200)
      this.memories = new Map();  // npcId -> [eventStrings]
      this.favoriteGifts = new Map();
      this.tiers = [
        { min: 0,   name: "Sơ Quen" },
        { min: 30,  name: "Thân Thiện" },
        { min: 60,  name: "Tri Kỷ" },
        { min: 100, name: "Sinh Tử Chi Giao" },
        { min: 150, name: "Đạo Lữ / Truyền Nhân" },
      ];
    }

    registerNpc(npcId, initialScore = 10, favoriteGiftId = null) {
      if (!this.scores.has(npcId)) this.scores.set(npcId, initialScore);
      if (favoriteGiftId) this.favoriteGifts.set(npcId, favoriteGiftId);
    }

    getScore(npcId) {
      return this.scores.get(npcId) || 0;
    }

    getTier(npcId) {
      const s = this.getScore(npcId);
      let cur = this.tiers[0];
      for (const t of this.tiers) if (s >= t.min) cur = t;
      return cur;
    }

    modify(npcId, delta, reason = "") {
      const prev = this.getScore(npcId);
      const next = clamp(prev + delta, 0, 200);
      this.scores.set(npcId, next);
      if (reason) {
        if (!this.memories.has(npcId)) this.memories.set(npcId, []);
        this.memories.get(npcId).push({ ts: Date.now(), delta, reason });
      }
      if (this.bus) this.bus.emit("affinity:changed", { npcId, prev, next, delta, reason });
      return { prev, next, tier: this.getTier(npcId) };
    }

    giveGift(npcId, giftId, basePoints = 20) {
      const isFav = this.favoriteGifts.get(npcId) === giftId;
      const pts = isFav ? Math.round(basePoints * 1.75) : basePoints;
      const res = this.modify(npcId, pts, isFav ? `Tặng quà yêu thích (${giftId})` : `Tặng quà (${giftId})`);
      return { ...res, isFavorite: isFav, pointsAdded: pts };
    }

    getMemories(npcId) {
      return this.memories.get(npcId) || [];
    }
  }

  // ==================== MULTI-TYPE QUEST ENGINE (MAIN + HIDDEN + DAILY) ====================
  class QuestEngine {
    constructor(affinityEngine = null, bus = null) {
      this.affinity = affinityEngine || new AffinityEngine();
      this.bus = bus;
      this.definitions = new Map();
      this.progress = new Map(); // questId -> { state: 'locked'|'active'|'ready'|'done', count }
    }

    registerQuest(def) {
      this.definitions.set(def.id, def);
      if (!this.progress.has(def.id)) {
        const unlocked = !def.reqAffinity || this.affinity.getScore(def.npc) >= def.reqAffinity;
        this.progress.set(def.id, { state: unlocked ? "active" : "locked", count: 0 });
      }
    }

    refreshUnlocks() {
      const newlyUnlocked = [];
      for (const [id, def] of this.definitions.entries()) {
        const st = this.progress.get(id);
        if (!st || st.state !== "locked") continue;
        const affOk = !def.reqAffinity || this.affinity.getScore(def.npc) >= def.reqAffinity;
        const prereqOk = !def.prereqId || this.progress.get(def.prereqId)?.state === "done";
        if (affOk && prereqOk) {
          st.state = "active";
          newlyUnlocked.push(def);
          if (this.bus) this.bus.emit("quest:unlocked", def);
        }
      }
      return newlyUnlocked;
    }

    notifyEvent(eventType, amount = 1) {
      this.refreshUnlocks();
      const readyNow = [];
      for (const [id, def] of this.definitions.entries()) {
        const st = this.progress.get(id);
        if (!st || st.state !== "active") continue;
        if (def.type !== eventType && !(def.acceptTypes && def.acceptTypes.includes(eventType))) continue;
        st.count = Math.min(def.need, st.count + amount);
        if (st.count >= def.need) {
          st.state = "ready";
          readyNow.push(def);
          if (this.bus) this.bus.emit("quest:ready", def);
        }
      }
      return readyNow;
    }

    claim(questId) {
      const def = this.definitions.get(questId);
      const st = this.progress.get(questId);
      if (!def || !st || st.state !== "ready") return { ok: false };
      st.state = "done";
      if (def.npc && def.rewardAffinity) {
        this.affinity.modify(def.npc, def.rewardAffinity, `Hoàn thành ${def.title}`);
      }
      this.refreshUnlocks();
      if (this.bus) this.bus.emit("quest:completed", def);
      return { ok: true, reward: def.reward || {} };
    }

    getSummary() {
      const out = { active: [], ready: [], done: [], locked: [] };
      for (const [id, def] of this.definitions.entries()) {
        const st = this.progress.get(id) || { state: "locked", count: 0 };
        out[st.state].push({ ...def, count: st.count, state: st.state });
      }
      return out;
    }
  }

  return { DialogueGraph, AffinityEngine, QuestEngine };
})();
