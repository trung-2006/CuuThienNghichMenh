// ============================================================================
// SEAMLESS HAND-PAINTED 4-REALM OPEN WORLD (3600x3600 px REAL PAINTED ART!)
// Uses our 4 high-resolution painted Xianxia realm artworks with seamless
// spirit-mist transitions, auto-update seed shuffling & painted Mini-Map!
// ============================================================================

window.TVK_WORLD = (() => {
  const DATA = window.TVK_DATA;
  const ART = window.TVK_ART;

  const TILE = 32;
  const SIZE = 112;            // 112 x 32 = 3584 px seamless painted continent!
  const PX_SIZE = SIZE * TILE; // 3584 px
  const HALF = PX_SIZE / 2;    // 1792 px per quadrant!
  const CENTER = 28;           // Spawn centered on Thanh Vân Hoàng Thành stone plaza!

  const MAP_URLS = {
    city:      "/assets/maps/Map_ThanhVanTran_2D.jpg",
    bamboo:    "/assets/maps/Map_BambooFrost_2D.jpg",
    volcano:   "/assets/maps/Map_CrimsonVolcano_2D.jpg",
    celestial: "/assets/maps/Map_CelestialSanctum_2D.jpg",
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generate(seed) {
    const rng = mulberry32(seed * 9973 + 2026);

    // Quadrant layout: NW is ALWAYS Thanh Vân Hoàng Thành; other 3 realms rotate with Seed!
    const outerOrder = [
      { key: "bamboo",    biomeIds: [2, 3], url: MAP_URLS.bamboo },
      { key: "volcano",   biomeIds: [4, 4], url: MAP_URLS.volcano },
      { key: "celestial", biomeIds: [5, 5], url: MAP_URLS.celestial },
    ];
    const rot = (seed - 1) % 3;
    const rotated = [outerOrder[rot], outerOrder[(rot + 1) % 3], outerOrder[(rot + 2) % 3]];

    const quadrants = [
      { qx: 0, qy: 0, x: 0,    y: 0,    w: HALF, h: HALF, key: "city",      url: MAP_URLS.city,      img: ART.loadImg(MAP_URLS.city) },
      { qx: 1, qy: 0, x: HALF, y: 0,    w: HALF, h: HALF, key: rotated[0].key, url: rotated[0].url, img: ART.loadImg(rotated[0].url) },
      { qx: 0, qy: 1, x: 0,    y: HALF, w: HALF, h: HALF, key: rotated[1].key, url: rotated[1].url, img: ART.loadImg(rotated[1].url) },
      { qx: 1, qy: 1, x: HALF, y: HALF, w: HALF, h: HALF, key: rotated[2].key, url: rotated[2].url, img: ART.loadImg(rotated[2].url) },
    ];

    // Map each Biome ID (0..5) to its exact coordinates inside the painted artwork!
    const qOf = (key) => quadrants.find((q) => q.key === key) || quadrants[0];
    const qCity = qOf("city");
    const qBam  = qOf("bamboo");
    const qVol  = qOf("volcano");
    const qCel  = qOf("celestial");

    // In Map_ThanhVanTran_2D.jpg: bottom half (~y=1420) is the Imperial Courtyard with Bagua floor & Red Lanterns;
    // top half (~y=440) is the Bamboo Trail & Cultivation Altar!
    const hubX = qCity.x + HALF * 0.5;
    const hubY = qCity.y + HALF * 0.78;

    const biomeCenters = {
      0: { x: hubX, y: hubY },
      1: { x: qCity.x + HALF * 0.5, y: qCity.y + HALF * 0.30 },
      2: { x: qBam.x  + HALF * 0.5, y: qBam.y  + HALF * 0.72 },
      3: { x: qBam.x  + HALF * 0.5, y: qBam.y  + HALF * 0.28 },
      4: { x: qVol.x  + HALF * 0.5, y: qVol.y  + HALF * 0.50 },
      5: { x: qCel.x  + HALF * 0.5, y: qCel.y  + HALF * 0.50 },
    };

    // 18 Open-World Treasure Chests scattered across all 5 adventure biomes
    const chests = [];
    for (let i = 0; i < 18; i++) {
      const bId = 1 + (i % 5);
      const c = biomeCenters[bId];
      const rx = Math.max(120, Math.min(PX_SIZE - 120, c.x + (rng() - 0.5) * 1150));
      const ry = Math.max(120, Math.min(PX_SIZE - 120, c.y + (rng() - 0.5) * 620));
      chests.push({ id: `ch_${seed}_${i}`, x: rx, y: ry, biomeId: bId, opened: false });
    }

    // Build Real Painted Mini-Map / World-Map Buffer (320x320) directly from the 4 painted artworks!
    const mapBuf = document.createElement("canvas");
    mapBuf.width = 320; mapBuf.height = 320;
    const repaintMapBuf = () => {
      const mctx = mapBuf.getContext("2d");
      mctx.fillStyle = "#0b1322";
      mctx.fillRect(0, 0, 320, 320);
      for (const q of quadrants) {
        const dx = q.qx * 160, dy = q.qy * 160;
        if (q.img._ready && q.img.naturalWidth > 0) {
          mctx.drawImage(q.img, dx, dy, 160, 160);
        } else {
          mctx.fillStyle = q.key === "city" ? "#284d3b" : q.key === "bamboo" ? "#24556b" : q.key === "volcano" ? "#5c221d" : "#3a2566";
          mctx.fillRect(dx, dy, 160, 160);
        }
      }
      // Subtle gold divider lines between the 4 painted realms
      mctx.strokeStyle = "rgba(245, 214, 138, 0.35)";
      mctx.lineWidth = 1.5;
      mctx.beginPath(); mctx.moveTo(160, 0); mctx.lineTo(160, 320); mctx.moveTo(0, 160); mctx.lineTo(320, 160); mctx.stroke();
    };
    repaintMapBuf();
    quadrants.forEach((q) => { if (!q.img._ready) q.img.addEventListener("load", repaintMapBuf, { once: true }); });

    const cityProps = {
      teleport: { x: hubX, y: hubY - 12 },
      dungeonPortal: { x: hubX + 215, y: hubY - 96 },
      pagodas: [], dragonPillars: [], hangingLanterns: [], stoneLanterns: [],
    };

    function getBiomeAt(wx, wy) {
      const qx = wx < HALF ? 0 : 1;
      const qy = wy < HALF ? 0 : 1;
      const q = quadrants.find((it) => it.qx === qx && it.qy === qy) || quadrants[0];
      const localY = wy - q.y;
      if (q.key === "city") return localY > HALF * 0.56 ? DATA.BIOMES[0] : DATA.BIOMES[1];
      if (q.key === "bamboo") return localY > HALF * 0.50 ? DATA.BIOMES[2] : DATA.BIOMES[3];
      if (q.key === "volcano") return DATA.BIOMES[4];
      return DATA.BIOMES[5];
    }

    return {
      seed, quadrants, biomeCenters, chests, mapBuf, cityProps,
      isBlocked(wx, wy) {
        return wx < 72 || wy < 72 || wx > PX_SIZE - 72 || wy > PX_SIZE - 72;
      },
      getBiomeAt,
      findSafeSpotInBiome(bId) {
        const c = biomeCenters[bId] || biomeCenters[1];
        const rx = Math.max(140, Math.min(PX_SIZE - 140, c.x + (Math.random() - 0.5) * 1150));
        const ry = Math.max(140, Math.min(PX_SIZE - 140, c.y + (Math.random() - 0.5) * 580));
        return { x: rx, y: ry };
      },
    };
  }

  function renderTiles(ctx, world, camX, camY, viewW, viewH, t) {
    // Draw the 4 giant seamless hand-painted realm artworks!
    for (const q of world.quadrants) {
      if (q.x + q.w < camX - viewW * 0.65 || q.x > camX + viewW * 0.65 ||
          q.y + q.h < camY - viewH * 0.65 || q.y > camY + viewH * 0.65) continue;
      if (q.img._ready && q.img.naturalWidth > 0) {
        ctx.drawImage(q.img, q.x, q.y, q.w, q.h);
      } else {
        ctx.fillStyle = "#0e1726";
        ctx.fillRect(q.x, q.y, q.w, q.h);
      }
    }

    // Soft glowing Spirit Mist blending along the horizontal & vertical realm borders!
    ctx.save();
    const mistV = ctx.createLinearGradient(HALF - 110, 0, HALF + 110, 0);
    mistV.addColorStop(0, "rgba(12, 22, 38, 0)");
    mistV.addColorStop(0.5, "rgba(22, 38, 62, 0.82)");
    mistV.addColorStop(1, "rgba(12, 22, 38, 0)");
    ctx.fillStyle = mistV;
    ctx.fillRect(HALF - 110, 0, 220, PX_SIZE);

    const mistH = ctx.createLinearGradient(0, HALF - 110, 0, HALF + 110);
    mistH.addColorStop(0, "rgba(12, 22, 38, 0)");
    mistH.addColorStop(0.5, "rgba(22, 38, 62, 0.82)");
    mistH.addColorStop(1, "rgba(12, 22, 38, 0)");
    ctx.fillStyle = mistH;
    ctx.fillRect(0, HALF - 110, PX_SIZE, 220);
    ctx.restore();

    // Glowing Rotating Bagua Teleport Circle centered on the Imperial Courtyard!
    const tp = world.cityProps.teleport;
    if (Math.abs(tp.x - camX) < viewW && Math.abs(tp.y - camY) < viewH) {
      ART.drawTeleportCircle(ctx, tp.x, tp.y, t);
      ctx.font = "800 11.5px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "rgba(0,0,0,0.85)"; ctx.fillText("Truyền Tống Trận [M]", tp.x + 1, tp.y - 44);
      ctx.fillStyle = "#efe0ff"; ctx.fillText("Truyền Tống Trận [M]", tp.x, tp.y - 45);
    }

    // Swirling Crimson-Gold Dungeon Portal [F]
    const dp = world.cityProps.dungeonPortal;
    if (dp && Math.abs(dp.x - camX) < viewW && Math.abs(dp.y - camY) < viewH) {
      ART.drawDungeonPortal(ctx, dp.x, dp.y, t);
    }
  }

  return { TILE, SIZE, PX_SIZE, CENTER, generate, renderTiles };
})();
