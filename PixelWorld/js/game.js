// ============================================================================
// CỬU GIỚI KÝ — PIXEL OPEN-WORLD ACTION RPG MAIN ENGINE & UI CONTROLLER
// ============================================================================

(() => {
  const DATA = window.PX_DATA;
  const ART = window.PX_ART;
  const AUDIO = window.PX_AUDIO;
  const WORLD_GEN = window.PX_WORLD;

  const $ = (id) => document.getElementById(id);
  const canvas = $("gameCanvas");
  const ctx = canvas.getContext("2d");
  const miniCanvas = $("miniMapCanvas");
  const bigMapCanvas = $("bigMapCanvas");
  const previewCanvas = $("previewCanvas");
  const hudAvatarCanvas = $("hudAvatarCanvas");
  const bagHeroCanvas = $("bagHeroCanvas");

  // ==================== STATE ====================
  const S = {
    mode: "creation", // "creation" | "play"
    worldSeed: 1,
    world: null,
    worldEventTimer: 150,
    elapsed: 0,
    keys: {},
    selectedBagUid: null,
    toastTimer: 0,
    chatTimer: 11,
    previewAtkT: 0,

    hero: {
      name: "Lâm Thanh Phong",
      roleId: "KiemTu",
      isFemale: false,
      originId: "TanTu",
      skinIdx: 0,
      guildId: null,
      level: 100, exp: 0, reqExp: 160,
      realmIdx: 0, qi: 0, reqQi: 100,
      meridianLv: 0, silver: 250,
      bonusAtk: 0, bonusHp: 0,
      pkKills: 0, pkMerit: 0,

      x: WORLD_GEN.CENTER * WORLD_GEN.TILE + 16,
      y: WORLD_GEN.CENTER * WORLD_GEN.TILE + 48,
      dir: "down",
      fx: 0, fy: 1,
      moving: false,
      animT: 0,
      atkTimer: 0, atkDur: 0.22, combo: 0, comboReset: 0, basicCd: 0,
      dashTimer: 0, dashDx: 0, dashDy: 1,
      flashT: 0,
      skillCds: [0, 0, 0], skillMax: [3.0, 4.5, 8.0],

      hp: 460, maxHp: 460, mp: 160, maxMp: 160,
      atk: 54, def: 22, crit: 0.14, spd: 195,
      autoBattle: false, autoTarget: null, clickDest: null,
    },

    equipment: { weapon: null, armor: null, helm: null, pendant: null, relic: null, ring: null },
    inventory: [],
    story: { chapter: 0, kills: 0, chestsOpened: 0, talkedElder: false, brokeThrough: false },
    welfare: { starter: false, explore: false, pkWin: false, nextOnlineAt: 15 },

    npcs: [],
    enemies: [],
    loots: [],
    projectiles: [],
    slashes: [],
    rings: [],
    particles: [],
    floatTexts: [],
    chat: [],
    cam: { x: 0, y: 0, shakeT: 0, shakeAmp: 0 },
    nearestInteract: null,
  };

  function getRole() { return DATA.ROLES.find((r) => r.id === S.hero.roleId) || DATA.ROLES[0]; }
  function getOrigin() { return DATA.ORIGINS.find((o) => o.id === S.hero.originId) || DATA.ORIGINS[0]; }
  function getGuild() { return DATA.GUILDS.find((g) => g.id === S.hero.guildId) || null; }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  function recalcStats(fullHeal = false) {
    const h = S.hero;
    const r = getRole(), o = getOrigin(), g = getGuild();
    const lvAdd = Math.max(0, h.level - 100);
    let maxHp = r.hp + lvAdd * 26 + h.realmIdx * 170 + h.meridianLv * 55 + o.hp + h.bonusHp;
    let atk = r.atk + Math.round(lvAdd * 3.8) + h.realmIdx * 24 + h.meridianLv * 9 + o.atk + h.bonusAtk;
    let def = r.def + Math.round(lvAdd * 1.4) + h.realmIdx * 8 + h.meridianLv * 4 + (o.id === "CoNhi" ? 8 : 0);
    let maxMp = r.mp + h.realmIdx * 28 + (o.id === "CoToc" ? 40 : 0);
    let crit = 0.10 + o.crit;

    for (const k of Object.keys(S.equipment)) {
      const eq = S.equipment[k];
      if (!eq) continue;
      const m = 1 + (eq.plus || 0) * 0.14;
      atk += Math.round((eq.atk || 0) * m);
      maxHp += Math.round((eq.hp || 0) * m);
      def += Math.round((eq.def || 0) * m);
    }
    if (g) {
      atk = Math.round(atk * (1 + g.atkPct));
      maxHp = Math.round(maxHp * (1 + g.hpPct));
      if (g.crit) crit += g.crit;
    }

    h.maxHp = maxHp; h.maxMp = maxMp; h.atk = atk; h.def = def;
    h.crit = Math.min(0.85, crit);
    h.spd = r.spd + (o.id === "TanTu" ? 15 : 0);
    if (fullHeal) { h.hp = h.maxHp; h.mp = h.maxMp; }
    else { h.hp = Math.min(h.maxHp, h.hp); h.mp = Math.min(h.maxMp, h.mp); }
  }

  function getPower() {
    const h = S.hero;
    return Math.round(h.maxHp * 2.1 + h.atk * 28 + h.def * 18 + h.level * 50 + h.realmIdx * 650 + h.meridianLv * 240);
  }

  function addConsumable(id, qty = 1) {
    const meta = DATA.CONSUMABLES[id];
    if (!meta) return;
    const ex = S.inventory.find((x) => x.kind === "consumable" && x.id === id);
    if (ex) ex.qty += qty;
    else S.inventory.push({ uid: `c_${id}`, ...meta, qty });
  }

  function addEquip(eq) {
    if (S.inventory.length >= 35) { showToast("Túi đồ đầy (35/35)! Hãy bán bớt đồ Trắng/Lục trong Túi [I].", "#ff6670"); return false; }
    S.inventory.push(eq);
    return true;
  }

  function initStarterItems() {
    S.equipment.weapon = DATA.makeEquip("weapon", 1, 100, S.hero.roleId, S.hero.isFemale, null);
    S.equipment.armor = DATA.makeEquip("armor", 1, 100, S.hero.roleId, S.hero.isFemale, null);
    S.equipment.pendant = DATA.makeEquip("pendant", 1, 100, S.hero.roleId, S.hero.isFemale, null);
    S.inventory = [];
    addConsumable("hoihuyet", 5);
    addConsumable("hoilinh", 3);
    addConsumable("tukhi", 2);
  }

  // ==================== OPEN-WORLD BUILD & AUTO-UPDATE ====================
  function buildOpenWorld(seed, announce = false) {
    S.worldSeed = seed;
    S.world = WORLD_GEN.generate(seed);
    S.worldEventTimer = 150;
    S.enemies = [];
    S.loots = [];
    S.projectiles = [];
    S.hero.x = WORLD_GEN.CENTER * WORLD_GEN.TILE + 16;
    S.hero.y = WORLD_GEN.CENTER * WORLD_GEN.TILE + 52;
    S.cam.x = S.hero.x; S.cam.y = S.hero.y;
    S.hero.autoTarget = null; S.hero.clickDest = null;

    // 3 Town NPCs around central plaza
    const cx = WORLD_GEN.CENTER * WORLD_GEN.TILE + 16;
    const cy = WORLD_GEN.CENTER * WORLD_GEN.TILE + 16;
    S.npcs = [
      { id: "elder", name: "Trưởng Lão Mặc Vân", role: "Cốt Truyện", x: cx - 72, y: cy - 36, robe: "#395d8f", trim: "#ffd45e", hair: "#edf2fa", beard: true, hasQuest: true },
      { id: "merchant", name: "Thương Nhân Bảo Các", role: "Cửa Hàng", x: cx + 92, y: cy - 34, robe: "#78313b", trim: "#ffbe42", hair: "#261d2e", beard: false, hasQuest: false },
      { id: "guildNpc", name: "Sứ Giả Bang Chiến", role: "Bang Hội & PK", x: cx - 84, y: cy + 88, robe: "#562c85", trim: "#57e0f5", hair: "#1a1728", beard: false, hasQuest: false },
    ];

    // Spawn 38 Open-World Monsters + 5 Biome Bosses seamlessly across biomes 1..5!
    for (let bId = 1; bId <= 5; bId++) {
      const b = DATA.BIOMES[bId];
      const count = bId === 5 ? 6 : 8;
      for (let i = 0; i < count; i++) {
        const pt = S.world.findSafeSpotInBiome(bId);
        S.enemies.push(makeEnemy(b, pt.x, pt.y, false));
      }
      const bossPt = S.world.biomeCenters[bId];
      S.enemies.push(makeEnemy(b, bossPt.x, bossPt.y, true));
    }

    if (announce) {
      AUDIO.worldEvent();
      showToast(`THIÊN CƠ CẬP NHẬT MAP MỚI (Thế Giới #${seed})! Toàn bộ sông suối, rừng, đảo băng, núi lửa, 18 Rương Báu & Boss đã đổi mới hoàn toàn!`, "#57e0f5");
      addChat("Thiên Cơ", "Hệ Thống", `Đại lục vừa tái sinh thành Thế Giới #${seed}! Mở Bản Đồ [M] để khám phá!`, "#57e0f5");
    }
  }

  function triggerDynamicWorldEvent() {
    const bId = 1 + Math.floor(Math.random() * 5);
    const b = DATA.BIOMES[bId];
    const pt = S.world.findSafeSpotInBiome(bId);

    // Spawn 3 Golden Treasure Chests + 1 Event World Boss!
    for (let i = 0; i < 3; i++) {
      const cx = pt.x + (i - 1) * 58, cy = pt.y + 42;
      if (!S.world.isBlocked(cx, cy)) {
        S.world.chests.push({ id: `ev_chest_${Date.now()}_${i}`, x: cx, y: cy, biomeId: bId, opened: false, isEvent: true });
      }
    }
    const evBoss = makeEnemy(b, pt.x, pt.y, true);
    evBoss.name = `[SỰ KIỆN] ${b.bossName}`;
    evBoss.isEventBoss = true;
    S.enemies.push(evBoss);

    AUDIO.worldEvent();
    showToast(`SỰ KIỆN THIÊN CƠ: ${evBoss.name} & 3 Rương Hoàng Kim vừa xuất hiện tại ${b.name}! Mở [M] xem chấm đỏ!`, "#ffd45e");
    addChat("Sự Kiện", "Thiên Cơ", `${evBoss.name} vừa giáng lâm tại ${b.name} (${Math.floor(pt.x / 32)}, ${Math.floor(pt.y / 32)})!`, "#ffd45e");
  }

  function makeEnemy(biome, x, y, isBoss) {
    return {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      biomeId: biome.id,
      kind: biome.mob,
      name: isBoss ? biome.bossName : biome.mobName,
      lvTag: biome.lvTag,
      isBoss, isPkRival: false,
      x, y, homeX: x, homeY: y,
      hp: isBoss ? biome.hp * 4.5 : biome.hp,
      maxHp: isBoss ? biome.hp * 4.5 : biome.hp,
      atk: isBoss ? Math.round(biome.atk * 1.9) : biome.atk,
      exp: isBoss ? biome.exp * 4 : biome.exp,
      gold: isBoss ? biome.gold * 5 : biome.gold,
      alive: true, respawnT: 0, atkCd: 0.7, atkAnim: 0, flashT: 0,
      moving: false, flipX: false, phase: Math.random() * 6,
    };
  }

  function spawnPkWaveNearHero() {
    if (!S.hero.guildId) { S.hero.guildId = DATA.GUILDS[0].id; recalcStats(false); }
    const rivals = DATA.GUILDS.filter((g) => g.id !== S.hero.guildId);
    const names = ["Huyết Kiếm Lang", "Lãnh Nguyệt Cô", "Cửu U Ma Sứ", "Bạch Y Đao Khách"];
    const roles = ["KiemTu", "DaoTu", "PhapTu", "LinhTu"];
    const h = S.hero;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      let sx = h.x + Math.cos(a) * 160, sy = h.y + Math.sin(a) * 140;
      if (S.world.isBlocked(sx, sy)) { sx = h.x + 80; sy = h.y; }
      const rg = rivals[i % rivals.length];
      const hp = Math.round(h.maxHp * (0.85 + i * 0.15));
      S.enemies.push({
        id: `pk_${Date.now()}_${i}`, biomeId: 5, kind: "void",
        name: `<${rg.tag}> ${names[(i + h.pkKills) % names.length]}`,
        lvTag: DATA.formatLevel(h.level),
        guildColor: rg.color, roleId: roles[i % roles.length], isFemale: i === 1,
        isBoss: i === 2, isPkRival: true,
        x: sx, y: sy, homeX: sx, homeY: sy,
        hp, maxHp: hp, atk: Math.round(h.atk * 0.55),
        exp: 180 + h.level * 2, gold: 220 + h.level * 2,
        alive: true, respawnT: 0, atkCd: 0.7 + i * 0.2, atkAnim: 0, flashT: 0,
        moving: false, flipX: false, phase: i * 1.5,
      });
    }
    AUDIO.worldEvent();
    showToast("BANG CHIẾN PK 1v3 BẮT ĐẦU! 3 Tu Sĩ bang đối địch đã xuất hiện quanh bạn!", "#ff5560");
  }

  // ==================== COMBAT, LOOT, CHESTS & LEVELING ====================
  function gainRewards(expAmt, qiAmt, silverAmt) {
    const h = S.hero;
    const g = getGuild();
    h.exp += expAmt;
    h.qi += qiAmt;
    h.silver += Math.round(silverAmt * (g && g.goldPct ? 1 + g.goldPct : 1));
    while (h.exp >= h.reqExp && h.level < 750) {
      h.exp -= h.reqExp;
      h.level++;
      h.reqExp = Math.round(160 + (h.level - 100) * 34);
      recalcStats(true);
      AUDIO.levelUp();
      spawnRing(h.x, h.y, "#ffd45e", 110, 0.42);
      spawnFloat(h.x, h.y - 64, `THĂNG CẤP ${DATA.formatLevel(h.level)}!`, "#ffe46b", 16);
      showToast(`Thăng cấp thành công: ${DATA.formatLevel(h.level)}!`, "#ffe46b");
    }
  }

  function dropLoot(x, y, biomeId, isBoss, isPk) {
    const b = DATA.BIOMES[biomeId] || DATA.BIOMES[1];
    const gold = isBoss ? b.gold * 4 : b.gold;
    S.loots.push({ x: x + (Math.random() - 0.5) * 36, y: y + (Math.random() - 0.5) * 28, kind: "silver", amount: gold, name: `+${gold} Bạc`, color: "#ffd45e", rarity: 1, age: 0 });

    if (isBoss || isPk || Math.random() < 0.55) {
      const slot = DATA.EQUIP_SLOTS[Math.floor(Math.random() * DATA.EQUIP_SLOTS.length)].key;
      let rar = b.minR + Math.floor(Math.random() * (b.maxR - b.minR + 1));
      if (isBoss || isPk) rar = Math.min(5, Math.max(rar, b.maxR - 1) + (Math.random() < 0.45 ? 1 : 0));
      const eq = DATA.makeEquip(slot, rar, Math.max(S.hero.level, b.minLv), S.hero.roleId, S.hero.isFemale, getGuild());
      S.loots.push({ x: x + (Math.random() - 0.5) * 44, y: y + (Math.random() - 0.5) * 32, kind: "equip", item: eq, name: `[${DATA.RARITIES[rar].name}] ${eq.name}`, color: DATA.RARITIES[rar].color, rarity: rar, age: 0 });
    }
    if (isBoss || Math.random() < 0.25) {
      const cid = Math.random() < 0.55 ? "hoihuyet" : "tukhi";
      const meta = DATA.CONSUMABLES[cid];
      S.loots.push({ x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 30, kind: "consumable", cid, name: meta.name, color: DATA.RARITIES[meta.rarity].color, rarity: meta.rarity, age: 0 });
    }
  }

  function openChest(ch) {
    if (ch.opened) return;
    ch.opened = true;
    S.story.chestsOpened++;
    AUDIO.chest();
    spawnRing(ch.x, ch.y, "#ffd45e", 95, 0.4);
    emitSparks(ch.x, ch.y - 12, "#ffd45e", 22);
    dropLoot(ch.x, ch.y, ch.biomeId, true, false);
    if (ch.isEvent) dropLoot(ch.x + 20, ch.y, ch.biomeId, true, false);
    showToast("Mở Rương Kho Báu Cổ! Rớt đầy Bạc & Trang Bị cực phẩm!", "#ffd45e");
    checkStoryAdvance();
  }

  function dealAreaDamage(cx, cy, radius, mult, col) {
    const h = S.hero;
    let hits = 0;
    for (const e of S.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - cx, e.y - cy) <= radius) {
        const crit = Math.random() < h.crit;
        const dmg = Math.max(10, Math.round(h.atk * mult * (0.9 + Math.random() * 0.2) * (crit ? 1.75 : 1)));
        e.hp = Math.max(0, e.hp - dmg);
        e.flashT = 0.14;
        hits++;
        emitSparks(e.x, e.y - 24, crit ? "#ffe066" : col, crit ? 12 : 7);
        spawnFloat(e.x + (Math.random() - 0.5) * 20, e.y - 44, crit ? `BẠO -${dmg}!` : `-${dmg}`, crit ? "#ffe45e" : "#ffffff", crit ? 15 : 12);
        if (e.hp <= 0) onEnemyKilled(e);
      }
    }
    if (hits > 0) AUDIO.hit();
    return hits;
  }

  function onEnemyKilled(e) {
    e.alive = false;
    e.respawnT = e.isBoss ? 25 : 12;
    spawnRing(e.x, e.y, "#ff5560", e.isBoss ? 120 : 65, 0.35);
    emitSparks(e.x, e.y - 20, "#ff8c42", e.isBoss ? 28 : 14);
    gainRewards(e.exp, Math.round(e.exp * 0.7), 0);
    dropLoot(e.x, e.y, e.biomeId, e.isBoss, e.isPkRival);

    S.story.kills++;
    if (e.isPkRival) {
      S.hero.pkKills++;
      S.hero.pkMerit += 120;
      spawnFloat(S.hero.x, S.hero.y - 72, "+120 Công Huân Bang!", "#d4a6ff", 13);
    }
    if (e.isBoss && e.biomeId === 2 && S.story.chapter <= 2) {
      S.story.chapter = 3;
      showToast("ĐÃ HẠ TRÚC LÂM YÊU VƯƠNG! Mở khóa Chương 3: Băng Hỏa Song Tuyệt!", "#52e89d");
    }
    checkStoryAdvance();
  }

  function checkStoryAdvance() {
    if (S.story.chapter === 0 && S.story.talkedElder) S.story.chapter = 1;
    if (S.story.chapter === 1 && S.story.kills >= 5 && S.story.chestsOpened >= 1) {
      S.story.chapter = 2;
      showToast("Hoàn thành Chương 1! Nhận +300 Bạc — Tiến vào Huyền Trúc Lâm săn Boss Chương 2!", "#ffd45e");
      S.hero.silver += 300;
    }
    if (S.story.chapter === 3 && S.story.brokeThrough) {
      S.story.chapter = 4;
      showToast("Hoàn thành Chương 3! Mở Bang Hội [G] gia nhập Tông Môn & khiêu chiến PK!", "#d4a6ff");
    }
    if (S.story.chapter === 4 && S.hero.guildId && S.hero.pkKills >= 1) {
      S.story.chapter = 5;
      showToast("Hoàn thành Chương 4! Thế giới mở vô hạn đã mở hoàn toàn — Chinh phục Đỉnh 400 & Tự Cập Nhật Map [M]!", "#57e0f5");
    }
    refreshQuestBox();
  }

  function tryBasicAttack() {
    const h = S.hero;
    if (h.hp <= 0 || h.basicCd > 0) return;
    h.basicCd = 0.27;
    h.combo = (h.combo % 3) + 1;
    h.comboReset = 0.9;
    h.atkDur = h.combo === 3 ? 0.28 : 0.20;
    h.atkTimer = h.atkDur;
    const col = getRole().color;
    AUDIO.slash(h.combo);
    S.slashes.push({ x: h.x, y: h.y - 24, ang: Math.atan2(h.fy, h.fx), r: h.combo === 3 ? 82 : 62, span: h.combo === 3 ? 2.6 : 1.5, color: h.combo === 3 ? "#ffd45e" : col, life: 0.18, max: 0.18 });
    dealAreaDamage(h.x + h.fx * 48, h.y + h.fy * 48, h.combo === 3 ? 98 : 76, h.combo === 3 ? 1.5 : 1.0, col);
  }

  function trySkill(idx) {
    const h = S.hero;
    if (h.hp <= 0 || h.skillCds[idx] > 0) return;
    const costs = [20, 28, 45];
    if (h.mp < costs[idx]) { showToast("Chân Nguyên (MP) không đủ!", "#ff6670"); return; }
    h.mp -= costs[idx];
    h.skillCds[idx] = h.skillMax[idx];
    h.atkDur = 0.28; h.atkTimer = 0.28;
    AUDIO.skill(idx);
    const col = getRole().color;

    if (idx === 0) {
      const baseA = Math.atan2(h.fy, h.fx);
      const cnt = h.roleId === "KiemTu" ? 5 : (h.roleId === "DaoTu" ? 3 : 1);
      for (let i = 0; i < cnt; i++) {
        const a = baseA + (cnt === 1 ? 0 : (i - (cnt - 1) / 2) * 0.22);
        S.projectiles.push({ x: h.x, y: h.y - 22, vx: Math.cos(a) * 440, vy: Math.sin(a) * 440, r: cnt === 1 ? 16 : 9, color: col, mult: cnt === 1 ? 2.4 : 1.35, life: 0.65, fromHero: true });
      }
    } else if (idx === 1) {
      h.dashDx = h.fx; h.dashDy = h.fy; h.dashTimer = 0.20;
      spawnRing(h.x, h.y, "#ff69b4", 88, 0.26);
      dealAreaDamage(h.x + h.fx * 64, h.y + h.fy * 64, 115, 2.3, "#ff69b4");
    } else {
      const cx = h.x + h.fx * 65, cy = h.y + h.fy * 65;
      S.cam.shakeT = 0.30; S.cam.shakeAmp = 8;
      spawnRing(cx, cy, "#ffd45e", 165, 0.45);
      spawnRing(cx, cy, col, 130, 0.36);
      emitSparks(cx, cy - 16, "#ffd45e", 30);
      dealAreaDamage(cx, cy, 165, 3.8, "#ffd45e");
    }
  }

  function tryBreakthrough() {
    const h = S.hero;
    if (h.qi < h.reqQi) { showToast(`Cần ${h.reqQi} Tu Vi để Độ Kiếp (hiện có ${h.qi}).`, "#ffd45e"); return false; }
    if (h.realmIdx >= DATA.REALMS.length - 1) { showToast("Đã đạt cảnh giới tối thượng Chân Tiên!", "#ffd45e"); return false; }
    h.qi -= h.reqQi;
    h.realmIdx++;
    h.reqQi = Math.round(100 + h.realmIdx * 85);
    S.story.brokeThrough = true;
    recalcStats(true);
    AUDIO.levelUp();
    spawnRing(h.x, h.y, "#ffd45e", 160, 0.5);
    emitSparks(h.x, h.y - 30, "#ffd45e", 34);
    spawnFloat(h.x, h.y - 72, `ĐỘT PHÁ ${DATA.REALMS[h.realmIdx]}!`, "#ffe46b", 16);
    showToast(`LÔI KIẾP THÀNH CÔNG! Tấn thăng ${DATA.REALMS[h.realmIdx]}!`, "#ffe46b");
    checkStoryAdvance();
    return true;
  }

  function drinkHpPotion() {
    const pot = S.inventory.find((x) => x.kind === "consumable" && x.id === "hoihuyet" && x.qty > 0);
    if (!pot) { showToast("Hết Hồi Huyết Đan! Mở Shop mua thêm nhé.", "#ff6670"); return; }
    pot.qty--;
    if (pot.qty <= 0) S.inventory = S.inventory.filter((x) => x !== pot);
    S.hero.hp = Math.min(S.hero.maxHp, S.hero.hp + Math.round(S.hero.maxHp * 0.6));
    AUDIO.loot();
    spawnFloat(S.hero.x, S.hero.y - 52, "+60% Huyết Khí!", "#52e89d", 13);
  }

  function spawnRing(x, y, color, maxR, dur) { S.rings.push({ x, y, color, maxR, life: dur, max: dur }); }
  function emitSparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 50 + Math.random() * 140;
      S.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, r: 2 + Math.random() * 2.5, color, life: 0.25 + Math.random() * 0.25 });
    }
  }
  function spawnFloat(x, y, text, color, size = 12) { S.floatTexts.push({ x, y, text, color, size, life: 0.9, max: 0.9 }); }

  // ==================== UPDATE LOOP ====================
  function update(dt) {
    S.elapsed += dt;
    if (S.previewAtkT > 0) S.previewAtkT = Math.max(0, S.previewAtkT - dt);
    if (S.mode !== "play") return;

    const h = S.hero;
    if (h.basicCd > 0) h.basicCd = Math.max(0, h.basicCd - dt);
    if (h.comboReset > 0) { h.comboReset -= dt; if (h.comboReset <= 0) h.combo = 0; }
    if (h.atkTimer > 0) h.atkTimer = Math.max(0, h.atkTimer - dt);
    if (h.flashT > 0) h.flashT = Math.max(0, h.flashT - dt);
    for (let i = 0; i < 3; i++) if (h.skillCds[i] > 0) h.skillCds[i] = Math.max(0, h.skillCds[i] - dt);
    if (h.hp > 0) {
      h.mp = Math.min(h.maxMp, h.mp + 14 * dt);
      if (h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + 5 * dt);
    }

    // Periodic Open-World Auto-Update Event Countdown ("Thiên Cơ")
    S.worldEventTimer -= dt;
    if (S.worldEventTimer <= 0) {
      S.worldEventTimer = 150;
      triggerDynamicWorldEvent();
    }

    // Hero Movement
    h.moving = false;
    const blocked = isAnyModalOpen();
    if (h.hp > 0 && !blocked) {
      let dx = (S.keys["KeyD"] || S.keys["ArrowRight"] ? 1 : 0) - (S.keys["KeyA"] || S.keys["ArrowLeft"] ? 1 : 0);
      let dy = (S.keys["KeyS"] || S.keys["ArrowDown"] ? 1 : 0) - (S.keys["KeyW"] || S.keys["ArrowUp"] ? 1 : 0);
      if (dx !== 0 || dy !== 0) { h.autoBattle = false; h.autoTarget = null; h.clickDest = null; }

      if (h.dashTimer > 0) {
        h.dashTimer -= dt;
        tryMoveHero(h.dashDx * 480 * dt, h.dashDy * 480 * dt);
        h.moving = true;
      } else if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy) || 1;
        const sprint = (S.keys["ShiftLeft"] || S.keys["ShiftRight"]) ? 1.32 : 1.0;
        const nx = dx / len, ny = dy / len;
        setHeroFacing(nx, ny);
        tryMoveHero(nx * h.spd * sprint * dt, ny * h.spd * sprint * dt);
        h.moving = true;
      } else if (h.autoTarget) {
        const d = Math.hypot(h.autoTarget.x - h.x, h.autoTarget.y - h.y);
        if (d < 46) {
          const t = h.autoTarget; h.autoTarget = null;
          if (t.onArrive) t.onArrive();
        } else {
          const nx = (h.autoTarget.x - h.x) / d, ny = (h.autoTarget.y - h.y) / d;
          setHeroFacing(nx, ny);
          tryMoveHero(nx * h.spd * 1.15 * dt, ny * h.spd * 1.15 * dt);
          h.moving = true;
        }
      } else if (h.clickDest) {
        const d = Math.hypot(h.clickDest.x - h.x, h.clickDest.y - h.y);
        if (d < 14) h.clickDest = null;
        else {
          const nx = (h.clickDest.x - h.x) / d, ny = (h.clickDest.y - h.y) / d;
          setHeroFacing(nx, ny);
          tryMoveHero(nx * h.spd * 1.08 * dt, ny * h.spd * 1.08 * dt);
          h.moving = true;
        }
      } else if (h.autoBattle) {
        stepAutoBattle(dt);
      }
    }
    h.animT += dt;

    // Enemies AI
    for (const e of S.enemies) {
      if (!e.alive) {
        if (!e.isPkRival && !e.isEventBoss) {
          e.respawnT -= dt;
          if (e.respawnT <= 0) { e.alive = true; e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY; }
        }
        continue;
      }
      if (e.flashT > 0) e.flashT = Math.max(0, e.flashT - dt);
      if (e.atkCd > 0) e.atkCd = Math.max(0, e.atkCd - dt);
      if (e.atkAnim > 0) e.atkAnim = Math.max(0, e.atkAnim - dt);
      e.moving = false;

      const d = Math.hypot(h.x - e.x, h.y - e.y);
      const aggro = e.isPkRival ? 460 : (e.isBoss ? 290 : 220);
      const atkR = e.isBoss ? 68 : 48;
      if (h.hp > 0 && d < aggro) {
        const nx = (h.x - e.x) / (d || 1), ny = (h.y - e.y) / (d || 1);
        if (Math.abs(nx) > 0.1) e.flipX = nx < 0;
        if (d > atkR) {
          const sp = e.isPkRival ? 145 : (e.isBoss ? 105 : 88);
          const tx = e.x + nx * sp * dt, ty = e.y + ny * sp * dt;
          if (!S.world.isBlocked(tx, ty)) { e.x = tx; e.y = ty; e.moving = true; }
        } else if (e.atkCd <= 0) {
          e.atkCd = e.isBoss ? 1.25 : 1.35;
          e.atkAnim = 0.25;
          damageHero(e.atk);
        }
      }
    }

    // Loot Magnet & Pickup
    for (let i = S.loots.length - 1; i >= 0; i--) {
      const l = S.loots[i]; l.age += dt;
      const d = Math.hypot(h.x - l.x, h.y - l.y);
      if (d < (h.autoBattle ? 260 : 120) && l.age > 0.2) {
        l.x += ((h.x - l.x) / (d || 1)) * 340 * dt;
        l.y += ((h.y - l.y) / (d || 1)) * 340 * dt;
      }
      if (d < 28 && l.age > 0.15) {
        AUDIO.loot();
        if (l.kind === "silver") { h.silver += l.amount; spawnFloat(h.x, h.y - 46, l.name, "#ffd45e", 12); }
        else if (l.kind === "equip") { if (addEquip(l.item)) spawnFloat(h.x, h.y - 54, l.name, l.color, 12); }
        else { addConsumable(l.cid, 1); spawnFloat(h.x, h.y - 50, `+1 ${l.name}`, l.color, 12); }
        S.loots.splice(i, 1);
      } else if (l.age > 40) S.loots.splice(i, 1);
    }

    // Projectiles
    for (let i = S.projectiles.length - 1; i >= 0; i--) {
      const p = S.projectiles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      let hit = false;
      for (const e of S.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - p.x, (e.y - 20) - p.y) < p.r + 24) {
          dealAreaDamage(p.x, p.y + 15, p.r * 3 + 26, p.mult, p.color);
          hit = true; break;
        }
      }
      if (hit || p.life <= 0) S.projectiles.splice(i, 1);
    }

    // Nearest Interactable (NPC or Chest)
    S.nearestInteract = null;
    let bestD = 72;
    for (const n of S.npcs) {
      const d = Math.hypot(n.x - h.x, n.y - h.y);
      if (d < bestD) { bestD = d; S.nearestInteract = { kind: "npc", ref: n, label: `[F] Nói chuyện với ${n.name}` }; }
    }
    for (const ch of S.world.chests) {
      if (ch.opened) continue;
      const d = Math.hypot(ch.x - h.x, ch.y - h.y);
      if (d < bestD) { bestD = d; S.nearestInteract = { kind: "chest", ref: ch, label: `[F] Mở Rương Kho Báu` }; }
    }

    // Decay VFX
    for (const arr of [S.slashes, S.rings, S.particles]) {
      for (let i = arr.length - 1; i >= 0; i--) {
        arr[i].life -= dt;
        if (arr[i].vx !== undefined) { arr[i].x += arr[i].vx * dt; arr[i].y += arr[i].vy * dt; }
        if (arr[i].life <= 0) arr.splice(i, 1);
      }
    }
    for (let i = S.floatTexts.length - 1; i >= 0; i--) {
      S.floatTexts[i].life -= dt; S.floatTexts[i].y -= 34 * dt;
      if (S.floatTexts[i].life <= 0) S.floatTexts.splice(i, 1);
    }

    // Smooth camera
    S.cam.x += (h.x - S.cam.x) * Math.min(1, dt * 8);
    S.cam.y += (h.y - S.cam.y) * Math.min(1, dt * 8);
    if (S.cam.shakeT > 0) S.cam.shakeT = Math.max(0, S.cam.shakeT - dt);
    if (S.toastTimer > 0) { S.toastTimer -= dt; if (S.toastTimer <= 0) $("toastBanner").classList.add("hidden"); }

    S.chatTimer -= dt;
    if (S.chatTimer <= 0) {
      S.chatTimer = 12 + Math.random() * 10;
      const who = ["Mạc Tuyết", "Thanh Phong", "Long Nữ", "Huyết Kiếm"][Math.floor(Math.random() * 4)];
      const msg = [
        "Ai đi săn Boss Hỏa Ngục Dung Nham cùng không?",
        "Mở Bản Đồ [M] bấm Cập Nhật Map Thế Giới là ra đại lục mới toanh luôn!",
        "Đánh rương báu ngoài rừng trúc rớt đầy đồ Hoàng Kim!",
        "Bấm Bang PK [G] khiêu chiến 1v3 kiếm Công Huân nhanh lắm!",
      ][Math.floor(Math.random() * 4)];
      addChat("Thế Giới", who, msg, "#57e0f5");
    }
  }

  function stepAutoBattle(dt) {
    const h = S.hero;
    if (h.hp < h.maxHp * 0.42) drinkHpPotion();
    // Auto open nearby chest
    for (const ch of S.world.chests) {
      if (!ch.opened && Math.hypot(ch.x - h.x, ch.y - h.y) < 160) {
        if (Math.hypot(ch.x - h.x, ch.y - h.y) < 42) { openChest(ch); return; }
        const d = Math.hypot(ch.x - h.x, ch.y - h.y);
        setHeroFacing((ch.x - h.x) / d, (ch.y - h.y) / d);
        tryMoveHero(((ch.x - h.x) / d) * h.spd * dt, ((ch.y - h.y) / d) * h.spd * dt);
        h.moving = true; return;
      }
    }
    let best = null, bestD = Infinity;
    for (const e of S.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - h.x, e.y - h.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (!best) return;
    const nx = (best.x - h.x) / (bestD || 1), ny = (best.y - h.y) / (bestD || 1);
    setHeroFacing(nx, ny);
    if (bestD > 64) {
      tryMoveHero(nx * h.spd * 1.08 * dt, ny * h.spd * 1.08 * dt);
      h.moving = true;
    } else {
      if (h.skillCds[2] <= 0 && h.mp >= 45 && (best.isBoss || best.isPkRival)) trySkill(2);
      else if (h.skillCds[0] <= 0 && h.mp >= 20) trySkill(0);
      else if (h.skillCds[1] <= 0 && h.mp >= 28) trySkill(1);
      else tryBasicAttack();
    }
  }

  function setHeroFacing(nx, ny) {
    const h = S.hero;
    h.fx = nx; h.fy = ny;
    if (Math.abs(nx) > Math.abs(ny)) h.dir = nx >= 0 ? "right" : "left";
    else h.dir = ny >= 0 ? "down" : "up";
  }

  function tryMoveHero(mx, my) {
    const h = S.hero;
    if (!S.world.isBlocked(h.x + mx, h.y)) h.x += mx;
    if (!S.world.isBlocked(h.x, h.y + my)) h.y += my;
  }

  function damageHero(raw) {
    const h = S.hero;
    if (h.hp <= 0 || h.dashTimer > 0) return;
    const dmg = Math.max(4, Math.round(raw - h.def * 0.35));
    h.hp = Math.max(0, h.hp - dmg);
    h.flashT = 0.14;
    S.cam.shakeT = 0.10; S.cam.shakeAmp = 4;
    spawnFloat(h.x, h.y - 54, `-${dmg}`, "#ff5560", 13);
    if (h.hp <= 0) { h.autoBattle = false; $("respawnModal").classList.remove("hidden"); }
  }

  // ==================== RENDER WORLD & MINI-MAP ====================
  function render() {
    ctx.imageSmoothingEnabled = false;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Always render the living pixel world in the background!
    const sx = S.cam.shakeT > 0 ? (Math.random() - 0.5) * S.cam.shakeAmp * 2 : 0;
    const sy = S.cam.shakeT > 0 ? (Math.random() - 0.5) * S.cam.shakeAmp * 2 : 0;
    const camX = Math.max(W * 0.5, Math.min(WORLD_GEN.WORLD_PX - W * 0.5, S.cam.x));
    const camY = Math.max(H * 0.5, Math.min(WORLD_GEN.WORLD_PX - H * 0.5, S.cam.y));

    ctx.save();
    ctx.translate(Math.round(W * 0.5 - camX + sx), Math.round(H * 0.5 - camY + sy));

    WORLD_GEN.renderTiles(ctx, S.world, camX, camY, W, H, S.elapsed);

    // Click / Auto-nav pixel target box
    const dst = S.hero.autoTarget || S.hero.clickDest;
    if (dst) {
      ctx.strokeStyle = "#57e0f5"; ctx.lineWidth = 2;
      const sz = 10 + Math.sin(S.elapsed * 8) * 3;
      ctx.strokeRect(dst.x - sz, dst.y - sz * 0.6, sz * 2, sz * 1.2);
    }

    // Treasure Chests
    for (const ch of S.world.chests) {
      if (ch.opened) continue;
      if (Math.abs(ch.x - camX) > W * 0.6 || Math.abs(ch.y - camY) > H * 0.6) continue;
      const bob = Math.sin(S.elapsed * 4 + ch.x) * 2;
      ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(ch.x - 12, ch.y - 2, 24, 6);
      ctx.fillStyle = ch.isEvent ? "#d93442" : "#9c5e24"; ctx.fillRect(ch.x - 11, ch.y - 16 + bob, 22, 14);
      ctx.fillStyle = "#ffd45e"; ctx.fillRect(ch.x - 12, ch.y - 17 + bob, 24, 4); ctx.fillRect(ch.x - 3, ch.y - 12 + bob, 6, 6);
      drawTag(ch.x, ch.y - 22 + bob, ch.isEvent ? "Rương Sự Kiện" : "Rương Báu", "#ffd45e");
    }

    // Ground Loots
    for (const l of S.loots) {
      const bob = Math.sin(S.elapsed * 6 + l.x) * 2.5;
      if (l.rarity >= 3) {
        ctx.fillStyle = l.color; ctx.globalAlpha = 0.28;
        ctx.fillRect(l.x - 5, l.y - 54, 10, 54); ctx.globalAlpha = 1;
      }
      ctx.fillStyle = l.color; ctx.fillRect(l.x - 5, l.y - 10 + bob, 10, 10);
      ctx.strokeStyle = "#fff"; ctx.strokeRect(l.x - 5, l.y - 10 + bob, 10, 10);
      drawTag(l.x, l.y - 15 + bob, l.name, l.color);
    }

    // Y-Sorted Actors (Hero, NPCs, Enemies)
    const actors = [{ kind: "hero", y: S.hero.y }];
    for (const n of S.npcs) actors.push({ kind: "npc", y: n.y, ref: n });
    for (const e of S.enemies) {
      if (!e.alive || Math.abs(e.x - camX) > W * 0.65 || Math.abs(e.y - camY) > H * 0.65) continue;
      actors.push({ kind: "enemy", y: e.y, ref: e });
    }
    actors.sort((a, b) => a.y - b.y);

    const g = getGuild();
    for (const a of actors) {
      if (a.kind === "npc") {
        const n = a.ref;
        ART.drawNpcPixel(ctx, n.x, n.y, 2.3, n, S.elapsed);
        drawTag(n.x, n.y - 58, `<${n.role}>`, "#57e0f5", n.name, "#fff5cc");
      } else if (a.kind === "enemy") {
        const e = a.ref;
        ART.drawMonsterPixel(ctx, e.x, e.y, 2.3, e, S.elapsed);
        const topY = e.y - (e.isBoss ? 76 : 48);
        drawHpBar(e.x, topY, e.isBoss ? 78 : 44, e.hp / e.maxHp, e.isBoss ? "#ff3b48" : "#f58a2c");
        drawTag(e.x, topY - 8, e.isBoss ? `[BOSS ${e.lvTag}]` : "", "#ffd45e", e.name, e.isBoss ? "#ff7078" : "#ffe9b8");
      } else {
        const h = S.hero;
        const atkP = h.atkTimer > 0 ? 1 - h.atkTimer / h.atkDur : 0;
        ART.drawHeroPixel(ctx, h.x, h.y, 2.4, {
          roleId: h.roleId, isFemale: h.isFemale, skinIdx: h.skinIdx,
          guildColor: g ? g.color : null, dir: h.dir, moving: h.moving, animT: h.animT,
          atkProg: atkP, flash: h.flashT > 0,
        });
        drawTag(h.x, h.y - 62, g ? `<${g.name}>` : `<${getOrigin().name}>`, g ? g.color : "#ffd45e", `${h.name} [${DATA.formatLevel(h.level)}]`, "#ffffff");
      }
    }

    // Combat VFX
    for (const r of S.rings) {
      const p = 1 - r.life / r.max;
      ctx.save(); ctx.globalAlpha = 1 - p; ctx.strokeStyle = r.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.maxR * p, r.maxR * p * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (const s of S.slashes) {
      const p = 1 - s.life / s.max;
      ctx.save(); ctx.globalAlpha = 1 - p; ctx.strokeStyle = s.color; ctx.lineWidth = 8 * (1 - p) + 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, s.ang - s.span * 0.5, s.ang + s.span * 0.5); ctx.stroke();
      ctx.restore();
    }
    for (const p of S.projectiles) {
      ctx.fillStyle = p.color; ctx.fillRect(p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r);
      ctx.fillStyle = "#fff"; ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    for (const pt of S.particles) {
      ctx.fillStyle = pt.color; ctx.fillRect(pt.x, pt.y, pt.r, pt.r);
    }
    for (const ft of S.floatTexts) {
      ctx.font = `900 ${ft.size}px "Segoe UI", sans-serif`; ctx.textAlign = "center";
      ctx.fillStyle = "#000"; ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();

    // Render Character Creation Live Pixel Preview if open
    if (S.mode === "creation") renderCreationPreview();
    else {
      renderMiniMap(miniCanvas, 144);
      if (!$("worldMapModal").classList.contains("hidden")) renderMiniMap(bigMapCanvas, 320);
    }
  }

  function drawTag(x, y, sub, subCol, main, mainCol) {
    ctx.textAlign = "center";
    if (main) {
      ctx.font = "800 11px 'Segoe UI', sans-serif";
      ctx.fillStyle = "#000"; ctx.fillText(main, x + 1, y + 1);
      ctx.fillStyle = mainCol; ctx.fillText(main, x, y);
      if (sub) {
        ctx.font = "700 9.5px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#000"; ctx.fillText(sub, x + 1, y - 12);
        ctx.fillStyle = subCol; ctx.fillText(sub, x, y - 13);
      }
    } else {
      ctx.font = "800 10px 'Segoe UI', sans-serif";
      ctx.fillStyle = "#000"; ctx.fillText(sub, x + 1, y + 1);
      ctx.fillStyle = subCol; ctx.fillText(sub, x, y);
    }
  }

  function drawHpBar(x, y, w, ratio, col) {
    ctx.fillStyle = "#0b0814"; ctx.fillRect(x - w * 0.5 - 1, y - 1, w + 2, 7);
    ctx.fillStyle = col; ctx.fillRect(x - w * 0.5, y, Math.max(0, Math.min(1, ratio)) * w, 5);
  }

  function renderMiniMap(targetCanvas, size) {
    if (!targetCanvas || !S.world) return;
    const mctx = targetCanvas.getContext("2d");
    mctx.imageSmoothingEnabled = false;
    mctx.drawImage(S.world.mapBuf, 0, 0, size, size);
    const k = size / WORLD_GEN.WORLD_PX;

    // Golden Chests
    mctx.fillStyle = "#ffd45e";
    for (const ch of S.world.chests) if (!ch.opened) mctx.fillRect(ch.x * k - 1.5, ch.y * k - 1.5, 3, 3);
    // Red Bosses
    for (const e of S.enemies) {
      if (!e.alive || !e.isBoss) continue;
      mctx.fillStyle = "#ff2e40";
      mctx.fillRect(e.x * k - 3, e.y * k - 3, 6, 6);
      mctx.strokeStyle = "#fff"; mctx.strokeRect(e.x * k - 3, e.y * k - 3, 6, 6);
    }
    // Player pulsing bright green dot
    mctx.fillStyle = "#52ff9e";
    mctx.fillRect(S.hero.x * k - 3, S.hero.y * k - 3, 6, 6);
    mctx.strokeStyle = "#000"; mctx.strokeRect(S.hero.x * k - 3, S.hero.y * k - 3, 6, 6);
  }

  function renderCreationPreview() {
    const pctx = previewCanvas.getContext("2d");
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, 220, 220);
    // Pixel pedestal
    pctx.fillStyle = "rgba(87, 224, 245, 0.18)";
    pctx.fillRect(46, 166, 128, 22);
    pctx.strokeStyle = "#ffd45e"; pctx.lineWidth = 2;
    pctx.strokeRect(46, 166, 128, 22);
    const atkP = S.previewAtkT > 0 ? 1 - S.previewAtkT / 0.35 : 0;
    ART.drawHeroPixel(pctx, 110, 174, 5.2, {
      roleId: S.hero.roleId, isFemale: S.hero.isFemale, skinIdx: S.hero.skinIdx,
      dir: "down", moving: true, animT: S.elapsed, atkProg: atkP,
    });
  }

  // ==================== UI & MODALS ====================
  function drawStaticSkillIcons() {
    document.querySelectorAll("[data-icon]").forEach((c) => {
      ART.drawIcon(c, c.dataset.icon, getRole().color);
    });
  }

  function refreshHudAvatar() {
    const actx = hudAvatarCanvas.getContext("2d");
    actx.imageSmoothingEnabled = false;
    actx.clearRect(0, 0, 48, 48);
    ART.drawHeroPixel(actx, 24, 46, 1.9, {
      roleId: S.hero.roleId, isFemale: S.hero.isFemale, skinIdx: S.hero.skinIdx,
      guildColor: getGuild()?.color, dir: "down", moving: false, animT: 0,
    });
  }

  function buildCreationUI() {
    const rl = $("roleList");
    rl.innerHTML = DATA.ROLES.map((r) => `<button class="role-card-btn" data-r="${r.id}" type="button"><span>${r.name}</span><span style="color:${r.color};font-size:10px">${r.short}</span></button>`).join("");
    rl.querySelectorAll("button").forEach((b) => {
      b.onclick = () => { AUDIO.click(); S.hero.roleId = b.dataset.r; recalcStats(true); refreshCreationUI(); };
    });

    const ol = $("originList");
    ol.innerHTML = DATA.ORIGINS.map((o) => `<button class="px-btn" data-o="${o.id}" type="button">${o.name}</button>`).join("");
    ol.querySelectorAll("button").forEach((b) => {
      b.onclick = () => { AUDIO.click(); S.hero.originId = b.dataset.o; recalcStats(true); refreshCreationUI(); };
    });

    $("btnMale").onclick = () => { AUDIO.click(); S.hero.isFemale = false; refreshCreationUI(); };
    $("btnFemale").onclick = () => { AUDIO.click(); S.hero.isFemale = true; refreshCreationUI(); };
    $("btnSkinPrev").onclick = () => { AUDIO.click(); S.hero.skinIdx = (S.hero.skinIdx + 1) % DATA.SKIN_TINTS.length; refreshCreationUI(); };
    $("btnTestSwing").onclick = () => { AUDIO.slash(2); S.previewAtkT = 0.35; };

    $("btnEnterWorld").onclick = () => {
      AUDIO.levelUp();
      S.hero.name = ($("heroNameInput").value || "").trim() || "Lâm Thanh Phong";
      S.hero.silver += getOrigin().gold || 0;
      initStarterItems();
      recalcStats(true);
      startPlayMode();
      saveGame();
    };
    refreshCreationUI();
  }

  function refreshCreationUI() {
    const r = getRole(), o = getOrigin();
    document.querySelectorAll("[data-r]").forEach((b) => b.classList.toggle("active", b.dataset.r === S.hero.roleId));
    document.querySelectorAll("[data-o]").forEach((b) => b.classList.toggle("active", b.dataset.o === S.hero.originId));
    $("btnMale").classList.toggle("active", !S.hero.isFemale);
    $("btnFemale").classList.toggle("active", S.hero.isFemale);
    $("btnSkinPrev").textContent = `Áo: ${DATA.SKIN_TINTS[S.hero.skinIdx].name}`;
    $("previewClassTitle").textContent = `${r.name.toUpperCase()} (${S.hero.isFemale ? "NỮ" : "NAM"})`;
    $("previewRoleDesc").textContent = r.desc;
    $("previewStats").innerHTML = `<div>Huyết Khí: <b style="color:#52e89d">${S.hero.maxHp}</b></div><div>Công Kích: <b style="color:#ff8585">${S.hero.atk}</b></div><div>Phòng Thủ: <b style="color:#57e0f5">${S.hero.def}</b></div><div>Bạo Kích: <b style="color:#ffd45e">${Math.round(S.hero.crit * 100)}%</b></div>`;
    $("originInfo").innerHTML = `<b style="color:#ffd45e">${o.name}:</b> ${o.bonus}`;
  }

  function startPlayMode() {
    S.mode = "play";
    $("creationOverlay").classList.add("hidden");
    $("hudRoot").classList.remove("hidden");
    drawStaticSkillIcons();
    refreshHudAvatar();
    refreshQuestBox();
    refreshHud();
    showToast("Chào mừng tới Thế Giới Mở Pixel Cửu Giới Ký! Dùng WASD hoặc Click đất để đi, bấm [M] xem Bản Đồ & Cập Nhật Map Mới!", "#57e0f5");
  }

  const MODALS = ["bagModal", "worldMapModal", "guildModal", "shopModal", "powerModal", "welfareModal", "dialogueModal"];
  function isAnyModalOpen() { return MODALS.some((id) => !$(id).classList.contains("hidden")) || !$("respawnModal").classList.contains("hidden"); }
  function closeAllModals() { MODALS.forEach((id) => $(id).classList.add("hidden")); }
  function openModal(id, fn) {
    AUDIO.click();
    const was = !$(id).classList.contains("hidden");
    closeAllModals();
    if (!was) { $(id).classList.remove("hidden"); if (fn) fn(); }
  }
  document.querySelectorAll("[data-close]").forEach((b) => { b.onclick = () => { AUDIO.click(); $(b.dataset.close).classList.add("hidden"); }; });

  // 1. Pixel Dual-Panel Bag [I]
  function renderBagModal() {
    const h = S.hero, g = getGuild();
    $("bagGuildPill").textContent = g ? g.name : "Tán Tu";
    $("bagHeroName").textContent = h.name;
    $("bagHeroSub").textContent = `${DATA.formatLevel(h.level)} • ${getRole().name} (${h.isFemale ? "Nữ" : "Nam"})`;

    const bctx = bagHeroCanvas.getContext("2d");
    bctx.imageSmoothingEnabled = false;
    bctx.clearRect(0, 0, 110, 120);
    ART.drawHeroPixel(bctx, 55, 108, 4.1, { roleId: h.roleId, isFemale: h.isFemale, skinIdx: h.skinIdx, guildColor: g?.color, dir: "down", moving: false, animT: 0 });

    const renderEqCol = (el, slots) => {
      el.innerHTML = "";
      for (const sm of slots) {
        const eq = S.equipment[sm.key];
        const cell = document.createElement("div");
        cell.className = `slot-cell eq rar-${eq ? eq.rarity : 0}${S.selectedBagUid === "EQ_" + sm.key ? " selected" : ""}`;
        cell.innerHTML = `${eq && eq.plus > 0 ? `<span class="s-plus">+${eq.plus}</span>` : ""}<canvas width="34" height="34"></canvas><span class="s-lbl">${eq ? eq.name.split(" ").slice(-2).join(" ") : sm.label}</span>`;
        ART.drawIcon(cell.querySelector("canvas"), sm.icon, eq ? DATA.RARITIES[eq.rarity].color : "#70668a");
        if (eq) cell.onclick = () => { AUDIO.click(); S.selectedBagUid = "EQ_" + sm.key; renderBagModal(); };
        el.appendChild(cell);
      }
    };
    renderEqCol($("bagEquipLeft"), DATA.EQUIP_SLOTS.slice(0, 3));
    renderEqCol($("bagEquipRight"), DATA.EQUIP_SLOTS.slice(3, 6));

    $("bagStatsBox").innerHTML = `
      <div>Lực Chiến: <b style="color:#ffd45e">${getPower().toLocaleString()}</b></div>
      <div>Công Kích: <b style="color:#ff8585">${h.atk}</b></div>
      <div>Huyết Khí: <b style="color:#52e89d">${Math.round(h.hp)}/${h.maxHp}</b></div>
      <div>Phòng Thủ: <b style="color:#57e0f5">${h.def}</b></div>
      <div>Bạo Kích: <b>${Math.round(h.crit * 100)}%</b></div>
      <div>Kinh Mạch: <b style="color:#ffd45e">Tầng ${h.meridianLv}</b></div>
    `;

    const grid = $("bagGrid");
    grid.innerHTML = "";
    for (const it of S.inventory) {
      const cell = document.createElement("div");
      cell.className = `slot-cell rar-${it.rarity || 0}${S.selectedBagUid === it.uid ? " selected" : ""}`;
      const col = DATA.RARITIES[it.rarity || 0].color;
      cell.innerHTML = `${it.plus > 0 ? `<span class="s-plus">+${it.plus}</span>` : ""}<canvas width="34" height="34"></canvas><span class="s-lbl" style="color:${col}">${it.name}</span>${it.qty > 1 ? `<span class="s-qty">x${it.qty}</span>` : ""}`;
      ART.drawIcon(cell.querySelector("canvas"), it.icon, col);
      cell.onclick = () => { AUDIO.click(); S.selectedBagUid = it.uid; renderBagModal(); };
      grid.appendChild(cell);
    }
    for (let i = S.inventory.length; i < 20; i++) {
      const em = document.createElement("div"); em.className = "slot-cell empty"; grid.appendChild(em);
    }

    // Inspector
    const ins = $("bagInspector");
    if (!S.selectedBagUid) {
      ins.innerHTML = `<span class="muted-xs">Bấm vào trang bị hoặc đan dược để Mặc / Dùng / Cường Hóa (+1..+15) / Bán.</span>`;
    } else if (S.selectedBagUid.startsWith("EQ_")) {
      const eq = S.equipment[S.selectedBagUid.slice(3)];
      if (eq) {
        const cost = 80 + eq.plus * 60;
        ins.innerHTML = `<div><b style="color:${DATA.RARITIES[eq.rarity].color}">[${DATA.RARITIES[eq.rarity].name}] ${eq.name} ${eq.plus ? "+" + eq.plus : ""}</b><div class="muted-xs">Công +${Math.round(eq.atk * (1 + eq.plus * 0.14))} • HP +${Math.round(eq.hp * (1 + eq.plus * 0.14))} • Thủ +${Math.round(eq.def * (1 + eq.plus * 0.14))}</div></div><button id="btnEnhNow" class="px-btn gold sm" type="button">Cường Hóa +${eq.plus + 1} (${cost} Bạc)</button>`;
        $("btnEnhNow").onclick = () => enhanceEq(eq);
      }
    } else {
      const it = S.inventory.find((x) => x.uid === S.selectedBagUid);
      if (it && it.kind === "consumable") {
        ins.innerHTML = `<div><b style="color:${DATA.RARITIES[it.rarity].color}">${it.name} (x${it.qty})</b><div class="muted-xs">${it.desc}</div></div><button id="btnUseNow" class="px-btn gold sm" type="button">Sử Dụng</button>`;
        $("btnUseNow").onclick = () => {
          it.qty--; if (it.qty <= 0) { S.inventory = S.inventory.filter((x) => x !== it); S.selectedBagUid = null; }
          if (it.id === "hoihuyet") S.hero.hp = Math.min(S.hero.maxHp, S.hero.hp + Math.round(S.hero.maxHp * 0.6));
          else if (it.id === "hoilinh") S.hero.mp = S.hero.maxMp;
          else if (it.id === "tukhi") gainRewards(130, 130, 0);
          else if (it.id === "kiemy") { S.hero.bonusAtk += 15; recalcStats(false); }
          else if (it.id === "hothe") { S.hero.bonusHp += 110; recalcStats(false); }
          AUDIO.loot(); renderBagModal();
        };
      } else if (it) {
        const sell = Math.round(35 * (it.rarity + 1));
        ins.innerHTML = `<div><b style="color:${DATA.RARITIES[it.rarity].color}">[${DATA.RARITIES[it.rarity].name}] ${it.name}</b><div class="muted-xs">Công +${it.atk} • HP +${it.hp} • Thủ +${it.def} • ${it.genderTag} ${it.guildTag}</div></div><div style="display:flex;gap:5px"><button id="btnEqNow" class="px-btn gold sm" type="button">Mặc</button><button id="btnSellNow" class="px-btn sm" type="button">Bán +${sell}</button></div>`;
        $("btnEqNow").onclick = () => {
          const old = S.equipment[it.slot]; S.equipment[it.slot] = it;
          S.inventory = S.inventory.filter((x) => x !== it);
          if (old) S.inventory.push(old);
          S.selectedBagUid = "EQ_" + it.slot; recalcStats(false); AUDIO.loot(); renderBagModal(); saveGame();
        };
        $("btnSellNow").onclick = () => {
          S.inventory = S.inventory.filter((x) => x !== it); S.hero.silver += sell; S.selectedBagUid = null; AUDIO.loot(); renderBagModal();
        };
      }
    }
    $("bagCap").textContent = `Ô túi: ${S.inventory.length} / 35`;
    $("bagGold").textContent = `Bạc: ${S.hero.silver.toLocaleString()}`;
  }

  function enhanceEq(eq) {
    if (eq.plus >= 15) return;
    const cost = 80 + eq.plus * 60;
    if (S.hero.silver < cost) { showToast(`Cần ${cost} Bạc để cường hóa!`, "#ff6670"); return; }
    S.hero.silver -= cost; eq.plus++; recalcStats(false); AUDIO.levelUp();
    showToast(`Cường hóa thành công ${eq.name} +${eq.plus}!`, "#ffd45e");
    renderBagModal(); saveGame();
  }

  $("btnSortBag").onclick = () => { S.inventory.sort((a, b) => (b.rarity || 0) - (a.rarity || 0)); renderBagModal(); };
  $("btnSellTrash").onclick = () => {
    let g = 0, c = 0;
    S.inventory = S.inventory.filter((x) => { if (x.kind === "equip" && x.rarity <= 1) { g += 40 * (x.rarity + 1); c++; return false; } return true; });
    if (c) { S.hero.silver += g; AUDIO.loot(); showToast(`Đã bán ${c} đồ Trắng/Lục: +${g} Bạc!`, "#ffd45e"); renderBagModal(); }
  };
  $("btnBagShop").onclick = () => openModal("shopModal", renderShopModal);

  // 2. World Map & Dynamic World Regenerator [M]
  function renderWorldMapModal() {
    renderMiniMap(bigMapCanvas, 320);
    const list = $("biomeFastTravelList");
    list.innerHTML = DATA.BIOMES.map((b) => `
      <div class="list-row">
        <div>
          <div style="font-weight:800;font-size:11.5px;color:${b.mapCol}">${b.name} <span style="color:#fff">[${b.lvTag}]</span></div>
          <div class="muted-xs">Boss: ${b.bossName} • Đồ tới ${DATA.RARITIES[b.maxR].name}</div>
        </div>
        <button class="px-btn sm gold" data-tp="${b.id}" type="button">Dịch Chuyển</button>
      </div>`).join("");
    list.querySelectorAll("[data-tp]").forEach((btn) => {
      btn.onclick = () => {
        const pt = S.world.biomeCenters[Number(btn.dataset.tp)];
        if (pt) {
          S.hero.x = pt.x; S.hero.y = pt.y + 36; S.cam.x = S.hero.x; S.cam.y = S.hero.y;
          S.hero.autoTarget = null; S.hero.clickDest = null;
          AUDIO.levelUp(); closeAllModals();
          showToast(`Dịch chuyển tức thì tới ${DATA.BIOMES[Number(btn.dataset.tp)].name}!`, "#57e0f5");
        }
      };
    });
  }

  bigMapCanvas.onclick = (e) => {
    const r = bigMapCanvas.getBoundingClientRect();
    const wx = ((e.clientX - r.left) / r.width) * WORLD_GEN.WORLD_PX;
    const wy = ((e.clientY - r.top) / r.height) * WORLD_GEN.WORLD_PX;
    if (!S.world.isBlocked(wx, wy)) {
      S.hero.x = wx; S.hero.y = wy; S.cam.x = wx; S.cam.y = wy;
      AUDIO.levelUp(); closeAllModals();
      showToast(`Dịch chuyển tới ${S.world.getBiomeAt(wx, wy).name}!`, "#57e0f5");
    } else {
      showToast("Vị trí đó là sông/dung nham — bấm vùng đất liền nhé!", "#ff6670");
    }
  };
  $("btnTriggerEvent").onclick = () => { triggerDynamicWorldEvent(); renderWorldMapModal(); };
  $("btnRegenWorld").onclick = () => { buildOpenWorld(S.worldSeed + 1, true); renderWorldMapModal(); saveGame(); };

  // 3. Guilds & PK [G]
  function renderGuildModal() {
    const g = getGuild();
    $("guildInfoBar").innerHTML = g
      ? `Bang hiện tại: <b style="color:${g.color}">${g.name}</b> • Công Huân PK: <b style="color:#ffd45e">${S.hero.pkMerit}</b> • Hạ đối địch: <b>${S.hero.pkKills}</b>`
      : "Bạn đang là <b>Tán Tu</b>. Chọn gia nhập 1 trong 4 Tông Môn để nhận Quang Hoàn Pixel, Buff & Trang bị Bang!";
    $("guildList").innerHTML = DATA.GUILDS.map((x) => `
      <div class="list-row ${S.hero.guildId === x.id ? "ready" : ""}">
        <div><div style="font-weight:900;color:${x.color}">${x.name}</div><div class="muted-xs">${x.desc}</div></div>
        <button class="px-btn sm ${S.hero.guildId === x.id ? "" : "gold"}" data-gid="${x.id}" type="button">${S.hero.guildId === x.id ? "Đã Vào" : "Gia Nhập"}</button>
      </div>`).join("");
    $("guildList").querySelectorAll("[data-gid]").forEach((b) => {
      b.onclick = () => {
        S.hero.guildId = b.dataset.gid; recalcStats(false); refreshHudAvatar(); AUDIO.levelUp();
        showToast(`Gia nhập ${getGuild().name} thành công!`, getGuild().color);
        renderGuildModal(); saveGame();
      };
    });
  }
  $("btnSpawnPkWave").onclick = () => { closeAllModals(); spawnPkWaveNearHero(); };

  // 4. Shop, PowerUp, Welfare & NPC Dialogue
  function renderShopModal() {
    $("shopSilverBar").textContent = `Bạc hiện có: ${S.hero.silver.toLocaleString()}`;
    const list = $("shopList");
    list.innerHTML = Object.values(DATA.CONSUMABLES).map((c) => `
      <div class="list-row">
        <div><div class="gold-sm">${c.name}</div><div class="muted-xs">${c.desc}</div></div>
        <button class="px-btn sm gold" data-buy="${c.id}" type="button">Mua • ${c.cost} Bạc</button>
      </div>`).join("") + `
      <div class="list-row ready">
        <div><div style="font-weight:900;color:#ffbe3b">Rương Thần Binh Hoàng Kim / Thần Thoại</div><div class="muted-xs">Mở ngay 1 trang bị cấp hiện tại theo Phái &amp; Bang Hội!</div></div>
        <button id="btnBuyChest" class="px-btn sm gold" type="button">Mở • 300 Bạc</button>
      </div>`;
    list.querySelectorAll("[data-buy]").forEach((b) => {
      b.onclick = () => {
        const c = DATA.CONSUMABLES[b.dataset.buy];
        if (S.hero.silver < c.cost) { showToast("Không đủ Bạc!", "#ff6670"); return; }
        S.hero.silver -= c.cost; addConsumable(c.id, 1); AUDIO.loot(); showToast(`Đã mua ${c.name}!`, "#ffd45e"); renderShopModal();
      };
    });
    $("btnBuyChest").onclick = () => {
      if (S.hero.silver < 300) { showToast("Cần 300 Bạc!", "#ff6670"); return; }
      S.hero.silver -= 300;
      const slot = DATA.EQUIP_SLOTS[Math.floor(Math.random() * DATA.EQUIP_SLOTS.length)].key;
      const rar = Math.random() < 0.35 ? 5 : 4;
      const eq = DATA.makeEquip(slot, rar, S.hero.level, S.hero.roleId, S.hero.isFemale, getGuild());
      if (addEquip(eq)) { AUDIO.levelUp(); showToast(`Mở rương nhận [${DATA.RARITIES[rar].name}] ${eq.name}!`, DATA.RARITIES[rar].color); }
      renderShopModal();
    };
  }

  function renderPowerModal() {
    const h = S.hero, mCost = 100 + h.meridianLv * 65;
    $("powerSummary").innerHTML = `Cảnh Giới: <b style="color:#ffd45e">${DATA.REALMS[h.realmIdx]}</b> • Lực Chiến: <b style="color:#57e0f5">${getPower().toLocaleString()}</b> • Bạc: <b style="color:#ffd45e">${h.silver.toLocaleString()}</b>`;
    $("powerList").innerHTML = `
      <div class="list-row ${h.silver >= mCost ? "ready" : ""}">
        <div><div class="gold-sm">Đả Thông Kinh Mạch (Tầng ${h.meridianLv} &rarr; ${h.meridianLv + 1})</div><div class="muted-xs">+55 Max HP, +9 Công, +4 Thủ vĩnh viễn</div></div>
        <button id="btnUpMeridian" class="px-btn sm gold" type="button">${mCost} Bạc</button>
      </div>
      <div class="list-row ${h.qi >= h.reqQi ? "ready" : ""}">
        <div><div class="cyan-sm">Độ Kiếp Đột Phá Cảnh Giới [B]</div><div class="muted-xs">Tu Vi: ${h.qi} / ${h.reqQi} (+170 HP, +24 Công)</div></div>
        <button id="btnUpBreak" class="px-btn sm gold" type="button">${h.qi >= h.reqQi ? "ĐỘ KIẾP NGAY" : "Chưa đủ Tu Vi"}</button>
      </div>`;
    $("btnUpMeridian").onclick = () => {
      if (h.silver < mCost) { showToast(`Cần ${mCost} Bạc!`, "#ff6670"); return; }
      h.silver -= mCost; h.meridianLv++; recalcStats(false); AUDIO.levelUp(); renderPowerModal(); saveGame();
    };
    $("btnUpBreak").onclick = () => { tryBreakthrough(); renderPowerModal(); };
  }

  function renderWelfareModal() {
    const onlineReady = S.elapsed >= S.welfare.nextOnlineAt;
    const rows = [
      { title: "Quà Tân Thủ Thế Giới Mở", desc: "+450 Bạc, +3 Tụ Khí Đan & Vũ Khí Hoàng Kim!", ready: !S.welfare.starter, btn: S.welfare.starter ? "Đã Nhận" : "Nhận Ngay", fn: () => { S.welfare.starter = true; S.hero.silver += 450; addConsumable("tukhi", 3); addEquip(DATA.makeEquip("weapon", 4, S.hero.level, S.hero.roleId, S.hero.isFemale, getGuild())); AUDIO.levelUp(); showToast("Nhận Quà Tân Thủ thành công! Mở Túi [I] mặc Vũ Khí Hoàng Kim!", "#ffd45e"); } },
      { title: "Quà Online Tu Luyện (Lặp 60s)", desc: "+180 Bạc & +80 Tu Vi", ready: onlineReady, btn: onlineReady ? "Nhận Ngay" : `Chờ ${Math.ceil(S.welfare.nextOnlineAt - S.elapsed)}s`, fn: () => { S.welfare.nextOnlineAt = S.elapsed + 60; gainRewards(80, 80, 180); AUDIO.loot(); showToast("Nhận Quà Online: +180 Bạc & +80 Tu Vi!", "#ffd45e"); } },
      { title: "Thành Tựu: Khám Phá Rương Báu", desc: "Mở ít nhất 1 Rương ngoài thế giới mở ➔ +350 Bạc", ready: S.story.chestsOpened >= 1 && !S.welfare.explore, btn: S.welfare.explore ? "Đã Nhận" : `(${S.story.chestsOpened}/1)`, fn: () => { S.welfare.explore = true; S.hero.silver += 350; AUDIO.loot(); showToast("Nhận thưởng Thám Hiểm +350 Bạc!", "#52e89d"); } },
      { title: "Thành Tựu: Thủ Thắng PK Bang Chiến", desc: "Hạ 1 Tu Sĩ đối địch ➔ +500 Bạc & Giáp Đỏ Thần Thoại!", ready: S.hero.pkKills >= 1 && !S.welfare.pkWin, btn: S.welfare.pkWin ? "Đã Nhận" : "Chưa PK", fn: () => { S.welfare.pkWin = true; S.hero.silver += 500; addEquip(DATA.makeEquip("armor", 5, S.hero.level, S.hero.roleId, S.hero.isFemale, getGuild())); AUDIO.levelUp(); showToast("Nhận Giáp Đỏ Thần Thoại trong Túi [I]!", "#ff4d5a"); } },
    ];
    $("welfareList").innerHTML = "";
    for (const r of rows) {
      const d = document.createElement("div"); d.className = `list-row${r.ready ? " ready" : ""}`;
      d.innerHTML = `<div><div class="gold-sm">${r.title}</div><div class="muted-xs">${r.desc}</div></div><button class="px-btn sm ${r.ready ? "gold" : ""}" ${r.ready ? "" : "disabled"} type="button">${r.btn}</button>`;
      if (r.ready) d.querySelector("button").onclick = () => { r.fn(); renderWelfareModal(); saveGame(); };
      $("welfareList").appendChild(d);
    }
  }

  function interactWith(inter) {
    if (!inter) return;
    if (inter.kind === "chest") { openChest(inter.ref); return; }
    const n = inter.ref;
    if (n.id === "merchant") { openModal("shopModal", renderShopModal); return; }
    if (n.id === "guildNpc") { openModal("guildModal", renderGuildModal); return; }

    // Story Elder Dialogue
    S.story.talkedElder = true;
    n.hasQuest = false;
    checkStoryAdvance();
    const dctx = $("dlgNpcCanvas").getContext("2d");
    dctx.imageSmoothingEnabled = false;
    dctx.clearRect(0, 0, 72, 72);
    ART.drawNpcPixel(dctx, 36, 66, 2.5, n, 0);
    $("dlgSpeaker").textContent = "Trưởng Lão Mặc Vân — Thanh Thảo Thôn";
    $("dlgBody").textContent =
      "\"Chào mừng người mang La Bàn Thiên Cơ! Vô Tận Linh Vực này không ngừng tự biến đổi — mỗi khi Thiên Cơ xoay chuyển, sông suối, rừng trúc, tuyết cốc, núi lửa và Rương Kho Báu lại sinh ra ở nơi mới.\n\nHãy đi về phía ngoài thôn hạ 5 quái và mở 1 Rương Báu, hoặc bấm Bản Đồ [M] để dịch chuyển tới bất kỳ quần xã nào và cập nhật thế giới mới bất cứ lúc nào!\"";
    $("dlgActions").innerHTML = `<button class="px-btn gold" type="button">Nhận Nhiệm Vụ &amp; Lên Đường</button>`;
    $("dlgActions").querySelector("button").onclick = () => { AUDIO.click(); $("dialogueModal").classList.add("hidden"); };
    $("dialogueModal").classList.remove("hidden");
  }

  function refreshQuestBox() {
    const ch = DATA.STORY_CHAPTERS[S.story.chapter] || DATA.STORY_CHAPTERS[5];
    $("questChapter").textContent = ch.title;
    let desc = ch.desc;
    if (ch.id === 1) desc = `Hạ 5 quái (${Math.min(5, S.story.kills)}/5) & mở 1 Rương Báu (${Math.min(1, S.story.chestsOpened)}/1).`;
    $("questDesc").textContent = desc;
  }

  function refreshHud() {
    const h = S.hero, r = getRole(), g = getGuild();
    $("hudName").textContent = h.name;
    $("hudLevel").textContent = DATA.formatLevel(h.level);
    $("hudRealm").textContent = DATA.REALMS[h.realmIdx];
    $("hudPower").textContent = `LC: ${getPower().toLocaleString()}`;
    $("hpFill").style.width = `${Math.max(0, (h.hp / h.maxHp) * 100)}%`;
    $("hpTxt").textContent = `HP ${Math.round(h.hp)} / ${h.maxHp}`;
    $("mpFill").style.width = `${Math.max(0, (h.mp / h.maxMp) * 100)}%`;
    $("mpTxt").textContent = `MP ${Math.round(h.mp)} / ${h.maxMp}`;
    $("expFill").style.width = `${Math.max(0, (h.exp / h.reqExp) * 100)}%`;
    $("expTxt").textContent = `EXP ${h.exp} / ${h.reqExp}`;
    $("hudSilver").textContent = `Bạc: ${h.silver.toLocaleString()}`;
    $("hudQi").textContent = `Tu Vi: ${h.qi}/${h.reqQi}`;
    $("hudGuildTag").textContent = g ? g.tag : "Tán Tu";
    $("bagBadge").textContent = String(S.inventory.length);
    $("sk1Name").textContent = r.skill1;

    const pot = S.inventory.find((x) => x.kind === "consumable" && x.id === "hoihuyet");
    $("potCnt").textContent = `Máu x${pot ? pot.qty : 0}`;

    const biome = S.world.getBiomeAt(h.x, h.y);
    $("biomeLabel").textContent = `${biome.name} (${biome.lvTag})`;
    $("coordLabel").textContent = `${Math.floor(h.x / 32)}, ${Math.floor(h.y / 32)}`;
    $("worldSeedLbl").textContent = `Thế giới #${S.worldSeed}`;
    const mm = Math.floor(S.worldEventTimer / 60), ss = Math.floor(S.worldEventTimer % 60);
    $("worldUpdateTimer").textContent = `Thiên Cơ: ${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;

    for (let i = 0; i < 3; i++) {
      const el = $(`cd${i + 1}`);
      if (h.skillCds[i] > 0.05) { el.classList.remove("hidden"); el.textContent = h.skillCds[i].toFixed(1); }
      else el.classList.add("hidden");
    }
    $("skBreak").classList.toggle("ready", h.qi >= h.reqQi);
    $("breakLbl").textContent = h.qi >= h.reqQi ? "ĐỘ KIẾP!" : "Độ Kiếp";
    $("skAuto").classList.toggle("on", h.autoBattle);
    $("autoLbl").textContent = h.autoBattle ? "ĐANG TREO" : "Treo";

    const hasW = !S.welfare.starter || S.elapsed >= S.welfare.nextOnlineAt || (S.story.chestsOpened >= 1 && !S.welfare.explore) || (S.hero.pkKills >= 1 && !S.welfare.pkWin);
    $("welfareDot").classList.toggle("hidden", !hasW);

    const ip = $("interactPrompt");
    if (S.nearestInteract && !isAnyModalOpen()) { ip.textContent = S.nearestInteract.label; ip.classList.remove("hidden"); }
    else ip.classList.add("hidden");
  }

  function showToast(msg, col = "#ffe46b") {
    const el = $("toastBanner");
    el.textContent = msg; el.style.color = col; el.classList.remove("hidden"); S.toastTimer = 4.2;
  }

  function addChat(ch, who, msg, color = "#57e0f5") {
    S.chat.push({ ch, who, msg, color });
    if (S.chat.length > 36) S.chat.shift();
    const el = $("chatLog");
    el.innerHTML = S.chat.map((c) => `<div><span style="color:${c.color};font-weight:800">[${c.ch}]</span> ${c.who ? `<b style="color:#ffd45e">${c.who}:</b> ` : ""}${c.msg}</div>`).join("");
    el.scrollTop = el.scrollHeight;
  }

  // ==================== EVENT BINDINGS ====================
  $("btnBag").onclick = () => openModal("bagModal", renderBagModal);
  $("btnShop").onclick = () => openModal("shopModal", renderShopModal);
  $("btnGuild").onclick = () => openModal("guildModal", renderGuildModal);
  $("btnPower").onclick = () => openModal("powerModal", renderPowerModal);
  $("btnWelfare").onclick = () => openModal("welfareModal", renderWelfareModal);
  $("btnOpenWorldMap").onclick = () => openModal("worldMapModal", renderWorldMapModal);
  miniCanvas.onclick = () => openModal("worldMapModal", renderWorldMapModal);
  $("btnMute").onclick = () => { const m = AUDIO.toggle(); $("btnMute").textContent = m ? "Âm: Tắt" : "Âm: Bật"; };

  $("btnQuestTrack").onclick = () => {
    AUDIO.click();
    const ch = DATA.STORY_CHAPTERS[S.story.chapter] || DATA.STORY_CHAPTERS[5];
    if (ch.target === "npc_elder") {
      const eld = S.npcs[0];
      S.hero.autoTarget = { x: eld.x, y: eld.y + 24, onArrive: () => interactWith({ kind: "npc", ref: eld }) };
    } else if (ch.target === "pk") {
      openModal("guildModal", renderGuildModal);
    } else {
      const bId = ch.target === "biome_1" ? 1 : ch.target === "boss_2" ? 2 : ch.target === "biome_3" ? 3 : 5;
      const pt = S.world.biomeCenters[bId];
      S.hero.autoTarget = { x: pt.x, y: pt.y, onArrive: () => { S.hero.autoBattle = true; showToast(`Đã tới ${DATA.BIOMES[bId].name} — Tự động chiến đấu!`, "#52e89d"); } };
    }
    showToast("Nhân vật đang tự động chạy tới mục tiêu nhiệm vụ...", "#57e0f5");
  };

  $("skAtk").onclick = tryBasicAttack;
  $("sk1").onclick = () => trySkill(0);
  $("sk2").onclick = () => trySkill(1);
  $("sk3").onclick = () => trySkill(2);
  $("skPot").onclick = drinkHpPotion;
  $("skBreak").onclick = tryBreakthrough;
  $("skAuto").onclick = () => { S.hero.autoBattle = !S.hero.autoBattle; S.hero.autoTarget = null; AUDIO.click(); showToast(S.hero.autoBattle ? "Bật Treo Máy: tự đánh quái, tự mở rương, tự nhặt đồ & tự uống máu!" : "Đã tắt Treo Máy.", "#52e89d"); };
  $("interactPrompt").onclick = () => interactWith(S.nearestInteract);
  $("btnRespawn").onclick = () => {
    $("respawnModal").classList.add("hidden");
    S.hero.hp = S.hero.maxHp; S.hero.mp = S.hero.maxMp;
    S.hero.x = WORLD_GEN.CENTER * WORLD_GEN.TILE + 16; S.hero.y = WORLD_GEN.CENTER * WORLD_GEN.TILE + 48;
  };

  $("chatForm").onsubmit = (e) => {
    e.preventDefault();
    const inp = $("chatInput"); const txt = inp.value.trim(); inp.value = ""; inp.blur();
    if (txt) addChat("Thế Giới", S.hero.name, txt, "#57e0f5");
  };

  // Click on Pixel World Canvas
  canvas.addEventListener("pointerdown", (e) => {
    if (S.mode !== "play" || isAnyModalOpen()) return;
    if (document.activeElement === $("chatInput")) $("chatInput").blur();
    const camX = Math.max(canvas.width * 0.5, Math.min(WORLD_GEN.WORLD_PX - canvas.width * 0.5, S.cam.x));
    const camY = Math.max(canvas.height * 0.5, Math.min(WORLD_GEN.WORLD_PX - canvas.height * 0.5, S.cam.y));
    const wx = camX - canvas.width * 0.5 + e.clientX;
    const wy = camY - canvas.height * 0.5 + e.clientY;

    for (const en of S.enemies) {
      if (en.alive && Math.hypot(en.x - wx, (en.y - 20) - wy) < 42) {
        const d = Math.hypot(en.x - S.hero.x, en.y - S.hero.y) || 1;
        setHeroFacing((en.x - S.hero.x) / d, (en.y - S.hero.y) / d);
        if (d < 85) tryBasicAttack();
        else S.hero.autoTarget = { x: en.x, y: en.y, onArrive: () => tryBasicAttack() };
        return;
      }
    }
    for (const n of S.npcs) {
      if (Math.hypot(n.x - wx, (n.y - 24) - wy) < 38) {
        S.hero.autoTarget = { x: n.x, y: n.y + 20, onArrive: () => interactWith({ kind: "npc", ref: n }) };
        return;
      }
    }
    for (const ch of S.world.chests) {
      if (!ch.opened && Math.hypot(ch.x - wx, ch.y - wy) < 32) {
        S.hero.autoTarget = { x: ch.x, y: ch.y, onArrive: () => openChest(ch) };
        return;
      }
    }
    S.hero.autoBattle = false; S.hero.autoTarget = null;
    S.hero.clickDest = { x: wx, y: wy };
  });

  window.addEventListener("keydown", (e) => {
    if (document.activeElement && document.activeElement.tagName === "INPUT") {
      if (e.key === "Escape") document.activeElement.blur();
      return;
    }
    S.keys[e.code] = true;
    if (S.mode !== "play") return;
    if (e.code === "Escape") { closeAllModals(); return; }
    if (e.code === "KeyI") { openModal("bagModal", renderBagModal); return; }
    if (e.code === "KeyM") { openModal("worldMapModal", renderWorldMapModal); return; }
    if (e.code === "KeyG") { openModal("guildModal", renderGuildModal); return; }
    if (e.code === "KeyT") { $("skAuto").click(); return; }
    if (isAnyModalOpen()) return;
    if (e.code === "KeyF" && S.nearestInteract) interactWith(S.nearestInteract);
    if (e.code === "KeyJ" || e.code === "Space") { e.preventDefault(); tryBasicAttack(); }
    if (e.code === "Digit1") trySkill(0);
    if (e.code === "Digit2") trySkill(1);
    if (e.code === "Digit3") trySkill(2);
    if (e.code === "KeyE") drinkHpPotion();
    if (e.code === "KeyB") tryBreakthrough();
  });
  window.addEventListener("keyup", (e) => { S.keys[e.code] = false; });

  function saveGame() {
    try { localStorage.setItem("cuu_gioi_pixel_v1", JSON.stringify({ seed: S.worldSeed, hero: S.hero, equipment: S.equipment, inventory: S.inventory, story: S.story, welfare: S.welfare })); } catch {}
  }

  // ==================== BOOT ====================
  initStarterItems();
  recalcStats(true);
  buildOpenWorld(1, false);
  buildCreationUI();
  addChat("Thiên Cơ", "", "Thế giới mở Vô Tận Linh Vực đã khai mở! Bấm [M] xem toàn bản đồ & Cập Nhật Map Mới!", "#ffd45e");

  const params = new URLSearchParams(window.location.search);
  if (params.get("autostart") === "1") {
    startPlayMode();
    if (params.get("modal") === "bag") openModal("bagModal", renderBagModal);
    if (params.get("modal") === "map") openModal("worldMapModal", renderWorldMapModal);
    if (params.get("modal") === "guild") openModal("guildModal", renderGuildModal);
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    if (S.mode === "play") refreshHud();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
