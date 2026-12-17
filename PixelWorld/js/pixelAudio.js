// ============================================================================
// RETRO 16-BIT PIXEL RPG WEBAUDIO SFX ENGINE
// ============================================================================

window.PX_AUDIO = (() => {
  let ctx = null;
  let muted = false;

  function ac() {
    if (muted) return null;
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function beep(f0, f1, dur, vol = 0.09, type = "square", delay = 0) {
    const c = ac();
    if (!c) return;
    const now = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, now);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(c.destination);
    o.start(now); o.stop(now + dur + 0.02);
  }

  return {
    get muted() { return muted; },
    toggle() { muted = !muted; return muted; },
    click() { beep(640, 820, 0.045, 0.05, "square"); },
    slash(step = 1) { beep(380 + step * 65, 110, 0.09, 0.08, "sawtooth"); },
    hit() { beep(170, 65, 0.07, 0.09, "square"); },
    skill(i) {
      if (i === 0) { beep(560, 220, 0.16, 0.09, "square"); beep(880, 440, 0.12, 0.06, "triangle", 0.04); }
      else if (i === 1) { beep(760, 320, 0.14, 0.08, "triangle"); }
      else { beep(240, 60, 0.36, 0.12, "sawtooth"); beep(520, 960, 0.25, 0.08, "square", 0.06); }
    },
    loot() { beep(780, 1040, 0.08, 0.07, "square"); beep(1040, 1480, 0.12, 0.07, "square", 0.06); },
    chest() {
      beep(523, 523, 0.09, 0.08, "square", 0);
      beep(659, 659, 0.09, 0.08, "square", 0.08);
      beep(784, 784, 0.09, 0.08, "square", 0.16);
      beep(1046, 1046, 0.22, 0.10, "square", 0.24);
    },
    levelUp() {
      beep(440, 440, 0.09, 0.08, "triangle", 0);
      beep(554, 554, 0.09, 0.08, "triangle", 0.08);
      beep(659, 659, 0.09, 0.08, "triangle", 0.16);
      beep(880, 880, 0.28, 0.11, "triangle", 0.24);
    },
    worldEvent() {
      beep(330, 440, 0.22, 0.09, "triangle", 0);
      beep(440, 660, 0.30, 0.10, "triangle", 0.18);
    },
  };
})();
