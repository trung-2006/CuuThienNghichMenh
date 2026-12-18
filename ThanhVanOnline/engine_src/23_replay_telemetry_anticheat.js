// ============================================================================
// MODULE 23: COMBAT REPLAY RECORDER, ANTI-CHEAT VALIDATOR & SESSION TELEMETRY
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Security = (() => {
  // ==================== DETERMINISTIC INPUT REPLAY RECORDER ====================
  class ReplayRecorder {
    constructor(maxFrames = 7200) {
      this.maxFrames = maxFrames;
      this.recording = false;
      this.seed = 1;
      this.frames = [];
      this.startedAt = 0;
    }

    start(seed = 1, metadata = {}) {
      this.recording = true;
      this.seed = seed;
      this.metadata = metadata;
      this.frames.length = 0;
      this.startedAt = Date.now();
    }

    recordFrame(tick, stateSample, actions = []) {
      if (!this.recording) return;
      if (this.frames.length >= this.maxFrames) this.frames.shift();
      this.frames.push({
        t: tick,
        x: Math.round(stateSample.x || 0),
        y: Math.round(stateSample.y || 0),
        hp: Math.round(stateSample.hp || 0),
        acts: actions.slice(),
      });
    }

    stop() {
      this.recording = false;
      return {
        seed: this.seed,
        metadata: this.metadata,
        durationMs: Date.now() - this.startedAt,
        frameCount: this.frames.length,
        frames: this.frames.slice(),
      };
    }
  }

  class ReplayPlayer {
    constructor(replayData) {
      this.data = replayData || { frames: [] };
      this.cursor = 0;
      this.playing = false;
      this.speed = 1.0;
    }

    play() { this.playing = true; }
    pause() { this.playing = false; }
    seek(frameIdx) {
      this.cursor = Math.max(0, Math.min(this.data.frames.length - 1, frameIdx));
      return this.data.frames[this.cursor] || null;
    }

    nextFrame() {
      if (!this.playing || this.cursor >= this.data.frames.length) {
        this.playing = false;
        return null;
      }
      return this.data.frames[this.cursor++];
    }
  }

  // ==================== SERVER-GRADE ANTI-CHEAT VALIDATOR ====================
  class AntiCheatValidator {
    constructor(opts = {}) {
      this.maxMoveSpeed = opts.maxMoveSpeed || 560; // px/sec including mount + dash burst
      this.maxDpsMultiplier = opts.maxDpsMultiplier || 12.0;
      this.maxPacketsPerSec = opts.maxPacketsPerSec || 45;
      this._playerHistory = new Map();
      this.flags = [];
    }

    _getRec(playerId) {
      if (!this._playerHistory.has(playerId)) {
        this._playerHistory.set(playerId, { lastX: null, lastY: null, lastTs: 0, pktCount: 0, pktWindowTs: Date.now(), strikes: 0 });
      }
      return this._playerHistory.get(playerId);
    }

    validateMovement(playerId, x, y, nowMs = Date.now(), isTeleportAllowed = false) {
      const rec = this._getRec(playerId);
      if (rec.lastX === null || isTeleportAllowed) {
        rec.lastX = x; rec.lastY = y; rec.lastTs = nowMs;
        return { valid: true };
      }
      const dtSec = Math.max(0.016, (nowMs - rec.lastTs) / 1000);
      const dist = Math.hypot(x - rec.lastX, y - rec.lastY);
      const speed = dist / dtSec;
      rec.lastX = x; rec.lastY = y; rec.lastTs = nowMs;

      if (speed > this.maxMoveSpeed * 1.45 && dist > 180) {
        rec.strikes++;
        const flag = { ts: nowMs, playerId, type: "SPEED_ANOMALY", speed: Math.round(speed), strikes: rec.strikes };
        this.flags.push(flag);
        return { valid: false, reason: "SPEED_ANOMALY", flag };
      }
      return { valid: true, speed: Math.round(speed) };
    }

    validateDamage(playerId, reportedDamage, playerBaseAtk, skillMult = 4.0) {
      const theoreticalMax = Math.max(100, playerBaseAtk * skillMult * this.maxDpsMultiplier);
      if (reportedDamage > theoreticalMax) {
        const rec = this._getRec(playerId);
        rec.strikes++;
        const flag = { ts: Date.now(), playerId, type: "DAMAGE_ANOMALY", reportedDamage, theoreticalMax, strikes: rec.strikes };
        this.flags.push(flag);
        return { valid: false, clampedDamage: Math.round(theoreticalMax), flag };
      }
      return { valid: true, clampedDamage: reportedDamage };
    }

    validatePacketRate(playerId, nowMs = Date.now()) {
      const rec = this._getRec(playerId);
      if (nowMs - rec.pktWindowTs >= 1000) {
        rec.pktWindowTs = nowMs;
        rec.pktCount = 0;
      }
      rec.pktCount++;
      if (rec.pktCount > this.maxPacketsPerSec) {
        rec.strikes++;
        return { valid: false, reason: "PACKET_FLOOD", count: rec.pktCount };
      }
      return { valid: true, count: rec.pktCount };
    }

    getPlayerStrikes(playerId) {
      return this._playerHistory.get(playerId)?.strikes || 0;
    }
  }

  // ==================== SESSION TELEMETRY & HEATMAP ANALYTICS ====================
  class TelemetryAggregator {
    constructor() {
      this.startedAt = Date.now();
      this.kills = 0;
      this.bossKills = 0;
      this.deaths = 0;
      this.goldEarned = 0;
      this.expEarned = 0;
      this.skillsCast = new Map();
      this.deathPositions = [];
    }

    recordKill(isBoss = false, gold = 0, exp = 0) {
      this.kills++;
      if (isBoss) this.bossKills++;
      this.goldEarned += gold;
      this.expEarned += exp;
    }

    recordSkillCast(skillName) {
      this.skillsCast.set(skillName, (this.skillsCast.get(skillName) || 0) + 1);
    }

    recordDeath(x, y, killerName) {
      this.deaths++;
      this.deathPositions.push({ x: Math.round(x), y: Math.round(y), killerName, ts: Date.now() });
      if (this.deathPositions.length > 50) this.deathPositions.shift();
    }

    getSummary() {
      const mins = Math.max(0.1, (Date.now() - this.startedAt) / 60000);
      return {
        sessionMinutes: Number(mins.toFixed(1)),
        kills: this.kills,
        bossKills: this.bossKills,
        deaths: this.deaths,
        killsPerMin: Number((this.kills / mins).toFixed(1)),
        goldPerHour: Math.round((this.goldEarned / mins) * 60),
        expPerHour: Math.round((this.expEarned / mins) * 60),
        topSkills: Array.from(this.skillsCast.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6),
      };
    }
  }

  return { ReplayRecorder, ReplayPlayer, AntiCheatValidator, TelemetryAggregator };
})();
