// ============================================================================
// MODULE 07: SPATIAL AUDIO MIXER, PENTATONIC XIANXIA BGM & SFX SYNTHESIZER
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Audio = (() => {
  const { clamp } = TVK_Math;

  // Ancient Chinese Pentatonic Scale (Guzheng / Xiao flute frequencies in Hz!)
  const PENTATONIC_HZ = [
    261.63, 293.66, 329.63, 392.00, 440.00, // C4 D4 E4 G4 A4
    523.25, 587.33, 659.25, 783.99, 880.00, // C5 D5 E5 G5 A5
  ];

  class AudioEngine {
    constructor() {
      this._ctx = null;
      this.masterVol = 0.85;
      this.sfxVol = 0.85;
      this.bgmVol = 0.35;
      this.muted = false;
      this.listenerX = 0;
      this.listenerY = 0;
      this.maxHearDist = 900;
      this._bgmTimer = null;
      this._bgmStep = 0;
      this._bgmPlaying = false;
      this._biomeTheme = 0;
    }

    _ensureContext() {
      if (this.muted || typeof window === "undefined") return null;
      if (!this._ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this._ctx = new AC();
      }
      if (this._ctx.state === "suspended") this._ctx.resume().catch(() => {});
      return this._ctx;
    }

    setListener(x, y) {
      this.listenerX = x;
      this.listenerY = y;
    }

    setMuted(m) {
      this.muted = Boolean(m);
      if (this.muted) this.stopBGM();
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    setVolumes({ master, sfx, bgm } = {}) {
      if (master !== undefined) this.masterVol = clamp(master, 0, 1);
      if (sfx !== undefined) this.sfxVol = clamp(sfx, 0, 1);
      if (bgm !== undefined) this.bgmVol = clamp(bgm, 0, 1);
    }

    computeSpatial(worldX, worldY) {
      if (worldX === null || worldX === undefined) return { gain: 1, pan: 0 };
      const dx = worldX - this.listenerX;
      const dy = worldY - this.listenerY;
      const dist = Math.hypot(dx, dy);
      if (dist >= this.maxHearDist) return { gain: 0, pan: 0 };
      const gain = clamp(1 - dist / this.maxHearDist, 0, 1);
      const pan = clamp(dx / (this.maxHearDist * 0.5), -1, 1);
      return { gain: gain * gain, pan };
    }

    playTone(opts = {}) {
      const ac = this._ensureContext();
      if (!ac) return;
      const spatial = this.computeSpatial(opts.x, opts.y);
      if (spatial.gain <= 0.01) return;

      const vol = (opts.vol ?? 0.1) * this.sfxVol * this.masterVol * spatial.gain;
      const now = ac.currentTime + (opts.delay || 0);
      const dur = Math.max(0.02, opts.dur || 0.12);

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = opts.type || "triangle";
      osc.frequency.setValueAtTime(Math.max(30, opts.f0 || 440), now);
      if (opts.f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.f1), now + dur);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, vol), now + Math.min(0.015, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      if (typeof ac.createStereoPanner === "function" && Math.abs(spatial.pan) > 0.01) {
        const panner = ac.createStereoPanner();
        panner.pan.setValueAtTime(spatial.pan, now);
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ac.destination);
      } else {
        osc.connect(gain);
        gain.connect(ac.destination);
      }

      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playNoiseBurst(opts = {}) {
      const ac = this._ensureContext();
      if (!ac) return;
      const dur = Math.max(0.03, opts.dur || 0.14);
      const sr = ac.sampleRate;
      const buf = ac.createBuffer(1, Math.floor(sr * dur), sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);

      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = opts.filterType || "bandpass";
      filter.frequency.value = opts.freq || 1200;

      const gain = ac.createGain();
      const vol = (opts.vol ?? 0.08) * this.sfxVol * this.masterVol;
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start();
    }

    // Xianxia SFX Library
    playSwordSlash(comboStep = 1, x = null, y = null) {
      this.playTone({ f0: 520 + comboStep * 75, f1: 140, dur: 0.09, vol: 0.08, type: "sawtooth", x, y });
      this.playNoiseBurst({ dur: 0.07, freq: 2400 + comboStep * 200, vol: 0.05 });
    }

    playImpact(crit = false, x = null, y = null) {
      this.playTone({ f0: crit ? 280 : 170, f1: 52, dur: crit ? 0.14 : 0.08, vol: crit ? 0.13 : 0.08, type: "square", x, y });
      if (crit) this.playTone({ f0: 880, f1: 1320, dur: 0.12, vol: 0.06, type: "triangle", delay: 0.02, x, y });
    }

    playThunderTribulation(x = null, y = null) {
      this.playTone({ f0: 220, f1: 42, dur: 0.55, vol: 0.16, type: "sawtooth", x, y });
      this.playNoiseBurst({ dur: 0.45, freq: 520, filterType: "lowpass", vol: 0.12 });
      this.playTone({ f0: 660, f1: 1180, dur: 0.32, vol: 0.07, type: "triangle", delay: 0.08, x, y });
    }

    playTempleBell() {
      this.playTone({ f0: 293.66, f1: 291.0, dur: 1.4, vol: 0.09, type: "sine" });
      this.playTone({ f0: 587.33, f1: 584.0, dur: 0.9, vol: 0.04, type: "triangle", delay: 0.02 });
    }

    playLootPickup(isMythic = false) {
      const notes = isMythic ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880.0];
      notes.forEach((hz, i) => {
        this.playTone({ f0: hz, f1: hz * 1.02, dur: 0.14, vol: 0.07, type: "triangle", delay: i * 0.06 });
      });
    }

    playQuestComplete() {
      [392.0, 440.0, 523.25, 659.25, 783.99].forEach((hz, i) => {
        this.playTone({ f0: hz, dur: 0.22, vol: 0.08, type: "triangle", delay: i * 0.075 });
      });
    }

    // Procedural Guzheng Pentatonic BGM Sequencer
    startBGM(biomeId = 0) {
      this._biomeTheme = biomeId;
      if (this._bgmPlaying || this.muted) return;
      this._bgmPlaying = true;
      const motifs = [
        [0, 2, 4, 5, 4, 2, 3, 1], // Thanh Vân Hoàng Thành (serene)
        [2, 4, 5, 7, 5, 4, 2, 0], // Huyền Trúc Hàn Băng (ethereal)
        [0, 1, 3, 4, 3, 1, 0, 2], // Xích Diễm Ma Vực (tense)
        [4, 5, 7, 9, 8, 7, 5, 4], // Thượng Giới Cửu Thiên (celestial)
      ];
      this._bgmTimer = setInterval(() => {
        if (this.muted || !this._bgmPlaying) return;
        const motif = motifs[this._biomeTheme % motifs.length];
        const noteIdx = motif[this._bgmStep % motif.length];
        const hz = PENTATONIC_HZ[noteIdx] || 440;
        this.playTone({ f0: hz, f1: hz * 0.996, dur: 0.55, vol: 0.055 * this.bgmVol, type: "triangle" });
        if (this._bgmStep % 4 === 0) {
          this.playTone({ f0: hz * 0.5, dur: 0.9, vol: 0.04 * this.bgmVol, type: "sine" });
        }
        this._bgmStep++;
      }, 620);
    }

    stopBGM() {
      this._bgmPlaying = false;
      if (this._bgmTimer) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
    }
  }

  return { PENTATONIC_HZ, AudioEngine };
})();
