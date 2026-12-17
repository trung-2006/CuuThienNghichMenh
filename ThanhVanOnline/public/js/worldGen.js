// ============================================================================
// SEAMLESS 160x160 HD-2D PIXEL OPEN-WORLD GENERATOR + THANH VÂN HOÀNG THÀNH HUB
// ============================================================================

window.TVK_WORLD = (() => {
  const DATA = window.TVK_DATA;
  const ART = window.TVK_ART;

  const TILE = 32;
  const SIZE = 160;
  const PX_SIZE = SIZE * TILE;
  const CENTER = 80;

  const T_GRASS = 0, T_ROAD = 1, T_STONE = 2, T_WATER = 3, T_BRIDGE = 4,
        T_BAMBOO = 5, T_SNOW = 6, T_LAVA_ROCK = 7, T_LAVA = 8, T_VOID = 9, T_BORDER_STONE = 10;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(x, y, s) {
    let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function vNoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s) { return vNoise(x, y, s) * 0.65 + vNoise(x * 2.1, y * 2.1, s + 77) * 0.35; }

  function generate(seed) {
    const rng = mulberry32(seed * 9973 + 2026);
    const tiles = new Uint8Array(SIZE * SIZE);
    const biomes = new Uint8Array(SIZE * SIZE);
    const propMap = new Map();
    const angleShift = rng() * Math.PI * 2;
    const riverOff = (rng() - 0.5) * 16;

    for (let ty = 0; ty < SIZE; ty++) {
      for (let tx = 0; tx < SIZE; tx++) {
        const idx = ty * SIZE + tx;
        const dx = tx - CENTER, dy = ty - CENTER;
        const dist = Math.hypot(dx, dy);
        const n = fbm(tx * 0.055, ty * 0.055, seed);
        const n2 = fbm(tx * 0.11, ty * 0.11, seed + 311);

        let bId = 1;
        if (Math.abs(dx) <= 13 && Math.abs(dy) <= 12) bId = 0; // Thanh Vân Hoàng Thành square palace!
        else if (dist > 60 + (n - 0.5) * 12) bId = 5;
        else if (dist > 28 + (n - 0.5) * 10) {
          const ang = (Math.atan2(dy, dx) + angleShift + Math.PI * 4) % (Math.PI * 2);
          if (ang < Math.PI * 0.68) bId = 2;
          else if (ang < Math.PI * 1.35) bId = 3;
          else bId = 4;
        }
        biomes[idx] = bId;

        let tile = T_GRASS;
        if (bId === 0) {
          // Imperial Palace stone courtyard + green side lawns (just like Thanh Vân Hoàng Thành!)
          const inPlaza = Math.abs(dx) <= 9 && Math.abs(dy) <= 6;
          const onSouthRoad = Math.abs(dx) <= 2 && dy >= 5 && dy <= 12;
          const onNorthRoad = Math.abs(dx) <= 2 && dy <= -5 && dy >= -12;
          const onSideRoad = Math.abs(dy) <= 1 && Math.abs(dx) <= 13;
          if (inPlaza || onSouthRoad || onNorthRoad || onSideRoad) {
            const isEdge = (inPlaza && (Math.abs(dx) === 9 || Math.abs(dy) === 6));
            tile = isEdge ? T_BORDER_STONE : T_STONE;
          } else {
            tile = T_GRASS;
          }
        } else if (bId === 2) tile = T_BAMBOO;
        else if (bId === 3) tile = T_SNOW;
        else if (bId === 4) tile = (n2 > 0.78 && dist > 34) ? T_LAVA : T_LAVA_ROCK;
        else if (bId === 5) tile = T_VOID;

        const riverY = CENTER + riverOff + Math.sin(tx * 0.08 + seed) * 14 + (n - 0.5) * 8;
        if (bId >= 1 && dist > 16 && Math.abs(ty - riverY) < 2.2 && bId !== 4 && bId !== 5) tile = T_WATER;

        const onMainRoad = (Math.abs(dx) <= 1 && dist >= 12 && dist <= 72) || (Math.abs(dy) <= 1 && dist >= 12 && dist <= 72);
        if (onMainRoad && bId !== 0) tile = (tile === T_WATER || tile === T_LAVA) ? T_BRIDGE : T_ROAD;

        tiles[idx] = tile;

        // Open-world props
        if (bId >= 1 && tile !== T_WATER && tile !== T_LAVA && tile !== T_ROAD && tile !== T_BRIDGE && tx > 2 && ty > 2 && tx < SIZE - 3 && ty < SIZE - 3) {
          const r = hash2(tx, ty, seed + 919);
          if (bId === 1 && r < 0.045) propMap.set(idx, r < 0.022 ? "tree" : "flower");
          else if (bId === 2 && r < 0.08) propMap.set(idx, "bamboo");
          else if (bId === 3 && r < 0.055) propMap.set(idx, r < 0.03 ? "pine" : "ice");
          else if (bId === 4 && r < 0.045) propMap.set(idx, "rock");
          else if (bId === 5 && r < 0.05) propMap.set(idx, "voidCrystal");
        }
      }
    }

    // Biome teleport centers
    const biomeCenters = { 0: { x: CENTER * TILE + 16, y: CENTER * TILE + 16 } };
    for (let b = 1; b <= 5; b++) {
      let picked = null;
      for (let i = 0; i < 400; i++) {
        const tx = 10 + Math.floor(rng() * (SIZE - 20)), ty = 10 + Math.floor(rng() * (SIZE - 20));
        const idx = ty * SIZE + tx;
        if (biomes[idx] === b && tiles[idx] !== T_WATER && tiles[idx] !== T_LAVA) { picked = { x: tx * TILE + 16, y: ty * TILE + 16 }; break; }
      }
      biomeCenters[b] = picked || { x: (CENTER + b * 10) * TILE, y: CENTER * TILE };
    }

    // 18 Open-World Treasure Chests
    const chests = [];
    for (let i = 0; i < 18; i++) {
      for (let t = 0; t < 60; t++) {
        const tx = 8 + Math.floor(rng() * (SIZE - 16)), ty = 8 + Math.floor(rng() * (SIZE - 16));
        const idx = ty * SIZE + tx;
        if (biomes[idx] >= 1 && tiles[idx] !== T_WATER && tiles[idx] !== T_LAVA) {
          chests.push({ id: `ch_${seed}_${i}`, x: tx * TILE + 16, y: ty * TILE + 16, biomeId: biomes[idx], opened: false });
          break;
        }
      }
    }

    // Pre-render 160x160 terrain buffer for Circular Radar & Big World Map!
    const mapBuf = document.createElement("canvas");
    mapBuf.width = SIZE; mapBuf.height = SIZE;
    const mctx = mapBuf.getContext("2d");
    const img = mctx.createImageData(SIZE, SIZE);
    const pal = {
      [T_GRASS]: [66, 146, 72], [T_ROAD]: [184, 152, 102], [T_STONE]: [132, 142, 162], [T_BORDER_STONE]: [96, 112, 142],
      [T_WATER]: [46, 174, 214], [T_BRIDGE]: [166, 114, 62], [T_BAMBOO]: [34, 114, 84],
      [T_SNOW]: [188, 226, 244], [T_LAVA_ROCK]: [82, 42, 42], [T_LAVA]: [245, 112, 36], [T_VOID]: [96, 54, 158],
    };
    for (let i = 0; i < SIZE * SIZE; i++) {
      const c = pal[tiles[i]] || [60, 120, 60];
      img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
    }
    mctx.putImageData(img, 0, 0);

    // Imperial City Landmarks around (CENTER, CENTER)
    const cx = CENTER * TILE + 16, cy = CENTER * TILE + 16;
    const cityProps = {
      teleport: { x: cx, y: cy - 22 },
      pagodas: [
        { x: cx - 340, y: cy + 250, label: "Vạn Bảo Các" },
        { x: cx + 340, y: cy - 210, label: "Tông Môn Đường" },
      ],
      dragonPillars: [
        { x: cx - 250, y: cy + 165 }, { x: cx + 250, y: cy + 165 },
        { x: cx - 250, y: cy - 175 }, { x: cx + 250, y: cy - 175 },
      ],
      hangingLanterns: [
        { x: cx - 150, y: cy + 40 }, { x: cx + 130, y: cy + 40 },
        { x: cx - 150, y: cy - 125 }, { x: cx + 130, y: cy - 125 },
      ],
      stoneLanterns: [
        { x: cx - 165, y: cy + 185 }, { x: cx - 80, y: cy + 185 },
        { x: cx + 80, y: cy + 185 }, { x: cx + 165, y: cy + 185 },
      ],
    };

    return {
      seed, tiles, biomes, propMap, biomeCenters, chests, mapBuf, cityProps,
      isBlocked(wx, wy) {
        const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
        if (tx < 2 || ty < 2 || tx >= SIZE - 2 || ty >= SIZE - 2) return true;
        const t = tiles[ty * SIZE + tx];
        return t === T_WATER || t === T_LAVA;
      },
      getBiomeAt(wx, wy) {
        const tx = Math.max(0, Math.min(SIZE - 1, Math.floor(wx / TILE)));
        const ty = Math.max(0, Math.min(SIZE - 1, Math.floor(wy / TILE)));
        return DATA.BIOMES[biomes[ty * SIZE + tx]] || DATA.BIOMES[0];
      },
      findSafeSpotInBiome(bId) {
        const r2 = mulberry32(Date.now() ^ (bId * 1337));
        for (let i = 0; i < 160; i++) {
          const tx = 8 + Math.floor(r2() * (SIZE - 16)), ty = 8 + Math.floor(r2() * (SIZE - 16));
          const idx = ty * SIZE + tx;
          if (biomes[idx] === bId && tiles[idx] !== T_WATER && tiles[idx] !== T_LAVA) return { x: tx * TILE + 16, y: ty * TILE + 16 };
        }
        return biomeCenters[bId] || biomeCenters[0];
      },
    };
  }

  function renderTiles(ctx, world, camX, camY, viewW, viewH, t) {
    const x0 = Math.max(0, Math.floor((camX - viewW * 0.5) / TILE) - 1);
    const x1 = Math.min(SIZE - 1, Math.ceil((camX + viewW * 0.5) / TILE) + 1);
    const y0 = Math.max(0, Math.floor((camY - viewH * 0.5) / TILE) - 1);
    const y1 = Math.min(SIZE - 1, Math.ceil((camY + viewH * 0.5) / TILE) + 1);
    const wShift = Math.floor(t * 4) % 8;

    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const idx = ty * SIZE + tx;
        const tile = world.tiles[idx];
        const px = tx * TILE, py = ty * TILE;
        const chk = (tx + ty) & 1;

        if (tile === T_STONE) {
          ctx.fillStyle = chk ? "#7b8496" : "#717a8c";
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(px, py, TILE, 2);
          ctx.fillStyle = "rgba(18,24,36,0.28)"; ctx.fillRect(px, py + TILE - 2, TILE, 2); ctx.fillRect(px + TILE - 1, py, 1, TILE);
        } else if (tile === T_BORDER_STONE) {
          ctx.fillStyle = "#485978"; ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = "#8ba8d4"; ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
          ctx.fillStyle = "#d9b462"; ctx.fillRect(px + 13, py + 13, 6, 6);
        } else if (tile === T_GRASS) {
          ctx.fillStyle = chk ? "#387842" : "#326e3c";
          ctx.fillRect(px, py, TILE, TILE);
          const h = (tx * 17 + ty * 31) & 15;
          if (h === 0) { ctx.fillStyle = "#52a354"; ctx.fillRect(px + 8, py + 12, 4, 4); }
          else if (h === 5) { ctx.fillStyle = "#ff5c6c"; ctx.fillRect(px + 12, py + 14, 3, 3); ctx.fillStyle = "#fff"; ctx.fillRect(px + 18, py + 8, 2, 2); }
        } else if (tile === T_ROAD) {
          ctx.fillStyle = chk ? "#b0905e" : "#a38353"; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "rgba(70,48,24,0.22)"; ctx.fillRect(px + 5, py + 6, 6, 4);
        } else if (tile === T_WATER) {
          ctx.fillStyle = "#2088b5"; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "#62dbf7"; ctx.fillRect(px + ((wShift + tx * 3) % 18), py + 9, 10, 3);
        } else if (tile === T_BRIDGE) {
          ctx.fillStyle = "#875730"; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "#593518"; ctx.fillRect(px, py + 10, TILE, 2); ctx.fillRect(px, py + 22, TILE, 2);
          ctx.fillStyle = "#cfa062"; ctx.fillRect(px, py, 3, TILE); ctx.fillRect(px + TILE - 3, py, 3, TILE);
        } else if (tile === T_BAMBOO) {
          ctx.fillStyle = chk ? "#225e46" : "#1d523d"; ctx.fillRect(px, py, TILE, TILE);
        } else if (tile === T_SNOW) {
          ctx.fillStyle = chk ? "#c4e4f5" : "#b6daed"; ctx.fillRect(px, py, TILE, TILE);
        } else if (tile === T_LAVA_ROCK) {
          ctx.fillStyle = chk ? "#472524" : "#3d1e1e"; ctx.fillRect(px, py, TILE, TILE);
        } else if (tile === T_LAVA) {
          ctx.fillStyle = "#d94a1c"; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "#ffbe3b"; ctx.fillRect(px + ((wShift + ty * 5) % 16), py + 10, 12, 5);
        } else {
          ctx.fillStyle = chk ? "#341e57" : "#2b184a"; ctx.fillRect(px, py, TILE, TILE);
          if (((tx * 13 + ty * 29) & 15) === 0) { ctx.fillStyle = "#ffd45e"; ctx.fillRect(px + 14, py + 14, 3, 3); }
        }

        // Open-world biome props
        const prop = world.propMap.get(idx);
        if (prop === "tree") {
          ctx.fillStyle = "#4f2e18"; ctx.fillRect(px + 12, py + 14, 8, 14);
          ctx.fillStyle = "#1f6132"; ctx.fillRect(px + 4, py + 2, 24, 16);
          ctx.fillStyle = "#36944b"; ctx.fillRect(px + 8, py - 2, 16, 10);
        } else if (prop === "bamboo") {
          ctx.fillStyle = "#16472e"; ctx.fillRect(px + 10, py - 8, 5, 36); ctx.fillRect(px + 18, py - 4, 4, 32);
          ctx.fillStyle = "#48bd78"; ctx.fillRect(px + 6, py - 6, 14, 6);
        } else if (prop === "pine") {
          ctx.fillStyle = "#4a2e1c"; ctx.fillRect(px + 13, py + 18, 6, 10);
          ctx.fillStyle = "#2b697a"; ctx.fillRect(px + 5, py + 6, 22, 14);
          ctx.fillStyle = "#eefaff"; ctx.fillRect(px + 8, py + 2, 16, 8);
        } else if (prop === "ice") {
          ctx.fillStyle = "#5ee0ff"; ctx.fillRect(px + 11, py + 4, 10, 22);
          ctx.fillStyle = "#fff"; ctx.fillRect(px + 13, py + 8, 4, 12);
        } else if (prop === "rock") {
          ctx.fillStyle = "#241417"; ctx.fillRect(px + 6, py + 10, 20, 16);
          ctx.fillStyle = "#ff6b2b"; ctx.fillRect(px + 12, py + 14, 6, 4);
        } else if (prop === "voidCrystal") {
          ctx.fillStyle = "#a85cff"; ctx.fillRect(px + 10, py + 2, 12, 24);
          ctx.fillStyle = "#ffd45e"; ctx.fillRect(px + 14, py + 6, 4, 14);
        }
      }
    }

    // Render Glowing Purple Bagua Teleport Circle in Thanh Vân Hoàng Thành!
    const tp = world.cityProps.teleport;
    if (Math.abs(tp.x - camX) < viewW && Math.abs(tp.y - camY) < viewH) {
      ART.drawTeleportCircle(ctx, tp.x, tp.y, t);
      ctx.font = "800 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "#000"; ctx.fillText("Truyền Tống Trận [M]", tp.x + 1, tp.y - 36);
      ctx.fillStyle = "#e7d4ff"; ctx.fillText("Truyền Tống Trận [M]", tp.x, tp.y - 37);
    }
  }

  return { TILE, SIZE, PX_SIZE, CENTER, generate, renderTiles };
})();
