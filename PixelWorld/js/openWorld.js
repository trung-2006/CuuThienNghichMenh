// ============================================================================
// PROCEDURAL SEAMLESS OPEN-WORLD PIXEL MAP GENERATOR & AUTO-UPDATE ENGINE
// 160x160 Tiles (5120x5120 px) with 6 Biomes, Rivers, Bridges, Villages,
// Treasure Chests, World Bosses & Automatic Periodic Map Updates ("Thiên Cơ")
// ============================================================================

window.PX_WORLD = (() => {
  const DATA = window.PX_DATA;

  const TILE = 32;
  const MAP_SIZE = 160; // 160x160 tiles seamless world
  const WORLD_PX = MAP_SIZE * TILE;
  const CENTER = Math.floor(MAP_SIZE / 2); // 80, 80 = Thanh Thảo Thôn

  // Tile types
  const T_GRASS = 0;
  const T_ROAD = 1;
  const T_TOWN_STONE = 2;
  const T_WATER = 3;
  const T_BRIDGE = 4;
  const T_BAMBOO_FLOOR = 5;
  const T_SNOW = 6;
  const T_LAVA_ROCK = 7;
  const T_LAVA = 8;
  const T_VOID = 9;

  // Deterministic PRNG (Mulberry32)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(x, y, seed) {
    let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function valueNoise(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, seed);
    const b = hash2(xi + 1, yi, seed);
    const c = hash2(xi, yi + 1, seed);
    const d = hash2(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y, seed) {
    return valueNoise(x, y, seed) * 0.65 + valueNoise(x * 2.1, y * 2.1, seed + 77) * 0.35;
  }

  function generate(seed) {
    const rng = mulberry32(seed * 9973 + 1337);
    const tiles = new Uint8Array(MAP_SIZE * MAP_SIZE);
    const biomes = new Uint8Array(MAP_SIZE * MAP_SIZE);
    const props = []; // { tx, ty, kind }
    const houses = []; // town pixel houses
    const biomeCenters = {};

    // Rotate biome sectors every new world seed so EVERY generated map feels genuinely brand-new!
    const angleShift = rng() * Math.PI * 2;
    const riverOffset = (rng() - 0.5) * 16;

    for (let ty = 0; ty < MAP_SIZE; ty++) {
      for (let tx = 0; tx < MAP_SIZE; tx++) {
        const idx = ty * MAP_SIZE + tx;
        const dx = tx - CENTER, dy = ty - CENTER;
        const dist = Math.hypot(dx, dy);
        const n = fbm(tx * 0.055, ty * 0.055, seed);
        const n2 = fbm(tx * 0.11, ty * 0.11, seed + 311);

        // Assign Biome organically by distance + angular sectors + noise
        let bId = 1; // Meadow default
        if (dist < 13) {
          bId = 0; // Safe Town
        } else if (dist > 60 + (n - 0.5) * 12) {
          bId = 5; // Outer ring: Cửu Thiên Hư Không (Đỉnh 1-400)
        } else if (dist > 28 + (n - 0.5) * 10) {
          const ang = (Math.atan2(dy, dx) + angleShift + Math.PI * 4) % (Math.PI * 2);
          if (ang < Math.PI * 0.68) bId = 2;      // Huyền Trúc Lâm
          else if (ang < Math.PI * 1.35) bId = 3; // Hàn Băng Tuyết Cốc
          else bId = 4;                           // Hỏa Ngục Dung Nham
        } else {
          bId = 1; // Đồng Cỏ Thanh Vân
        }
        biomes[idx] = bId;

        // Base tile for biome
        let tile = T_GRASS;
        if (bId === 0) tile = dist < 9.5 ? T_TOWN_STONE : T_GRASS;
        else if (bId === 2) tile = T_BAMBOO_FLOOR;
        else if (bId === 3) tile = T_SNOW;
        else if (bId === 4) tile = (n2 > 0.78 && dist > 34) ? T_LAVA : T_LAVA_ROCK;
        else if (bId === 5) tile = T_VOID;

        // Organic winding turquoise Spirit River cutting across the continent (never inside town center)
        const riverY = CENTER + riverOffset + Math.sin(tx * 0.08 + seed) * 14 + (n - 0.5) * 8;
        if (dist > 14 && Math.abs(ty - riverY) < 2.2 && bId !== 4 && bId !== 5) {
          tile = T_WATER;
        }

        // 4 Cardinal Roads radiating outward from Thanh Thảo Thôn!
        const onRoad = (Math.abs(dx) <= 1 && dist >= 9 && dist <= 70) || (Math.abs(dy) <= 1 && dist >= 9 && dist <= 70);
        if (onRoad) {
          tile = (tile === T_WATER || tile === T_LAVA) ? T_BRIDGE : T_ROAD;
        }

        tiles[idx] = tile;

        // Procedural Props (trees, bamboo, snow pines, flowers, crystals, lanterns)
        if (tile !== T_WATER && tile !== T_LAVA && tile !== T_ROAD && tile !== T_BRIDGE && dist > 11 && tx > 2 && ty > 2 && tx < MAP_SIZE - 3 && ty < MAP_SIZE - 3) {
          const r = hash2(tx, ty, seed + 919);
          if (bId === 1 && r < 0.045) props.push({ tx, ty, kind: r < 0.022 ? "tree" : "flower" });
          else if (bId === 2 && r < 0.085) props.push({ tx, ty, kind: "bamboo" });
          else if (bId === 3 && r < 0.055) props.push({ tx, ty, kind: r < 0.03 ? "pine" : "iceCrystal" });
          else if (bId === 4 && r < 0.045) props.push({ tx, ty, kind: "volcanoRock" });
          else if (bId === 5 && r < 0.055) props.push({ tx, ty, kind: "voidCrystal" });
        }
      }
    }

    // Town Pixel Pagoda Houses & Lanterns
    houses.push(
      { tx: CENTER - 7, ty: CENTER - 7, w: 4, h: 3, roof: "#a82834", label: "Từ Đường" },
      { tx: CENTER + 4, ty: CENTER - 7, w: 4, h: 3, roof: "#2d6a8f", label: "Tiên Bảo Các" },
      { tx: CENTER - 7, ty: CENTER + 4, w: 4, h: 3, roof: "#6c369c", label: "Bang Hội Đường" }
    );
    const lanterns = [
      { tx: CENTER - 3, ty: CENTER - 3 }, { tx: CENTER + 3, ty: CENTER - 3 },
      { tx: CENTER - 3, ty: CENTER + 3 }, { tx: CENTER + 3, ty: CENTER + 3 },
    ];

    // Pick clean teleport / boss landmarks for each biome
    biomeCenters[0] = { x: CENTER * TILE + 16, y: CENTER * TILE + 16 };
    for (let b = 1; b <= 5; b++) {
      let picked = null;
      for (let tries = 0; tries < 400; tries++) {
        const tx = 10 + Math.floor(rng() * (MAP_SIZE - 20));
        const ty = 10 + Math.floor(rng() * (MAP_SIZE - 20));
        const idx = ty * MAP_SIZE + tx;
        if (biomes[idx] === b && tiles[idx] !== T_WATER && tiles[idx] !== T_LAVA) {
          picked = { x: tx * TILE + 16, y: ty * TILE + 16 };
          break;
        }
      }
      biomeCenters[b] = picked || { x: (CENTER + b * 10) * TILE, y: CENTER * TILE };
    }

    // Build pre-rendered 160x160 offscreen terrain map canvas for ultra-fast MiniMap & WorldMap!
    const mapBuf = document.createElement("canvas");
    mapBuf.width = MAP_SIZE;
    mapBuf.height = MAP_SIZE;
    const mctx = mapBuf.getContext("2d");
    const imgData = mctx.createImageData(MAP_SIZE, MAP_SIZE);
    const d = imgData.data;

    const palette = {
      [T_GRASS]:        [74, 150, 76],
      [T_ROAD]:         [184, 152, 102],
      [T_TOWN_STONE]:   [146, 154, 174],
      [T_WATER]:        [46, 172, 212],
      [T_BRIDGE]:       [168, 118, 66],
      [T_BAMBOO_FLOOR]: [36, 114, 82],
      [T_SNOW]:         [190, 228, 244],
      [T_LAVA_ROCK]:    [86, 44, 42],
      [T_LAVA]:         [245, 110, 34],
      [T_VOID]:         [98, 54, 158],
    };

    for (let i = 0; i < MAP_SIZE * MAP_SIZE; i++) {
      const rgb = palette[tiles[i]] || [60, 120, 60];
      d[i * 4] = rgb[0];
      d[i * 4 + 1] = rgb[1];
      d[i * 4 + 2] = rgb[2];
      d[i * 4 + 3] = 255;
    }
    mctx.putImageData(imgData, 0, 0);

    // Spawn 18 Pixel Treasure Chests across the open world
    const chests = [];
    for (let i = 0; i < 18; i++) {
      for (let tries = 0; tries < 60; tries++) {
        const tx = 8 + Math.floor(rng() * (MAP_SIZE - 16));
        const ty = 8 + Math.floor(rng() * (MAP_SIZE - 16));
        const idx = ty * MAP_SIZE + tx;
        if (biomes[idx] >= 1 && tiles[idx] !== T_WATER && tiles[idx] !== T_LAVA) {
          chests.push({ id: `chest_${seed}_${i}`, x: tx * TILE + 16, y: ty * TILE + 16, biomeId: biomes[idx], opened: false });
          break;
        }
      }
    }

    // Build prop spatial lookup for fast rendering
    const propMap = new Map();
    for (const p of props) propMap.set(p.ty * MAP_SIZE + p.tx, p.kind);

    return {
      seed, tiles, biomes, propMap, houses, lanterns, chests, biomeCenters, mapBuf,
      isBlocked(wx, wy) {
        const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
        if (tx < 2 || ty < 2 || tx >= MAP_SIZE - 2 || ty >= MAP_SIZE - 2) return true;
        const t = tiles[ty * MAP_SIZE + tx];
        if (t === T_WATER || t === T_LAVA) return true;
        for (const hs of houses) {
          if (tx >= hs.tx && tx < hs.tx + hs.w && ty >= hs.ty && ty < hs.ty + hs.h) return true;
        }
        return false;
      },
      getBiomeAt(wx, wy) {
        const tx = Math.max(0, Math.min(MAP_SIZE - 1, Math.floor(wx / TILE)));
        const ty = Math.max(0, Math.min(MAP_SIZE - 1, Math.floor(wy / TILE)));
        return DATA.BIOMES[biomes[ty * MAP_SIZE + tx]] || DATA.BIOMES[0];
      },
      findSafeSpotInBiome(bId) {
        const r2 = mulberry32(Date.now() ^ (bId * 997));
        for (let i = 0; i < 150; i++) {
          const tx = 8 + Math.floor(r2() * (MAP_SIZE - 16));
          const ty = 8 + Math.floor(r2() * (MAP_SIZE - 16));
          const idx = ty * MAP_SIZE + tx;
          if (biomes[idx] === bId && tiles[idx] !== T_WATER && tiles[idx] !== T_LAVA) {
            return { x: tx * TILE + 16, y: ty * TILE + 16 };
          }
        }
        return biomeCenters[bId] || biomeCenters[0];
      },
    };
  }

  // Render crisp visible tile slice + pixel props + town houses!
  function renderTiles(ctx, world, camX, camY, viewW, viewH, t) {
    const x0 = Math.max(0, Math.floor((camX - viewW * 0.5) / TILE) - 1);
    const x1 = Math.min(MAP_SIZE - 1, Math.ceil((camX + viewW * 0.5) / TILE) + 1);
    const y0 = Math.max(0, Math.floor((camY - viewH * 0.5) / TILE) - 1);
    const y1 = Math.min(MAP_SIZE - 1, Math.ceil((camY + viewH * 0.5) / TILE) + 1);

    const waterShift = Math.floor(t * 4) % 8;

    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const idx = ty * MAP_SIZE + tx;
        const tile = world.tiles[idx];
        const px = tx * TILE, py = ty * TILE;
        const chk = (tx + ty) & 1;

        if (tile === T_GRASS) {
          ctx.fillStyle = chk ? "#448a49" : "#3e8044";
          ctx.fillRect(px, py, TILE, TILE);
          if (((tx * 17 + ty * 31) & 7) === 0) {
            ctx.fillStyle = "#5cab58";
            ctx.fillRect(px + 8, py + 12, 4, 4);
            ctx.fillRect(px + 12, py + 8, 4, 4);
          }
        } else if (tile === T_ROAD) {
          ctx.fillStyle = chk ? "#b89660" : "#ad8b57";
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "rgba(92,64,34,0.22)";
          ctx.fillRect(px + 4, py + 4, 6, 4);
        } else if (tile === T_TOWN_STONE) {
          ctx.fillStyle = chk ? "#778196" : "#6c768a";
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = "rgba(35,40,56,0.38)";
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        } else if (tile === T_WATER) {
          ctx.fillStyle = "#2490bd";
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "#5ad4f5";
          ctx.fillRect(px + ((waterShift + tx * 3) % 18), py + 8, 10, 3);
          ctx.fillRect(px + ((waterShift * 2 + ty * 5) % 16), py + 22, 8, 3);
        } else if (tile === T_BRIDGE) {
          ctx.fillStyle = "#8a5a32";
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "#5e3a1c";
          ctx.fillRect(px, py + 10, TILE, 2);
          ctx.fillRect(px, py + 22, TILE, 2);
          ctx.fillStyle = "#c99658";
          ctx.fillRect(px, py, 3, TILE);
          ctx.fillRect(px + TILE - 3, py, 3, TILE);
        } else if (tile === T_BAMBOO_FLOOR) {
          ctx.fillStyle = chk ? "#25664c" : "#1f5942";
          ctx.fillRect(px, py, TILE, TILE);
          if (((tx + ty * 3) & 5) === 0) {
            ctx.fillStyle = "#348562";
            ctx.fillRect(px + 10, py + 14, 6, 3);
          }
        } else if (tile === T_SNOW) {
          ctx.fillStyle = chk ? "#c5e6f5" : "#b8dcf0";
          ctx.fillRect(px, py, TILE, TILE);
          if (((tx * 7 + ty * 13) & 7) === 0) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(px + 12, py + 10, 4, 4);
          }
        } else if (tile === T_LAVA_ROCK) {
          ctx.fillStyle = chk ? "#4a2726" : "#3f2020";
          ctx.fillRect(px, py, TILE, TILE);
          if (((tx * 11 + ty * 19) & 7) === 0) {
            ctx.fillStyle = "#b83b22";
            ctx.fillRect(px + 10, py + 14, 8, 3);
          }
        } else if (tile === T_LAVA) {
          ctx.fillStyle = "#d94a1c";
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "#ffb836";
          ctx.fillRect(px + ((waterShift + ty * 5) % 16), py + 10, 12, 5);
        } else {
          ctx.fillStyle = chk ? "#38215c" : "#2f1b4f";
          ctx.fillRect(px, py, TILE, TILE);
          if (((tx * 13 + ty * 29) & 7) === 0) {
            ctx.fillStyle = "#ffd45e";
            ctx.fillRect(px + 14, py + 14, 3, 3);
          }
        }

        // Draw crisp pixel props on tile
        const prop = world.propMap.get(idx);
        if (prop === "tree") {
          ctx.fillStyle = "#5c391e"; ctx.fillRect(px + 12, py + 14, 8, 14);
          ctx.fillStyle = "#266e3a"; ctx.fillRect(px + 4, py + 2, 24, 16);
          ctx.fillStyle = "#3ba152"; ctx.fillRect(px + 8, py - 2, 16, 10);
        } else if (prop === "flower") {
          ctx.fillStyle = ((tx + ty) & 1) ? "#ffe066" : "#ff85b3";
          ctx.fillRect(px + 12, py + 14, 6, 6);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(px + 14, py + 16, 2, 2);
        } else if (prop === "bamboo") {
          ctx.fillStyle = "#184a30"; ctx.fillRect(px + 10, py - 8, 5, 36); ctx.fillRect(px + 18, py - 4, 4, 32);
          ctx.fillStyle = "#48bd78"; ctx.fillRect(px + 6, py - 6, 14, 6); ctx.fillRect(px + 14, py + 4, 12, 5);
        } else if (prop === "pine") {
          ctx.fillStyle = "#523522"; ctx.fillRect(px + 13, py + 18, 6, 10);
          ctx.fillStyle = "#2e6d7d"; ctx.fillRect(px + 5, py + 6, 22, 14);
          ctx.fillStyle = "#eaf9ff"; ctx.fillRect(px + 8, py + 2, 16, 8);
        } else if (prop === "iceCrystal") {
          ctx.fillStyle = "#5ee0ff"; ctx.fillRect(px + 11, py + 4, 10, 22);
          ctx.fillStyle = "#ffffff"; ctx.fillRect(px + 13, py + 8, 4, 12);
        } else if (prop === "volcanoRock") {
          ctx.fillStyle = "#261618"; ctx.fillRect(px + 6, py + 10, 20, 16);
          ctx.fillStyle = "#ff6b2b"; ctx.fillRect(px + 12, py + 14, 6, 4);
        } else if (prop === "voidCrystal") {
          ctx.fillStyle = "#a85cff"; ctx.fillRect(px + 10, py + 2, 12, 24);
          ctx.fillStyle = "#ffd45e"; ctx.fillRect(px + 14, py + 6, 4, 14);
        }
      }
    }

    // Center Bagua Mosaic in Thanh Thảo Thôn
    const cx = CENTER * TILE + 16, cy = CENTER * TILE + 16;
    ctx.save();
    ctx.strokeStyle = "rgba(255, 212, 94, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 72, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(87, 224, 245, 0.45)";
    ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // Draw Pixel Town Pagoda Houses
    for (const hs of world.houses) {
      const hx = hs.tx * TILE, hy = hs.ty * TILE, hw = hs.w * TILE, hh = hs.h * TILE;
      ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.fillRect(hx + 6, hy + hh - 6, hw, 10);
      ctx.fillStyle = "#d9cbb2"; ctx.fillRect(hx + 6, hy + 24, hw - 12, hh - 24);
      ctx.fillStyle = "#5c3b22"; ctx.fillRect(hx + hw * 0.5 - 10, hy + hh - 28, 20, 28); // door
      ctx.fillStyle = hs.roof; ctx.fillRect(hx - 6, hy + 8, hw + 12, 22);
      ctx.fillStyle = "#ffd45e"; ctx.fillRect(hx + 4, hy + 4, hw - 8, 6);
      ctx.font = "800 10px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "#1a0f04"; ctx.fillText(hs.label, hx + hw * 0.5 + 1, hy + 22);
      ctx.fillStyle = "#ffea9c"; ctx.fillText(hs.label, hx + hw * 0.5, hy + 21);
    }

    // Glowing Red Lanterns in Town
    for (const ln of world.lanterns) {
      const lx = ln.tx * TILE + 16, ly = ln.ty * TILE + 16;
      const pulse = 36 + Math.sin(t * 3 + lx) * 5;
      const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, pulse);
      g.addColorStop(0, "rgba(255, 200, 82, 0.42)");
      g.addColorStop(1, "rgba(255, 160, 40, 0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, ly, pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#54341c"; ctx.fillRect(lx - 2, ly - 10, 4, 18);
      ctx.fillStyle = "#ff4545"; ctx.fillRect(lx - 6, ly - 18, 12, 10);
      ctx.fillStyle = "#ffd45e"; ctx.fillRect(lx - 3, ly - 15, 6, 4);
    }
  }

  return { TILE, MAP_SIZE, WORLD_PX, CENTER, generate, renderTiles };
})();
