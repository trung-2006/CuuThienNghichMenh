// ============================================================================
// CRISP 16-BIT PIXEL ART SPRITE, ICON & MONSTER RENDERER (Canvas Pixel Grid)
// Zero blurry scaling — true frame-by-frame walk, run, idle & attack pixels!
// ============================================================================

window.PX_ART = (() => {
  const DATA = window.PX_DATA;

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Draw crisp 16x20 Pixel Cultivator (4 directions, 4-frame walk cycle, Male/Female hair, 5 weapons, Guild aura!)
  function drawHeroPixel(ctx, cx, footY, scale, opts) {
    const role = DATA.ROLES.find((r) => r.id === opts.roleId) || DATA.ROLES[0];
    const skinTint = DATA.SKIN_TINTS[opts.skinIdx || 0] || DATA.SKIN_TINTS[0];
    const robeCol = skinTint.robeOverride || role.robe;
    const trimCol = opts.guildColor || role.trim;
    const hairCol = opts.isFemale ? (role.id === "LinhTu" ? "#bfe8db" : "#1d1a2c") : "#191826";
    const skinCol = "#f7d4b6";
    const bootCol = "#20192b";

    const dir = opts.dir || "down"; // "down" | "up" | "left" | "right"
    const moving = opts.moving || false;
    const frame = moving ? (Math.floor(opts.animT * 8) % 4) : 0;
    const bob = moving ? ((frame === 1 || frame === 3) ? -1 : 0) : (Math.sin(opts.animT * 3) > 0.3 ? -0.5 : 0);
    const atkP = opts.atkProg || 0;
    const s = scale;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY));

    // Ground pixel shadow + Guild aura ring
    px(ctx, -6 * s, -1.5 * s, 12 * s, 3 * s, "rgba(0,0,0,0.45)");
    if (opts.guildColor) {
      ctx.strokeStyle = opts.guildColor;
      ctx.lineWidth = Math.max(1.5, s * 0.6);
      ctx.strokeRect(-8 * s, -2.5 * s, 16 * s, 5 * s);
    }

    const flip = dir === "left";
    if (flip) ctx.scale(-1, 1);
    const oy = Math.round(bob * s);

    // 1. Alternating Pixel Boots (True 4-frame stride!)
    const leftLegY = (frame === 1 ? -1.5 : 0) * s;
    const rightLegY = (frame === 3 ? -1.5 : 0) * s;
    const leftLegX = (frame === 1 ? -1 : frame === 3 ? 1 : 0) * s;
    const rightLegX = (frame === 3 ? 1 : frame === 1 ? -1 : 0) * s;
    px(ctx, -4 * s + leftLegX, -3 * s + leftLegY, 3 * s, 3 * s, bootCol);
    px(ctx, 1 * s + rightLegX, -3 * s + rightLegY, 3 * s, 3 * s, bootCol);

    // 2. Flowing Lower Robe / Skirt
    const hemShift = moving ? (frame === 1 ? -0.8 : frame === 3 ? 0.8 : 0) * s : 0;
    px(ctx, -5 * s + hemShift, -7 * s + oy, 10 * s, 4.5 * s, robeCol);
    px(ctx, -5 * s + hemShift, -3.5 * s + oy, 10 * s, 1 * s, trimCol);
    // Waist sash + gold buckle
    px(ctx, -4.5 * s, -8 * s + oy, 9 * s, 1.5 * s, trimCol);
    px(ctx, -1 * s, -8 * s + oy, 2 * s, 1.5 * s, "#ffd45e");

    // 3. Torso & Sleeves
    px(ctx, -5 * s, -13 * s + oy, 10 * s, 5.5 * s, robeCol);
    px(ctx, -2 * s, -13 * s + oy, 4 * s, 5 * s, trimCol); // inner lapel
    // Arms (swinging opposite legs)
    const armOff = moving ? (frame === 1 ? 1 : frame === 3 ? -1 : 0) * s : 0;
    px(ctx, -7 * s, -12.5 * s + oy + armOff, 2.5 * s, 5 * s, robeCol);
    px(ctx, 4.5 * s, -12.5 * s + oy - armOff, 2.5 * s, 5 * s, robeCol);

    // 4. Head, Face & Gender-Distinct Hair + Hairpin/Crown
    px(ctx, -4 * s, -20 * s + oy, 8 * s, 7 * s, skinCol);
    if (dir === "up") {
      px(ctx, -4.5 * s, -21 * s + oy, 9 * s, 8 * s, hairCol);
      if (opts.isFemale) px(ctx, -5 * s, -15 * s + oy, 10 * s, 5 * s, hairCol); // long flowing back hair
    } else {
      // Hair top & side locks
      px(ctx, -4.5 * s, -21.5 * s + oy, 9 * s, 3 * s, hairCol);
      px(ctx, -4.5 * s, -19 * s + oy, 1.5 * s, (opts.isFemale ? 8 : 4) * s, hairCol);
      px(ctx, 3 * s, -19 * s + oy, 1.5 * s, (opts.isFemale ? 8 : 4) * s, hairCol);
      // Eyes
      const eyeX = dir === "right" || dir === "left" ? 1 : 0;
      px(ctx, (-2.5 + eyeX) * s, -17 * s + oy, 1.5 * s, 1.8 * s, "#141020");
      px(ctx, (1.2 + eyeX) * s, -17 * s + oy, 1.5 * s, 1.8 * s, "#141020");
    }
    // Topknot + Daoist Crown / Female Jade Hairpin
    px(ctx, -2 * s, -23.5 * s + oy, 4 * s, 2.5 * s, hairCol);
    if (opts.isFemale) {
      px(ctx, -4 * s, -22.5 * s + oy, 8 * s, 1 * s, "#ffd45e"); // golden hairpin
      px(ctx, 3.5 * s, -22 * s + oy, 1.5 * s, 2.5 * s, "#52e89d"); // jade tassel
    } else {
      px(ctx, -2 * s, -23 * s + oy, 4 * s, 1.2 * s, "#ffd45e"); // daoist crown
    }

    // 5. Pixel Weapon (swings crisply on attack!)
    ctx.save();
    const swingAng = atkP > 0 ? (-1.2 + atkP * 2.8) : (moving ? Math.sin(opts.animT * 8) * 0.12 : 0);
    ctx.translate(6 * s, -10 * s + oy);
    ctx.rotate(swingAng);
    const wCol = opts.weaponColor || role.color;
    if (role.id === "KiemTu") {
      px(ctx, -0.8 * s, -11 * s, 1.6 * s, 11 * s, wCol);
      px(ctx, -2.5 * s, -1 * s, 5 * s, 1.5 * s, "#ffd45e");
      px(ctx, -0.8 * s, 0.5 * s, 1.6 * s, 2.5 * s, "#5c3b1e");
    } else if (role.id === "DaoTu") {
      px(ctx, -1 * s, -11 * s, 3.2 * s, 10 * s, wCol);
      px(ctx, 1.5 * s, -10 * s, 1.2 * s, 8 * s, "#fff0f0");
      px(ctx, -2 * s, -1 * s, 5 * s, 1.5 * s, "#ffd45e");
    } else if (role.id === "PhapTu") {
      px(ctx, -0.8 * s, -11 * s, 1.6 * s, 14 * s, "#784c28");
      px(ctx, -2.5 * s, -14 * s, 5 * s, 4 * s, wCol);
      px(ctx, -1 * s, -13 * s, 2 * s, 2 * s, "#fff6c2");
    } else if (role.id === "TheTu") {
      px(ctx, -2 * s, -3 * s, 4.5 * s, 4.5 * s, "#ffd45e");
      px(ctx, -1 * s, -2 * s, 2.5 * s, 2.5 * s, wCol);
    } else {
      px(ctx, -0.8 * s, -11 * s, 1.6 * s, 13 * s, "#5c4226");
      px(ctx, -2.5 * s, -12 * s, 5 * s, 5 * s, "#52e89d");
      px(ctx, -1 * s, -10.5 * s, 2 * s, 2 * s, "#ffffff");
    }
    ctx.restore();

    // Hit Flash
    if (opts.flash) {
      ctx.globalCompositeOperation = "source-atop";
      px(ctx, -12 * s, -26 * s, 24 * s, 30 * s, "rgba(255,60,60,0.6)");
    }

    ctx.restore();
  }

  // Draw Pixel NPC (Elder, Merchant, Guild Master)
  function drawNpcPixel(ctx, cx, footY, scale, npc, t) {
    const s = scale;
    const bob = Math.sin(t * 2.5 + cx) > 0.3 ? -1 : 0;
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY));
    px(ctx, -6 * s, -1.5 * s, 12 * s, 3 * s, "rgba(0,0,0,0.42)");
    const oy = bob * s;
    px(ctx, -5 * s, -13 * s + oy, 10 * s, 12 * s, npc.robe || "#2c4c7a");
    px(ctx, -2 * s, -13 * s + oy, 4 * s, 11 * s, npc.trim || "#ffd45e");
    px(ctx, -4 * s, -20 * s + oy, 8 * s, 7 * s, "#f7d4b6");
    px(ctx, -4.5 * s, -22 * s + oy, 9 * s, 3 * s, npc.hair || "#e8edf5");
    px(ctx, -2.5 * s, -17 * s + oy, 1.4 * s, 1.6 * s, "#12101a");
    px(ctx, 1.2 * s, -17 * s + oy, 1.4 * s, 1.6 * s, "#12101a");
    if (npc.beard) px(ctx, -2.5 * s, -14.5 * s + oy, 5 * s, 3.5 * s, "#f0f4fa");
    // Floating golden quest "!" marker
    if (npc.hasQuest) {
      const qb = Math.sin(t * 5) * 2.5 * s;
      px(ctx, -1.2 * s, -30 * s + qb, 2.4 * s, 4.5 * s, "#ffe066");
      px(ctx, -1.2 * s, -24.5 * s + qb, 2.4 * s, 1.8 * s, "#ffe066");
    }
    ctx.restore();
  }

  // Draw Pixel Monsters & Giant Bosses (6 distinct biome archetypes!)
  function drawMonsterPixel(ctx, cx, footY, scale, m, t) {
    const s = scale * (m.isBoss ? 1.65 : 1.0);
    const hop = m.moving ? Math.abs(Math.sin(t * 9 + m.phase)) * 3 * s : Math.sin(t * 3 + m.phase) * 1.2 * s;
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY));

    // Shadow + Boss Red Aura
    px(ctx, -7 * s, -1.8 * s, 14 * s, 3.6 * s, "rgba(0,0,0,0.48)");
    if (m.isBoss) {
      ctx.strokeStyle = "rgba(255, 68, 82, 0.8)";
      ctx.lineWidth = 2;
      ctx.strokeRect(-10 * s, -3 * s, 20 * s, 6 * s);
    }

    if (m.flipX) ctx.scale(-1, 1);
    const y = -Math.round(hop);

    if (m.isPkRival) {
      ctx.restore();
      drawHeroPixel(ctx, cx, footY, scale * (m.isBoss ? 1.15 : 1.0), {
        roleId: m.roleId || "DaoTu", isFemale: m.isFemale, guildColor: m.guildColor,
        dir: m.flipX ? "left" : "right", moving: m.moving, animT: t + m.phase,
        atkProg: m.atkAnim > 0 ? 1 - m.atkAnim / 0.28 : 0, flash: m.flashT > 0,
      });
      return;
    }

    const kind = m.kind || "slime";
    if (kind === "slime") {
      px(ctx, -6 * s, -8 * s + y, 12 * s, 8 * s, "#48e69a");
      px(ctx, -4 * s, -10 * s + y, 8 * s, 2 * s, "#78ffbe");
      px(ctx, -3 * s, -6 * s + y, 2 * s, 2 * s, "#121a16");
      px(ctx, 1.5 * s, -6 * s + y, 2 * s, 2 * s, "#121a16");
    } else if (kind === "wolf" || kind === "fox") {
      const body = kind === "fox" ? "#d95b7a" : "#5e6a82";
      const belly = kind === "fox" ? "#ffe6ee" : "#9ba9c4";
      px(ctx, -7 * s, -9 * s + y, 14 * s, 6 * s, body);
      px(ctx, -5 * s, -5 * s + y, 9 * s, 2 * s, belly);
      px(ctx, 4 * s, -12 * s + y, 5 * s, 5 * s, body); // head
      px(ctx, 5 * s, -14 * s + y, 2 * s, 2 * s, body); // ear
      px(ctx, 7 * s, -10.5 * s + y, 1.5 * s, 1.5 * s, "#ff4d5a"); // glowing eye
      px(ctx, -9 * s, -11 * s + y, 3 * s, 4 * s, belly); // tail
      const leg = m.moving ? Math.sin(t * 10 + m.phase) * 2 * s : 0;
      px(ctx, -5 * s + leg, -3 * s + y, 2 * s, 3 * s, "#262c38");
      px(ctx, 3 * s - leg, -3 * s + y, 2 * s, 3 * s, "#262c38");
    } else if (kind === "ice") {
      px(ctx, -6 * s, -15 * s + y, 12 * s, 13 * s, "#65d4f5");
      px(ctx, -4 * s, -18 * s + y, 8 * s, 4 * s, "#c2f4ff");
      px(ctx, -3 * s, -12 * s + y, 2 * s, 2 * s, "#0b2e4a");
      px(ctx, 1.5 * s, -12 * s + y, 2 * s, 2 * s, "#0b2e4a");
      px(ctx, 6 * s, -16 * s + y, 2 * s, 12 * s, "#dcf9ff"); // ice blade
    } else if (kind === "fire") {
      px(ctx, -6 * s, -14 * s + y, 12 * s, 12 * s, "#c42e23");
      px(ctx, -4 * s, -18 * s + y, 8 * s, 5 * s, "#ff7b29");
      px(ctx, -2 * s, -20 * s + y, 4 * s, 3 * s, "#ffe066");
      px(ctx, -3 * s, -11 * s + y, 2 * s, 2 * s, "#fff078");
      px(ctx, 1.5 * s, -11 * s + y, 2 * s, 2 * s, "#fff078");
    } else {
      // Celestial Void Guardian / Ancient Dragon Boss
      px(ctx, -7 * s, -17 * s + y, 14 * s, 15 * s, "#4b2478");
      px(ctx, -9 * s, -15 * s + y, 3 * s, 9 * s, "#ffd45e"); // wings/pauldrons
      px(ctx, 6 * s, -15 * s + y, 3 * s, 9 * s, "#ffd45e");
      px(ctx, -5 * s, -21 * s + y, 10 * s, 5 * s, "#2a1247");
      px(ctx, -3 * s, -19 * s + y, 2 * s, 2 * s, "#ff4d6d");
      px(ctx, 1.5 * s, -19 * s + y, 2 * s, 2 * s, "#ff4d6d");
      px(ctx, -2 * s, -23 * s + y, 4 * s, 2 * s, "#ffd45e");
    }

    if (m.flashT > 0) {
      ctx.globalCompositeOperation = "source-atop";
      px(ctx, -12 * s, -26 * s, 24 * s, 30 * s, "rgba(255,255,255,0.65)");
    }
    ctx.restore();
  }

  // Draw crisp Pixel Icon on any small <canvas> (for Bag items, Equipment slots & Skill bar!)
  function drawIcon(canvas, iconName, color = "#ffd45e") {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const u = w / 16;

    if (iconName === "sword") {
      for (let i = 0; i < 9; i++) px(ctx, (12 - i) * u, (2 + i) * u, 2 * u, 2 * u, i < 3 ? "#e5fbff" : color);
      px(ctx, 3 * u, 9 * u, 5 * u, 1.8 * u, "#ffd45e");
      px(ctx, 2 * u, 12 * u, 2.5 * u, 2.5 * u, "#784924");
    } else if (iconName === "armor") {
      px(ctx, 4 * u, 3 * u, 8 * u, 10 * u, color);
      px(ctx, 2 * u, 4 * u, 3 * u, 5 * u, color);
      px(ctx, 11 * u, 4 * u, 3 * u, 5 * u, color);
      px(ctx, 6 * u, 3 * u, 4 * u, 3 * u, "#1b1430");
      px(ctx, 4 * u, 9 * u, 8 * u, 1.6 * u, "#ffd45e");
    } else if (iconName === "helm") {
      px(ctx, 4 * u, 5 * u, 8 * u, 7 * u, color);
      px(ctx, 6 * u, 3 * u, 4 * u, 3 * u, "#ffd45e");
      px(ctx, 5 * u, 8 * u, 6 * u, 2 * u, "#181028");
    } else if (iconName === "pendant") {
      px(ctx, 7 * u, 2 * u, 2 * u, 4 * u, "#ffd45e");
      px(ctx, 4 * u, 5 * u, 8 * u, 8 * u, "#46df9b");
      px(ctx, 6 * u, 7 * u, 4 * u, 4 * u, "#1c1433");
    } else if (iconName === "relic") {
      px(ctx, 4 * u, 4 * u, 8 * u, 8 * u, color);
      px(ctx, 6 * u, 2 * u, 4 * u, 12 * u, color);
      px(ctx, 6 * u, 6 * u, 4 * u, 4 * u, "#fff6c2");
    } else if (iconName === "ring") {
      px(ctx, 4 * u, 5 * u, 8 * u, 8 * u, "#ffd45e");
      px(ctx, 6 * u, 7 * u, 4 * u, 4 * u, "#1e1636");
      px(ctx, 6 * u, 3 * u, 4 * u, 3 * u, color);
    } else if (iconName === "hpPot") {
      px(ctx, 6 * u, 2 * u, 4 * u, 3 * u, "#d9b37c");
      px(ctx, 4 * u, 5 * u, 8 * u, 9 * u, "#e83546");
      px(ctx, 5 * u, 6 * u, 2 * u, 4 * u, "#ff8f99");
    } else if (iconName === "mpPot") {
      px(ctx, 6 * u, 2 * u, 4 * u, 3 * u, "#d9b37c");
      px(ctx, 4 * u, 5 * u, 8 * u, 9 * u, "#2e8bf5");
      px(ctx, 5 * u, 6 * u, 2 * u, 4 * u, "#9ee0ff");
    } else if (iconName === "skill1") {
      px(ctx, 7 * u, 2 * u, 2 * u, 12 * u, "#57e0f5");
      px(ctx, 3 * u, 4 * u, 2 * u, 9 * u, "#a8f3ff");
      px(ctx, 11 * u, 4 * u, 2 * u, 9 * u, "#a8f3ff");
    } else if (iconName === "skill2") {
      px(ctx, 3 * u, 5 * u, 10 * u, 2 * u, "#ff69b4");
      px(ctx, 5 * u, 8 * u, 9 * u, 2 * u, "#ff99cc");
      px(ctx, 2 * u, 11 * u, 8 * u, 2 * u, "#ffe0f0");
    } else if (iconName === "skill3") {
      px(ctx, 3 * u, 3 * u, 10 * u, 10 * u, "#6e38c4");
      px(ctx, 5 * u, 5 * u, 6 * u, 6 * u, "#ffd45e");
      px(ctx, 7 * u, 2 * u, 2 * u, 12 * u, "#fff3b8");
      px(ctx, 2 * u, 7 * u, 12 * u, 2 * u, "#fff3b8");
    } else if (iconName === "lotus") {
      px(ctx, 6 * u, 3 * u, 4 * u, 10 * u, "#ffd45e");
      px(ctx, 3 * u, 6 * u, 10 * u, 6 * u, "#f0a52b");
      px(ctx, 6 * u, 6 * u, 4 * u, 4 * u, "#fff8cf");
    } else if (iconName === "auto") {
      for (let i = 0; i < 10; i++) {
        px(ctx, (3 + i) * u, (3 + i) * u, 2 * u, 2 * u, "#52e89d");
        px(ctx, (12 - i) * u, (3 + i) * u, 2 * u, 2 * u, "#ffd45e");
      }
    }
  }

  return { drawHeroPixel, drawNpcPixel, drawMonsterPixel, drawIcon };
})();
