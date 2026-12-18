// ============================================================================
// MODULE 22: GOAP AI PLANNER FOR CULTIVATORS & DYNAMIC MARKET ECONOMY SIMULATOR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Planner = (() => {
  const { clamp } = TVK_Math;

  // ==================== GOAL-ORIENTED ACTION PLANNING (GOAP) ====================
  // Enables autonomous AI cultivators to plan multi-step chains:
  // e.g. Low HP -> Buy Potion / Meditate -> Full HP -> Hunt Boss -> Loot!
  class GOAPAction {
    constructor(opts) {
      this.name = opts.name;
      this.cost = opts.cost ?? 1;
      this.preconditions = opts.preconditions || {};
      this.effects = opts.effects || {};
      this.execute = opts.execute || (() => true);
    }
  }

  class GOAPPlanner {
    constructor(actions = []) {
      this.actions = actions.map((a) => (a instanceof GOAPAction ? a : new GOAPAction(a)));
    }

    addAction(action) {
      this.actions.push(action instanceof GOAPAction ? action : new GOAPAction(action));
      return this;
    }

    _satisfies(state, reqs) {
      for (const [k, v] of Object.entries(reqs)) {
        if (state[k] !== v) return false;
      }
      return true;
    }

    _apply(state, effects) {
      return { ...state, ...effects };
    }

    plan(initialState, goalState, maxDepth = 6) {
      if (this._satisfies(initialState, goalState)) return [];
      const open = [{ state: { ...initialState }, path: [], cost: 0 }];
      let bestPlan = null;
      let bestCost = Infinity;

      while (open.length > 0) {
        open.sort((a, b) => a.cost - b.cost);
        const node = open.shift();
        if (node.cost >= bestCost || node.path.length >= maxDepth) continue;

        for (const act of this.actions) {
          if (!this._satisfies(node.state, act.preconditions)) continue;
          const nextState = this._apply(node.state, act.effects);
          const nextCost = node.cost + act.cost;
          const nextPath = node.path.concat(act);

          if (this._satisfies(nextState, goalState)) {
            if (nextCost < bestCost) {
              bestCost = nextCost;
              bestPlan = nextPath;
            }
          } else if (nextPath.length < maxDepth) {
            open.push({ state: nextState, path: nextPath, cost: nextCost });
          }
        }
      }
      return bestPlan || [];
    }
  }

  // Preset GOAP Action Library for Autonomous Xianxia Fellow Cultivators
  function createCultivatorPlanner() {
    return new GOAPPlanner([
      { name: "meditate_recover", cost: 2, preconditions: { lowHp: true }, effects: { lowHp: false, fullQi: true } },
      { name: "drink_elixir",     cost: 1, preconditions: { lowHp: true, hasPotion: true }, effects: { lowHp: false } },
      { name: "buy_elixir",       cost: 2, preconditions: { hasGold: true, hasPotion: false }, effects: { hasPotion: true } },
      { name: "train_dummy",      cost: 2, preconditions: { lowHp: false }, effects: { warmedUp: true, fullQi: true } },
      { name: "attempt_tribulation", cost: 1, preconditions: { fullQi: true, lowHp: false }, effects: { realmUp: true, fullQi: false } },
      { name: "hunt_monsters",    cost: 3, preconditions: { lowHp: false, warmedUp: true }, effects: { hasLoot: true, hasGold: true } },
      { name: "sell_at_market",   cost: 2, preconditions: { hasLoot: true }, effects: { hasLoot: false, hasGold: true } },
    ]);
  }

  // ==================== DYNAMIC SUPPLY-DEMAND MARKET SIMULATOR (HOÁN BẢO ĐÀI) ====================
  class MarketEconomySimulator {
    constructor() {
      this.commodities = new Map();
      this._seedCommodities();
    }

    _seedCommodities() {
      const items = [
        { id: "hoihuyet",   name: "Hồi Huyết Đan",       basePrice: 40,  stock: 100, demand: 100 },
        { id: "hoilinh",    name: "Tụ Linh Đan",         basePrice: 40,  stock: 100, demand: 100 },
        { id: "tukhi",      name: "Cảm Khí Đan",         basePrice: 75,  stock: 80,  demand: 110 },
        { id: "gift_tea",   name: "Trà Thanh Vân Tuyết", basePrice: 65,  stock: 60,  demand: 95 },
        { id: "gift_lotus", name: "Băng Tâm Liên Hoa",   basePrice: 85,  stock: 50,  demand: 115 },
        { id: "enh_stone",  name: "Tinh Thiết Cường Hóa",basePrice: 120, stock: 70,  demand: 130 },
        { id: "long_huyet", name: "Cổ Long Tinh Huyết",  basePrice: 350, stock: 25,  demand: 150 },
      ];
      for (const it of items) {
        this.commodities.set(it.id, { ...it, currentPrice: it.basePrice, history: [it.basePrice] });
      }
    }

    getPrice(id) {
      const c = this.commodities.get(id);
      return c ? c.currentPrice : 0;
    }

    recordBuy(id, qty = 1) {
      const c = this.commodities.get(id);
      if (!c) return null;
      c.stock = Math.max(5, c.stock - qty);
      c.demand = Math.min(300, c.demand + qty * 3);
      return this._recalc(c);
    }

    recordSell(id, qty = 1) {
      const c = this.commodities.get(id);
      if (!c) return null;
      c.stock = Math.min(400, c.stock + qty);
      c.demand = Math.max(30, c.demand - qty * 2);
      return this._recalc(c);
    }

    tickMarketEquilibrium() {
      for (const c of this.commodities.values()) {
        // Gentle mean reversion back toward equilibrium
        c.stock += (100 - c.stock) * 0.08;
        c.demand += (100 - c.demand) * 0.08;
        this._recalc(c);
      }
    }

    _recalc(c) {
      const ratio = clamp(c.demand / Math.max(10, c.stock), 0.55, 2.4);
      c.currentPrice = Math.max(10, Math.round(c.basePrice * ratio));
      c.history.push(c.currentPrice);
      if (c.history.length > 30) c.history.shift();
      return c.currentPrice;
    }

    getMarketBoard() {
      return Array.from(this.commodities.values()).map((c) => ({
        id: c.id,
        name: c.name,
        basePrice: c.basePrice,
        currentPrice: c.currentPrice,
        trendPct: Math.round(((c.currentPrice - c.basePrice) / c.basePrice) * 100),
      }));
    }
  }

  return { GOAPAction, GOAPPlanner, createCultivatorPlanner, MarketEconomySimulator };
})();
