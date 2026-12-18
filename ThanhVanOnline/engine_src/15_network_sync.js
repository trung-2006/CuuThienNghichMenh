// ============================================================================
// MODULE 15: MULTIPLAYER NETWORK SYNC, SNAPSHOT INTERPOLATION & DELTA CODEC
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Network = (() => {
  const { lerp, clamp } = TVK_Math;

  // ==================== ENTITY SNAPSHOT INTERPOLATION BUFFER ====================
  // Smooths 12Hz-20Hz WebSocket updates into silky 60FPS movement for remote players!
  class InterpolationBuffer {
    constructor(delayMs = 110) {
      this.delayMs = delayMs;
      this.entities = new Map(); // id -> [{ ts, x, y, dir, moving, hp, maxHp, ... }]
    }

    pushSnapshot(id, state, serverTs = Date.now()) {
      if (!this.entities.has(id)) this.entities.set(id, []);
      const buf = this.entities.get(id);
      buf.push({ ...state, ts: serverTs });
      if (buf.length > 24) buf.shift();
    }

    remove(id) {
      this.entities.delete(id);
    }

    sample(id, nowMs = Date.now()) {
      const buf = this.entities.get(id);
      if (!buf || buf.length === 0) return null;
      const renderTs = nowMs - this.delayMs;
      if (buf.length === 1 || renderTs <= buf[0].ts) return buf[0];
      const last = buf[buf.length - 1];
      if (renderTs >= last.ts) return last;

      for (let i = 0; i < buf.length - 1; i++) {
        const a = buf[i], b = buf[i + 1];
        if (renderTs >= a.ts && renderTs <= b.ts) {
          const span = Math.max(1, b.ts - a.ts);
          const t = clamp((renderTs - a.ts) / span, 0, 1);
          return {
            ...b,
            x: lerp(a.x, b.x, t),
            y: lerp(a.y, b.y, t),
          };
        }
      }
      return last;
    }

    getActiveIds() {
      return Array.from(this.entities.keys());
    }
  }

  // ==================== CLIENT PREDICTION & RECONCILIATION ====================
  class ClientPredictor {
    constructor() {
      this._seq = 0;
      this.pendingInputs = [];
    }

    recordInput(dx, dy, dt) {
      const seq = ++this._seq;
      const entry = { seq, dx, dy, dt, ts: Date.now() };
      this.pendingInputs.push(entry);
      if (this.pendingInputs.length > 60) this.pendingInputs.shift();
      return entry;
    }

    reconcile(serverState, lastAckSeq, moveSpeed = 200) {
      this.pendingInputs = this.pendingInputs.filter((inp) => inp.seq > lastAckSeq);
      let x = serverState.x;
      let y = serverState.y;
      for (const inp of this.pendingInputs) {
        x += inp.dx * moveSpeed * inp.dt;
        y += inp.dy * moveSpeed * inp.dt;
      }
      return { x, y, remainingInputs: this.pendingInputs.length };
    }
  }

  // ==================== STATE DELTA COMPRESSOR ====================
  class DeltaCompressor {
    constructor() {
      this._lastSent = new Map();
    }

    computeDelta(id, fullState) {
      const prev = this._lastSent.get(id);
      if (!prev) {
        this._lastSent.set(id, { ...fullState });
        return { full: true, data: { ...fullState } };
      }
      const delta = {};
      let changed = false;
      for (const [k, v] of Object.entries(fullState)) {
        if (prev[k] !== v) {
          delta[k] = v;
          prev[k] = v;
          changed = true;
        }
      }
      return changed ? { full: false, data: delta } : null;
    }

    applyDelta(target, packet) {
      if (!packet || !packet.data) return target;
      return Object.assign(target, packet.data);
    }

    reset(id = null) {
      if (id) this._lastSent.delete(id);
      else this._lastSent.clear();
    }
  }

  // ==================== LATENCY & HEARTBEAT MONITOR ====================
  class PingMonitor {
    constructor() {
      this.samples = [];
      this.lastPingSent = 0;
      this.rttMs = 12;
      this.jitterMs = 0;
    }

    markSent(nowMs = Date.now()) {
      this.lastPingSent = nowMs;
      return nowMs;
    }

    markPong(sentTs, nowMs = Date.now()) {
      const rtt = Math.max(1, nowMs - sentTs);
      this.samples.push(rtt);
      if (this.samples.length > 16) this.samples.shift();
      const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
      this.rttMs = Math.round(avg);
      const variance = this.samples.reduce((acc, s) => acc + Math.abs(s - avg), 0) / this.samples.length;
      this.jitterMs = Math.round(variance);
      return { rtt: this.rttMs, jitter: this.jitterMs };
    }
  }

  return { InterpolationBuffer, ClientPredictor, DeltaCompressor, PingMonitor };
})();
