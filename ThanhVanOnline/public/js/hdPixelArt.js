// ============================================================================
// THANH VÂN KÝ ONLINE — HAND-PAINTED 2D XIANXIA SPRITE & CINEMATIC VFX ENGINE
// Replaces blocky rectangles with real transparent painted Hero/Monster/Boss/NPC
// PNGs, painted UI skill icons, additive sword-rain/lightning bloom & weather!
// ============================================================================

window.TVK_ART = (() => {
  const DATA = window.TVK_DATA;

  // ==================== ASSET LOADER & CACHE ====================
  const imgCache = new Map();
  const pendingCallbacks = [];

  function loadImg(url) {
    if (imgCache.has(url)) return imgCache.get(url);
    const img = new Image();
    img._ready = false;
    img.onload = () => {
      img._ready = true;
      for (const cb of pendingCallbacks) { try { cb(url); } catch {} }
    };
    img.src = url;
    imgCache.set(url, img);
    return img;
  }

  function onAssetLoad(cb) { pendingCallbacks.push(cb); }

  // Preload all real painted sprites, icons, portraits & world maps
  const ROLES_LIST = ["KiemTu", "DaoTu", "PhapTu", "TheTu", "LinhTu"];
  ROLES_LIST.forEach((r) => {
    ["Nam", "Nu"].forEach((g) => {
      loadImg(`/assets/sprites/Hero_${r}_${g}_front.png`);
      loadImg(`/assets/sprites/Hero_${r}_${g}_back.png`);
      loadImg(`/assets/portraits/Hero_${r}_${g}.png`);
    });
  });
  [
    "/assets/sprites/Boss_ThuLinhHuyenThien_front.png",
    "/assets/sprites/Mob_MaThuTrucLam_front.png",
    "/assets/sprites/Mob_TuSiHuyetAn_front.png",
    "/assets/sprites/NPC_LacVoTran_front.png",
    "/assets/sprites/NPC_ToVanNinh_front.png",
    "/assets/portraits/WorldBoss_CoLongHonNguyen.png",
    "/assets/portraits/Boss_CoThanBiCanh.png",
    "/assets/portraits/Boss_TanHonMaDe.png",
    "/assets/portraits/NPC_ThienCoTu.png",
    "/assets/ui/icon_attack.png",
    "/assets/ui/icon_skill1.png",
    "/assets/ui/icon_skill2.png",
    "/assets/ui/icon_skill3.png",
    "/assets/ui/icon_thankiem.png",
    "/assets/ui/icon_dokiep.png",
    "/assets/ui/icon_manhlen.png",
    "/assets/ui/icon_nhanthuong.png",
    "/assets/ui/icon_phucloi.png",
    "/assets/ui/icon_shop.png",
    "/assets/ui/icon_treomay.png",
    "/assets/ui/icon_tuido.png",
    "/assets/maps/Map_ThanhVanTran_2D.jpg",
    "/assets/maps/Map_BambooFrost_2D.jpg",
    "/assets/maps/Map_CrimsonVolcano_2D.jpg",
    "/assets/maps/Map_CelestialSanctum_2D.jpg",
  ].forEach(loadImg);

  function getPortraitUrl(roleId, isFemale) {
    return `/assets/portraits/Hero_${roleId}_${isFemale ? "Nu" : "Nam"}.png`;
  }

  // ==================== HAND-PAINTED HERO RENDERER ====================
  function drawChibiHero(ctx, cx, footY, scale, opts) {
    const role = DATA.ROLES.find((r) => r.id === opts.roleId) || DATA.ROLES[0];
    const gStr = opts.isFemale ? "Nu" : "Nam";
    const facingBack = opts.dir === "up";
    const spriteUrl = opts.customSprite || `/assets/sprites/Hero_${role.id}_${gStr}_${facingBack ? "back" : "front"}.png`;
    const img = loadImg(spriteUrl);

    const moving = Boolean(opts.moving) && !opts.meditating;
    const med = Boolean(opts.meditating);
    const riding = Boolean(opts.mountId) && !med;
    const atkP = opts.atkProg || 0;
    const t = opts.animT || 0;

    // Height proportional to original scale (~78px at scale=2.0)
    const drawH = Math.round(44 * scale);

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY));

    // 1. Soft Ambient Ground Shadow & Guild/Meditation Bagua Halo
    if (med) {
      drawMeditationHalo(ctx, 0, -4, 34 * (scale / 2), t, role.color);
    } else {
      const sh = ctx.createRadialGradient(0, -2, 2, 0, -2, 24 * (scale / 2));
      sh.addColorStop(0, "rgba(0,0,0,0.58)");
      sh.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sh;
      ctx.beginPath(); ctx.ellipse(0, -2, 24 * (scale / 2), 9 * (scale / 2), 0, 0, Math.PI * 2); ctx.fill();

      if (opts.guildColor) {
        ctx.save();
        ctx.scale(1, 0.38);
        ctx.strokeStyle = opts.guildColor;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, -4, 24 * (scale / 2), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Flying Immortal Sword / Golden Lotus Mount [V]
    if (riding) {
      drawFlyingMount(ctx, 0, -4, scale, opts.mountId, opts.dir, t);
    }

    // 3. Smooth Organic Idle Breathing / Running Stride / Attack Lunge / Hover
    const bobY = med
      ? -12 + Math.sin(t * 3.2) * 4.5
      : (riding ? -16 + Math.sin(t * 4.5) * 3.5 : (moving ? -Math.abs(Math.sin(t * 11)) * 6.5 : Math.sin(t * 2.6) * 1.4));
    const tilt = atkP > 0 ? Math.sin(atkP * Math.PI) * 0.16 : (moving ? Math.sin(t * 11) * 0.045 : 0);
    const sx = moving ? 1 + Math.sin(t * 22) * 0.025 : (1 + Math.sin(t * 2.6) * 0.012);
    const sy = moving ? 1 - Math.sin(t * 22) * 0.025 : (1 - Math.sin(t * 2.6) * 0.012);

    ctx.translate(0, Math.round(bobY));
    if (opts.dir === "left") ctx.scale(-1, 1);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);

    // Subtle Immortal Wing / Realm Aura behind character when realm >= 1
    if (opts.hasWings) {
      drawImmortalAura(ctx, 0, -drawH * 0.52, drawH * 0.48, role.color, t);
    }

    // 4. Draw Real Hand-Painted Transparent Character Sprite!
    if (img._ready && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      const drawW = Math.round(drawH * aspect);
      ctx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);

      if (opts.flash) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.55;
        ctx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
        ctx.restore();
      }
    } else {
      // Soft glowing silhouette while PNG finishes loading (first ~50ms)
      ctx.fillStyle = role.color;
      ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.ellipse(0, -drawH * 0.5, 16, drawH * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  function drawMeditationHalo(ctx, x, y, r, t, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.45);
    g.addColorStop(0, "rgba(94, 232, 255, 0.52)");
    g.addColorStop(0.6, "rgba(245, 200, 96, 0.22)");
    g.addColorStop(1, "rgba(94, 232, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.45, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();

    ctx.scale(1, 0.42);
    ctx.rotate(t * 1.25);
    ctx.strokeStyle = color || "#5ee8ff";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#ffd45e";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawImmortalAura(ctx, x, y, r, color, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    g.addColorStop(0, "rgba(255, 224, 130, 0.28)");
    g.addColorStop(0.55, "rgba(94, 232, 255, 0.14)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

    // Rotating sacred celestial halo behind head
    ctx.rotate(t * 0.55);
    ctx.strokeStyle = "rgba(255, 222, 132, 0.42)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(0, -r * 0.22, r * 0.56, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // ==================== HAND-PAINTED MỘC NHÂN TRAINING DUMMY ====================
  function drawMocNhan(ctx, x, y, flashT) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const wobble = flashT > 0 ? Math.sin(flashT * 75) * 0.12 : 0;

    // Ground shadow
    const sh = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    sh.addColorStop(0, "rgba(0,0,0,0.62)"); sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(0, 0, 28, 10, 0, 0, Math.PI * 2); ctx.fill();

    // Carved octagonal stone pedestal
    const stoneG = ctx.createLinearGradient(-20, -10, 20, 6);
    stoneG.addColorStop(0, "#7a8699"); stoneG.addColorStop(0.5, "#515b6e"); stoneG.addColorStop(1, "#2c3342");
    ctx.fillStyle = stoneG;
    ctx.beginPath(); ctx.ellipse(0, -2, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#b7c4d9"; ctx.lineWidth = 1.2; ctx.stroke();

    ctx.rotate(wobble);

    // Rich shaded wooden trunk & torso (painterly gradient, not flat rects)
    const woodG = ctx.createLinearGradient(-12, -52, 12, -12);
    woodG.addColorStop(0, "#d49b63"); woodG.addColorStop(0.55, "#9c6231"); woodG.addColorStop(1, "#593317");
    ctx.fillStyle = "#4d2b13";
    ctx.fillRect(-4, -22, 8, 20);

    // Wooden training arms
    ctx.strokeStyle = "#7a4922"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-18, -36); ctx.lineTo(18, -38); ctx.stroke();
    ctx.strokeStyle = "#c98f55"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-17, -37); ctx.lineTo(17, -39); ctx.stroke();

    // Torso cylinder
    ctx.fillStyle = woodG;
    ctx.beginPath(); ctx.roundRect(-11, -50, 22, 30, 6); ctx.fill();
    ctx.strokeStyle = "#2b1609"; ctx.lineWidth = 1.5; ctx.stroke();

    // Straw rope bindings around chest
    ctx.strokeStyle = "#e8c487"; ctx.lineWidth = 2;
    for (let ry = -42; ry <= -30; ry += 4) {
      ctx.beginPath(); ctx.moveTo(-10, ry); ctx.lineTo(10, ry + 1.5); ctx.stroke();
    }

    // Carved round wooden head + Taiji mark
    const headG = ctx.createRadialGradient(-3, -61, 2, 0, -58, 11);
    headG.addColorStop(0, "#e6b47e"); headG.addColorStop(1, "#7d4920");
    ctx.fillStyle = headG;
    ctx.beginPath(); ctx.arc(0, -58, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2b1609"; ctx.lineWidth = 1.5; ctx.stroke();

    // Golden hit flash bloom!
    if (flashT > 0) {
      ctx.globalCompositeOperation = "lighter";
      const fg = ctx.createRadialGradient(0, -38, 2, 0, -38, 32);
      fg.addColorStop(0, "rgba(255, 232, 130, 0.72)");
      fg.addColorStop(1, "rgba(255, 160, 40, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(0, -38, 32, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ==================== LUMINOUS BAGUA TELEPORT CIRCLE ====================
  function drawTeleportCircle(ctx, cx, cy, t) {
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 122);
    g.addColorStop(0, "rgba(186, 124, 255, 0.42)");
    g.addColorStop(0.55, "rgba(94, 224, 255, 0.22)");
    g.addColorStop(1, "rgba(94, 224, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 122, 0, Math.PI * 2); ctx.fill();

    ctx.scale(1, 0.56);
    ctx.rotate(t * 0.38);
    ctx.strokeStyle = "rgba(232, 184, 255, 0.85)";
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255, 218, 122, 0.78)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();

    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      ctx.fillStyle = "rgba(255, 230, 155, 0.9)";
      ctx.fillRect(-10, -88, 20, 3);
      ctx.fillRect(-10, -83, i % 2 === 0 ? 20 : 8, 3);
      if (i % 2 !== 0) ctx.fillRect(2, -83, 8, 3);
      ctx.restore();
    }
    ctx.rotate(-t * 0.75);
    ctx.strokeStyle = "rgba(120, 238, 255, 0.85)";
    ctx.lineWidth = 2;
    ctx.strokeRect(-34, -34, 68, 68);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-34, -34, 68, 68);
    ctx.restore();
  }

  // ==================== HAND-PAINTED MONSTERS & BOSSES ====================
  function drawMonster(ctx, cx, footY, scale, m, t) {
    if (m.isPkRival) {
      drawChibiHero(ctx, cx, footY, scale * (m.isBoss ? 1.15 : 1), {
        roleId: m.roleId || "DaoTu", isFemale: m.isFemale, guildColor: m.guildColor,
        dir: m.flipX ? "left" : "right", moving: m.moving, animT: t + m.phase,
        atkProg: m.atkAnim > 0 ? 1 - m.atkAnim / 0.25 : 0, flash: m.flashT > 0, hasWings: m.isBoss,
      });
      return;
    }

    const isWorldBoss = m.kind === "void" && m.isBoss;
    let url = "/assets/sprites/Mob_MaThuTrucLam_front.png";
    if (isWorldBoss) url = "/assets/portraits/WorldBoss_CoLongHonNguyen.png";
    else if (m.isBoss) url = "/assets/sprites/Boss_ThuLinhHuyenThien_front.png";
    else if (m.kind === "ice" || m.kind === "fire" || m.kind === "void") url = "/assets/sprites/Mob_TuSiHuyetAn_front.png";

    const img = loadImg(url);
    const drawH = Math.round((m.isBoss ? 68 : 44) * scale);
    const hop = m.moving ? Math.abs(Math.sin(t * 9 + m.phase)) * 6 : Math.sin(t * 2.8 + m.phase) * 2;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY));

    // Soft ground shadow + Boss crimson magic ring
    const sh = ctx.createRadialGradient(0, -2, 2, 0, -2, m.isBoss ? 44 : 26);
    sh.addColorStop(0, "rgba(0,0,0,0.62)"); sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(0, -2, m.isBoss ? 44 : 26, m.isBoss ? 15 : 10, 0, 0, Math.PI * 2); ctx.fill();

    if (m.isBoss) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.scale(1, 0.42);
      ctx.rotate(t * 0.9);
      ctx.strokeStyle = isWorldBoss ? "#c487ff" : "#ff4d5a";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = "#ffd45e";
      ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    ctx.translate(0, -Math.round(hop));
    if (m.flipX) ctx.scale(-1, 1);

    if (img._ready && img.naturalWidth > 0) {
      if (isWorldBoss) {
        // Render World Boss Cổ Long portrait in a luminous mystic circular medallion aura!
        const rad = drawH * 0.46;
        ctx.save();
        ctx.beginPath(); ctx.arc(0, -rad - 4, rad, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(img, -rad, -rad * 2 - 4, rad * 2, rad * 2);
        ctx.restore();
        ctx.strokeStyle = "#ffd45e"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -rad - 4, rad, 0, Math.PI * 2); ctx.stroke();
      } else {
        const aspect = img.naturalWidth / img.naturalHeight;
        const drawW = Math.round(drawH * aspect);
        ctx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
      }

      if (m.flashT > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.65;
        const aspect = img.naturalWidth / img.naturalHeight;
        const drawW = Math.round(drawH * aspect);
        if (!isWorldBoss) ctx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // ==================== REAL PAINTED FLYING SWORD MOUNT [V] ====================
  function drawFlyingMount(ctx, ox, oy, s, mountId, dir, t) {
    const swordImg = loadImg("/assets/ui/icon_thankiem.png");
    ctx.save();
    ctx.translate(ox, oy + Math.sin(t * 4.5) * 3);
    ctx.globalCompositeOperation = "lighter";
    const col = mountId === "flame" ? "rgba(255, 85, 96, 0.45)" : (mountId === "lotus" ? "rgba(255, 212, 94, 0.48)" : "rgba(94, 232, 255, 0.45)");
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 38 * (s / 2));
    g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 2, 42 * (s / 2), 14 * (s / 2), 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "source-over";

    if (mountId === "lotus") {
      ctx.scale(1, 0.46);
      ctx.rotate(t * 0.8);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = i % 2 ? "#ffd45e" : "#ffefaa";
        ctx.beginPath(); ctx.ellipse(18, 0, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (swordImg._ready) {
      if (dir === "left") ctx.scale(-1, 1);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(swordImg, -20, -48, 40, 96);
    }
    ctx.restore();
  }

  // ==================== REAL SPIRIT PET COMPANION ====================
  function drawSpiritPet(ctx, x, y, petId, t) {
    const bob = Math.sin(t * 4.6) * 5;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + bob));
    ctx.globalCompositeOperation = "lighter";
    const col = petId === "dragon" ? "#5ee8ff" : (petId === "phoenix" ? "#ff8c3b" : "#ff94c2");
    const g = ctx.createRadialGradient(0, -8, 2, 0, -8, 22);
    g.addColorStop(0, col); g.addColorStop(0.5, "rgba(255,255,255,0.22)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -8, 22, 0, Math.PI * 2); ctx.fill();

    // Orbiting spirit wisps
    ctx.strokeStyle = col; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -8, 12, t * 3, t * 3 + Math.PI * 1.3); ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, -8, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -8, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ==================== REAL SWORD SPRITE FOR VFX (MƯA KIẾM / LỤC KIẾM) ====================
  function drawSwordVfx(ctx, x, y, angle, size = 34) {
    const img = loadImg("/assets/ui/icon_thankiem.png");
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = "lighter";
    if (img._ready) {
      ctx.drawImage(img, -size * 0.45, -size * 0.75, size * 0.9, size * 1.5);
    } else {
      ctx.fillStyle = "#5ee8ff"; ctx.fillRect(-2, -size * 0.5, 4, size);
    }
    ctx.restore();
  }

  // ==================== DUNGEON PORTAL & BIOME WEATHER ====================
  function drawDungeonPortal(ctx, x, y, t) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(0, -24, 4, 0, -24, 48);
    g.addColorStop(0, "rgba(255, 220, 120, 0.85)");
    g.addColorStop(0.5, "rgba(235, 58, 92, 0.58)");
    g.addColorStop(1, "rgba(180, 30, 80, 0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -24, 48, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(t * 2.2);
    ctx.strokeStyle = "#ffd45e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 1.45); ctx.stroke();
    ctx.rotate(-t * 4.0);
    ctx.strokeStyle = "#ff667a"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 1.5); ctx.stroke();
    ctx.restore();

    ctx.globalCompositeOperation = "source-over";
    ctx.font = "800 11.5px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.85)"; ctx.fillText("Cổng Bí Cảnh [F]", 1, -56);
    ctx.fillStyle = "#ffdf80"; ctx.fillText("Cổng Bí Cảnh [F]", 0, -57);
    ctx.restore();
  }

  function drawWeatherOverlay(ctx, w, h, biomeId, t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const count = 28;
    for (let i = 0; i < count; i++) {
      const seed = i * 97.3;
      const sx = biomeId === 3 ? -24 : (biomeId === 4 ? 14 : -28);
      const sy = biomeId === 4 ? -42 : (biomeId === 3 ? 38 : 22);
      const px = ((seed * 37 + t * sx + Math.sin(t * 1.3 + i) * 32) % (w + 60) + (w + 60)) % (w + 60) - 30;
      const py = ((seed * 53 + t * sy) % (h + 60) + (h + 60)) % (h + 60) - 30;
      const rad = 2.2 + (i % 3) * 1.1;
      if (biomeId <= 1) {
        ctx.fillStyle = i % 3 === 0 ? "rgba(255, 224, 145, 0.65)" : "rgba(255, 178, 210, 0.7)";
      } else if (biomeId === 2) {
        ctx.fillStyle = "rgba(92, 238, 172, 0.58)";
      } else if (biomeId === 3) {
        ctx.fillStyle = "rgba(215, 245, 255, 0.78)";
      } else if (biomeId === 4) {
        ctx.fillStyle = i % 2 ? "rgba(255, 118, 42, 0.8)" : "rgba(255, 212, 94, 0.75)";
      } else {
        ctx.fillStyle = i % 2 ? "rgba(202, 140, 255, 0.78)" : "rgba(255, 232, 130, 0.82)";
      }
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ==================== REAL HAND-PAINTED UI ICONS ====================
  const ICON_MAP = {
    basic:     "/assets/ui/icon_attack.png",
    sword:     "/assets/ui/icon_thankiem.png",
    rainSword: "/assets/ui/icon_skill1.png",
    pierce:    "/assets/ui/icon_thankiem.png",
    slashWave: "/assets/ui/icon_skill2.png",
    orbit:     "/assets/ui/icon_skill3.png",
    thunder:   "/assets/ui/icon_dokiep.png",
    ultimate:  "/assets/ui/icon_manhlen.png",
    dash:      "/assets/ui/icon_skill2.png",
    talisman:  "/assets/ui/icon_phucloi.png",
    meditate:  "/assets/ui/icon_dokiep.png",
    hpPot:     "/assets/ui/icon_nhanthuong.png",
    mpPot:     "/assets/ui/icon_skill1.png",
    auto:      "/assets/ui/icon_treomay.png",
    bag:       "/assets/ui/icon_tuido.png",
    lotus:     "/assets/ui/icon_dokiep.png",
    mount:     "/assets/ui/icon_thankiem.png",
    pet:       "/assets/ui/icon_phucloi.png",
    dungeon:   "/assets/ui/icon_manhlen.png",
    armor:     "/assets/ui/icon_manhlen.png",
    helm:      "/assets/ui/icon_nhanthuong.png",
    pendant:   "/assets/ui/icon_phucloi.png",
    relic:     "/assets/ui/icon_dokiep.png",
    ring:      "/assets/ui/icon_shop.png",
  };

  function drawIcon(canvas, name, accent = "#5ee8ff") {
    if (!canvas) return;
    const url = ICON_MAP[name] || "/assets/ui/icon_skill1.png";
    const img = loadImg(url);
    const paint = () => {
      const ctx = canvas.getContext("2d");
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 2, w * 0.5, h * 0.5, w * 0.65);
      bg.addColorStop(0, accent + "44");
      bg.addColorStop(1, "rgba(8, 13, 24, 0.95)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      if (img._ready && img.naturalWidth > 0) {
        const pad = 2;
        ctx.drawImage(img, pad, pad, w - pad * 2, h - pad * 2);
      }
    };
    paint();
    if (!img._ready) img.addEventListener("load", paint, { once: true });
  }

  // Empty no-op stubs for old blocky props (painted maps already have gorgeous real architecture!)
  function drawDragonPillar() {}
  function drawHangingLantern() {}
  function drawStoneLantern() {}
  function drawPagoda() {}

  return {
    loadImg, onAssetLoad, getPortraitUrl,
    drawChibiHero, drawMocNhan, drawTeleportCircle, drawDragonPillar, drawHangingLantern,
    drawStoneLantern, drawPagoda, drawMonster, drawIcon,
    drawFlyingMount, drawSpiritPet, drawDungeonPortal, drawWeatherOverlay, drawSwordVfx,
  };
})();
