window.TVK_AUDIO = (() => {
  let ctx = null, muted = false;
  function ac() {
    if (muted) return null;
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(f0, f1, dur, vol = 0.08, type = "square", delay = 0) {
    const c = ac(); if (!c) return;
    const now = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
    g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(c.destination); o.start(now); o.stop(now + dur + 0.02);
  }
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; return muted; },
    click() { tone(620, 800, 0.04, 0.05, "square"); },
    slash(i = 1) { tone(420 + i * 60, 120, 0.08, 0.07, "sawtooth"); },
    hit() { tone(180, 65, 0.06, 0.07, "square"); },
    skill(i) { tone(540 + i * 50, 150, 0.16, 0.08, "sawtooth"); tone(880, 420, 0.12, 0.05, "triangle", 0.04); },
    thunder() { tone(210, 45, 0.42, 0.12, "sawtooth"); tone(660, 1080, 0.28, 0.07, "triangle", 0.08); },
    loot() { tone(780, 1180, 0.09, 0.07, "square"); tone(1180, 1560, 0.12, 0.06, "square", 0.06); },
    levelUp() { tone(440, 440, 0.08, 0.07, "triangle", 0); tone(554, 554, 0.08, 0.07, "triangle", 0.08); tone(659, 880, 0.25, 0.09, "triangle", 0.16); },
  };
})();
