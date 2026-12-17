// ============================================================================
// HD-2D PIXEL ART RENDERER — THANH VÂN KÝ INSPIRED 32x32 CHIBI & IMPERIAL CITY
// Crisp 1px ink outlines, shaded robes, Bagua Teleport Circle, Dragon Pillars,
// Mộc Nhân training dummies, Pagodas, Red Lanterns, Wings & Meditation Auras!
// ============================================================================

window.TVK_ART = (() => {
  const DATA = window.TVK_DATA;

  function p(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Draw shaded HD-2D Chibi Pixel Cultivator (1px ink outline + 4-frame walk + Meditation + Wings!)
  function drawChibiHero(ctx, cx, footY, scale, opts) {
    const role = DATA.ROLES.find((r) => r.id === opts.roleId) || DATA.ROLES[0];
    const robe = opts.robeOverride || role.robe;
    const robeDark = opts.robeDarkOverride || role.robeDark;
    const trim = opts.guildColor || role.trim;
    const hair = opts.isFemale ? (role.id === "LinhTu" ? "#a6e0d0" : "#1b1d2e") : "#161926";
    const hairHi = opts.isFemale ? (role.id === "LinhTu" ? "#d6fff2" : "#3a4060") : "#323854";
    const ink = "#0e111a";
    const skin = "#fce0c5";
    const skinSh = "#e0b38d";

    const s = scale;
    const dir = opts.dir || "down";
    const moving = Boolean(opts.moving) && !opts.meditating;
    const med = Boolean(opts.meditating);
    const frame = moving ? (Math.floor(opts.animT * 9) % 4) : 0;
    const bob = med ? Math.sin(opts.animT * 3.5) * 2.2 - 3.5 : (moving ? ((frame === 1 || frame === 3) ? -1.4 : 0) : Math.sin(opts.animT * 2.8) * 0.4);
    const atkP = opts.atkProg || 0;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY));

    // Meditation Glowing Bagua Qi Circle beneath floating hero!
    if (med) {
      ctx.save();
      ctx.scale(1, 0.45);
      ctx.rotate(opts.animT * 1.4);
      ctx.strokeStyle = "rgba(94, 232, 255, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 12 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 212, 94, 0.75)";
      ctx.setLineDash([4 * s, 3 * s]);
      ctx.beginPath(); ctx.arc(0, 0, 9 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else {
      // Soft elliptical pixel ground shadow
      ctx.fillStyle = "rgba(6, 10, 18, 0.48)";
      ctx.beginPath(); ctx.ellipse(0, -1 * s, 6.5 * s, 2.4 * s, 0, 0, Math.PI * 2); ctx.fill();
      if (opts.guildColor) {
        ctx.strokeStyle = opts.guildColor; ctx.globalAlpha = 0.65; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, -1 * s, 8.2 * s, 3.2 * s, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    const flip = dir === "left";
    if (flip) ctx.scale(-1, 1);
    const oy = Math.round(bob * s);

    // Optional Immortal Fiery / Celestial Wings (unlocked on Breakthrough or High Realm!)
    if (opts.hasWings) {
      const flap = Math.sin(opts.animT * 6) * 1.5 * s;
      const wCol = opts.wingColor || "#ff5a36";
      const wHi = "#ffd45e";
      p(ctx, -13 * s, -15 * s + oy + flap, 7 * s, 6 * s, ink);
      p(ctx, -12 * s, -14 * s + oy + flap, 6 * s, 4 * s, wCol);
      p(ctx, -11 * s, -13 * s + oy + flap, 3 * s, 2 * s, wHi);
      p(ctx, 6 * s, -15 * s + oy + flap, 7 * s, 6 * s, ink);
      p(ctx, 6 * s, -14 * s + oy + flap, 6 * s, 4 * s, wCol);
      p(ctx, 8 * s, -13 * s + oy + flap, 3 * s, 2 * s, wHi);
    }

    // 1. Boots / Crossed Legs
    if (med) {
      p(ctx, -6 * s, -4 * s + oy, 12 * s, 3.5 * s, ink);
      p(ctx, -5 * s, -3.5 * s + oy, 10 * s, 2.5 * s, robeDark);
    } else {
      const lOff = (frame === 1 ? -1.4 : frame === 3 ? 0.8 : 0) * s;
      const rOff = (frame === 3 ? -1.4 : frame === 1 ? 0.8 : 0) * s;
      p(ctx, -4.5 * s + lOff, -3.5 * s, 3.5 * s, 3.5 * s, ink);
      p(ctx, -3.8 * s + lOff, -3 * s, 2.2 * s, 2.2 * s, "#2b3248");
      p(ctx, 1 * s + rOff, -3.5 * s, 3.5 * s, 3.5 * s, ink);
      p(ctx, 1.6 * s + rOff, -3 * s, 2.2 * s, 2.2 * s, "#2b3248");
    }

    // 2. Layered Shaded Xianxia Robe with crisp 1px ink border
    p(ctx, -6 * s, -13 * s + oy, 12 * s, 10 * s, ink);
    p(ctx, -5 * s, -12 * s + oy, 10 * s, 8.2 * s, robe);
    p(ctx, -5 * s, -6.5 * s + oy, 10 * s, 2.7 * s, robeDark); // lower skirt shade
    p(ctx, -1.8 * s, -12 * s + oy, 3.6 * s, 8.2 * s, trim);   // front sash
    p(ctx, -5 * s, -8.2 * s + oy, 10 * s, 1.4 * s, trim);     // belt
    p(ctx, -1.2 * s, -8.4 * s + oy, 2.4 * s, 1.8 * s, "#ffd45e"); // gold jade buckle

    // Sleeves
    const armSw = moving ? (frame === 1 ? 1.2 : frame === 3 ? -1.2 : 0) * s : 0;
    p(ctx, -7.5 * s, -12 * s + oy + armSw, 2.5 * s, 5.5 * s, ink);
    p(ctx, -6.8 * s, -11.3 * s + oy + armSw, 1.8 * s, 4 * s, robe);
    p(ctx, 5 * s, -12 * s + oy - armSw, 2.5 * s, 5.5 * s, ink);
    p(ctx, 5 * s, -11.3 * s + oy - armSw, 1.8 * s, 4 * s, robe);

    // 3. Cute HD-2D Chibi Head + Expressive Eyes + Shaded Hair
    p(ctx, -5.5 * s, -22 * s + oy, 11 * s, 9.5 * s, ink);
    p(ctx, -4.5 * s, -21 * s + oy, 9 * s, 7.6 * s, skin);
    p(ctx, -4.5 * s, -14.8 * s + oy, 9 * s, 1.4 * s, skinSh); // chin shadow

    if (dir === "up") {
      p(ctx, -5 * s, -22 * s + oy, 10 * s, 9 * s, hair);
      p(ctx, -4 * s, -21 * s + oy, 8 * s, 2 * s, hairHi);
      if (opts.isFemale) p(ctx, -5.5 * s, -14 * s + oy, 11 * s, 4.5 * s, hair);
    } else {
      // Hair fringe & highlight
      p(ctx, -5.5 * s, -23 * s + oy, 11 * s, 4.2 * s, ink);
      p(ctx, -4.8 * s, -22.2 * s + oy, 9.6 * s, 3 * s, hair);
      p(ctx, -3.5 * s, -21.6 * s + oy, 7 * s, 1.1 * s, hairHi);
      // Side locks
      const lockLen = opts.isFemale ? 8.5 : 4.2;
      p(ctx, -5.2 * s, -19.5 * s + oy, 1.8 * s, lockLen * s, hair);
      p(ctx, 3.4 * s, -19.5 * s + oy, 1.8 * s, lockLen * s, hair);
      // Shaded Chibi Eyes (white specular dot!)
      const ex = (dir === "right" || dir === "left") ? 0.9 : 0;
      p(ctx, (-3 + ex) * s, -17.5 * s + oy, 1.9 * s, 2.3 * s, "#121524");
      p(ctx, (-2.6 + ex) * s, -17.3 * s + oy, 0.8 * s, 0.8 * s, "#ffffff");
      p(ctx, (1.1 + ex) * s, -17.5 * s + oy, 1.9 * s, 2.3 * s, "#121524");
      p(ctx, (1.5 + ex) * s, -17.3 * s + oy, 0.8 * s, 0.8 * s, "#ffffff");
      // Subtle blush on Female
      if (opts.isFemale) {
        p(ctx, (-3.8 + ex) * s, -15.3 * s + oy, 1.4 * s, 0.9 * s, "rgba(255,120,140,0.45)");
        p(ctx, (2.4 + ex) * s, -15.3 * s + oy, 1.4 * s, 0.9 * s, "rgba(255,120,140,0.45)");
      }
    }

    // Topknot + Daoist Gold Crown / Jade Hairpin
    p(ctx, -2.5 * s, -25.2 * s + oy, 5 * s, 3 * s, ink);
    p(ctx, -1.8 * s, -24.5 * s + oy, 3.6 * s, 2 * s, hair);
    if (opts.isFemale) {
      p(ctx, -4.6 * s, -23.5 * s + oy, 9.2 * s, 1 * s, "#ffd45e");
      p(ctx, 4 * s, -23 * s + oy, 1.6 * s, 2.8 * s, "#52e89d");
    } else {
      p(ctx, -2.2 * s, -24 * s + oy, 4.4 * s, 1.3 * s, "#ffd45e");
    }

    // 4. Shaded Glowing Pixel Weapon (hidden while meditating)
    if (!med) {
      ctx.save();
      const sw = atkP > 0 ? (-1.35 + atkP * 3.1) : (moving ? Math.sin(opts.animT * 9) * 0.14 : -0.1);
      ctx.translate(6.2 * s, -9.5 * s + oy);
      ctx.rotate(sw);
      const wc = opts.weaponColor || role.color;
      if (role.id === "KiemTu") {
        p(ctx, -1.3 * s, -12.5 * s, 2.6 * s, 12.5 * s, ink);
        p(ctx, -0.7 * s, -11.8 * s, 1.4 * s, 11.2 * s, wc);
        p(ctx, -0.2 * s, -11 * s, 0.6 * s, 9 * s, "#ffffff");
        p(ctx, -2.8 * s, -1.2 * s, 5.6 * s, 1.6 * s, "#ffd45e");
        p(ctx, -0.8 * s, 0.4 * s, 1.6 * s, 2.6 * s, "#6b3f1d");
      } else if (role.id === "DaoTu") {
        p(ctx, -1.5 * s, -12 * s, 4.2 * s, 11.5 * s, ink);
        p(ctx, -0.8 * s, -11.2 * s, 2.8 * s, 10 * s, wc);
        p(ctx, 1.2 * s, -10.5 * s, 1 * s, 8.5 * s, "#ffe5e5");
        p(ctx, -2.4 * s, -1 * s, 5.2 * s, 1.6 * s, "#ffd45e");
      } else if (role.id === "PhapTu") {
        p(ctx, -1.2 * s, -12 * s, 2.4 * s, 15 * s, ink);
        p(ctx, -0.6 * s, -11.2 * s, 1.2 * s, 13.6 * s, "#8a562c");
        p(ctx, -3 * s, -15.5 * s, 6 * s, 4.8 * s, ink);
        p(ctx, -2.2 * s, -14.8 * s, 4.4 * s, 3.4 * s, wc);
        p(ctx, -1 * s, -13.8 * s, 2 * s, 1.6 * s, "#ffffff");
      } else if (role.id === "TheTu") {
        p(ctx, -2.5 * s, -3.5 * s, 5.2 * s, 5.2 * s, ink);
        p(ctx, -1.8 * s, -2.8 * s, 3.8 * s, 3.8 * s, "#ffd45e");
        p(ctx, -1 * s, -2 * s, 2.2 * s, 2.2 * s, wc);
      } else {
        p(ctx, -1.1 * s, -11.5 * s, 2.2 * s, 14 * s, ink);
        p(ctx, -0.5 * s, -11 * s, 1 * s, 13 * s, "#634424");
        p(ctx, -2.8 * s, -13 * s, 5.6 * s, 5.6 * s, ink);
        p(ctx, -2 * s, -12.2 * s, 4 * s, 4 * s, "#52e89d");
        p(ctx, -1 * s, -11.2 * s, 2 * s, 2 * s, "#ffffff");
      }
      ctx.restore();
    }

    if (opts.flash) {
      ctx.globalCompositeOperation = "source-atop";
      p(ctx, -15 * s, -28 * s, 30 * s, 34 * s, "rgba(255,80,80,0.58)");
    }
    ctx.restore();
  }

  // Draw Training Dummy (Mộc Nhân - Thái Cực / Luyện Chiêu) — exact Thanh Vân Ký touch!
  function drawMocNhan(ctx, x, y, flashT) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const wobble = flashT > 0 ? Math.sin(flashT * 80) * 5 : 0;
    // Stone base pedestal
    p(ctx, -18, -6, 36, 12, "#1c2230");
    p(ctx, -15, -4, 30, 8, "#6e7a8f");
    p(ctx, -12, -2, 24, 4, "#8e9bb3");
    // Wooden dummy body
    ctx.translate(wobble, 0);
    p(ctx, -4, -22, 8, 20, "#4a2c17");
    p(ctx, -11, -46, 22, 26, "#1a110a");
    p(ctx, -9, -44, 18, 22, "#a36836");
    p(ctx, -7, -42, 14, 18, "#bf8048");
    // Arms
    p(ctx, -18, -38, 8, 6, "#8c5528");
    p(ctx, 10, -38, 8, 6, "#8c5528");
    // Head
    p(ctx, -8, -60, 16, 15, "#1a110a");
    p(ctx, -6, -58, 12, 11, "#c78b52");
    p(ctx, -3, -53, 6, 3, "#6b3b18");
    if (flashT > 0) {
      ctx.globalCompositeOperation = "source-atop";
      p(ctx, -24, -64, 48, 74, "rgba(255,235,140,0.55)");
    }
    ctx.restore();
  }

  // Draw Ornate Glowing Purple-Gold Bagua Teleport Circle (Truyền Tống Trận [M]!)
  function drawTeleportCircle(ctx, cx, cy, t) {
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 112);
    g.addColorStop(0, "rgba(182, 112, 255, 0.52)");
    g.addColorStop(0.65, "rgba(118, 72, 212, 0.28)");
    g.addColorStop(1, "rgba(118, 72, 212, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 2); ctx.fill();

    ctx.rotate(t * 0.35);
    ctx.strokeStyle = "rgba(232, 178, 255, 0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255, 212, 110, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();

    // 8 Bagua trigrams around ring
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      ctx.fillStyle = "rgba(255, 224, 145, 0.85)";
      ctx.fillRect(-10, -88, 20, 3);
      ctx.fillRect(-10, -83, i % 2 === 0 ? 20 : 8, 3);
      if (i % 2 !== 0) ctx.fillRect(2, -83, 8, 3);
      ctx.restore();
    }
    // Inner rotating rune square
    ctx.rotate(-t * 0.75);
    ctx.strokeStyle = "rgba(130, 232, 255, 0.78)";
    ctx.strokeRect(-32, -32, 64, 64);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-32, -32, 64, 64);
    ctx.restore();
  }

  // Draw Carved Jade Dragon Pillar (Long Trụ)
  function drawDragonPillar(ctx, x, y) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    p(ctx, -14, -4, 28, 10, "rgba(0,0,0,0.42)");
    p(ctx, -13, -12, 26, 14, "#59657a");
    p(ctx, -10, -10, 20, 10, "#8392ab");
    p(ctx, -8, -68, 16, 58, "#182433");
    p(ctx, -6, -66, 12, 54, "#8fd6e8"); // jade pillar shaft
    p(ctx, -3, -64, 4, 50, "#d1f6ff");  // specular highlight
    // Coiled golden pixel dragon bands
    p(ctx, -10, -52, 20, 6, "#d99d2b"); p(ctx, -8, -50, 16, 3, "#ffe485");
    p(ctx, -10, -34, 20, 6, "#d99d2b"); p(ctx, -8, -32, 16, 3, "#ffe485");
    p(ctx, -10, -18, 20, 6, "#d99d2b");
    p(ctx, -6, -74, 12, 8, "#5ee8ff"); // glowing spirit orb on top
    ctx.restore();
  }

  // Draw Hanging Red Silk Lantern on Wooden Post
  function drawHangingLantern(ctx, x, y, t) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const sway = Math.sin(t * 2.5 + x * 0.02) * 2;
    const rad = 52 + Math.sin(t * 3 + y) * 5;
    const g = ctx.createRadialGradient(12, -38, 2, 12, -38, rad);
    g.addColorStop(0, "rgba(255, 118, 64, 0.36)");
    g.addColorStop(1, "rgba(255, 118, 64, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(12, -38, rad, 0, Math.PI * 2); ctx.fill();

    p(ctx, -6, -3, 12, 6, "rgba(0,0,0,0.4)");
    p(ctx, -3, -64, 6, 64, "#3b2217"); // dark wood post
    p(ctx, -3, -64, 22, 5, "#543122"); // crossbeam
    p(ctx, 12 + sway, -59, 2, 7, "#ffd45e"); // string
    p(ctx, 4 + sway, -52, 16, 18, "#8c141c"); // crimson lantern
    p(ctx, 6 + sway, -50, 12, 14, "#e6323c");
    p(ctx, 9 + sway, -48, 6, 10, "#ffaa5c"); // warm glow core
    p(ctx, 6 + sway, -53, 12, 2, "#ffd45e");
    p(ctx, 6 + sway, -34, 12, 2, "#ffd45e");
    p(ctx, 11 + sway, -32, 2, 7, "#ff4d5a"); // tassel
    ctx.restore();
  }

  // Draw Carved Stone Courtyard Lantern (Đèn Đá Cổ)
  function drawStoneLantern(ctx, x, y, t) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const g = ctx.createRadialGradient(0, -28, 2, 0, -28, 42);
    g.addColorStop(0, "rgba(255, 224, 130, 0.38)");
    g.addColorStop(1, "rgba(255, 224, 130, 0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -28, 42, 0, Math.PI * 2); ctx.fill();
    p(ctx, -10, -4, 20, 7, "rgba(0,0,0,0.4)");
    p(ctx, -9, -12, 18, 12, "#737e91");
    p(ctx, -6, -36, 12, 26, "#8c98ad");
    p(ctx, -4, -32, 8, 12, "#ffdf78"); // lit paper window
    p(ctx, -11, -42, 22, 7, "#525d70"); // stone cap roof
    p(ctx, -6, -46, 12, 5, "#7c889e");
    ctx.restore();
  }

  // Draw Ornate Multi-Tiered Green-Tile Xianxia Pagoda (Vạn Bảo Các!)
  function drawPagoda(ctx, x, y, label) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    p(ctx, -64, -8, 128, 22, "rgba(0,0,0,0.45)");
    // Base stone plinth
    p(ctx, -56, -24, 112, 24, "#667185");
    p(ctx, -50, -20, 100, 16, "#8c98ad");
    // Ground floor crimson timber walls
    p(ctx, -46, -64, 92, 42, "#592226");
    p(ctx, -42, -60, 84, 36, "#782f34");
    p(ctx, -12, -52, 24, 28, "#2b1214"); // grand doorway
    p(ctx, -10, -50, 20, 26, "#ffbe59"); // warm lit interior
    // Tier 1 curved teal-jade tiled roof
    p(ctx, -62, -78, 124, 18, "#164d47");
    p(ctx, -56, -84, 112, 10, "#267d72");
    p(ctx, -60, -64, 120, 4, "#e6b84c"); // gold eaves trim
    // Upper pavilion + Tier 2 roof
    p(ctx, -34, -106, 68, 24, "#6e2a2f");
    p(ctx, -10, -102, 20, 16, "#ffd470");
    p(ctx, -48, -120, 96, 16, "#164d47");
    p(ctx, -38, -128, 76, 10, "#2e9688");
    p(ctx, -44, -106, 88, 3, "#e6b84c");
    p(ctx, -5, -138, 10, 12, "#ffd45e"); // golden spire
    // Name plaque
    p(ctx, -38, -74, 76, 16, "#1c1209");
    ctx.strokeStyle = "#f0be4d"; ctx.lineWidth = 1.5; ctx.strokeRect(-38, -74, 76, 16);
    ctx.font = "800 10.5px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "#ffeb99"; ctx.fillText(label, 0, -62);
    ctx.restore();
  }

  // Draw Shaded HD-2D Monsters & Bosses
  function drawMonster(ctx, cx, footY, scale, m, t) {
    if (m.isPkRival) {
      drawChibiHero(ctx, cx, footY, scale * (m.isBoss ? 1.15 : 1), {
        roleId: m.roleId || "DaoTu", isFemale: m.isFemale, guildColor: m.guildColor,
        dir: m.flipX ? "left" : "right", moving: m.moving, animT: t + m.phase,
        atkProg: m.atkAnim > 0 ? 1 - m.atkAnim / 0.25 : 0, flash: m.flashT > 0, hasWings: m.isBoss,
      });
      return;
    }
    const s = scale * (m.isBoss ? 1.65 : 1.0);
    const hop = m.moving ? Math.abs(Math.sin(t * 9 + m.phase)) * 3 * s : Math.sin(t * 3 + m.phase) * 1 * s;
    const ink = "#0e111a";
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY));

    ctx.fillStyle = "rgba(0,0,0,0.48)";
    ctx.beginPath(); ctx.ellipse(0, -1 * s, 7.5 * s, 2.8 * s, 0, 0, Math.PI * 2); ctx.fill();
    if (m.isBoss) {
      ctx.strokeStyle = "rgba(255, 68, 82, 0.85)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -1 * s, 11 * s, 4.2 * s, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (m.flipX) ctx.scale(-1, 1);
    const y = -Math.round(hop);
    const k = m.kind || "slime";

    if (k === "slime") {
      p(ctx, -7 * s, -10 * s + y, 14 * s, 10 * s, ink);
      p(ctx, -6 * s, -9 * s + y, 12 * s, 8 * s, "#3bd48a");
      p(ctx, -4 * s, -8 * s + y, 8 * s, 3 * s, "#8cffc8");
      p(ctx, -3 * s, -6 * s + y, 1.8 * s, 2 * s, ink);
      p(ctx, 1.5 * s, -6 * s + y, 1.8 * s, 2 * s, ink);
    } else if (k === "wolf" || k === "fox") {
      const body = k === "fox" ? "#d9557a" : "#5d6d8a";
      const hi = k === "fox" ? "#ffccd9" : "#9fb2d4";
      p(ctx, -8 * s, -11 * s + y, 16 * s, 8 * s, ink);
      p(ctx, -7 * s, -10 * s + y, 14 * s, 6 * s, body);
      p(ctx, -5 * s, -6 * s + y, 10 * s, 2 * s, hi);
      p(ctx, 4 * s, -14 * s + y, 7 * s, 7 * s, ink);
      p(ctx, 5 * s, -13 * s + y, 5 * s, 5 * s, body);
      p(ctx, 7.5 * s, -11.5 * s + y, 1.6 * s, 1.6 * s, "#ff4d5a");
      const leg = m.moving ? Math.sin(t * 10 + m.phase) * 2 * s : 0;
      p(ctx, -6 * s + leg, -3 * s + y, 2.5 * s, 3 * s, ink);
      p(ctx, 3 * s - leg, -3 * s + y, 2.5 * s, 3 * s, ink);
    } else if (k === "ice") {
      p(ctx, -7 * s, -17 * s + y, 14 * s, 15 * s, ink);
      p(ctx, -6 * s, -16 * s + y, 12 * s, 13 * s, "#52c7f0");
      p(ctx, -4 * s, -19 * s + y, 8 * s, 5 * s, "#c7f5ff");
      p(ctx, -3 * s, -13 * s + y, 2 * s, 2 * s, "#0b243b");
      p(ctx, 1.5 * s, -13 * s + y, 2 * s, 2 * s, "#0b243b");
    } else if (k === "fire") {
      p(ctx, -7 * s, -16 * s + y, 14 * s, 14 * s, ink);
      p(ctx, -6 * s, -15 * s + y, 12 * s, 12 * s, "#c42e23");
      p(ctx, -4 * s, -19 * s + y, 8 * s, 5 * s, "#ff8c2b");
      p(ctx, -3 * s, -12 * s + y, 2 * s, 2 * s, "#fff078");
      p(ctx, 1.5 * s, -12 * s + y, 2 * s, 2 * s, "#fff078");
    } else {
      p(ctx, -8 * s, -19 * s + y, 16 * s, 17 * s, ink);
      p(ctx, -7 * s, -18 * s + y, 14 * s, 15 * s, "#4b2478");
      p(ctx, -10 * s, -16 * s + y, 3 * s, 10 * s, "#ffd45e");
      p(ctx, 7 * s, -16 * s + y, 3 * s, 10 * s, "#ffd45e");
      p(ctx, -3 * s, -15 * s + y, 2 * s, 2 * s, "#ff4d6d");
      p(ctx, 1.5 * s, -15 * s + y, 2 * s, 2 * s, "#ff4d6d");
    }
    if (m.flashT > 0) {
      ctx.globalCompositeOperation = "source-atop";
      p(ctx, -14 * s, -24 * s, 28 * s, 28 * s, "rgba(255,255,255,0.62)");
    }
    ctx.restore();
  }

  // Crisp 16x16 Skill & Gear Icons for Hotbar, Skills (K) & Inventory (C+B)
  function drawIcon(canvas, name, accent = "#5ee8ff") {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height, u = w / 16;
    ctx.clearRect(0, 0, w, h);

    if (name === "sword" || name === "basic") {
      for (let i = 0; i < 9; i++) p(ctx, (12 - i) * u, (2 + i) * u, 2 * u, 2 * u, i < 3 ? "#ffffff" : accent);
      p(ctx, 3 * u, 9 * u, 5 * u, 1.8 * u, "#ffd45e");
      p(ctx, 2 * u, 12 * u, 2.4 * u, 2.4 * u, "#784924");
    } else if (name === "rainSword") {
      p(ctx, 3 * u, 2 * u, 2 * u, 9 * u, "#ffd45e"); p(ctx, 7 * u, 4 * u, 2 * u, 10 * u, accent); p(ctx, 11 * u, 1 * u, 2 * u, 9 * u, "#fff3b8");
    } else if (name === "pierce") {
      for (let i = 0; i < 10; i++) p(ctx, (2 + i) * u, (12 - i) * u, 3 * u, 2 * u, i > 5 ? "#ffffff" : accent);
    } else if (name === "slashWave") {
      ctx.strokeStyle = accent; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.arc(8 * u, 8 * u, 5.5 * u, -2.2, 0.7); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.4 * u;
      ctx.beginPath(); ctx.arc(8 * u, 8 * u, 4.5 * u, -2.0, 0.5); ctx.stroke();
    } else if (name === "orbit") {
      ctx.strokeStyle = "#ffd45e"; ctx.lineWidth = 1.8 * u;
      ctx.beginPath(); ctx.arc(8 * u, 8 * u, 5 * u, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        p(ctx, (7.2 + Math.cos(a) * 5) * u, (7.2 + Math.sin(a) * 5) * u, 2 * u, 2 * u, accent);
      }
    } else if (name === "thunder") {
      p(ctx, 8 * u, 1 * u, 3 * u, 5 * u, "#ffffff");
      p(ctx, 5 * u, 5 * u, 6 * u, 3 * u, "#c49bff");
      p(ctx, 6 * u, 8 * u, 3 * u, 6 * u, "#5ee8ff");
    } else if (name === "ultimate") {
      p(ctx, 2 * u, 2 * u, 12 * u, 12 * u, "rgba(85,42,155,0.65)");
      for (let i = 0; i < 5; i++) p(ctx, (2 + i * 2.5) * u, 2 * u, 1.8 * u, 11 * u, i % 2 === 0 ? "#ffd45e" : accent);
    } else if (name === "talisman") {
      p(ctx, 4 * u, 2 * u, 8 * u, 12 * u, "#ffd45e");
      p(ctx, 6 * u, 4 * u, 4 * u, 2 * u, "#d92b38");
      p(ctx, 7 * u, 6 * u, 2 * u, 6 * u, "#d92b38");
    } else if (name === "meditate") {
      ctx.strokeStyle = "#5ee8ff"; ctx.lineWidth = 1.6 * u;
      ctx.beginPath(); ctx.arc(8 * u, 8 * u, 5.5 * u, 0, Math.PI * 2); ctx.stroke();
      p(ctx, 6.5 * u, 4 * u, 3 * u, 3 * u, "#ffd45e");
      p(ctx, 4.5 * u, 8 * u, 7 * u, 4 * u, "#52e89d");
    } else if (name === "hpPot") {
      p(ctx, 6 * u, 2 * u, 4 * u, 3 * u, "#d9b37c"); p(ctx, 4 * u, 5 * u, 8 * u, 9 * u, "#e63242"); p(ctx, 5 * u, 6 * u, 2 * u, 4 * u, "#ff9aa3");
    } else if (name === "mpPot") {
      p(ctx, 6 * u, 2 * u, 4 * u, 3 * u, "#d9b37c"); p(ctx, 4 * u, 5 * u, 8 * u, 9 * u, "#2e8bf5"); p(ctx, 5 * u, 6 * u, 2 * u, 4 * u, "#a8e6ff");
    } else if (name === "armor") {
      p(ctx, 4 * u, 3 * u, 8 * u, 10 * u, accent); p(ctx, 2 * u, 4 * u, 3 * u, 5 * u, accent); p(ctx, 11 * u, 4 * u, 3 * u, 5 * u, accent); p(ctx, 4 * u, 9 * u, 8 * u, 1.5 * u, "#ffd45e");
    } else if (name === "helm") {
      p(ctx, 4 * u, 5 * u, 8 * u, 7 * u, accent); p(ctx, 6 * u, 3 * u, 4 * u, 3 * u, "#ffd45e");
    } else if (name === "pendant") {
      p(ctx, 7 * u, 2 * u, 2 * u, 4 * u, "#ffd45e"); p(ctx, 4 * u, 5 * u, 8 * u, 8 * u, "#52e89d"); p(ctx, 6 * u, 7 * u, 4 * u, 4 * u, "#0e1524");
    } else if (name === "relic") {
      p(ctx, 4 * u, 4 * u, 8 * u, 8 * u, accent); p(ctx, 6 * u, 2 * u, 4 * u, 12 * u, accent); p(ctx, 6 * u, 6 * u, 4 * u, 4 * u, "#fff6c2");
    } else if (name === "ring") {
      p(ctx, 4 * u, 5 * u, 8 * u, 8 * u, "#ffd45e"); p(ctx, 6 * u, 7 * u, 4 * u, 4 * u, "#0e1524"); p(ctx, 6 * u, 3 * u, 4 * u, 3 * u, accent);
    } else if (name === "lotus") {
      p(ctx, 6 * u, 3 * u, 4 * u, 10 * u, "#ffd45e"); p(ctx, 3 * u, 6 * u, 10 * u, 6 * u, "#f0a52b"); p(ctx, 6 * u, 6 * u, 4 * u, 4 * u, "#fff8cf");
    } else if (name === "auto") {
      for (let i = 0; i < 10; i++) { p(ctx, (3 + i) * u, (3 + i) * u, 2 * u, 2 * u, "#ffd45e"); p(ctx, (12 - i) * u, (3 + i) * u, 2 * u, 2 * u, "#52e89d"); }
    } else if (name === "bag") {
      p(ctx, 4 * u, 5 * u, 8 * u, 9 * u, "#b82d38"); p(ctx, 5 * u, 3 * u, 6 * u, 3 * u, "#ffd45e"); p(ctx, 6 * u, 8 * u, 4 * u, 4 * u, "#52e89d");
    } else if (name === "dash") {
      p(ctx, 2 * u, 5 * u, 11 * u, 2 * u, "#5ee8ff"); p(ctx, 4 * u, 8 * u, 10 * u, 2 * u, "#b8f6ff"); p(ctx, 2 * u, 11 * u, 8 * u, 2 * u, "#5ee8ff");
    }
  }

  return { drawChibiHero, drawMocNhan, drawTeleportCircle, drawDragonPillar, drawHangingLantern, drawStoneLantern, drawPagoda, drawMonster, drawIcon };
})();
