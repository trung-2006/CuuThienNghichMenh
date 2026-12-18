// ============================================================================
// MODULE 16: SAVE SYSTEM (CHECKSUM + BASE64), PROFILER & DEV CONSOLE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_System = (() => {
  // ==================== INTEGRITY SAVE SYSTEM WITH MIGRATIONS ====================
  class SaveManager {
    constructor(storageKey = "tvk_engine_save_v2", schemaVersion = 2) {
      this.storageKey = storageKey;
      this.schemaVersion = schemaVersion;
      this._migrations = new Map();
    }

    registerMigration(fromVersion, fn) {
      this._migrations.set(fromVersion, fn);
      return this;
    }

    computeChecksum(str) {
      let hash = 2166136261 >>> 0;
      for (let i = 0; i < str.length; i++) {
        hash ^= str.charCodeAt(i);
        hash = Math.imul(hash, 16777619) >>> 0;
      }
      return hash.toString(16).padStart(8, "0");
    }

    serialize(data) {
      const body = JSON.stringify({ v: this.schemaVersion, savedAt: Date.now(), data });
      const sum = this.computeChecksum(body);
      return JSON.stringify({ sum, body });
    }

    deserialize(raw) {
      if (!raw) return { ok: false, reason: "EMPTY" };
      try {
        const env = JSON.parse(raw);
        if (!env || !env.body || !env.sum) return { ok: false, reason: "BAD_ENVELOPE" };
        if (this.computeChecksum(env.body) !== env.sum) return { ok: false, reason: "CHECKSUM_MISMATCH" };
        const parsed = JSON.parse(env.body);
        let ver = parsed.v || 1;
        let data = parsed.data;
        while (ver < this.schemaVersion) {
          const mig = this._migrations.get(ver);
          if (mig) data = mig(data);
          ver++;
        }
        return { ok: true, version: ver, savedAt: parsed.savedAt, data };
      } catch (err) {
        return { ok: false, reason: "PARSE_ERROR", error: err.message };
      }
    }

    saveToLocalStorage(data) {
      if (typeof localStorage === "undefined") return false;
      try {
        localStorage.setItem(this.storageKey, this.serialize(data));
        return true;
      } catch {
        return false;
      }
    }

    loadFromLocalStorage() {
      if (typeof localStorage === "undefined") return { ok: false, reason: "NO_STORAGE" };
      return this.deserialize(localStorage.getItem(this.storageKey));
    }

    exportCode(data) {
      const packed = this.serialize(data);
      if (typeof btoa === "function") return btoa(unescape(encodeURIComponent(packed)));
      if (typeof Buffer !== "undefined") return Buffer.from(packed, "utf8").toString("base64");
      return packed;
    }

    importCode(code) {
      try {
        let unpacked = code;
        if (typeof atob === "function") unpacked = decodeURIComponent(escape(atob(code)));
        else if (typeof Buffer !== "undefined") unpacked = Buffer.from(code, "base64").toString("utf8");
        return this.deserialize(unpacked);
      } catch (err) {
        return { ok: false, reason: "BAD_CODE", error: err.message };
      }
    }
  }

  // ==================== PERFORMANCE PROFILER ====================
  class PerformanceProfiler {
    constructor(sampleSize = 120) {
      this.sampleSize = sampleSize;
      this.frameTimes = [];
      this.sections = new Map();
      this._starts = new Map();
    }

    begin(label) {
      this._starts.set(label, typeof performance !== "undefined" ? performance.now() : Date.now());
    }

    end(label) {
      const t0 = this._starts.get(label);
      if (t0 === undefined) return 0;
      const dt = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
      if (!this.sections.has(label)) this.sections.set(label, []);
      const arr = this.sections.get(label);
      arr.push(dt);
      if (arr.length > this.sampleSize) arr.shift();
      return dt;
    }

    recordFrameMs(ms) {
      this.frameTimes.push(ms);
      if (this.frameTimes.length > this.sampleSize) this.frameTimes.shift();
    }

    getReport() {
      const avgFrame = this.frameTimes.length
        ? this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length
        : 16.67;
      const p99Frame = this.frameTimes.length
        ? this.frameTimes.slice().sort((a, b) => a - b)[Math.floor(this.frameTimes.length * 0.99)]
        : 16.67;
      const secOut = {};
      for (const [k, arr] of this.sections.entries()) {
        secOut[k] = Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3));
      }
      return {
        fps: Math.round(1000 / Math.max(1, avgFrame)),
        avgFrameMs: Number(avgFrame.toFixed(2)),
        p99FrameMs: Number(p99Frame.toFixed(2)),
        sections: secOut,
      };
    }
  }

  // ==================== DEVELOPER COMMAND CONSOLE ====================
  class DevConsole {
    constructor() {
      this.commands = new Map();
      this.history = [];
    }

    register(name, help, handlerFn) {
      this.commands.set(name.toLowerCase(), { name, help, handlerFn });
      return this;
    }

    execute(line) {
      const trimmed = String(line || "").trim();
      if (!trimmed) return { ok: false, output: "" };
      this.history.push(trimmed);
      const parts = trimmed.split(/\s+/);
      const cmdName = parts[0].toLowerCase().replace(/^\//, "");
      const args = parts.slice(1);

      if (cmdName === "help") {
        const list = Array.from(this.commands.values()).map((c) => `/${c.name} — ${c.help}`).join("\n");
        return { ok: true, output: list };
      }
      const cmd = this.commands.get(cmdName);
      if (!cmd) return { ok: false, output: `Không tìm thấy lệnh: /${cmdName}` };
      try {
        const res = cmd.handlerFn(args);
        return { ok: true, output: String(res ?? "OK") };
      } catch (err) {
        return { ok: false, output: `Lỗi lệnh /${cmdName}: ${err.message}` };
      }
    }
  }

  return { SaveManager, PerformanceProfiler, DevConsole };
})();
