// ============================================================================
// MODULE 44: ADAPTIVE XIANXIA PENTATONIC MUSIC & AMBIENCE DIRECTOR
// 6 Biome Scales, 4 Combat Intensity Layers & Environmental Soundscape Cues
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_MusicDirector = (() => {
  const { clamp } = TVK_Math;

  const BIOME_SCORES = {
    0: {
      name: "Thanh Vân Hoàng Thành — Cổ Cầm Thanh Nhã",
      bpm: 84,
      ambience: "temple_chime",
      melody: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.00],
      bass:   [261.63, 196.00, 220.00, 261.63],
    },
    1: {
      name: "Thanh Vân Ngoại Thành — Tiêu Sáo Du Hiệp",
      bpm: 98,
      ambience: "soft_wind",
      melody: [440.00, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 587.33],
      bass:   [220.00, 261.63, 196.00, 220.00],
    },
    2: {
      name: "Huyền Trúc Bí Cảnh — Sương Trúc Huyền Ảo",
      bpm: 90,
      ambience: "bamboo_rustle",
      melody: [392.00, 440.00, 523.25, 659.25, 587.33, 523.25, 440.00, 392.00],
      bass:   [196.00, 220.00, 164.81, 196.00],
    },
    3: {
      name: "Hàn Băng Tuyết Sơn — Băng Phách Hàn Cầm",
      bpm: 78,
      ambience: "frost_wind",
      melody: [659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 440.00],
      bass:   [220.00, 164.81, 196.00, 220.00],
    },
    4: {
      name: "Xích Diễm Ma Vực — Chiến Cổ Phần Thiên",
      bpm: 124,
      ambience: "lava_rumble",
      melody: [293.66, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 261.63],
      bass:   [146.83, 130.81, 146.83, 110.00],
    },
    5: {
      name: "Thượng Giới Cửu Thiên — Thiên Đình Quyết Chiến",
      bpm: 132,
      ambience: "celestial_bells",
      melody: [587.33, 659.25, 783.99, 880.00, 1046.50, 880.00, 783.99, 659.25],
      bass:   [293.66, 220.00, 261.63, 293.66],
    },
  };

  class AdaptiveMusicDirector {
    constructor(audioEngine = null) {
      this.audio = audioEngine;
      this.currentBiome = 0;
      this.intensity = 0; // 0 = peaceful, 1 = skirmish, 2 = boss, 3 = world boss enrage
      this.stepIndex = 0;
      this.beatAccum = 0;
      this.enabled = false;
    }

    setBiome(biomeId) {
      this.currentBiome = BIOME_SCORES[biomeId] ? biomeId : 0;
    }

    setCombatIntensity(level0to3) {
      this.intensity = clamp(Math.round(level0to3), 0, 3);
    }

    getCurrentTrack() {
      return BIOME_SCORES[this.currentBiome] || BIOME_SCORES[0];
    }

    update(dt) {
      const track = this.getCurrentTrack();
      const effectiveBpm = track.bpm * (1 + this.intensity * 0.12);
      const secPerBeat = 60 / effectiveBpm;
      this.beatAccum += dt;
      if (this.beatAccum < secPerBeat) return null;
      this.beatAccum -= secPerBeat;

      const noteHz = track.melody[this.stepIndex % track.melody.length];
      const bassHz = track.bass[Math.floor(this.stepIndex / 2) % track.bass.length];
      const step = this.stepIndex++;

      if (this.enabled && this.audio && !this.audio.muted) {
        this.audio.playTone({ f0: noteHz, f1: noteHz * 0.996, dur: secPerBeat * 0.85, vol: 0.045, type: "triangle" });
        if (step % 2 === 0) {
          this.audio.playTone({ f0: bassHz, dur: secPerBeat * 1.4, vol: 0.038, type: "sine" });
        }
        // Combat percussion pulse during Boss / Skirmish!
        if (this.intensity >= 1 && step % 2 === 1) {
          this.audio.playTone({ f0: 110 + this.intensity * 20, f1: 48, dur: 0.09, vol: 0.04 + this.intensity * 0.015, type: "square" });
        }
      }
      return { trackName: track.name, step, noteHz, bassHz, intensity: this.intensity };
    }
  }

  return { BIOME_SCORES, AdaptiveMusicDirector };
})();
