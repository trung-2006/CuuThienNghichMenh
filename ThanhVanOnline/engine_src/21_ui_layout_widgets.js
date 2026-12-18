// ============================================================================
// MODULE 21: UI VIRTUAL LIST, TOOLTIP DIFF ENGINE, FOG OF WAR & DRAG-DROP
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_UI = (() => {
  const { clamp } = TVK_Math;

  // ==================== VIRTUAL LIST (60FPS FOR 1,000+ CHAPTERS / ITEMS) ====================
  class VirtualListModel {
    constructor(opts = {}) {
      this.totalItems = opts.totalItems || 0;
      this.itemHeight = opts.itemHeight || 36;
      this.viewportHeight = opts.viewportHeight || 360;
      this.overscan = opts.overscan || 4;
      this.scrollTop = 0;
    }

    setTotal(n) {
      this.totalItems = Math.max(0, n);
      this.scrollTop = clamp(this.scrollTop, 0, Math.max(0, this.totalHeight - this.viewportHeight));
    }

    get totalHeight() {
      return this.totalItems * this.itemHeight;
    }

    setScrollTop(y) {
      this.scrollTop = clamp(y, 0, Math.max(0, this.totalHeight - this.viewportHeight));
      return this.getVisibleRange();
    }

    scrollToIndex(index) {
      return this.setScrollTop(index * this.itemHeight);
    }

    getVisibleRange() {
      const start = Math.max(0, Math.floor(this.scrollTop / this.itemHeight) - this.overscan);
      const visibleCount = Math.ceil(this.viewportHeight / this.itemHeight) + this.overscan * 2;
      const end = Math.min(this.totalItems - 1, start + visibleCount);
      return { start, end, offsetY: start * this.itemHeight, totalHeight: this.totalHeight };
    }
  }

  // ==================== ITEM TOOLTIP STAT DIFF COMPARATOR ====================
  const TooltipEngine = {
    compareEquipment(candidate, equipped) {
      const scale = (it) => {
        if (!it) return { atk: 0, hp: 0, def: 0, score: 0 };
        const m = 1 + (it.plus || 0) * 0.14;
        const atk = Math.round((it.atk || 0) * m);
        const hp = Math.round((it.hp || 0) * m);
        const def = Math.round((it.def || 0) * m);
        return { atk, hp, def, score: atk * 14 + hp * 1.4 + def * 12 };
      };
      const a = scale(candidate);
      const b = scale(equipped);
      return {
        atkDiff: a.atk - b.atk,
        hpDiff: a.hp - b.hp,
        defDiff: a.def - b.def,
        scoreDiff: Math.round(a.score - b.score),
        isUpgrade: a.score > b.score,
      };
    },

    computePosition(anchorX, anchorY, tipW, tipH, viewW, viewH, pad = 12) {
      let x = anchorX + 16;
      let y = anchorY + 12;
      if (x + tipW + pad > viewW) x = Math.max(pad, anchorX - tipW - 14);
      if (y + tipH + pad > viewH) y = Math.max(pad, viewH - tipH - pad);
      return { x: Math.round(x), y: Math.round(y) };
    },
  };

  // ==================== PERSISTENT MINIMAP FOG OF WAR ====================
  class FogOfWarGrid {
    constructor(worldSizePx = 3584, gridSize = 64) {
      this.worldSizePx = worldSizePx;
      this.gridSize = gridSize;
      this.cells = new Uint8Array(gridSize * gridSize); // 0 = hidden, 1 = explored, 2 = visible
    }

    revealAt(worldX, worldY, radiusPx = 320) {
      // Demote currently visible cells back to explored
      for (let i = 0; i < this.cells.length; i++) {
        if (this.cells[i] === 2) this.cells[i] = 1;
      }
      const cellPx = this.worldSizePx / this.gridSize;
      const cx = Math.floor(worldX / cellPx);
      const cy = Math.floor(worldY / cellPx);
      const rCells = Math.ceil(radiusPx / cellPx);
      let newlyExplored = 0;

      for (let dy = -rCells; dy <= rCells; dy++) {
        for (let dx = -rCells; dx <= rCells; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= this.gridSize || ny >= this.gridSize) continue;
          if (dx * dx + dy * dy <= rCells * rCells) {
            const idx = ny * this.gridSize + nx;
            if (this.cells[idx] === 0) newlyExplored++;
            this.cells[idx] = 2;
          }
        }
      }
      return newlyExplored;
    }

    getExploredPercentage() {
      let count = 0;
      for (let i = 0; i < this.cells.length; i++) if (this.cells[i] > 0) count++;
      return Number(((count / this.cells.length) * 100).toFixed(1));
    }

    serialize() {
      return Array.from(this.cells).map((v) => (v > 0 ? "1" : "0")).join("");
    }

    deserialize(bitStr) {
      if (!bitStr || bitStr.length !== this.cells.length) return false;
      for (let i = 0; i < this.cells.length; i++) this.cells[i] = bitStr[i] === "1" ? 1 : 0;
      return true;
    }
  }

  // ==================== NOTIFICATION PRIORITY QUEUE ====================
  class NotificationQueue {
    constructor(maxVisible = 4) {
      this.maxVisible = maxVisible;
      this.active = [];
      this.pending = [];
    }

    push(text, opts = {}) {
      const note = {
        id: `nt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        text,
        priority: opts.priority || 0,
        color: opts.color || "#ffd45e",
        duration: opts.duration || 2.8,
        remaining: opts.duration || 2.8,
      };
      if (this.active.length < this.maxVisible) {
        this.active.push(note);
      } else {
        this.pending.push(note);
        this.pending.sort((a, b) => b.priority - a.priority);
      }
      return note;
    }

    update(dt) {
      for (let i = this.active.length - 1; i >= 0; i--) {
        this.active[i].remaining -= dt;
        if (this.active[i].remaining <= 0) this.active.splice(i, 1);
      }
      while (this.active.length < this.maxVisible && this.pending.length > 0) {
        this.active.push(this.pending.shift());
      }
      return this.active;
    }
  }

  // ==================== REACTIVE UI STATE STORE ====================
  class ReactiveStore {
    constructor(initialState = {}) {
      this._state = { ...initialState };
      this._subs = new Map();
    }

    get(key) { return this._state[key]; }

    set(key, value) {
      if (this._state[key] === value) return false;
      const prev = this._state[key];
      this._state[key] = value;
      const list = this._subs.get(key);
      if (list) for (const fn of list) fn(value, prev);
      return true;
    }

    subscribe(key, fn) {
      if (!this._subs.has(key)) this._subs.set(key, []);
      this._subs.get(key).push(fn);
      return () => {
        const list = this._subs.get(key);
        if (list) this._subs.set(key, list.filter((f) => f !== fn));
      };
    }

    snapshot() { return { ...this._state }; }
  }

  return { VirtualListModel, TooltipEngine, FogOfWarGrid, NotificationQueue, ReactiveStore };
})();
