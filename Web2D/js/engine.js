// ============================================================================
// CỬU THIÊN NGHỊCH MỆNH 2D — 60FPS LIVING-PAINTING CANVAS ENGINE
// ============================================================================

window.CT_ENGINE = (() => {
  const DATA = window.CT_DATA;
  const AUDIO = window.CT_AUDIO;

  // World coordinate dimensions mapped 1:1 onto Map_ThanhVanTran_2D.jpg (aspect 9:16)
  const WORLD_W = 1600;
  const WORLD_H = 2844;
  const TOWN_SPAWN = { x: 800, y: 2375 };

  // Walkable regions mapped cleanly onto Thanh Vân Trấn painted courtyard, gate, bridge, bamboo forest & Boss altar
  const WALK_ZONES = [
    { x0: 360, y0: 1960, x1: 1240, y1: 2630 }, // Town Bagua Courtyard
    { x0: 640, y0: 1690, x1: 960,  y1: 2010 }, // Pagoda Gate Opening
    { x0: 590, y0: 1470, x1: 1010, y1: 1730 }, // South Cobblestone Path
    { x0: 695, y0: 1180, x1: 905,  y1: 1510 }, // Arched Stone Bridge over Spirit Stream
    { x0: 510, y0: 610,  x1: 1090, y1: 1210 }, // Misty Bamboo Forest Road
    { x0: 410, y0: 250,  x1: 1190, y1: 650  }, // Northern Linh Mạch Boss Altar
  ];

  // Lantern coordinates on painted map
  const LANTERNS = [
    { x: 355, y: 2370 }, { x: 1245, y: 2370 },
    { x: 425, y: 2170 }, { x: 1175, y: 2170 },
    { x: 440, y: 2030 }, { x: 1160, y: 2030 },
    { x: 745, y: 1520 }, { x: 1150, y: 1380 },
    { x: 480, y: 1180 }, { x: 800, y: 420 },
  ];

  const imgCache = new Map();
  function loadImg(url) {
    if (imgCache.has(url)) return imgCache.get(url);
    const img = new Image();
    img.src = url;
    imgCache.set(url, img);
    return img;
  }

  function clampWalkable(x, y) {
    let bestX = x, bestY = y, bestD2 = Infinity;
    for (const r of WALK_ZONES) {
      const cx = Math.max(r.x0, Math.min(r.x1, x));
      const cy = Math.max(r.y0, Math.min(r.y1, y));
      const dx = x - cx, dy = y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2; bestX = cx; bestY = cy;
        if (d2 <= 0.01) return { x: bestX, y: bestY };
      }
    }
    return { x: bestX, y: bestY };
  }

  function nextBridgeWaypoint(cx, cy, tx, ty) {
    // Crossing Spirit Stream bridge (y: 1180..1510, x=800)
    if (cy > 1490 && ty < 1200) {
      if (cy > 1990 && Math.abs(cx - 800) > 130) return { x: 800, y: 1970 };
      if (Math.abs(cx - 800) > 75 || cy > 1520) return { x: 800, y: 1485 };
      return { x: 800, y: 1185 };
    }
    if (cy < 1200 && ty > 1490) {
      if (Math.abs(cx - 800) > 75 || cy < 1170) return { x: 800, y: 1205 };
      return { x: 800, y: 1505 };
    }
    // Crossing Pagoda Gate (y ~ 1970, x=800)
    if (cy > 2000 && ty < 1740 && Math.abs(cx - 800) > 135) return { x: 800, y: 1960 };
    if (cy < 1740 && ty > 2000 && Math.abs(cx - 800) > 135) return { x: 800, y: 1960 };
    return { x: tx, y: ty };
  }

  // ==================== MASTER GAME STATE ====================
  const state = {
    mode: "creation", // "creation" | "profile" | "play"
    showcaseBack: false,
    showcaseRun: false,
    zoneId: 0,
    pkMode: false,
    pkKills: 0,
    pkMerit: 0,

    hero: {
      name: "Lâm Nghịch Thiên",
      roleId: "KiemTu",
      isFemale: false,
      originId: "TanTu",
      presetIdx: 0,
      guildId: null,
      level: 100, // 100..350 then 351..750 (Đỉnh 1..400)
      exp: 0,
      reqExp: 160,
      realmIdx: 0,
      qi: 0,
      reqQi: 100,
      meridianLv: 0,
      silver: 250,
      reputation: 0,
      hasSpiritSword: false,
      bonusAtk: 0,
      bonusHp: 0,

      x: TOWN_SPAWN.x,
      y: TOWN_SPAWN.y,
      vx: 0, vy: 0,
      facingX: 0, facingY: 1,
      flipX: false,
      gaitBlend: 0,
      phase: 0,
      prevSin: 0,
      hopTimer: 0,
      atkTimer: 0,
      atkDur: 0.24,
      atkStyle: 1,
      comboStep: 0,
      comboReset: 0,
      basicCd: 0,
      dashTimer: 0,
      dashCd: 0,
      dashDx: 0, dashDy: 1,
      flashTimer: 0,
      skillCds: [0, 0, 0],
      skillMaxCds: [3.0, 4.5, 8.0],

      hp: 460, maxHp: 460,
      mp: 160, maxMp: 160,
      atk: 54, def: 22, crit: 0.14, speed: 255,

      autoBattle: false,
      autoNav: null, // { x, y, label, interact }
      clickMove: null, // { x, y }
      targetEnemy: null,
    },

    equipment: {
      weapon: null, armor: null, helm: null, pendant: null, relic: null, ring: null,
    },
    inventory: [], // equipment items + stacked consumables

    quest: {
      step: 0, // 0=TalkVanNinh, 1=Clues, 2=Boss, 3=MoralChoice, 4=Done
      cluesFound: 0,
      bossDefeated: false,
      finalChoice: null,
      relation: {
        name: "Tô Vân Ninh",
        title: "Nữ Kiếm Tu Lạnh Lùng (Từng bị Thiên Đình xóa ký ức)",
        thienCam: 15, tinTuong: 10, kinhTrong: 15, oanHan: 0, nhanQua: 25,
        kyNiem: ["Gặp nhau giữa tro tàn Thanh Vân Trấn dưới ánh trăng lạnh."],
      },
    },

    welfare: {
      starter: false,
      clue: false,
      boss: false,
      pkFirst: false,
      nextOnlineAt: 10, // seconds elapsed
    },

    elapsed: 0,
    npcs: [],
    clues: [],
    enemies: [],
    loots: [],
    projectiles: [],
    slashes: [],
    rings: [],
    lightnings: [],
    afterimages: [],
    particles: [],
    floatTexts: [],
    ambientMotes: [],

    cam: { x: TOWN_SPAWN.x, y: TOWN_SPAWN.y, zoom: 1.0, shakeT: 0, shakeAmp: 0 },
    keys: {},
    nearestInteract: null,
    listeners: {},
  };

  function emit(ev, payload) {
    (state.listeners[ev] || []).forEach((fn) => fn(payload));
  }
  function on(ev, fn) {
    if (!state.listeners[ev]) state.listeners[ev] = [];
    state.listeners[ev].push(fn);
  }

  function getRole() { return DATA.ROLES.find((r) => r.id === state.hero.roleId) || DATA.ROLES[0]; }
  function getOrigin() { return DATA.ORIGINS.find((o) => o.id === state.hero.originId) || DATA.ORIGINS[0]; }
  function getGuild() { return DATA.GUILDS.find((g) => g.id === state.hero.guildId) || null; }
  function getZone() { return DATA.ZONES[state.zoneId] || DATA.ZONES[0]; }

  function recalcStats(fullHeal = false) {
    const h = state.hero;
    const role = getRole();
    const orig = getOrigin();
    const guild = getGuild();

    const lvBonus = Math.max(0, h.level - 100);
    let maxHp = role.hp + lvBonus * 26 + h.realmIdx * 170 + h.meridianLv * 55 + h.bonusHp;
    let atk = role.atk + Math.round(lvBonus * 3.8) + h.realmIdx * 24 + h.meridianLv * 9 + h.bonusAtk;
    let def = role.def + Math.round(lvBonus * 1.4) + h.realmIdx * 8 + h.meridianLv * 4;
    let maxMp = role.mp + h.realmIdx * 28;
    let crit = 0.10 + (orig.crit || 0);

    if (orig.id === "CoNhi") { maxHp += 120; def += 6; }
    if (orig.id === "DeTuTheGia") atk += 10;
    if (orig.id === "NguoiBiTruySat") atk += 14;
    if (orig.id === "HauDueCoToc") maxMp += 40;
    if (h.hasSpiritSword) atk = Math.round(atk * 1.2) + 18;

    for (const key of Object.keys(state.equipment)) {
      const eq = state.equipment[key];
      if (!eq) continue;
      const plusMult = 1 + (eq.plus || 0) * 0.14;
      atk += Math.round((eq.atk || 0) * plusMult);
      maxHp += Math.round((eq.hp || 0) * plusMult);
      def += Math.round((eq.def || 0) * plusMult);
    }

    if (guild) {
      atk = Math.round(atk * (1 + guild.atkPct));
      maxHp = Math.round(maxHp * (1 + guild.hpPct));
      if (guild.id === "HuyetSat") crit += 0.12;
    }

    h.maxHp = maxHp;
    h.maxMp = maxMp;
    h.atk = atk;
    h.def = def;
    h.crit = Math.min(0.85, crit);
    h.speed = role.spd + (orig.id === "TanTu" ? 16 : 0);
    if (fullHeal) { h.hp = h.maxHp; h.mp = h.maxMp; }
    else { h.hp = Math.min(h.maxHp, h.hp); h.mp = Math.min(h.maxMp, h.mp); }
    emit("stats");
  }

  function getCombatPower() {
    const h = state.hero;
    return Math.round(h.maxHp * 2.2 + h.atk * 28 + h.def * 18 + h.level * 55 + h.realmIdx * 650 + h.meridianLv * 240 + (h.hasSpiritSword ? 880 : 0));
  }

  function initStarterGearAndBag() {
    const h = state.hero;
    state.equipment.weapon = DATA.makeEquipment("weapon", 1, 100, h.roleId, h.isFemale, null);
    state.equipment.armor = DATA.makeEquipment("armor", 1, 100, h.roleId, h.isFemale, null);
    state.equipment.pendant = DATA.makeEquipment("pendant", 1, 100, h.roleId, h.isFemale, null);
    state.inventory = [];
    addConsumable("tukhi", 3);
    addConsumable("hoihuyet", 5);
    addConsumable("hoilinh", 3);
    addConsumable("cuonghoa", 4);
  }

  function addConsumable(id, qty = 1) {
    const meta = DATA.CONSUMABLES[id];
    if (!meta) return;
    const existing = state.inventory.find((it) => it.kind === "consumable" && it.id === id);
    if (existing) existing.qty += qty;
    else state.inventory.push({ uid: `c_${id}`, ...meta, qty });
    emit("bag");
  }

  function addEquipmentToBag(eq) {
    if (state.inventory.length >= 40) {
      emit("toast", { text: "Túi đồ đã đầy (40/40)! Hãy bán bớt đồ Trắng/Lục trong Túi [I].", color: "#ff7272" });
      return false;
    }
    state.inventory.push(eq);
    emit("bag");
    return true;
  }

  // ==================== WORLD & ZONE SPAWNING ====================
  function setupZone(zoneId, resetPos = true) {
    state.zoneId = zoneId;
    state.pkMode = false;
    const z = getZone();
    state.enemies = [];
    state.loots = [];
    state.projectiles = [];
    state.npcs = [];
    state.clues = [];
    state.hero.autoNav = null;
    state.hero.clickMove = null;
    state.hero.targetEnemy = null;

    if (resetPos) {
      state.hero.x = TOWN_SPAWN.x;
      state.hero.y = TOWN_SPAWN.y;
      state.cam.x = TOWN_SPAWN.x;
      state.cam.y = TOWN_SPAWN.y;
    }

    // Story NPCs & Huyết Ấn Clues in Zone 0 (Thanh Vân Trấn)
    if (z.storyZone) {
      state.npcs.push(
        { id: "vanNinh", name: "Tô Vân Ninh", title: "<Thanh Vân Kiếm Nữ>", x: 635, y: 2205, sprite: "/assets/sprites/NPC_ToVanNinh_front.png", portrait: "/assets/portraits/NPC_ToVanNinh.png", h: 158, color: "#5ef2b6", phase: 0 },
        { id: "lacVoTran", name: "Lạc Vô Trần", title: "<Cổ Đại Kiếm Tu>", x: 970, y: 2220, sprite: "/assets/sprites/NPC_LacVoTran_front.png", portrait: "/assets/portraits/NPC_LacVoTran.png", h: 168, color: "#ffd86b", phase: 2.1 }
      );

      const clueSpots = [
        { idx: 1, x: 455, y: 2245, text: "Huyết Ấn #1 — Khắc trên cột gỗ cháy sém: mang kiếm ý chuẩn mực của tu sĩ Chính Đạo, không phải Ma tộc!" },
        { idx: 2, x: 935, y: 1585, text: "Huyết Ấn #2 — Mảnh ngọc bài vỡ bên Cầu Suối Linh: dấu hiệu phong ấn dẫn thẳng tới Đàn Pháp phía Bắc." },
        { idx: 3, x: 625, y: 840,  text: "Huyết Ấn #3 — Bùa trận hút linh khí giấu trong rừng trúc: Tông môn Chính Đạo đã tàn sát trấn để đoạt linh mạch!" },
      ];
      for (const c of clueSpots) {
        if (state.quest.cluesFound < c.idx) state.clues.push({ ...c, used: false });
      }
    }

    // Spawn 6 Zone Monsters + 1 Zone Boss on the Northern Altar
    const spots = [
      { x: 675, y: 1730 }, { x: 935, y: 1680 },
      { x: 640, y: 1030 }, { x: 965, y: 950 },
      { x: 675, y: 730  }, { x: 935, y: 710 },
    ];
    spots.forEach((p, idx) => {
      const isBeast = idx % 2 === 1;
      state.enemies.push(makeEnemy(isBeast ? z.beastName : z.mobName, p.x, p.y, false, isBeast, z));
    });
    state.enemies.push(makeEnemy(z.bossName, 800, 415, true, false, z));

    initAmbientMotes(z.particleColor);
    emit("zone", z);
    emit("toast", { text: `Tiến vào ${z.name} (${z.levelTag})!`, color: "#4cd8f0" });
  }

  function startPkArena() {
    state.pkMode = true;
    state.enemies = [];
    state.loots = [];
    state.projectiles = [];
    state.npcs = [];
    state.clues = [];
    state.hero.x = 800;
    state.hero.y = 2400;
    state.hero.hp = state.hero.maxHp;
    state.hero.mp = state.hero.maxMp;
    state.hero.autoNav = null;
    state.hero.clickMove = null;
    state.cam.x = 800;
    state.cam.y = 2320;

    const myGuild = state.hero.guildId;
    const rivalGuilds = DATA.GUILDS.filter((g) => g.id !== myGuild);
    const rivalNames = ["Mạc Vô Tình", "Huyết Kiếm Lang", "Lãnh Nguyệt Cô", "Cửu U Tôn Giả", "Bạch Y Kiếm Khách"];
    const roleIds = ["KiemTu", "DaoTu", "PhapTu", "LinhTu", "TheTu"];
    const spawnPts = [{ x: 560, y: 2150 }, { x: 800, y: 2050 }, { x: 1040, y: 2150 }];

    spawnPts.forEach((pt, i) => {
      const rg = rivalGuilds[i % rivalGuilds.length];
      const rId = roleIds[(i + Math.floor(Math.random() * 4)) % roleIds.length];
      const female = i === 2;
      const spr = `/assets/sprites/Hero_${rId}_${female ? "Nu" : "Nam"}_front.png`;
      const scaleHp = Math.round(state.hero.maxHp * (0.95 + i * 0.18));
      const scaleAtk = Math.round(state.hero.atk * (0.55 + i * 0.08));
      state.enemies.push({
        id: `pk_${Date.now()}_${i}`,
        name: rivalNames[(i + state.pkKills) % rivalNames.length],
        title: `<${rg.tag}>`,
        guildColor: rg.color,
        isBoss: i === 1,
        isPkRival: true,
        roleId: rId,
        sprite: spr,
        x: pt.x, y: pt.y, homeX: pt.x, homeY: pt.y,
        h: female ? 156 : 166,
        hp: scaleHp, maxHp: scaleHp,
        atk: scaleAtk,
        exp: 160 + state.hero.level * 2,
        gold: 180 + state.hero.level * 2,
        alive: true, respawnT: 0, atkCd: 0.8 + i * 0.3, atkAnim: 0, flashT: 0,
        flipX: false, moveBlend: 0, phase: i * 1.4,
      });
    });

    initAmbientMotes("#ff6e6e");
    emit("pk", true);
    emit("toast", { text: "LÔI ĐÀI BANG CHIẾN KHAI MỞ! Đánh bại 3 Tu Sĩ bang đối địch nhận Công Huân & Trang Bị Bang!", color: "#ff6b6b" });
  }

  function leavePkArena() {
    if (!state.pkMode) return;
    setupZone(state.zoneId, true);
    emit("pk", false);
  }

  function makeEnemy(name, x, y, isBoss, isBeast, z) {
    const spr = isBoss
      ? "/assets/sprites/Boss_ThuLinhHuyenThien_front.png"
      : (isBeast ? "/assets/sprites/Mob_MaThuTrucLam_front.png" : "/assets/sprites/Mob_TuSiHuyetAn_front.png");
    return {
      id: `mob_${Math.random().toString(36).slice(2, 8)}`,
      name,
      title: isBoss ? `<BOSS ${z.levelTag}>` : `[${z.levelTag}]`,
      guildColor: isBoss ? "#ff5252" : "#ffd685",
      isBoss, isBeast, isPkRival: false,
      sprite: spr,
      x, y, homeX: x, homeY: y,
      h: isBoss ? 225 : (isBeast ? 118 : 158),
      hp: isBoss ? z.bossHp : z.mobHp,
      maxHp: isBoss ? z.bossHp : z.mobHp,
      atk: isBoss ? z.bossAtk : z.mobAtk,
      exp: isBoss ? z.exp * 4 : z.exp,
      gold: isBoss ? z.gold * 5 : z.gold,
      alive: true, respawnT: 0, atkCd: 0.6, atkAnim: 0, flashT: 0,
      flipX: false, moveBlend: 0, phase: Math.random() * 6,
    };
  }

  function initAmbientMotes(color) {
    state.ambientMotes = [];
    for (let i = 0; i < 42; i++) {
      state.ambientMotes.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        vx: (Math.random() - 0.5) * 22,
        vy: -12 - Math.random() * 24,
        r: 1.8 + Math.random() * 2.8,
        a: 0.25 + Math.random() * 0.55,
        color,
      });
    }
  }

  // ==================== COMBAT, SKILLS, LOOT & LEVELING ====================
  function gainRewards(expAmt, qiAmt, silverAmt) {
    const h = state.hero;
    const orig = getOrigin();
    const guild = getGuild();
    const expMult = orig.id === "PhamNhan" ? 1.2 : 1.0;
    const goldMult = guild && guild.id === "CuuU" ? 1.25 : 1.0;

    const addExp = Math.round(expAmt * expMult);
    const addQi = Math.round(qiAmt * expMult);
    const addGold = Math.round(silverAmt * goldMult);

    h.exp += addExp;
    h.qi += addQi;
    h.silver += addGold;

    while (h.exp >= h.reqExp && h.level < 750) {
      h.exp -= h.reqExp;
      h.level++;
      h.reqExp = Math.round(160 + (h.level - 100) * 34);
      recalcStats(true);
      AUDIO.levelUp();
      spawnRing(h.x, h.y, "#ffe066", 130, 0.45);
      spawnFloatText(h.x, h.y - 165, `THĂNG CẤP ${DATA.formatLevel(h.level)}!`, "#ffe46b", 19);
      emit("toast", { text: `Chúc mừng Đạo Hữu thăng lên ${DATA.formatLevel(h.level)}! Huyết Khí & Công Kích tăng mạnh!`, color: "#ffe46b" });
    }
    emit("stats");
  }

  function dropLootAt(x, y, enemy) {
    const z = getZone();
    const h = state.hero;
    // Always drop glowing Silver pouch
    state.loots.push({
      id: `l_${Date.now()}_${Math.random()}`,
      x: x + (Math.random() - 0.5) * 55,
      y: y + (Math.random() - 0.5) * 35,
      kind: "silver",
      amount: enemy.gold,
      name: `+${enemy.gold} Bạc`,
      color: "#ffd95e",
      rarity: 1,
      age: 0,
    });

    // High chance to drop Equipment (100% on Boss / PK Rival, 55% on normal mob)
    const dropChance = (enemy.isBoss || enemy.isPkRival) ? 1.0 : 0.55;
    if (Math.random() <= dropChance) {
      const slots = DATA.EQUIP_SLOTS.map((s) => s.key);
      const slot = slots[Math.floor(Math.random() * slots.length)];
      let rar = z.minRarity + Math.floor(Math.random() * (z.maxRarity - z.minRarity + 1));
      if (enemy.isBoss || enemy.isPkRival) rar = Math.min(5, Math.max(rar, z.maxRarity - 1) + (Math.random() < 0.45 ? 1 : 0));
      const eq = DATA.makeEquipment(slot, rar, Math.max(h.level, z.minLevel), h.roleId, h.isFemale, getGuild());
      const rarInfo = DATA.RARITIES[eq.rarity];
      state.loots.push({
        id: `l_${Date.now()}_${Math.random()}`,
        x: x + (Math.random() - 0.5) * 70,
        y: y + (Math.random() - 0.5) * 40,
        kind: "equip",
        item: eq,
        name: `[${rarInfo.name}] ${eq.name}`,
        color: rarInfo.color,
        rarity: eq.rarity,
        age: 0,
      });
    }

    // Occasional Enhancement Stone or Pill
    if (enemy.isBoss || Math.random() < 0.30) {
      const cId = enemy.isBoss ? "cuonghoa" : (Math.random() < 0.5 ? "hoihuyet" : "tukhi");
      const meta = DATA.CONSUMABLES[cId];
      state.loots.push({
        id: `l_${Date.now()}_${Math.random()}`,
        x: x + (Math.random() - 0.5) * 65,
        y: y + (Math.random() - 0.5) * 40,
        kind: "consumable",
        consumableId: cId,
        name: meta.name,
        color: DATA.RARITIES[meta.rarity].color,
        rarity: meta.rarity,
        age: 0,
      });
    }
  }

  function collectLoot(loot) {
    AUDIO.loot();
    if (loot.kind === "silver") {
      state.hero.silver += loot.amount;
      spawnFloatText(state.hero.x, state.hero.y - 120, loot.name, "#ffd95e", 13);
      emit("stats");
    } else if (loot.kind === "equip") {
      if (addEquipmentToBag(loot.item)) {
        spawnFloatText(state.hero.x, state.hero.y - 140, loot.name, loot.color, 13);
        if (loot.rarity >= 4) {
          emit("chat", { ch: "Thế Giới", who: "Hệ Thống", msg: `Đạo hữu ${state.hero.name} vừa nhặt được cực phẩm ${loot.name}!`, color: loot.color });
        }
      }
    } else if (loot.kind === "consumable") {
      addConsumable(loot.consumableId, 1);
      spawnFloatText(state.hero.x, state.hero.y - 130, `+1 ${loot.name}`, loot.color, 13);
    }
  }

  function dealAreaDamage(cx, cy, radius, mult, color) {
    const h = state.hero;
    let hits = 0;
    for (const e of state.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - cx, e.y - cy);
      if (d <= radius) {
        const isCrit = Math.random() < h.crit;
        const dmg = Math.max(12, Math.round(h.atk * mult * (0.92 + Math.random() * 0.16) * (isCrit ? 1.75 : 1)));
        e.hp = Math.max(0, e.hp - dmg);
        e.flashT = 0.16;
        hits++;
        emitSparks(e.x, e.y - e.h * 0.45, isCrit ? "#ffe066" : color, isCrit ? 14 : 8);
        spawnFloatText(e.x + (Math.random() - 0.5) * 26, e.y - e.h - 8, isCrit ? `BẠO -${dmg}!` : `-${dmg}`, isCrit ? "#ffe14d" : "#ffffff", isCrit ? 17 : 14);

        // Knockback on non-boss
        if (!e.isBoss && d > 1) {
          const nx = (e.x - h.x) / Math.max(1, Math.hypot(e.x - h.x, e.y - h.y));
          const ny = (e.y - h.y) / Math.max(1, Math.hypot(e.x - h.x, e.y - h.y));
          const clamped = clampWalkable(e.x + nx * 24, e.y + ny * 24);
          e.x = clamped.x; e.y = clamped.y;
        }

        if (e.hp <= 0) onEnemyDefeated(e);
      }
    }
    if (hits > 0) AUDIO.hit();
    return hits;
  }

  function onEnemyDefeated(e) {
    e.alive = false;
    e.respawnT = e.isBoss ? 20 : 10;
    spawnRing(e.x, e.y, "#ff4d5a", e.isBoss ? 170 : 95, 0.42);
    emitSparks(e.x, e.y - 50, "#ff784d", e.isBoss ? 34 : 18);

    gainRewards(e.exp, Math.round(e.exp * 0.75), 0);
    dropLootAt(e.x, e.y, e);

    if (e.isPkRival) {
      state.pkKills++;
      state.pkMerit += 120;
      spawnFloatText(state.hero.x, state.hero.y - 155, "+120 Công Huân Bang!", "#ff82b2", 15);
      emit("pkScore", state.pkKills);
      const aliveRivals = state.enemies.filter((x) => x.alive).length;
      if (aliveRivals === 0) {
        emit("toast", { text: "TOÀN THẮNG LÔI ĐÀI BANG CHIẾN! Nhận thưởng +400 Bạc & hồi sinh đợt đối thủ mạnh hơn sau 4 giây!", color: "#ffe066" });
        state.hero.silver += 400;
        setTimeout(() => { if (state.pkMode) startPkArena(); }, 4000);
      }
      return;
    }

    if (e.isBoss && state.zoneId === 0 && !state.quest.bossDefeated) {
      state.quest.bossDefeated = true;
      if (state.quest.step <= 2) state.quest.step = 3;
      state.quest.relation.kinhTrong += 15;
      state.quest.relation.kyNiem.push("Cùng phá hủy đàn pháp hút linh mạch tại Thanh Vân Trấn.");
      emit("quest");
      emit("toast", { text: "ĐÃ HẠ THỦ LĨNH HUYỀN THIÊN! Quay về gặp Tô Vân Ninh định đoạt chân tướng!", color: "#ff6b6b" });
    }
  }

  function tryBasicAttack() {
    const h = state.hero;
    if (h.hp <= 0 || h.basicCd > 0) return;
    h.basicCd = 0.28;
    h.comboStep = (h.comboStep % 3) + 1;
    h.comboReset = 1.0;
    h.atkStyle = h.comboStep;
    h.atkDur = h.comboStep === 3 ? 0.30 : 0.20;
    h.atkTimer = h.atkDur;

    // Slight snappy step forward
    const step = clampWalkable(h.x + h.facingX * (h.comboStep === 3 ? 28 : 14), h.y + h.facingY * (h.comboStep === 3 ? 28 : 14));
    h.x = step.x; h.y = step.y;

    const col = getRole().color;
    AUDIO.slash(h.comboStep);
    spawnSlash(h.x, h.y - 68, h.facingX, h.facingY, h.comboStep === 3 ? "#ffd95e" : col, h.comboStep === 3 ? 128 : 96, h.comboStep === 3 ? 2.5 : 1.35);
    if (h.comboStep === 3) {
      spawnRing(h.x, h.y, col, 145, 0.28);
      shakeCamera(0.14, 7);
    }

    const hitX = h.x + h.facingX * 78;
    const hitY = h.y + h.facingY * 78;
    dealAreaDamage(hitX, hitY, h.comboStep === 3 ? 155 : 122, h.comboStep === 3 ? 1.55 : 1.0, col);
  }

  function tryCastSkill(idx) {
    const h = state.hero;
    if (h.hp <= 0 || idx < 0 || idx > 2 || h.skillCds[idx] > 0) return;
    const costs = [20, 28, 45];
    if (h.mp < costs[idx]) {
      emit("toast", { text: "Chân Nguyên (MP) không đủ!", color: "#ff7272" });
      return;
    }
    h.mp -= costs[idx];
    h.skillCds[idx] = h.skillMaxCds[idx];
    h.atkStyle = idx === 2 ? 3 : 2;
    h.atkDur = 0.32;
    h.atkTimer = h.atkDur;
    AUDIO.skill(idx);

    const role = getRole();
    const col = role.color;

    if (idx === 0) {
      // Role Signature Skill [1]
      shakeCamera(0.16, 8);
      if (role.id === "KiemTu" || role.id === "DaoTu" || role.id === "PhapTu") {
        const count = role.id === "KiemTu" ? 5 : (role.id === "DaoTu" ? 3 : 1);
        const baseAng = Math.atan2(h.facingY, h.facingX);
        for (let i = 0; i < count; i++) {
          const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.22;
          const a = baseAng + spread;
          state.projectiles.push({
            x: h.x + Math.cos(a) * 32, y: h.y - 55 + Math.sin(a) * 24,
            vx: Math.cos(a) * 640, vy: Math.sin(a) * 640,
            color: col, r: role.id === "PhapTu" ? 26 : 15, life: 0.72,
            mult: role.id === "PhapTu" ? 2.4 : 1.45, fromHero: true,
          });
        }
      } else {
        // Thể Tu / Linh Tu shockwave burst
        const tx = h.x + h.facingX * 90, ty = h.y + h.facingY * 90;
        spawnRing(tx, ty, col, 210, 0.38);
        emitSparks(tx, ty - 20, col, 28);
        dealAreaDamage(tx, ty, 200, 2.25, col);
      }
    } else if (idx === 1) {
      // Dash + Afterimages + Crimson Slash [2]
      startDash(h.facingX, h.facingY, 0.22);
      shakeCamera(0.18, 9);
      spawnSlash(h.x, h.y - 68, h.facingX, h.facingY, "#ff5ca8", 145, 2.2);
      dealAreaDamage(h.x + h.facingX * 110, h.y + h.facingY * 110, 180, 2.45, "#ff5ca8");
    } else {
      // Grand 8-Sword Sky Formation Ultimate [3]
      const cx = h.x + h.facingX * 110;
      const cy = h.y + h.facingY * 110;
      shakeCamera(0.36, 14);
      spawnRing(cx, cy, "#ffd95e", 260, 0.55);
      spawnRing(cx, cy, col, 210, 0.45);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const sx = cx + Math.cos(a) * 145, sy = cy + Math.sin(a) * 95;
        state.lightnings.push({ x: sx, y: sy, color: i % 2 === 0 ? "#ffd95e" : col, life: 0.42, maxLife: 0.42 });
        emitSparks(sx, sy, col, 8);
      }
      dealAreaDamage(cx, cy, 240, 3.85, "#ffd95e");
    }
    emit("stats");
  }

  function tryBreakthrough() {
    const h = state.hero;
    if (h.qi < h.reqQi) {
      emit("toast", { text: `Cần đủ ${h.reqQi} Linh Khí để Độ Kiếp Đột Phá (hiện có ${h.qi}).`, color: "#f0be4d" });
      return false;
    }
    if (h.realmIdx >= DATA.REALMS.length - 1) {
      emit("toast", { text: "Bạn đã đạt cảnh giới tối thượng Chân Tiên • Cửu Thiên!", color: "#ffe066" });
      return false;
    }
    h.qi -= h.reqQi;
    h.realmIdx++;
    h.reqQi = Math.round(100 + h.realmIdx * 85);
    recalcStats(true);
    AUDIO.thunder();
    shakeCamera(0.55, 16);
    for (let i = -1; i <= 1; i++) {
      state.lightnings.push({ x: h.x + i * 52, y: h.y, color: "#ffe47a", life: 0.6, maxLife: 0.6 });
    }
    spawnRing(h.x, h.y, "#ffe47a", 240, 0.55);
    emitSparks(h.x, h.y - 60, "#ffe47a", 38);
    spawnFloatText(h.x, h.y - 180, `ĐỘT PHÁ ${DATA.REALMS[h.realmIdx].toUpperCase()}!`, "#ffe46b", 19);
    emit("toast", { text: `LÔI KIẾP THÀNH CÔNG! Đột phá ${DATA.REALMS[h.realmIdx]}!`, color: "#ffe46b" });
    emit("chat", { ch: "Thế Giới", who: "Thiên Đạo", msg: `${h.name} vượt Lôi Kiếp thành công, tấn thăng ${DATA.REALMS[h.realmIdx]}!`, color: "#ffe066" });
    return true;
  }

  function triggerShowcaseSkillPreview() {
    const h = state.hero;
    h.atkStyle = 2; h.atkDur = 0.32; h.atkTimer = 0.32;
    AUDIO.skill(0);
    const col = getRole().color;
    spawnSlash(0, -110, 1, 0, col, 145, 2.2, true);
    spawnRing(0, 0, col, 180, 0.42, true);
    emitSparks(0, -90, col, 24, true);
  }

  function startDash(dx, dy, dur) {
    const h = state.hero;
    const len = Math.hypot(dx, dy) || 1;
    h.dashDx = dx / len; h.dashDy = dy / len;
    h.dashTimer = dur;
    h.facingX = h.dashDx; h.facingY = h.dashDy;
    spawnRing(h.x, h.y, getRole().color, 95, 0.25);
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        state.afterimages.push({
          x: h.x, y: h.y, sprite: getHeroSpritePath(), flipX: h.flipX,
          h: h.isFemale ? 156 : 166, color: getRole().color, life: 0.28, maxLife: 0.28,
        });
      }, i * 55);
    }
  }

  function shakeCamera(dur, amp) {
    state.cam.shakeT = Math.max(state.cam.shakeT, dur);
    state.cam.shakeAmp = Math.max(state.cam.shakeAmp, amp);
  }

  function spawnSlash(x, y, dx, dy, color, r, span, isShowcase = false) {
    state.slashes.push({ x, y, ang: Math.atan2(dy, dx), color, r, span, life: 0.22, maxLife: 0.22, isShowcase });
  }
  function spawnRing(x, y, color, maxR, dur, isShowcase = false) {
    state.rings.push({ x, y, color, maxR, life: dur, maxLife: dur, isShowcase });
  }
  function emitSparks(x, y, color, count, isShowcase = false) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      state.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 35,
        r: 2.2 + Math.random() * 3.5, color, life: 0.28 + Math.random() * 0.28, maxLife: 0.56, isShowcase,
      });
    }
  }
  function emitFootDust(x, y) {
    for (let i = 0; i < 4; i++) {
      state.particles.push({
        x: x + (Math.random() - 0.5) * 18, y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 45, vy: -12 - Math.random() * 22,
        r: 3 + Math.random() * 3.5, color: "rgba(180, 195, 215, 0.55)", life: 0.30, maxLife: 0.30,
      });
    }
  }
  function spawnFloatText(x, y, text, color, size = 14) {
    state.floatTexts.push({ x, y, text, color, size, life: 0.95, maxLife: 0.95 });
  }

  function getHeroSpritePath() {
    const h = state.hero;
    const isBack = (state.mode !== "play") ? state.showcaseBack : (h.facingY < -0.35);
    return `/assets/sprites/Hero_${h.roleId}_${h.isFemale ? "Nu" : "Nam"}_${isBack ? "back" : "front"}.png`;
  }

  function getActiveQuestTarget() {
    if (state.zoneId !== 0) {
      const boss = state.enemies.find((e) => e.isBoss && e.alive) || state.enemies.find((e) => e.alive);
      if (boss) return { x: boss.x, y: boss.y, label: boss.name, interact: false };
      return null;
    }
    const q = state.quest;
    if (q.step === 0 || q.step === 3) return { x: 635, y: 2205, label: "Tô Vân Ninh", interact: true };
    if (q.step === 1) {
      const cl = state.clues.find((c) => !c.used);
      if (cl) return { x: cl.x, y: cl.y, label: `Huyết Ấn #${cl.idx}`, interact: true };
    }
    if (q.step === 2) {
      const boss = state.enemies.find((e) => e.isBoss && e.alive);
      if (boss) return { x: boss.x, y: boss.y, label: boss.name, interact: false };
    }
    const mob = state.enemies.find((e) => e.alive);
    return mob ? { x: mob.x, y: mob.y, label: mob.name, interact: false } : null;
  }

  function triggerInteraction(target) {
    if (!target) return;
    if (target.kind === "clue") {
      target.ref.used = true;
      state.quest.cluesFound++;
      gainRewards(85, 50, 60);
      if (state.quest.step === 0) state.quest.step = 1;
      if (state.quest.cluesFound >= 3 && state.quest.step < 2) {
        state.quest.step = state.quest.bossDefeated ? 3 : 2;
      }
      emit("dialogue", { speaker: `Manh Mối Huyết Ấn (${state.quest.cluesFound}/3)`, portrait: "/assets/portraits/Boss_ThuLinhHuyenThien.png", body: target.ref.text, moral: false });
      emit("quest");
      return;
    }
    if (target.ref.id === "lacVoTran") {
      emit("dialogue", {
        speaker: "Lạc Vô Trần — Kiếm Tu Cổ Đại",
        portrait: target.ref.portrait,
        body: "\"Thiên Đạo muốn chúng sinh tin rằng mọi đau khổ đều do tự do lựa chọn. Nhưng kẻ vừa đồ sát Thanh Vân Trấn đêm qua lại khoác áo Chính Đạo... Hãy dùng mắt mình mà phán xét!\"",
        moral: false,
      });
      return;
    }
    const q = state.quest;
    if (q.step === 0) {
      q.step = 1;
      emit("quest");
      emit("dialogue", {
        speaker: "Tô Vân Ninh — Nữ Kiếm Tu",
        portrait: target.ref.portrait,
        body: "\"Thanh Vân Trấn bị diệt trong một đêm, dân thường đều nói do Ma tộc gây ra. Ta không tin. Hãy giúp ta điều tra 3 Huyết Ấn phát sáng đỏ quanh trấn và dọc Cầu Suối Linh, rồi tiến lên Đàn Pháp phía Bắc tìm ra kẻ đứng sau.\"",
        moral: false,
      });
    } else if (q.step === 1) {
      emit("dialogue", { speaker: "Tô Vân Ninh", portrait: target.ref.portrait, body: `\"Ngươi đã tìm thấy ${q.cluesFound}/3 Huyết Ấn. Bấm vào thanh Chính Tuyến bên trái để tự chạy thẳng tới manh mối tiếp theo.\"`, moral: false });
    } else if (q.step === 2) {
      emit("dialogue", { speaker: "Tô Vân Ninh", portrait: target.ref.portrait, body: "\"Chứng cứ đã rõ ràng: chính tu sĩ Tông Môn Chính Đạo đang hút cạn Linh Mạch dưới Đàn Pháp phía Bắc! Hãy tiêu diệt Thủ Lĩnh Huyền Thiên rồi quay lại đây.\"", moral: false });
    } else if (q.step === 3) {
      emit("dialogue", { speaker: "Tô Vân Ninh — Quyết Định Chân Tướng Huyết Ấn", portrait: target.ref.portrait, body: "\"Thủ Lĩnh đã đền tội, nhưng cả Tông Môn lớn đứng sau hắn sẽ không để yên. Ngươi muốn xử lý bí mật này thế nào?\"", moral: true });
    } else {
      emit("dialogue", { speaker: "Tô Vân Ninh", portrait: target.ref.portrait, body: "\"Nhân quả Thanh Vân Trấn đã định. Ngươi có thể mở Bản Đồ 10 Khu [M] để chinh phục Cửu Giới lên Đỉnh 400 hoặc vào Lôi Đài Bang Chiến [G]!\"", moral: false });
    }
  }

  function applyMoralChoice(choiceId) {
    const r = state.quest.relation;
    state.quest.finalChoice = choiceId;
    state.quest.step = 4;
    if (choiceId === "expose") {
      r.thienCam += 30; r.tinTuong += 25; r.nhanQua += 30;
      r.kyNiem.push("Công khai chân tướng giải oan cho Thanh Vân Trấn.");
      gainRewards(220, 160, 280);
      emit("toast", { text: "KẾT CỤC: Công khai chân tướng! +30 Thiện cảm Tô Vân Ninh, +280 Bạc!", color: "#4cd8f0" });
    } else if (choiceId === "ally") {
      r.thienCam -= 35; r.oanHan += 45; r.nhanQua += 20;
      r.kyNiem.push("Bắt tay với Tông môn, che lấp máu Thanh Vân Trấn.");
      gainRewards(300, 240, 900);
      emit("toast", { text: "KẾT CỤC: Bắt tay Tông môn! +900 Bạc & +240 Linh Khí (+45 Oán hận Tô Vân Ninh).", color: "#ff6b6b" });
    } else {
      r.tinTuong += 20; r.kinhTrong += 20; r.nhanQua += 15;
      r.kyNiem.push("Âm thầm cứu người sống sót và giữ kín chân tướng.");
      gainRewards(250, 190, 480);
      emit("toast", { text: "KẾT CỤC: Âm thầm giải quyết! +480 Bạc & +20 Tin tưởng Tô Vân Ninh.", color: "#ffd86b" });
    }
    emit("quest");
  }

  // ==================== UPDATE LOOP (60 FPS) ====================
  function update(dt, uiBlocked) {
    state.elapsed += dt;
    const h = state.hero;

    // Cooldowns & natural regen
    if (h.basicCd > 0) h.basicCd = Math.max(0, h.basicCd - dt);
    if (h.dashCd > 0) h.dashCd = Math.max(0, h.dashCd - dt);
    if (h.comboReset > 0) { h.comboReset -= dt; if (h.comboReset <= 0) h.comboStep = 0; }
    if (h.atkTimer > 0) h.atkTimer = Math.max(0, h.atkTimer - dt);
    if (h.hopTimer > 0) h.hopTimer = Math.max(0, h.hopTimer - dt);
    if (h.flashTimer > 0) h.flashTimer = Math.max(0, h.flashTimer - dt);
    for (let i = 0; i < 3; i++) if (h.skillCds[i] > 0) h.skillCds[i] = Math.max(0, h.skillCds[i] - dt);
    if (h.hp > 0) {
      h.mp = Math.min(h.maxMp, h.mp + 14 * dt);
      if (h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + 6 * dt);
    }

    // Showcase mode animation
    if (state.mode !== "play") {
      const targetBlend = state.showcaseRun ? 1.05 : 0;
      h.gaitBlend += (targetBlend - h.gaitBlend) * Math.min(1, dt * 8);
      h.phase += dt * (2.6 + h.gaitBlend * 8.8);
      tickEffects(dt);
      return;
    }

    // Gameplay input & AI
    if (h.hp > 0 && !uiBlocked) {
      let ix = (state.keys["KeyD"] || state.keys["ArrowRight"] ? 1 : 0) - (state.keys["KeyA"] || state.keys["ArrowLeft"] ? 1 : 0);
      let iy = (state.keys["KeyS"] || state.keys["ArrowDown"] ? 1 : 0) - (state.keys["KeyW"] || state.keys["ArrowUp"] ? 1 : 0);
      const manual = ix !== 0 || iy !== 0;

      if (manual) {
        h.autoBattle = false;
        h.autoNav = null;
        h.clickMove = null;
      }

      if (h.dashTimer > 0) {
        h.dashTimer -= dt;
        const cl = clampWalkable(h.x + h.dashDx * 640 * dt, h.y + h.dashDy * 640 * dt);
        h.x = cl.x; h.y = cl.y;
        h.gaitBlend += (1.35 - h.gaitBlend) * Math.min(1, dt * 12);
      } else if (manual) {
        const len = Math.hypot(ix, iy) || 1;
        const dx = ix / len, dy = iy / len;
        const sprint = state.keys["ShiftLeft"] || state.keys["ShiftRight"];
        const spd = h.speed * (sprint ? 1.32 : 1.0);
        h.vx += (dx * spd - h.vx) * Math.min(1, dt * 13);
        h.vy += (dy * spd - h.vy) * Math.min(1, dt * 13);
        const cl = clampWalkable(h.x + h.vx * dt, h.y + h.vy * dt);
        h.x = cl.x; h.y = cl.y;
        h.facingX = dx; h.facingY = dy;
        if (Math.abs(dx) > 0.1) h.flipX = dx > 0;
        const goalB = sprint ? 1.28 : 0.95;
        h.gaitBlend += (goalB - h.gaitBlend) * Math.min(1, dt * 9);
      } else if (h.autoNav) {
        stepAutoNav(dt);
      } else if (h.clickMove) {
        stepClickMove(dt);
      } else if (h.autoBattle) {
        stepAutoBattle(dt);
      } else {
        h.vx *= Math.max(0, 1 - dt * 12);
        h.vy *= Math.max(0, 1 - dt * 12);
        h.gaitBlend += (0 - h.gaitBlend) * Math.min(1, dt * 9);
      }
    } else {
      h.gaitBlend += (0 - h.gaitBlend) * Math.min(1, dt * 9);
    }

    // Advance stride phase & trigger synced footstep dust
    const strideFreq = 2.4 + Math.min(1.3, h.gaitBlend) * 9.5;
    h.phase += dt * strideFreq;
    const s = Math.sin(h.phase);
    if (h.gaitBlend > 0.35 && ((h.prevSin > 0 && s <= 0) || (h.prevSin < 0 && s >= 0))) {
      emitFootDust(h.x, h.y);
    }
    h.prevSin = s;

    // Update NPCs, Enemies, Loots, Projectiles
    for (const n of state.npcs) n.phase += dt * 2.2;
    updateEnemies(dt);
    updateLoots(dt);
    updateProjectiles(dt);
    findNearestInteract();
    tickEffects(dt);

    // Smooth camera tracking with subtle lookahead + bounds clamping
    const targetCamX = h.x + h.facingX * 36;
    const targetCamY = h.y - 48 + h.facingY * 26;
    state.cam.x += (targetCamX - state.cam.x) * Math.min(1, dt * 7.5);
    state.cam.y += (targetCamY - state.cam.y) * Math.min(1, dt * 7.5);
    if (state.cam.shakeT > 0) state.cam.shakeT = Math.max(0, state.cam.shakeT - dt);
  }

  function moveTowardPoint(tx, ty, speedMult, dt) {
    const h = state.hero;
    const wp = nextBridgeWaypoint(h.x, h.y, tx, ty);
    const dx = wp.x - h.x, dy = wp.y - h.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist, ny = dy / dist;
    const cl = clampWalkable(h.x + nx * h.speed * speedMult * dt, h.y + ny * h.speed * speedMult * dt);
    h.x = cl.x; h.y = cl.y;
    h.facingX = nx; h.facingY = ny;
    if (Math.abs(nx) > 0.1) h.flipX = nx > 0;
    h.gaitBlend += (1.15 - h.gaitBlend) * Math.min(1, dt * 8);
  }

  function stepAutoNav(dt) {
    const h = state.hero;
    const nav = h.autoNav;
    const dist = Math.hypot(nav.x - h.x, nav.y - h.y);
    if (dist <= 78) {
      const shouldInteract = nav.interact;
      const lbl = nav.label;
      h.autoNav = null;
      findNearestInteract();
      if (shouldInteract && state.nearestInteract) {
        triggerInteraction(state.nearestInteract);
      } else {
        h.autoBattle = true;
        emit("toast", { text: `Đã tới ${lbl} — Tự động khai chiến!`, color: "#ffd86b" });
      }
      return;
    }
    moveTowardPoint(nav.x, nav.y, 1.18, dt);
  }

  function stepClickMove(dt) {
    const h = state.hero;
    const cm = h.clickMove;
    const dist = Math.hypot(cm.x - h.x, cm.y - h.y);
    if (dist <= 18) { h.clickMove = null; return; }
    moveTowardPoint(cm.x, cm.y, 1.05, dt);
  }

  function stepAutoBattle(dt) {
    const h = state.hero;
    // Auto heal if HP < 40%
    if (h.hp < h.maxHp * 0.40) {
      const pot = state.inventory.find((it) => it.kind === "consumable" && it.id === "hoihuyet" && it.qty > 0);
      if (pot) {
        pot.qty--;
        if (pot.qty <= 0) state.inventory = state.inventory.filter((x) => x !== pot);
        h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.6));
        spawnFloatText(h.x, h.y - 135, "Tự dùng Hồi Huyết Đan!", "#46df9b", 13);
        emit("bag");
      }
    }

    let best = null, bestD = Infinity;
    for (const e of state.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - h.x, e.y - h.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (!best) { h.gaitBlend *= 0.85; return; }

    if (bestD > 110) {
      moveTowardPoint(best.x, best.y, 1.10, dt);
    } else {
      const dx = best.x - h.x, dy = best.y - h.y;
      const len = Math.hypot(dx, dy) || 1;
      h.facingX = dx / len; h.facingY = dy / len;
      if (Math.abs(h.facingX) > 0.1) h.flipX = h.facingX > 0;
      h.gaitBlend += (0 - h.gaitBlend) * Math.min(1, dt * 9);
      if (h.skillCds[2] <= 0 && h.mp >= 45 && (best.isBoss || best.isPkRival || bestD < 130)) tryCastSkill(2);
      else if (h.skillCds[0] <= 0 && h.mp >= 20) tryCastSkill(0);
      else if (h.skillCds[1] <= 0 && h.mp >= 28) tryCastSkill(1);
      else tryBasicAttack();
    }
  }

  function updateEnemies(dt) {
    const h = state.hero;
    for (const e of state.enemies) {
      if (!e.alive) {
        if (!e.isPkRival) {
          e.respawnT -= dt;
          if (e.respawnT <= 0) {
            e.alive = true; e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY;
          }
        }
        continue;
      }
      if (e.flashT > 0) e.flashT = Math.max(0, e.flashT - dt);
      if (e.atkCd > 0) e.atkCd = Math.max(0, e.atkCd - dt);
      if (e.atkAnim > 0) e.atkAnim = Math.max(0, e.atkAnim - dt);

      const d = Math.hypot(h.x - e.x, h.y - e.y);
      const aggro = e.isPkRival ? 900 : (e.isBoss ? 440 : 340);
      const atkR = e.isPkRival && e.roleId === "PhapTu" ? 260 : (e.isBoss ? 125 : 92);
      let moving = false;

      if (h.hp > 0 && state.mode === "play" && d < aggro) {
        const dx = (h.x - e.x) / (d || 1), dy = (h.y - e.y) / (d || 1);
        if (Math.abs(dx) > 0.1) e.flipX = e.isBeast ? dx > 0 : dx < 0;

        if (d > atkR) {
          const spd = e.isPkRival ? 185 : (e.isBoss ? 155 : 132);
          const cl = clampWalkable(e.x + dx * spd * dt, e.y + dy * spd * dt);
          e.x = cl.x; e.y = cl.y;
          moving = true;
        } else if (e.atkCd <= 0) {
          e.atkCd = e.isPkRival ? 1.15 : (e.isBoss ? 1.4 : 1.35);
          e.atkAnim = 0.28;
          if (e.isPkRival && d > 130) {
            state.projectiles.push({
              x: e.x, y: e.y - 60, vx: dx * 420, vy: dy * 420,
              color: e.guildColor || "#ff5c5c", r: 14, life: 0.9, dmg: e.atk, fromHero: false,
            });
          } else {
            damageHero(e.atk, e.isPkRival ? e.guildColor : "#ff5252");
          }
        }
      } else {
        const dh = Math.hypot(e.homeX - e.x, e.homeY - e.y);
        if (dh > 20) {
          const dx = (e.homeX - e.x) / dh, dy = (e.homeY - e.y) / dh;
          e.x += dx * 105 * dt; e.y += dy * 105 * dt;
          moving = true;
        }
      }

      e.moveBlend += ((moving ? 0.95 : 0) - e.moveBlend) * Math.min(1, dt * 7);
      e.phase += dt * (2.4 + e.moveBlend * 8.5);
    }
  }

  function damageHero(rawDmg, col) {
    const h = state.hero;
    if (h.hp <= 0 || h.dashTimer > 0) return;
    const dmg = Math.max(5, Math.round(rawDmg - h.def * 0.35));
    h.hp = Math.max(0, h.hp - dmg);
    h.flashTimer = 0.16;
    shakeCamera(0.12, 5);
    emitSparks(h.x, h.y - 65, col, 8);
    spawnFloatText(h.x, h.y - 145, `-${dmg}`, "#ff5959", 14);
    emit("stats");
    if (h.hp <= 0) {
      h.autoBattle = false;
      h.autoNav = null;
      emit("heroDied");
    }
  }

  function updateLoots(dt) {
    const h = state.hero;
    for (let i = state.loots.length - 1; i >= 0; i--) {
      const l = state.loots[i];
      l.age += dt;
      const d = Math.hypot(h.x - l.x, h.y - l.y);
      const magnetRange = h.autoBattle ? 420 : 190;
      if (d < magnetRange && l.age > 0.25) {
        const spd = 480;
        l.x += ((h.x - l.x) / (d || 1)) * spd * dt;
        l.y += ((h.y - l.y) / (d || 1)) * spd * dt;
      }
      if (d < 46 && l.age > 0.20) {
        collectLoot(l);
        state.loots.splice(i, 1);
      } else if (l.age > 45) {
        state.loots.splice(i, 1);
      }
    }
  }

  function updateProjectiles(dt) {
    const h = state.hero;
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      let hit = false;
      if (p.fromHero) {
        for (const e of state.enemies) {
          if (!e.alive) continue;
          if (Math.hypot(e.x - p.x, (e.y - 60) - p.y) < p.r + 48) {
            dealAreaDamage(p.x, p.y + 45, p.r * 3.5 + 36, p.mult, p.color);
            hit = true;
            break;
          }
        }
      } else {
        if (Math.hypot(h.x - p.x, (h.y - 60) - p.y) < p.r + 36) {
          damageHero(p.dmg || 25, p.color);
          hit = true;
        }
      }
      if (hit || p.life <= 0) state.projectiles.splice(i, 1);
    }
  }

  function findNearestInteract() {
    const h = state.hero;
    let best = null, bestD = 155;
    for (const n of state.npcs) {
      const d = Math.hypot(n.x - h.x, n.y - h.y);
      if (d < bestD) { bestD = d; best = { kind: "npc", ref: n, label: `[F] Đối thoại với ${n.name}` }; }
    }
    for (const c of state.clues) {
      if (c.used) continue;
      const d = Math.hypot(c.x - h.x, c.y - h.y);
      if (d < bestD) { bestD = d; best = { kind: "clue", ref: c, label: `[F] Điều tra Huyết Ấn #${c.idx}` }; }
    }
    state.nearestInteract = best;
  }

  function tickEffects(dt) {
    const decay = (arr) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        arr[i].life -= dt;
        if (arr[i].vx !== undefined) { arr[i].x += arr[i].vx * dt; arr[i].y += arr[i].vy * dt; }
        if (arr[i].life <= 0) arr.splice(i, 1);
      }
    };
    decay(state.slashes);
    decay(state.rings);
    decay(state.lightnings);
    decay(state.afterimages);
    decay(state.particles);
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      state.floatTexts[i].life -= dt;
      state.floatTexts[i].y -= 42 * dt;
      if (state.floatTexts[i].life <= 0) state.floatTexts.splice(i, 1);
    }
    for (const m of state.ambientMotes) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.y < 0) { m.y = WORLD_H; m.x = Math.random() * WORLD_W; }
      if (m.x < 0) m.x = WORLD_W; if (m.x > WORLD_W) m.x = 0;
    }
  }

  // ==================== LIVING 2D STRIP-DEFORMATION RENDERER ====================
  function drawLivingSprite(ctx, img, x, y, targetH, flipX, gaitBlend, phase, facingX, atkProg, atkStyle, flashT, filterStr) {
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const aspect = img.naturalWidth / img.naturalHeight;
    const drawW = targetH * aspect;
    const drawH = targetH;

    const walkAmt = Math.min(1, gaitBlend);
    const runAmt = Math.max(0, Math.min(1, (gaitBlend - 0.55) / 0.65));
    const stepSin = Math.sin(phase);
    const stepCos = Math.cos(phase);
    const stepBounce = Math.abs(stepSin) * (9 + runAmt * 6) * walkAmt;
    const breath = Math.sin(state.elapsed * 2.4 + x * 0.01) * (1 - walkAmt * 0.7);
    const atkPunch = atkProg > 0 ? Math.sin(atkProg * Math.PI) : 0;

    // Ground contact shadow synced with foot lift
    ctx.save();
    const shScale = 1 - Math.min(0.28, stepBounce * 0.015);
    const grad = ctx.createRadialGradient(x, y, 2, x, y, drawW * 0.42 * shScale);
    grad.addColorStop(0, "rgba(0,0,0,0.62)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, drawW * 0.42 * shScale, drawW * 0.16 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 14 horizontal anatomical strips for silky walk/run leg stride, sprint lean & hair/robe wind
    const STRIPS = 14;
    const srcStripH = img.naturalHeight / STRIPS;
    const dstStripH = drawH / STRIPS;

    ctx.save();
    ctx.translate(x, y - stepBounce);
    if (filterStr && filterStr !== "none") ctx.filter = filterStr;
    if (atkStyle === 3 && atkProg > 0) {
      const spinX = Math.cos(atkProg * Math.PI * 4);
      ctx.scale(Math.sign(spinX || 1) * Math.max(0.18, Math.abs(spinX)), 1);
    }

    const dirSign = Math.abs(facingX) > 0.1 ? Math.sign(facingX) : (flipX ? 1 : -1);
    for (let i = 0; i < STRIPS; i++) {
      // ny = 0 at boots (bottom), 1 at crown (top)
      const ny = 1 - (i + 0.5) / STRIPS;
      const lowerMask = Math.max(0, 1 - ny / 0.36);
      const upperMask = Math.max(0, Math.min(1, (ny - 0.28) / 0.62));
      const clothMask = Math.sin(Math.min(1, ny / 0.72) * Math.PI);

      // Leg stride swing + sprint lean + wind flutter + attack lunge
      const legSwingX = stepCos * (11 + runAmt * 8) * lowerMask * walkAmt;
      const leanX = dirSign * (8 + runAmt * 11) * upperMask * walkAmt;
      const windX = Math.sin(state.elapsed * (4.2 + runAmt * 4.5) - ny * 5.2) * (2.2 + walkAmt * 4.8) * clothMask;
      const lungeX = (atkProg > 0 && atkStyle !== 3)
        ? dirSign * (atkProg < 0.25 ? -10 : 24) * atkPunch * upperMask
        : 0;
      const breathY = -breath * 3.5 * upperMask;

      const sy = i * srcStripH;
      const dy = -drawH + i * dstStripH + breathY;
      const dx = legSwingX + leanX + windX + lungeX;

      ctx.save();
      ctx.translate(dx, 0);
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(img, 0, sy, img.naturalWidth, srcStripH + 0.8, -drawW * 0.5, dy, drawW, dstStripH + 0.9);
      ctx.restore();
    }

    // Crisp damage hit flash tint
    if (flashT > 0) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "rgba(255, 68, 68, 0.55)";
      ctx.fillRect(-drawW, -drawH - 20, drawW * 2, drawH + 40);
    }
    ctx.restore();
  }

  function drawNameplate(ctx, x, y, title, titleCol, name, nameCol, hpRatio, showHp, isBoss) {
    ctx.save();
    ctx.textAlign = "center";
    if (showHp) {
      const bw = isBoss ? 116 : 64;
      const bh = isBoss ? 8 : 6;
      const bx = x - bw * 0.5;
      const by = y - 10;
      ctx.fillStyle = "rgba(6, 9, 15, 0.85)";
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = isBoss ? "#e63b44" : "#f58a2c";
      ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, hpRatio)), bh);
      ctx.strokeStyle = "rgba(240, 190, 77, 0.8)";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
      y -= 15;
    }

    ctx.font = `800 ${isBoss ? 13 : 12}px "Segoe UI", Arial, sans-serif`;
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = "rgba(0,0,0,0.92)";
    ctx.strokeText(name, x, y);
    ctx.fillStyle = nameCol;
    ctx.fillText(name, x, y);

    if (title) {
      ctx.font = `700 10.5px "Segoe UI", Arial, sans-serif`;
      ctx.strokeText(title, x, y - 14);
      ctx.fillStyle = titleCol;
      ctx.fillText(title, x, y - 14);
    }
    ctx.restore();
  }

  function renderMain(canvas) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const mapImg = loadImg("/assets/maps/Map_ThanhVanTran_2D.jpg");

    if (state.mode !== "play") {
      renderShowcaseScene(ctx, W, H, mapImg);
      return;
    }

    // Camera transform with subtle screen shake
    let sx = 0, sy = 0;
    if (state.cam.shakeT > 0) {
      sx = (Math.random() - 0.5) * state.cam.shakeAmp * 2;
      sy = (Math.random() - 0.5) * state.cam.shakeAmp * 2;
    }
    const z = state.cam.zoom;
    const viewW = W / z, viewH = H / z;
    const camX = Math.max(viewW * 0.5, Math.min(WORLD_W - viewW * 0.5, state.cam.x));
    const camY = Math.max(viewH * 0.5, Math.min(WORLD_H - viewH * 0.5, state.cam.y));

    ctx.save();
    ctx.translate(W * 0.5 + sx, H * 0.5 + sy);
    ctx.scale(z, z);
    ctx.translate(-camX, -camY);

    // 1. Hand-painted 2D Map
    if (mapImg.complete && mapImg.naturalWidth > 0) {
      ctx.drawImage(mapImg, 0, 0, WORLD_W, WORLD_H);
    } else {
      ctx.fillStyle = "#0e1726";
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    // 2. Zone Atmospheric Color Grading
    const zone = getZone();
    if (zone.tint) {
      ctx.fillStyle = state.pkMode ? "rgba(95, 16, 26, 0.22)" : zone.tint;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    // 3. Shimmering Spirit Stream water reflections
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const rx = 180 + ((i * 125 + state.elapsed * 32) % 1260);
      const ry = 1320 + Math.sin(state.elapsed * 1.8 + i) * 32;
      ctx.fillStyle = `rgba(110, 238, 255, ${0.14 + Math.sin(state.elapsed * 3 + i) * 0.08})`;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 42, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Click-move / Auto-nav ground ring indicator
    const dest = state.hero.autoNav || state.hero.clickMove;
    if (dest) {
      const p = 18 + Math.sin(state.elapsed * 7) * 5;
      ctx.save();
      ctx.strokeStyle = "#4cd8f0";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(dest.x, dest.y, p, p * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Glowing Huyết Ấn Clues on the ground (ornate rotating Xianxia blood-seal rune array!)
    for (const c of state.clues) {
      if (c.used) continue;
      const pulse = 1 + Math.sin(state.elapsed * 4.2 + c.idx) * 0.1;
      ctx.save();
      ctx.translate(c.x, c.y);
      // Soft ground glow
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 44 * pulse);
      g.addColorStop(0, "rgba(255, 224, 120, 0.78)");
      g.addColorStop(0.45, "rgba(220, 38, 50, 0.45)");
      g.addColorStop(1, "rgba(220, 38, 50, 0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, 44 * pulse, 20 * pulse, 0, 0, Math.PI * 2); ctx.fill();
      // Rotating golden-crimson seal ring
      ctx.save();
      ctx.scale(1, 0.46);
      ctx.rotate(state.elapsed * 1.4 + c.idx);
      ctx.strokeStyle = "#ff5454"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#ffd966"; ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      // Floating glowing crimson-gold crystal diamond above seal
      const bob = Math.sin(state.elapsed * 3.8 + c.idx) * 5;
      ctx.fillStyle = "#ffdf78";
      ctx.shadowColor = "#ff4545"; ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, -34 + bob); ctx.lineTo(10, -20 + bob); ctx.lineTo(0, -6 + bob); ctx.lineTo(-10, -20 + bob);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#ff3b48"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      drawNameplate(ctx, c.x, c.y - 44, "<Manh Mối Chính Tuyến>", "#ffd86b", `Huyết Ấn #${c.idx}`, "#ff7070", 1, false, false);
    }

    // 6. Ground Loot Drops with Rarity Beams
    for (const l of state.loots) {
      const bob = Math.sin(state.elapsed * 5 + l.x) * 4;
      // Vertical rarity light pillar for Epic / Gold / Mythic
      if (l.rarity >= 3) {
        const lg = ctx.createLinearGradient(l.x, l.y, l.x, l.y - 110);
        lg.addColorStop(0, l.color);
        lg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = lg;
        ctx.globalAlpha = 0.36;
        ctx.fillRect(l.x - 10, l.y - 110, 20, 110);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = l.color;
      ctx.beginPath(); ctx.arc(l.x, l.y - 10 + bob, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.font = "700 10.5px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 2.8; ctx.strokeStyle = "#000";
      ctx.strokeText(l.name, l.x, l.y - 24 + bob);
      ctx.fillStyle = l.color;
      ctx.fillText(l.name, l.x, l.y - 24 + bob);
    }

    // 7. Dash Afterimages
    for (const a of state.afterimages) {
      const img = loadImg(a.sprite);
      if (!img.complete || !img.naturalWidth) continue;
      const w = a.h * (img.naturalWidth / img.naturalHeight);
      ctx.save();
      ctx.globalAlpha = (a.life / a.maxLife) * 0.42;
      ctx.translate(a.x, a.y);
      if (a.flipX) ctx.scale(-1, 1);
      ctx.drawImage(img, -w * 0.5, -a.h, w, a.h);
      ctx.restore();
    }

    // 8. Y-Sorted Renderables: Hero, NPCs, Enemies/Boss/PK Rivals
    const actors = [];
    for (const n of state.npcs) actors.push({ kind: "npc", y: n.y, ref: n });
    for (const e of state.enemies) if (e.alive) actors.push({ kind: "enemy", y: e.y, ref: e });
    actors.push({ kind: "hero", y: state.hero.y, ref: state.hero });
    actors.sort((a, b) => a.y - b.y);

    for (const a of actors) {
      if (a.kind === "npc") {
        const n = a.ref;
        drawLivingSprite(ctx, loadImg(n.sprite), n.x, n.y, n.h, false, 0, n.phase, 0, 0, 0, 0, "none");
        drawNameplate(ctx, n.x, n.y - n.h - 10, n.title, n.color, n.name, "#e5fff3", 1, false, false);
      } else if (a.kind === "enemy") {
        const e = a.ref;
        const atkP = e.atkAnim > 0 ? 1 - e.atkAnim / 0.28 : 0;
        drawLivingSprite(ctx, loadImg(e.sprite), e.x, e.y, e.h, e.flipX, e.moveBlend, e.phase, e.flipX ? -1 : 1, atkP, 1, e.flashT, "none");
        drawNameplate(ctx, e.x, e.y - e.h - 8, e.title, e.guildColor, e.name, e.isBoss ? "#ff6b6b" : "#fff1d0", e.hp / e.maxHp, true, e.isBoss);
      } else {
        const h = state.hero;
        // Guild Costume Ground Aura
        const guild = getGuild();
        if (guild) {
          ctx.save();
          ctx.strokeStyle = guild.color;
          ctx.lineWidth = 2.4;
          ctx.globalAlpha = 0.55 + Math.sin(state.elapsed * 4) * 0.2;
          ctx.beginPath(); ctx.ellipse(h.x, h.y, 44, 17, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        const atkP = h.atkTimer > 0 ? 1 - h.atkTimer / Math.max(0.01, h.atkDur) : 0;
        const heroH = h.isFemale ? 156 : 168;
        const preset = DATA.PRESETS[h.presetIdx] || DATA.PRESETS[0];
        const isBack = h.facingY < -0.35;
        const flip = isBack ? !h.flipX : h.flipX;
        drawLivingSprite(ctx, loadImg(getHeroSpritePath()), h.x, h.y, heroH, flip, h.gaitBlend, h.phase, h.facingX, atkP, h.atkStyle, h.flashTimer, preset.filter);

        // Orbiting Ice-Blue Spirit Sword (Thần Kiếm Hộ Thể!)
        if (h.hasSpiritSword) {
          const swImg = loadImg("/assets/ui/icon_thankiem.png");
          if (swImg.complete && swImg.naturalWidth > 0) {
            const side = h.flipX ? -58 : 58;
            const swX = h.x + side + Math.sin(state.elapsed * 2.4) * 10;
            const swY = h.y - 108 + Math.cos(state.elapsed * 3.1) * 11;
            ctx.save();
            ctx.translate(swX, swY);
            ctx.rotate(Math.sin(state.elapsed * 2.6) * 0.16 + (h.flipX ? 0.18 : -0.18));
            ctx.shadowColor = "#52d8ff"; ctx.shadowBlur = 16;
            ctx.drawImage(swImg, -26, -34, 52, 68);
            ctx.restore();
          }
        }

        const titleStr = guild ? `<${guild.name}>` : (h.hasSpiritSword ? "<Thần Kiếm Hộ Thể>" : `<${getOrigin().name}>`);
        const titleCol = guild ? guild.color : (h.hasSpiritSword ? "#69e8ff" : "#ffd86b");
        drawNameplate(ctx, h.x, h.y - heroH - 12, titleStr, titleCol, `${h.name} [${DATA.formatLevel(h.level)}]`, "#ffffff", 1, false, false);
      }
    }

    // 9. World Combat VFX (Slashes, Rings, Projectiles, Lightnings, Particles)
    renderVfxLayer(ctx, false);

    // 10. Flickering Warm Lantern Halos + Drifting Ambient Spirit Motes
    ctx.save();
    for (let i = 0; i < LANTERNS.length; i++) {
      const lp = LANTERNS[i];
      const rad = 115 + Math.sin(state.elapsed * 2.8 + i) * 12;
      const g = ctx.createRadialGradient(lp.x, lp.y, 4, lp.x, lp.y, rad);
      g.addColorStop(0, "rgba(255, 198, 92, 0.28)");
      g.addColorStop(1, "rgba(255, 165, 50, 0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lp.x, lp.y, rad, 0, Math.PI * 2); ctx.fill();
    }
    for (const m of state.ambientMotes) {
      ctx.globalAlpha = m.a;
      ctx.fillStyle = m.color;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 11. Floating Combat Damage & Loot Numbers
    for (const ft of state.floatTexts) {
      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${ft.size}px "Segoe UI", Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(0,0,0,0.92)";
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  // ==================== CRISP FULL-HEIGHT HERO SHOWCASE SCENE ====================
  function renderShowcaseScene(ctx, W, H, mapImg) {
    // Rich dark xianxia atmospheric backdrop showing the painted Thanh Vân Trấn plaza cleanly
    if (mapImg.complete && mapImg.naturalWidth > 0) {
      const scale = Math.max(W / mapImg.naturalWidth, H / mapImg.naturalHeight) * 1.05;
      const dw = mapImg.naturalWidth * scale;
      const dh = mapImg.naturalHeight * scale;
      ctx.save();
      ctx.filter = "brightness(0.58) saturate(1.1)";
      ctx.drawImage(mapImg, (W - dw) * 0.5, H - dh + 90, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = "#080f1d";
      ctx.fillRect(0, 0, W, H);
    }

    // Soft radial moonlight spotlight in center stage
    const cx = W * 0.5;
    const footY = H * 0.77;
    const spot = ctx.createRadialGradient(cx, H * 0.48, 25, cx, H * 0.52, Math.min(W, H) * 0.48);
    spot.addColorStop(0, "rgba(76, 216, 240, 0.22)");
    spot.addColorStop(0.55, "rgba(20, 32, 54, 0.12)");
    spot.addColorStop(1, "rgba(5, 9, 17, 0.85)");
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    // Rotating Golden-Cyan Bagua Dharma Formation Pedestal under Hero boots!
    const roleCol = getRole().color;
    ctx.save();
    ctx.translate(cx, footY);
    ctx.scale(1, 0.36);
    ctx.rotate(state.elapsed * 0.55);
    ctx.strokeStyle = "rgba(240, 190, 77, 0.82)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 138, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = roleCol;
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 112, Math.sin(a) * 112); ctx.lineTo(Math.cos(a) * 138, Math.sin(a) * 138); ctx.stroke();
    }
    ctx.restore();

    // Rising mystical spirit motes behind Hero
    ctx.save();
    for (let i = 0; i < 20; i++) {
      const t = (state.elapsed * 0.45 + i * 0.17) % 1;
      const mx = cx + Math.sin(i * 2.7 + state.elapsed) * 125;
      const my = footY - t * 340;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.72;
      ctx.fillStyle = i % 2 === 0 ? roleCol : "#ffe28a";
      ctx.beginPath(); ctx.arc(mx, my, 2.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // FULL-HEIGHT CRISP ANIMATED HERO SPRITE (100% VISIBLE!)
    const h = state.hero;
    const spr = loadImg(getHeroSpritePath());
    const showcaseH = Math.min(355, Math.max(245, H * 0.47));
    const atkP = h.atkTimer > 0 ? 1 - h.atkTimer / Math.max(0.01, h.atkDur) : 0;
    const preset = DATA.PRESETS[h.presetIdx] || DATA.PRESETS[0];
    drawLivingSprite(ctx, spr, cx, footY, showcaseH, false, h.gaitBlend, h.phase, 1, atkP, h.atkStyle, 0, preset.filter);

    // Showcase skill preview VFX centered on hero
    ctx.save();
    ctx.translate(cx, footY);
    renderVfxLayer(ctx, true);
    ctx.restore();
  }

  function renderVfxLayer(ctx, showcaseOnly) {
    // Shockwave Rings
    for (const r of state.rings) {
      if (Boolean(r.isShowcase) !== showcaseOnly) continue;
      const p = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * (1 - p) + 1;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.maxR * p, r.maxR * p * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Crescent Slash Arcs
    for (const s of state.slashes) {
      if (Boolean(s.isShowcase) !== showcaseOnly) continue;
      const p = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = s.color;
      ctx.shadowColor = s.color; ctx.shadowBlur = 16;
      ctx.lineWidth = 14 * (1 - p) + 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.85 + p * 0.25), s.ang - s.span * 0.5, s.ang + s.span * 0.5);
      ctx.stroke();
      ctx.restore();
    }
    // Sky Lightning Pillars
    for (const l of state.lightnings) {
      if (showcaseOnly) continue;
      const a = l.life / l.maxLife;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = l.color;
      ctx.shadowColor = l.color; ctx.shadowBlur = 24;
      ctx.lineWidth = 9 * a;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y - 440);
      for (let k = 1; k <= 7; k++) {
        ctx.lineTo(l.x + (Math.random() - 0.5) * 32, l.y - 440 + k * 62);
      }
      ctx.lineTo(l.x, l.y);
      ctx.stroke();
      ctx.restore();
    }
    // Projectiles
    if (!showcaseOnly) {
      for (const p of state.projectiles) {
        ctx.save();
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    // Sparks & Dust Particles
    for (const pt of state.particles) {
      if (Boolean(pt.isShowcase) !== showcaseOnly) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function renderMiniMap(miniCanvas) {
    if (!miniCanvas) return;
    const ctx = miniCanvas.getContext("2d");
    const w = miniCanvas.width, h = miniCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#08101c";
    ctx.fillRect(0, 0, w, h);

    // Courtyard, Spirit Stream, Road, Boss Altar
    ctx.fillStyle = "#1c2638";
    ctx.fillRect(w * 0.22, h * 0.68, w * 0.56, h * 0.25);
    ctx.fillStyle = "rgba(40, 155, 185, 0.65)";
    ctx.fillRect(4, h * 0.44, w - 8, h * 0.08);
    ctx.fillStyle = "#2b374d";
    ctx.fillRect(w * 0.43, h * 0.16, w * 0.14, h * 0.56);
    ctx.fillStyle = "#2b1d2e";
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.15, 18, 0, Math.PI * 2); ctx.fill();

    const toM = (wx, wy) => ({ x: (wx / WORLD_W) * w, y: (wy / WORLD_H) * h });

    for (const n of state.npcs) {
      const p = toM(n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    for (const e of state.enemies) {
      if (!e.alive) continue;
      const p = toM(e.x, e.y);
      ctx.fillStyle = e.isBoss ? "#ff3b48" : "#ff9b42";
      ctx.beginPath(); ctx.arc(p.x, p.y, e.isBoss ? 4.8 : 2.5, 0, Math.PI * 2); ctx.fill();
    }
    const hp = toM(state.hero.x, state.hero.y);
    ctx.fillStyle = "#46ff9e"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(hp.x, hp.y, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  function screenToWorld(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);
    const z = state.cam.zoom;
    const viewW = canvas.width / z, viewH = canvas.height / z;
    const camX = Math.max(viewW * 0.5, Math.min(WORLD_W - viewW * 0.5, state.cam.x));
    const camY = Math.max(viewH * 0.5, Math.min(WORLD_H - viewH * 0.5, state.cam.y));
    return { x: camX + (px - canvas.width * 0.5) / z, y: camY + (py - canvas.height * 0.5) / z };
  }

  // Preload all hero & core sprites immediately
  for (const r of DATA.ROLES) {
    loadImg(`/assets/sprites/Hero_${r.id}_Nam_front.png`);
    loadImg(`/assets/sprites/Hero_${r.id}_Nam_back.png`);
    loadImg(`/assets/sprites/Hero_${r.id}_Nu_front.png`);
    loadImg(`/assets/sprites/Hero_${r.id}_Nu_back.png`);
  }
  loadImg("/assets/maps/Map_ThanhVanTran_2D.jpg");
  loadImg("/assets/ui/icon_thankiem.png");

  initStarterGearAndBag();
  recalcStats(true);
  setupZone(0, true);

  return {
    state, on, emit, getRole, getOrigin, getGuild, getZone, getCombatPower,
    recalcStats, addConsumable, addEquipmentToBag, setupZone, startPkArena, leavePkArena,
    tryBasicAttack, tryCastSkill, tryBreakthrough, triggerShowcaseSkillPreview,
    getActiveQuestTarget, triggerInteraction, applyMoralChoice, gainRewards,
    update, renderMain, renderMiniMap, screenToWorld, clampWalkable, getHeroSpritePath,
  };
})();
