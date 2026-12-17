// ============================================================================
// PROCEDURAL WEBAUDIO XIANXIA SFX ENGINE (Zero external MP3 dependencies)
// ============================================================================

window.CT_AUDIO = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(f0, f1, dur, vol = 0.12, type = "sawtooth", delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    slash(step = 1) { tone(440 + step * 75, 115, 0.11, 0.10, "sawtooth"); },
    skill(idx = 0) {
      if (idx === 0) { tone(520, 140, 0.24, 0.13, "sawtooth"); tone(820, 320, 0.18, 0.08, "triangle", 0.04); }
      else if (idx === 1) { tone(720, 220, 0.18, 0.11, "sine"); tone(340, 90, 0.20, 0.10, "sawtooth", 0.03); }
      else { tone(260, 58, 0.45, 0.16, "sawtooth"); tone(660, 210, 0.35, 0.10, "triangle", 0.06); }
    },
    thunder() {
      tone(190, 38, 0.55, 0.18, "sawtooth");
      tone(520, 880, 0.32, 0.09, "triangle", 0.12);
      tone(780, 1180, 0.36, 0.08, "sine", 0.24);
    },
    loot() { tone(740, 1180, 0.12, 0.09, "sine"); tone(980, 1480, 0.16, 0.08, "triangle", 0.07); },
    hit() { tone(165, 62, 0.08, 0.09, "square"); },
    click() { tone(520, 660, 0.05, 0.05, "sine"); },
    levelUp() {
      tone(440, 554, 0.18, 0.10, "triangle", 0);
      tone(554, 659, 0.18, 0.10, "triangle", 0.10);
      tone(659, 880, 0.32, 0.12, "sine", 0.20);
    },
  };
})();
