// ============================================================================
// THANH VÂN KÝ ONLINE — HD-2D PIXEL OPEN-WORLD TU TIÊN MMORPG ENGINE
// Full Combat, 6 Skills + 3 Linh Văn, Mộc Nhân + Live DPS Meter, 36 Chu Thiên,
// Seamless Auto-Update Open World, Real WebSocket Multiplayer + Hoán Bảo Đài!
// ============================================================================

(() => {
  const ENGINE = window.TVK_ENGINE || null;
  const NOVEL = window.TVK_NOVEL_1000 || null;
  const DATA = window.TVK_DATA;
  const STORY = window.TVK_STORY;
  const ART = window.TVK_ART;
  const WORLD = window.TVK_WORLD;
  const AUDIO = window.TVK_AUDIO;
  const NET = window.TVK_NET;

  // Initialize 48-subsystem TVK_ENGINE Runtime, Combo Resonance & 1,000-Chapter Novel Reader
  const engineRT = ENGINE ? ENGINE.createRuntime({ seed: 1 }) : null;
  const comboResonance = ENGINE ? new ENGINE.skillCatalog.ComboResonanceEngine() : null;
  const novelReader = (ENGINE && NOVEL) ? new ENGINE.novelEngine.NovelReaderEngine(NOVEL) : null;
  let novelSearchQuery = "";
  window._TVK_RT = engineRT;
  window._TVK_NOVEL_READER = novelReader;

  const SAVE_KEY = "tvk_online_save_v1";
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);

  // ==================== STATE ====================
  let started = false;
  let world = WORLD.generate(1);
  let camX = world.biomeCenters[0].x;
  let camY = world.biomeCenters[0].y;
  let animT = 0;
  let fpsCount = 0, fpsTimer = 0, fpsVal = 60;
  let shakeT = 0, shakeMag = 0;

  let activeModal = null;
  let activeStoryTab = "main";
  let selectedBagIdx = -1;
  let selectedSkillIdx = 0;
  let activeChatChannel = "Tất cả";
  let chatHistory = [];
  let marketListings = [];
  let leaderboardData = [];
  let serverOnlineCount = 1;
  let serverWorldBoss = { name: "Cổ Long Hỗn Nguyên [WORLD BOSS]", realm: "Độ Kiếp Đỉnh Phong", hp: 45000, maxHp: 45000, alive: true, top: [] };
  let aoeWarnings = []; // Boss red telegraph circles to dodge with Shift!
  let chatBubbles = []; // Overhead speech bubbles!
  let afterimages = []; // Smooth 2D ghost trail on Dash [Shift] & Flying Sword [V]!
  let hitSparks = [];   // Impact sparks on sword hits!
  let lastBiomeId = 0;

  // Live DPS Meter State
  const dpsState = {
    targetName: "Mộc Nhân - Thái Cực",
    totalDmg: 0,
    startTime: 0,
    lastHitTime: 0,
    bySkill: {}, // skillName -> damage
  };

  // Player Profile & Gameplay State
  const hero = {
    name: "Khách Đạo Hữu",
    roleId: "KiemTu",
    isFemale: false,
    level: 100,
    exp: 0,
    expNext: 240,
    realmIdx: 0,
    qi: 0,
    qiMax: 36,
    breathingId: "truongxuan",
    guildId: "",
    pkMode: false,
    pkKills: 0,
    gold: 480,
    potPoints: 9,
    str: 16,
    vit: 15,
    int: 15,
    bonusAtk: 0,
    bonusHp: 0,
    affinity: { tanmoc: 10, vanbao: 10, thienco: 10, vodai: 10 },
    talkedNpc: {},
    hiddenProg: {},
    hiddenDone: {},
    activeHiddenId: null,
    mainStoryDone: false,
    linhCan: { Kim: 88, Moc: 74, Thuy: 81, Hoa: 69, Tho: 77 },
    skillLevels: [1, 1, 1, 1, 1, 1],
    skillRunes: ["hoa", "toc", "hoa", "loi", "loi", "hoa"],
    cds: [0, 0, 0, 0, 0, 0],
    dashCd: 0,
    basicCd: 0,
    talismanCd: 0,
    hp: 460, maxHp: 460,
    mp: 190, maxMp: 190,
    x: world.biomeCenters[0].x,
    y: world.biomeCenters[0].y + 42,
    dir: "down",
    moving: false,
    meditating: false,
    riding: false,
    mountId: "sword",
    ownedMounts: ["sword"],
    petId: "fox",
    ownedPets: ["fox"],
    petX: world.biomeCenters[0].x - 36,
    petY: world.biomeCenters[0].y + 12,
    petCd: 1.0,
    towerBest: 0,
    autoCombat: false,
    atkAnim: 0,
    flashT: 0,
    dead: false,
    combo: 0,
    comboT: 0,
    orbitTimer: 0,
    orbitTick: 0,
    onboardStep: 0,
    questIdx: 0,
    questCount: 0,
    equip: { weapon: null, armor: null, helm: null, pendant: null, relic: null, ring: null },
    bag: [],
  };

  // World Entities
  let npcs = [];
  let dummies = [];
  let aiPeers = [];
  let monsters = [];
  let drops = [];
  let projectiles = [];
  let vfxList = [];
  let floatTexts = [];
  const remotePlayers = new Map(); // wsId -> player state

  // Input state
  const keys = {};
  let mouseWorldX = hero.x, mouseWorldY = hero.y;
  let moveTarget = null;
  let netSyncTimer = 0;
  let autoWorldEventTimer = 75;

  // Main Story Quests now driven by 5-Chapter Storyline (TVK_STORY.ALL_MAIN_QUESTS)!
  const QUESTS = STORY.ALL_MAIN_QUESTS;

  const ONBOARD_STEPS = [
    { text: "Bước 1/4: Tới Mộc Nhân Hoàng Thành và thi triển kỹ năng [1–6] để đo DPS!", action: "dummy" },
    { text: "Bước 2/4: Nhấn [X] Ngồi Thiền Cảm Khí hoặc dùng Cảm Khí Đan đạt 36/36 Chu Thiên.", action: "meditate" },
    { text: "Bước 3/4: Mở Công Pháp [K] để đổi Linh Văn hoặc Nâng Cấp kỹ năng.", action: "skills" },
    { text: "Bước 4/4: Mở Bản Đồ [M] truyền tống ra Ngoại Thành săn quái & rơi đồ!", action: "map" },
  ];

  // ==================== STAT COMPUTATION ====================
  function getRole() { return DATA.ROLES.find((r) => r.id === hero.roleId) || DATA.ROLES[0]; }
  function getGuild() { return DATA.GUILDS.find((g) => g.id === hero.guildId) || null; }
  function getBreath() { return DATA.BREATHING_ARTS.find((b) => b.id === hero.breathingId) || DATA.BREATHING_ARTS[0]; }

  function calcStats() {
    const role = getRole();
    const guild = getGuild();
    const breath = getBreath();
    const mount = DATA.MOUNTS.find((m) => m.id === hero.mountId) || DATA.MOUNTS[0];
    const pet = DATA.PETS.find((p) => p.id === hero.petId) || DATA.PETS[0];
    const lvScale = 1 + Math.max(0, hero.level - 100) * 0.03 + hero.realmIdx * 0.22;

    let eqAtk = 0, eqHp = 0, eqDef = 0;
    Object.values(hero.equip).forEach((it) => {
      if (!it) return;
      const pMult = 1 + (it.plus || 0) * 0.14;
      eqAtk += Math.round((it.atk || 0) * pMult);
      eqHp  += Math.round((it.hp || 0) * pMult);
      eqDef += Math.round((it.def || 0) * pMult);
    });

    let maxHp = Math.round((role.hp + breath.hp + (hero.bonusHp || 0) + hero.vit * 18 + eqHp) * (1 + hero.realmIdx * 0.18));
    let maxMp = Math.round(role.mp + hero.int * 10 + hero.realmIdx * 24);
    let atk = Math.round((role.atk + breath.atk + mount.atkBonus + hero.str * 3.4 + hero.bonusAtk + eqAtk) * (1 + hero.realmIdx * 0.14 + (pet.id === "dragon" ? 0.18 : 0)));
    let def = Math.round((role.def + hero.vit * 1.4 + eqDef) * (1 + hero.realmIdx * 0.10));
    let crit = Math.min(0.80, 0.12 + hero.int * 0.005 + (guild?.crit || 0) + (pet.id === "fox" ? 0.10 : 0));

    if (guild) {
      atk = Math.round(atk * (1 + (guild.atkPct || 0)));
      maxHp = Math.round(maxHp * (1 + (guild.hpPct || 0)));
    }
    const power = Math.round(atk * 14 + maxHp * 1.4 + def * 12 + hero.level * 5 + hero.realmIdx * 450);
    hero.maxHp = maxHp; hero.maxMp = maxMp;
    if (hero.hp > maxHp) hero.hp = maxHp;
    if (hero.mp > maxMp) hero.mp = maxMp;
    const baseSpd = role.spd + Math.min(55, hero.realmIdx * 4) + (hero.riding ? mount.spdBonus : 0);
    return { atk, def, maxHp, maxMp, crit, spd: baseSpd, power, lvScale };
  }

  function hasWings() { return hero.realmIdx >= 1 || hero.level >= 115; }

  // ==================== INITIAL INVENTORY & SAVE ====================
  function seedStarterGear() {
    if (!hero.equip.weapon) {
      hero.equip.weapon = DATA.makeEquip("weapon", 2, 100, hero.roleId, hero.isFemale, null);
      hero.equip.armor  = DATA.makeEquip("armor", 1, 100, hero.roleId, hero.isFemale, null);
    }
    if (hero.bag.length === 0) {
      addConsumable("hoihuyet", 8);
      addConsumable("hoilinh", 8);
      addConsumable("tukhi", 3);
      addConsumable("phudanh", 6);
      addGiftItem("gift_tea", 2);
      addGiftItem("gift_lotus", 1);
      hero.bag.push(DATA.makeEquip("pendant", 2, 100, hero.roleId, hero.isFemale, null));
      hero.bag.push(DATA.makeEquip("relic", 3, 105, hero.roleId, hero.isFemale, null));
      hero.bag.push(DATA.makeEquip("ring", 1, 100, hero.roleId, hero.isFemale, null));
    }
  }

  function addGiftItem(giftId, qty = 1) {
    const base = STORY.GIFTS.find((g) => g.id === giftId);
    if (!base) return false;
    const ex = hero.bag.find((x) => x.kind === "gift" && x.id === giftId);
    if (ex) { ex.qty += qty; return true; }
    if (hero.bag.length >= 40) return false;
    hero.bag.push({ ...base, qty });
    return true;
  }

  function getNpcAffinity(npcId) {
    if (!hero.affinity) hero.affinity = { tanmoc: 10, vanbao: 10, thienco: 10, vodai: 10 };
    return hero.affinity[npcId] || 0;
  }

  function addAffinity(npcId, pts, sourceLabel = "") {
    if (!hero.affinity) hero.affinity = { tanmoc: 10, vanbao: 10, thienco: 10, vodai: 10 };
    const prev = hero.affinity[npcId] || 0;
    const next = Math.min(200, prev + pts);
    hero.affinity[npcId] = next;
    const prof = STORY.NPC_PROFILES[npcId];
    if (prof) {
      showToast(`♥ Hảo cảm [${prof.name}] +${pts} (${next}/150${sourceLabel ? " • " + sourceLabel : ""})`);
    }
    // Check if any Hidden Affinity Quest just crossed its unlock threshold!
    for (const hq of STORY.HIDDEN_QUESTS) {
      if (hq.npc === npcId && prev < hq.reqAffinity && next >= hq.reqAffinity && !hero.hiddenDone[hq.id]) {
        hero.activeHiddenId = hq.id;
        AUDIO.levelUp();
        showToast(`🗝 KÍCH HOẠT NHIỆM VỤ ẨN: ${hq.title}!`);
        addChat("Hệ thống", "", `🗝 Kỳ Duyên kích hoạt! Hảo cảm với [${prof.name}] đạt ${next}, mở khóa Nhiệm Vụ Ẩn [${hq.title}]! Mở [J] để xem.`, "#ff82cf");
      }
    }
    updateQuestUI();
    saveGame();
  }

  function giveGiftToNpc(npcId, giftId) {
    const idx = hero.bag.findIndex((x) => x.kind === "gift" && x.id === giftId);
    if (idx < 0) { showToast("Bạn không có món quà này! Mua tại Vạn Bảo Các hoặc săn quái."); return; }
    const gItem = hero.bag[idx];
    const prof = STORY.NPC_PROFILES[npcId];
    const isFav = prof && prof.favGift === giftId;
    const pts = isFav ? 35 : (gItem.basePts || 20);
    gItem.qty -= 1;
    if (gItem.qty <= 0) hero.bag.splice(idx, 1);
    AUDIO.loot();
    addAffinity(npcId, pts, isFav ? "Quà Yêu Thích!" : "Quà Tặng");
    if (activeModal === "story") renderStoryModal();
    if (activeModal === "npc") {
      const npcObj = npcs.find((n) => n.id === npcId);
      if (npcObj) openNpcDialog(npcObj);
    }
  }

  function addConsumable(id, qty = 1) {
    const base = DATA.CONSUMABLES[id];
    if (!base) return false;
    const ex = hero.bag.find((x) => x.kind === "consumable" && x.id === id);
    if (ex) { ex.qty += qty; return true; }
    if (hero.bag.length >= 40) return false;
    hero.bag.push({ ...base, qty });
    return true;
  }

  function getConsumableQty(id) {
    const ex = hero.bag.find((x) => x.kind === "consumable" && x.id === id);
    return ex ? ex.qty : 0;
  }

  function saveGame() {
    try {
      const payload = {
        name: hero.name, roleId: hero.roleId, isFemale: hero.isFemale, level: hero.level, exp: hero.exp,
        expNext: hero.expNext, realmIdx: hero.realmIdx, qi: hero.qi, breathingId: hero.breathingId,
        guildId: hero.guildId, pkKills: hero.pkKills, gold: hero.gold, potPoints: hero.potPoints,
        str: hero.str, vit: hero.vit, int: hero.int, bonusAtk: hero.bonusAtk, bonusHp: hero.bonusHp,
        affinity: hero.affinity, talkedNpc: hero.talkedNpc, hiddenProg: hero.hiddenProg, hiddenDone: hero.hiddenDone, activeHiddenId: hero.activeHiddenId, mainStoryDone: hero.mainStoryDone,
        skillLevels: hero.skillLevels, skillRunes: hero.skillRunes,
        onboardStep: hero.onboardStep, questIdx: hero.questIdx, questCount: hero.questCount,
        mountId: hero.mountId, ownedMounts: hero.ownedMounts, petId: hero.petId, ownedPets: hero.ownedPets, towerBest: hero.towerBest,
        equip: hero.equip, bag: hero.bag,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      if (NET.connected) NET.send({ type: "saveProfile", profile: payload });
    } catch { /* ignore */ }
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      Object.assign(hero, d);
      return true;
    } catch { return false; }
  }

  // ==================== POPULATE IMPERIAL CITY & OPEN WORLD ====================
  function spawnWorldEntities() {
    const cx = world.biomeCenters[0].x;
    const cy = world.biomeCenters[0].y;

    // 4 Imperial City NPCs using real painted transparent PNG sprites!
    npcs = [
      { id: "tanmoc", name: "Chấp Sự Lạc Vô Trần", title: "Dẫn Lộ Nhập Môn", roleId: "KiemTu", isFemale: false, customSprite: "/assets/sprites/NPC_LacVoTran_front.png", x: cx - 140, y: cy - 110, trim: "#ffd45e" },
      { id: "thienco", name: "Thiên Cơ Lão Nhân", title: "Cập Nhật Thế Giới", roleId: "PhapTu", isFemale: false, x: cx + 145, y: cy - 110, trim: "#5ee8ff" },
      { id: "vanbao", name: "Tô Vân Ninh", title: "Chủ Vạn Bảo Các", roleId: "LinhTu", isFemale: true, customSprite: "/assets/sprites/NPC_ToVanNinh_front.png", x: cx - 230, y: cy + 75, trim: "#ffd45e" },
      { id: "vodai", name: "Võ Đài Sứ Giả", title: "Bang Hội & PK", roleId: "DaoTu", isFemale: false, x: cx + 235, y: cy + 75, trim: "#ff7a4d" },
    ];

    // 2 Interactive Training Dummies (Mộc Nhân) right on the Imperial Courtyard!
    dummies = [
      { id: "dum_1", name: "Mộc Nhân - Thái Cực", x: cx + 115, y: cy + 36, flashT: 0, paralyze: 0, maxHp: 999999, hp: 999999 },
      { id: "dum_2", name: "Mộc Nhân - Luyện Chiêu", x: cx - 115, y: cy + 36, flashT: 0, paralyze: 0, maxHp: 999999, hp: 999999 },
    ];

    // 5 Lively AI Fellow Cultivators in Thanh Vân Hoàng Thành spaced cleanly around the courtyard!
    const peerDefs = [
      { name: "Tô Thanh Loan", roleId: "KiemTu", isFemale: true, guild: "Thanh Vân", guildColor: "#57e0f5", realm: "Kim Đan Sơ Kỳ", x: cx - 210, y: cy - 30, med: true, wings: true },
      { name: "Viêm Đế [Ma]", roleId: "DaoTu", isFemale: false, guild: "Huyết Sát", guildColor: "#ff5560", realm: "Hóa Thần", x: cx + 215, y: cy - 22, med: false, wings: true },
      { name: "Mạc Vô Tình", roleId: "PhapTu", isFemale: false, guild: "Huyền Thiên", guildColor: "#ffd45e", realm: "Trúc Cơ Đỉnh", x: cx - 95, y: cy + 148, med: false, wings: false },
      { name: "Đông Hải Long Nữ", roleId: "LinhTu", isFemale: true, guild: "Cửu U", guildColor: "#c975ff", realm: "Nguyên Anh", x: cx + 102, y: cy + 148, med: true, wings: true },
      { name: "Lý Trường Phong", roleId: "TheTu", isFemale: false, guild: "Thanh Vân", guildColor: "#57e0f5", realm: "Luyện Khí T9", x: cx, y: cy - 172, med: false, wings: false },
    ];
    aiPeers = peerDefs.map((p, idx) => ({
      ...p, homeX: p.x, homeY: p.y, tx: p.x, ty: p.y, dir: idx % 2 ? "left" : "right",
      moving: false, waitT: 1 + idx * 0.7, atkAnim: 0, phase: idx * 1.1,
    }));

    // 38 Open-World Monsters + 5 Biome Bosses
    monsters = [];
    for (let b = 1; b <= 5; b++) {
      const bm = DATA.BIOMES[b];
      const count = b === 5 ? 6 : 8;
      for (let i = 0; i < count; i++) {
        const pt = world.findSafeSpotInBiome(b);
        monsters.push(makeMonster(bm, pt.x, pt.y, false));
      }
      const bp = world.biomeCenters[b];
      monsters.push(makeMonster(bm, bp.x + 70, bp.y - 30, true));
    }
    drops = [];
    projectiles = [];
    vfxList = [];
  }

  function makeMonster(bm, x, y, isBoss, pkOpts = null) {
    const lv = pkOpts ? Math.max(hero.level, bm.minLv) : bm.minLv + Math.floor(Math.random() * 24);
    const maxHp = Math.round(bm.hp * (isBoss ? 5.2 : 1) * (pkOpts ? 1.5 : 1));
    return {
      uid: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      biomeId: bm.id, kind: bm.mob,
      name: pkOpts ? pkOpts.name : (isBoss ? bm.bossName : bm.mobName),
      level: lv, isBoss, isPkRival: Boolean(pkOpts),
      roleId: pkOpts?.roleId || "DaoTu", isFemale: pkOpts?.isFemale || false, guildColor: pkOpts?.guildColor || "#ff5560",
      x, y, homeX: x, homeY: y,
      hp: maxHp, maxHp, atk: Math.round(bm.atk * (isBoss ? 1.75 : 1)),
      exp: Math.round(bm.exp * (isBoss ? 4.5 : 1)),
      gold: Math.round(bm.gold * (isBoss ? 4.2 : 1)),
      minR: bm.minR, maxR: bm.maxR,
      flipX: false, moving: false, flashT: 0, atkCd: 0.9, atkAnim: 0, paralyze: 0,
      phase: Math.random() * 6, dead: false, respawnT: 0,
    };
  }

  // ==================== TOASTS, CHAT & FLOATING TEXT ====================
  function showToast(msg) {
    const stack = $("toastStack");
    const el = document.createElement("div");
    el.className = "toast-item";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; setTimeout(() => el.remove(), 220); }, 2500);
  }

  function addChat(ch, who, msg, color = "#69dcff") {
    chatHistory.push({ ch, who, msg, color });
    if (chatHistory.length > 60) chatHistory.shift();
    renderChat();
  }

  function renderChat() {
    const log = $("chatLog");
    const list = activeChatChannel === "Tất cả" ? chatHistory : chatHistory.filter((c) => c.ch === activeChatChannel);
    log.innerHTML = list.slice(-24).map((c) => {
      const chColor = c.ch === "Hệ thống" ? "#ffd45e" : (c.ch === "Bang" ? "#52e89d" : (c.ch === "Khu" ? "#b8c7e0" : "#5ee8ff"));
      const whoHtml = c.who ? `<b style="color:${c.color}">${escapeHtml(c.who)}:</b> ` : "";
      return `<div class="chat-line"><span class="chat-ch" style="color:${chColor}">[${c.ch}]</span>${whoHtml}${escapeHtml(c.msg)}</div>`;
    }).join("");
    log.scrollTop = log.scrollHeight;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function addFloat(x, y, text, color = "#fff", big = false) {
    floatTexts.push({ x, y, text, color, big, vy: big ? -48 : -34, life: big ? 1.1 : 0.85, maxLife: big ? 1.1 : 0.85 });
  }

  // ==================== DPS METER TRACKER ====================
  function recordDps(targetName, skillName, dmg) {
    const now = performance.now();
    if (now - dpsState.lastHitTime > 12000 || dpsState.startTime === 0) {
      dpsState.startTime = now;
      dpsState.totalDmg = 0;
      dpsState.bySkill = {};
    }
    dpsState.lastHitTime = now;
    dpsState.targetName = targetName;
    dpsState.totalDmg += dmg;
    dpsState.bySkill[skillName] = (dpsState.bySkill[skillName] || 0) + dmg;
    renderDpsMeter();
  }

  function renderDpsMeter() {
    $("dpsTargetName").textContent = dpsState.targetName;
    $("dpsTotal").textContent = dpsState.totalDmg.toLocaleString("vi-VN");
    const elapsed = Math.max(1, (performance.now() - dpsState.startTime) / 1000);
    const rate = dpsState.totalDmg > 0 ? Math.round(dpsState.totalDmg / elapsed) : 0;
    $("dpsRate").textContent = `${rate.toLocaleString("vi-VN")}/s`;

    const entries = Object.entries(dpsState.bySkill).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const box = $("dpsSkillRows");
    if (!entries.length) {
      box.innerHTML = `<div class="dps-empty">Đánh Mộc Nhân hoặc quái để đo DPS kỹ năng...</div>`;
      return;
    }
    box.innerHTML = entries.map(([name, val]) => {
      const pct = Math.max(2, Math.round((val / Math.max(1, dpsState.totalDmg)) * 100));
      return `<div class="dps-row">
        <div class="dps-row-fill" style="width:${pct}%"></div>
        <span>${escapeHtml(name)}</span>
        <span><b>${val.toLocaleString("vi-VN")}</b> (${pct}%)</span>
      </div>`;
    }).join("");
  }

  // ==================== COMBAT, SKILLS & VFX ====================
  function findNearestTarget(range = 280) {
    let best = null, bestD = range;
    for (const m of monsters) {
      if (m.dead) continue;
      const d = Math.hypot(m.x - hero.x, m.y - hero.y);
      if (d < bestD) { bestD = d; best = { kind: "monster", ent: m }; }
    }
    for (const dum of dummies) {
      const d = Math.hypot(dum.x - hero.x, dum.y - hero.y);
      if (d < bestD) { bestD = d; best = { kind: "dummy", ent: dum }; }
    }
    if (hero.pkMode) {
      for (const rp of remotePlayers.values()) {
        const d = Math.hypot(rp.x - hero.x, rp.y - hero.y);
        if (d < bestD) { bestD = d; best = { kind: "remote", ent: rp }; }
      }
    }
    return best;
  }

  function applyDamageToEntity(targetObj, rawDmg, skillName, addParalyze = 0) {
    const st = calcStats();
    const isCrit = Math.random() < st.crit;
    let dmg = Math.round(rawDmg * (isCrit ? 1.65 : 1) * (0.94 + Math.random() * 0.12));

    if (targetObj.kind === "dummy") {
      const dum = targetObj.ent;
      if (addParalyze > 0) dum.paralyze = Math.min(8, (dum.paralyze || 0) + addParalyze);
      dmg = Math.round(dmg * (1 + (dum.paralyze || 0) * 0.05));
      dum.flashT = 0.22;
      spawnHitSparks(dum.x, dum.y - 34, isCrit ? "#ffdf5e" : getRole().color, isCrit ? 12 : 7);
      addFloat(dum.x + (Math.random() - 0.5) * 20, dum.y - 54, isCrit ? `BẠO ${dmg}!` : `-${dmg}`, isCrit ? "#ffdf5e" : "#ffffff", isCrit);
      if (addParalyze > 0) addFloat(dum.x, dum.y - 72, `Tê Liệt ×${dum.paralyze}`, "#cfa2ff", false);
      recordDps(dum.name, skillName, dmg);
      bumpCombo();
      advanceQuest("dummy", 1);
      if (hero.onboardStep === 0) { hero.onboardStep = 1; updateOnboardingUI(); showToast("✓ Hoàn thành Bước 1/4: Thử Kiếm Mộc Nhân!"); }
      AUDIO.hit();
      return;
    }

    if (targetObj.kind === "remote") {
      const rp = targetObj.ent;
      NET.send({ type: "pvpHit", targetId: rp.id, dmg });
      addFloat(rp.x, rp.y - 52, `PK -${dmg}`, "#ff5560", true);
      recordDps(`[PK] ${rp.name}`, skillName, dmg);
      bumpCombo();
      AUDIO.hit();
      return;
    }

    // Monster / Boss / World Boss / Tower Boss
    const m = targetObj.ent;
    if (m.dead) return;
    if (addParalyze > 0) m.paralyze = Math.min(8, (m.paralyze || 0) + addParalyze);
    dmg = Math.round(dmg * (1 + (m.paralyze || 0) * 0.05));
    m.hp -= dmg;
    m.flashT = 0.18;
    // Crisp 2D impact knockback & luminous sparks!
    const kb = m.isBoss ? 5 : 16;
    const kang = Math.atan2(m.y - hero.y, m.x - hero.x);
    if (!world.isBlocked(m.x + Math.cos(kang) * kb, m.y + Math.sin(kang) * kb)) {
      m.x += Math.cos(kang) * kb; m.y += Math.sin(kang) * kb;
    }
    spawnHitSparks(m.x, m.y - 36, isCrit ? "#ffdf5e" : getRole().color, isCrit ? 14 : 8);
    if (m.isServerWorldBoss) {
      if (NET.connected) NET.send({ type: "worldBossHit", dmg });
      advanceQuest("worldboss_dmg", dmg);
    }
    addFloat(m.x + (Math.random() - 0.5) * 18, m.y - 54, isCrit ? `BẠO ${dmg}!` : `-${dmg}`, isCrit ? "#ffdf5e" : "#ffffff", isCrit);
    recordDps(m.name, skillName, dmg);
    bumpCombo();
    AUDIO.hit();

    if (m.hp <= 0) {
      m.dead = true;
      m.respawnT = (m.isPkRival || m.towerFloor || m.isServerWorldBoss) ? 9999 : (m.isBoss ? 32 : 12);
      if (m.towerFloor) {
        if (m.towerFloor > hero.towerBest) hero.towerBest = m.towerFloor;
        advanceQuest("tower", 1);
        if (m.towerFloor >= 3) advanceQuest("tower3", 1);
        showToast(`🏆 VƯỢT THÀNH CÔNG THÁP THÍ LUYỆN TẦNG ${m.towerFloor}/10!`);
      }
      onMonsterKilled(m);
    }
  }

  function bumpCombo() {
    hero.combo += 1;
    hero.comboT = 4.2;
    const cp = $("comboPill");
    cp.classList.remove("hidden");
    $("comboNum").textContent = hero.combo;
  }

  function onMonsterKilled(m) {
    const guild = getGuild();
    const goldGain = Math.round(m.gold * (1 + (guild?.goldPct || 0)));
    hero.gold += goldGain;
    gainExp(m.exp);
    hero.qi = Math.min(hero.qiMax, hero.qi + (m.isBoss ? 6 : 2));
    addFloat(m.x, m.y - 60, `+${m.exp} EXP • +${goldGain}◈`, "#52e89d", false);
    if (m.isPkRival) {
      hero.pkKills += 1;
      showToast(`⚔ Chiến thắng PK hạ ${m.name}! (+1 PK Kill)`);
      advanceQuest("pk_or_kill", 1);
    }
    advanceQuest(m.isBoss ? "boss" : "kill", 1);
    if (!m.isPkRival) advanceQuest("pk_or_kill", 1);

    // 32% chance to drop an NPC Affinity Gift!
    if (Math.random() < (m.isBoss ? 0.75 : 0.32)) {
      const gf = STORY.GIFTS[Math.floor(Math.random() * STORY.GIFTS.length)];
      if (addGiftItem(gf.id, 1)) addFloat(m.x, m.y - 78, `+ Quà [${gf.name}]`, "#ff9ce6", false);
    }

    // Drop equipment orb on ground!
    if (m.isBoss || m.isPkRival || Math.random() < 0.52) {
      const rar = m.isBoss ? Math.min(5, m.maxR) : (m.minR + Math.floor(Math.random() * (m.maxR - m.minR + 1)));
      const slot = DATA.EQUIP_SLOTS[Math.floor(Math.random() * DATA.EQUIP_SLOTS.length)].key;
      const item = DATA.makeEquip(slot, rar, m.level, hero.roleId, hero.isFemale, guild);
      drops.push({ x: m.x + (Math.random() - 0.5) * 24, y: m.y + (Math.random() - 0.5) * 16, item, life: 45 });
    }
    saveGame();
  }

  function gainExp(amt) {
    hero.exp += amt;
    while (hero.exp >= hero.expNext && hero.level < 750) {
      hero.exp -= hero.expNext;
      hero.level += 1;
      hero.potPoints += 3;
      hero.expNext = Math.round(hero.expNext * 1.14 + 45);
      const st = calcStats();
      hero.hp = st.maxHp; hero.mp = st.maxMp;
      AUDIO.levelUp();
      addFloat(hero.x, hero.y - 68, `THĂNG CẤP ${DATA.formatLevel(hero.level)}!`, "#ffd45e", true);
      vfxList.push({ type: "ring", x: hero.x, y: hero.y - 16, r: 10, maxR: 92, color: "#ffd45e", life: 0.55, maxLife: 0.55 });
    }
  }

  function castBasicAttack() {
    if (hero.dead || hero.basicCd > 0) return;
    hero.meditating = false;
    hero.basicCd = 0.28;
    hero.atkAnim = 0.24;
    const role = getRole();
    const st = calcStats();
    hero.mp = Math.min(st.maxMp, hero.mp + Math.round(st.maxMp * 0.04));
    AUDIO.slash(1);

    const tgt = findNearestTarget(115);
    let ang = dirToAngle(hero.dir);
    if (tgt) {
      ang = Math.atan2(tgt.ent.y - hero.y, tgt.ent.x - hero.x);
      faceToward(tgt.ent.x, tgt.ent.y);
      applyDamageToEntity(tgt, st.atk * 1.0, "Đánh Thường", 0);
    }
    vfxList.push({ type: "arc", x: hero.x, y: hero.y - 18, ang, r: 58, color: role.color, life: 0.22, maxLife: 0.22 });
  }

  function castSkill(idx) {
    if (hero.dead) return;
    const role = getRole();
    const sk = role.skills[idx];
    if (!sk) return;
    if (hero.cds[idx] > 0) { showToast(`${sk.name} đang hồi (${hero.cds[idx].toFixed(1)}s)`); return; }
    if (hero.mp < sk.mp) { showToast("Chân Nguyên không đủ! Bấm [E] uống Tụ Linh Đan"); return; }

    hero.meditating = false;
    const rune = DATA.LINH_VAN.find((r) => r.id === hero.skillRunes[idx]) || DATA.LINH_VAN[0];
    const skLv = hero.skillLevels[idx] || 1;
    const cd = Math.max(0.8, sk.cd * (1 - rune.cdMult));
    const st = calcStats();
    let dmgBase = st.atk * sk.mult * (1 + (skLv - 1) * 0.14 + rune.dmgMult);
    const paraAdd = (rune.stun ? 1 : 0) + (sk.type === "thunder" ? 2 : (sk.type === "rain" ? 1 : 0));

    // Check 3-Skill Combo Resonance via TVK_ENGINE (1->3->5, 4->5->6, 2->1->3)
    if (comboResonance) {
      const res = comboResonance.recordCast(idx + 1);
      if (res) {
        dmgBase *= (1 + res.bonusMult);
        showToast(`✦ CỘNG HƯỞNG CHIÊU THỨC: ${res.name} (+${Math.round(res.bonusMult * 100)}% ST)!`);
        addFloat(hero.x, hero.y - 88, `✦ ${res.name.toUpperCase()}!`, res.color || "#ffd45e", true);
        vfxList.push({ type: "ring", x: hero.x, y: hero.y - 16, r: 14, maxR: 135, color: res.color || "#ffd45e", life: 0.55, maxLife: 0.55 });
      }
    }

    hero.mp -= sk.mp;
    hero.cds[idx] = cd;
    hero.atkAnim = 0.3;

    // Pick target location (nearest target or ahead of hero)
    const near = findNearestTarget(260);
    const tx = near ? near.ent.x : hero.x + Math.cos(dirToAngle(hero.dir)) * 120;
    const ty = near ? near.ent.y : hero.y + Math.sin(dirToAngle(hero.dir)) * 120;
    faceToward(tx, ty);
    const ang = Math.atan2(ty - hero.y, tx - hero.x);

    // Broadcast VFX to online multiplayer peers!
    NET.send({ type: "skillVfx", skillIdx: idx, x: hero.x, y: hero.y, fx: tx, fy: ty, color: role.color });

    // Trigger authentic HD-2D skill effects
    spawnSkillVfx(sk.type, hero.x, hero.y, tx, ty, ang, role.color);

    if (sk.type === "rain") {
      AUDIO.skill(1);
      hitTargetsInRadius(tx, ty, 110, dmgBase, sk.name, paraAdd);
    } else if (sk.type === "proj") {
      AUDIO.skill(2);
      for (const spread of [-0.22, 0, 0.22]) {
        projectiles.push({
          x: hero.x, y: hero.y - 16, vx: Math.cos(ang + spread) * 440, vy: Math.sin(ang + spread) * 440,
          color: role.color, dmg: dmgBase * 0.65, skillName: sk.name, paraAdd, life: 0.72, hitSet: new Set(),
        });
      }
    } else if (sk.type === "arc") {
      AUDIO.skill(3);
      hitTargetsInRadius(hero.x + Math.cos(ang) * 58, hero.y + Math.sin(ang) * 58, 108, dmgBase, sk.name, paraAdd);
    } else if (sk.type === "orbit") {
      AUDIO.skill(4);
      hero.orbitTimer = 6.2;
      hero.orbitTick = 0;
      showToast(`✦ Kích hoạt ${sk.name} (6s)!`);
    } else if (sk.type === "thunder") {
      AUDIO.thunder();
      shakeT = 0.26; shakeMag = 5;
      hitTargetsInRadius(tx, ty, 132, dmgBase, sk.name, paraAdd);
    } else if (sk.type === "ult") {
      AUDIO.thunder();
      shakeT = 0.42; shakeMag = 8;
      hitTargetsInRadius(tx, ty, 175, dmgBase, sk.name, paraAdd + 1);
      addFloat(hero.x, hero.y - 76, `✦ ${sk.name.toUpperCase()}!`, "#ffd45e", true);
    }

    if (role.id === "LinhTu") hero.hp = Math.min(st.maxHp, hero.hp + Math.round(st.maxHp * 0.04));
  }

  function spawnSkillVfx(type, ox, oy, tx, ty, ang, color) {
    if (type === "rain") {
      for (let i = 0; i < 8; i++) {
        vfxList.push({
          type: "fallingBlade", x: tx + (Math.random() - 0.5) * 130, y: ty + (Math.random() - 0.5) * 80,
          color: i % 2 ? "#ffd45e" : color, delay: i * 0.04, life: 0.48, maxLife: 0.48,
        });
      }
      vfxList.push({ type: "ring", x: tx, y: ty, r: 16, maxR: 112, color: "#ffd45e", life: 0.45, maxLife: 0.45 });
    } else if (type === "arc") {
      vfxList.push({ type: "arc", x: ox, y: oy - 16, ang, r: 102, color, life: 0.32, maxLife: 0.32 });
      vfxList.push({ type: "arc", x: ox, y: oy - 16, ang: ang + 0.12, r: 84, color: "#ffd45e", life: 0.28, maxLife: 0.28 });
    } else if (type === "thunder") {
      vfxList.push({ type: "baguaBlast", x: tx, y: ty, r: 120, color: "#b67aff", life: 0.72, maxLife: 0.72 });
      for (let i = 0; i < 4; i++) {
        vfxList.push({ type: "bolt", x: tx + (Math.random() - 0.5) * 90, y: ty + (Math.random() - 0.5) * 50, color: "#7ceeff", life: 0.38, maxLife: 0.38 });
      }
    } else if (type === "ult") {
      vfxList.push({ type: "baguaBlast", x: tx, y: ty, r: 168, color: "#ffd45e", life: 0.92, maxLife: 0.92 });
      for (let i = 0; i < 14; i++) {
        vfxList.push({
          type: "fallingBlade", x: tx + (Math.random() - 0.5) * 220, y: ty + (Math.random() - 0.5) * 130,
          color: i % 3 === 0 ? "#ffd45e" : (i % 3 === 1 ? color : "#ffffff"), delay: i * 0.03, life: 0.6, maxLife: 0.6,
        });
      }
    } else if (type === "proj") {
      vfxList.push({ type: "ring", x: ox, y: oy - 12, r: 8, maxR: 48, color, life: 0.25, maxLife: 0.25 });
    }
  }

  function hitTargetsInRadius(cx, cy, rad, dmg, skillName, paraAdd) {
    for (const dum of dummies) {
      if (Math.hypot(dum.x - cx, dum.y - cy) <= rad) applyDamageToEntity({ kind: "dummy", ent: dum }, dmg, skillName, paraAdd);
    }
    for (const m of monsters) {
      if (!m.dead && Math.hypot(m.x - cx, m.y - cy) <= rad) applyDamageToEntity({ kind: "monster", ent: m }, dmg, skillName, paraAdd);
    }
    if (hero.pkMode) {
      for (const rp of remotePlayers.values()) {
        if (Math.hypot(rp.x - cx, rp.y - cy) <= rad) applyDamageToEntity({ kind: "remote", ent: rp }, dmg, skillName, paraAdd);
      }
    }
  }

  function spawnHitSparks(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 140;
      hitSparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 20, color, size: 2.5 + Math.random() * 2.5, life: 0.34, maxLife: 0.34 });
    }
  }

  function useDash() {
    if (hero.dead || hero.dashCd > 0) return;
    hero.meditating = false;
    hero.dashCd = 2.0;
    const ang = dirToAngle(hero.dir);
    for (let step = 0; step < 5; step++) {
      const nx = hero.x + Math.cos(ang) * 28, ny = hero.y + Math.sin(ang) * 28;
      if (!world.isBlocked(nx, ny)) {
        afterimages.push({ x: hero.x, y: hero.y, dir: hero.dir, roleId: hero.roleId, isFemale: hero.isFemale, life: 0.36 - step * 0.04, maxLife: 0.36 });
        vfxList.push({ type: "ring", x: hero.x, y: hero.y - 16, r: 8, maxR: 30, color: "#5ee8ff", life: 0.24, maxLife: 0.24 });
        hero.x = nx; hero.y = ny;
      }
    }
    AUDIO.slash(3);
  }

  function useTalisman() {
    if (hero.dead || hero.talismanCd > 0) return;
    const item = hero.bag.find((x) => x.kind === "consumable" && x.id === "phudanh");
    if (!item || item.qty <= 0) { showToast("Hết Lôi Kiếm Phù! Mua thêm tại Vạn Bảo Các"); return; }
    item.qty -= 1;
    if (item.qty <= 0) hero.bag.splice(hero.bag.indexOf(item), 1);
    hero.talismanCd = 3.0;
    const st = calcStats();
    AUDIO.thunder();
    spawnSkillVfx("thunder", hero.x, hero.y, hero.x, hero.y, 0, "#ffd45e");
    hitTargetsInRadius(hero.x, hero.y, 155, st.atk * 2.1, "Lôi Kiếm Phù", 2);
    refreshHotbarCounts();
  }

  function useQuickPotion(id) {
    if (hero.dead) return;
    const idx = hero.bag.findIndex((x) => x.kind === "consumable" && x.id === id);
    if (idx < 0) { showToast("Không còn đan dược này trong Hành Trang!"); return; }
    const item = hero.bag[idx];
    const st = calcStats();
    if (id === "hoihuyet") {
      const heal = Math.round(st.maxHp * 0.6);
      hero.hp = Math.min(st.maxHp, hero.hp + heal);
      addFloat(hero.x, hero.y - 54, `+${heal} HP`, "#52e89d", false);
    } else if (id === "hoilinh") {
      hero.mp = st.maxMp;
      addFloat(hero.x, hero.y - 54, `+ĐẦY LINH LỰC`, "#5ee8ff", false);
    } else if (id === "tukhi") {
      hero.qi = Math.min(hero.qiMax, hero.qi + 12);
      gainExp(120);
      addFloat(hero.x, hero.y - 54, `+12 Chu Thiên!`, "#ffd45e", true);
    } else if (id === "kiemy") {
      hero.bonusAtk += 15;
      showToast("✦ Hấp thụ Kiếm Ý Tiên Phù: +15 Công Kích vĩnh viễn!");
    }
    item.qty -= 1;
    if (item.qty <= 0) hero.bag.splice(idx, 1);
    AUDIO.loot();
    refreshHotbarCounts();
    if (activeModal === "bag") renderBagModal();
  }

  function toggleMeditation() {
    if (hero.dead) return;
    hero.meditating = !hero.meditating;
    if (hero.meditating) {
      hero.autoCombat = false;
      moveTarget = null;
      showToast("☯ Ngồi Thiền Cảm Khí — đang hấp thụ thiên địa linh khí...");
      if (hero.onboardStep === 1) { hero.onboardStep = 2; updateOnboardingUI(); }
    }
    updateHotbarToggles();
  }

  function attemptBreakthrough() {
    if (hero.qi < hero.qiMax) { showToast(`Cần đủ ${hero.qiMax}/${hero.qiMax} Chu Thiên Cảm Khí để Độ Kiếp!`); return; }
    if (hero.realmIdx >= DATA.REALMS.length - 1) { showToast("Đã đạt cảnh giới tối cao Đại La Kim Tiên!"); return; }
    hero.qi = 0;
    hero.realmIdx += 1;
    hero.potPoints += 6;
    const st = calcStats();
    hero.hp = st.maxHp; hero.mp = st.maxMp;
    AUDIO.thunder();
    shakeT = 0.45; shakeMag = 7;
    spawnSkillVfx("thunder", hero.x, hero.y, hero.x, hero.y, 0, "#ffd45e");
    addFloat(hero.x, hero.y - 76, `⚡ ĐỘ KIẾP: ${DATA.REALMS[hero.realmIdx]}!`, "#ffd45e", true);
    addChat("Hệ thống", "", `Đạo hữu ${hero.name} vừa vượt qua Thiên Lôi Độ Kiếp, tấn thăng [${DATA.REALMS[hero.realmIdx]}]!`, "#ffd45e");
    advanceQuest("breakthrough", 1);
    saveGame();
    if (activeModal === "cult") renderCultModal();
  }

  function matchesQuestType(qType, evType) {
    if (qType === evType) return true;
    if (qType === "dummy_or_kill" && (evType === "dummy" || evType === "kill")) return true;
    if (qType === "kill" && evType === "boss") return true;
    return false;
  }

  function advanceQuest(type, n) {
    // 1. Advance active Main Story Quest (5 Chapters, 10 Quests)
    if (!hero.mainStoryDone) {
      const q = QUESTS[hero.questIdx];
      if (q && matchesQuestType(q.type, type)) {
        hero.questCount += n;
        if (hero.questCount >= q.need) {
          hero.gold += q.rewardGold;
          gainExp(q.rewardExp);
          if (q.rewardEquip && hero.bag.length < 40) {
            const eq = DATA.makeEquip(q.rewardEquip.slot, q.rewardEquip.rarity, Math.max(hero.level, 350), hero.roleId, hero.isFemale, getGuild());
            eq.name = q.rewardEquip.name;
            hero.bag.push(eq);
          }
          showToast(`✦ Hoàn thành Chính Tuyến [${q.title}] (+${q.rewardGold}◈, +${q.rewardExp} EXP)!`);
          if (q.npc && q.rewardAffinity) addAffinity(q.npc, q.rewardAffinity, "Chính Tuyến");
          if (hero.questIdx < QUESTS.length - 1) {
            hero.questIdx += 1; hero.questCount = 0;
          } else {
            hero.mainStoryDone = true;
            addChat("Hệ thống", "", `🏆 CHÚC MỪNG! Đạo hữu ${hero.name} đã hoàn tất cả 5 Chương Chính Tuyến Cửu Thiên Nghịch Mệnh!`, "#ffd45e");
          }
          AUDIO.levelUp();
        }
      }
    }

    // 2. Advance ALL unlocked Hidden Affinity Quests!
    if (!hero.hiddenProg) hero.hiddenProg = {};
    if (!hero.hiddenDone) hero.hiddenDone = {};
    for (const hq of STORY.HIDDEN_QUESTS) {
      if (hero.hiddenDone[hq.id]) continue;
      if (getNpcAffinity(hq.npc) < hq.reqAffinity) continue;
      if (!matchesQuestType(hq.type, type)) continue;
      const prev = hero.hiddenProg[hq.id] || 0;
      const cur = Math.min(hq.need, prev + n);
      hero.hiddenProg[hq.id] = cur;
      if (prev < hq.need && cur >= hq.need) {
        AUDIO.levelUp();
        showToast(`🗝 Đủ điều kiện trả Nhiệm Vụ Ẩn: ${hq.title}! Mở [J] nhận thưởng!`);
      }
    }
    updateQuestUI();
    if (activeModal === "story") renderStoryModal();
  }

  function claimHiddenQuest(hqId) {
    const hq = STORY.HIDDEN_QUESTS.find((x) => x.id === hqId);
    if (!hq || hero.hiddenDone[hqId]) return;
    if (getNpcAffinity(hq.npc) < hq.reqAffinity) { showToast("Chưa đủ Độ Hảo Cảm!"); return; }
    if ((hero.hiddenProg[hqId] || 0) < hq.need) { showToast("Chưa hoàn thành mục tiêu nhiệm vụ ẩn!"); return; }

    hero.hiddenDone[hqId] = true;
    const b = hq.bonus || {};
    if (b.gold) hero.gold += b.gold;
    if (b.exp) gainExp(b.exp);
    if (b.atk) hero.bonusAtk += b.atk;
    if (b.hp) { hero.bonusHp = (hero.bonusHp || 0) + b.hp; }
    if (b.pot) hero.potPoints += b.pot;
    if (b.item) addConsumable(b.item.id, b.item.qty);
    if (b.equip && hero.bag.length < 40) {
      const eq = DATA.makeEquip(b.equip.slot, b.equip.rarity, Math.max(hero.level, 220), hero.roleId, hero.isFemale, getGuild());
      eq.name = b.equip.name;
      hero.bag.push(eq);
    }
    if (hero.activeHiddenId === hqId) hero.activeHiddenId = null;
    AUDIO.levelUp();
    showToast(`🏆 Hoàn thành Nhiệm Vụ Ẩn [${hq.title}]: ${hq.rewardText}!`);
    addChat("Hệ thống", "", `🗝 Đạo hữu ${hero.name} vừa giải mã thành công Nhiệm Vụ Ẩn [${hq.title}]!`, "#ff82cf");
    saveGame();
    updateQuestUI();
    if (activeModal === "story") renderStoryModal();
  }

  function dirToAngle(d) { return d === "right" ? 0 : d === "left" ? Math.PI : d === "up" ? -Math.PI / 2 : Math.PI / 2; }
  function faceToward(x, y) {
    const dx = x - hero.x, dy = y - hero.y;
    hero.dir = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? "right" : "left") : (dy >= 0 ? "down" : "up");
  }

  // ==================== UPDATE LOOP ====================
  function update(dt) {
    animT += dt;
    if (engineRT) engineRT.tick(dt, { x: hero.x, y: hero.y });
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    if (hero.atkAnim > 0) hero.atkAnim = Math.max(0, hero.atkAnim - dt);
    if (hero.flashT > 0) hero.flashT = Math.max(0, hero.flashT - dt);
    if (hero.dashCd > 0) hero.dashCd = Math.max(0, hero.dashCd - dt);
    if (hero.basicCd > 0) hero.basicCd = Math.max(0, hero.basicCd - dt);
    if (hero.talismanCd > 0) hero.talismanCd = Math.max(0, hero.talismanCd - dt);
    for (let i = 0; i < 6; i++) if (hero.cds[i] > 0) hero.cds[i] = Math.max(0, hero.cds[i] - dt);

    if (hero.comboT > 0) {
      hero.comboT -= dt;
      if (hero.comboT <= 0) { hero.combo = 0; $("comboPill").classList.add("hidden"); }
    }

    const st = calcStats();

    // Lục Kiếm Hộ Thân orbiting blades damage tick!
    if (hero.orbitTimer > 0) {
      hero.orbitTimer -= dt;
      hero.orbitTick -= dt;
      if (hero.orbitTick <= 0) {
        hero.orbitTick = 0.45;
        const sk = getRole().skills[3];
        hitTargetsInRadius(hero.x, hero.y, 118, st.atk * 0.65, sk.name, 0);
      }
    }

    // Meditation Cảm Khí 36 Chu Thiên regeneration
    if (hero.meditating && !hero.dead) {
      const rate = getBreath().qiRate;
      hero.qi = Math.min(hero.qiMax, hero.qi + dt * 2.4 * rate);
      hero.hp = Math.min(st.maxHp, hero.hp + st.maxHp * 0.08 * dt);
      hero.mp = Math.min(st.maxMp, hero.mp + st.maxMp * 0.14 * dt);
      if (hero.qi >= hero.qiMax && Math.floor(animT * 2) % 6 === 0 && !activeModal) {
        // gentle subtle glow only
      }
    } else if (!hero.dead) {
      hero.mp = Math.min(st.maxMp, hero.mp + st.maxMp * 0.035 * dt);
      if (world.getBiomeAt(hero.x, hero.y).id === 0) {
        hero.hp = Math.min(st.maxHp, hero.hp + st.maxHp * 0.04 * dt);
      }
    }

    // Player Movement (Keyboard WASD / Click-to-Move / Auto-Combat)
    let vx = 0, vy = 0;
    if (!hero.dead && !activeModal && document.activeElement?.tagName !== "INPUT") {
      if (keys["KeyW"] || keys["ArrowUp"]) vy -= 1;
      if (keys["KeyS"] || keys["ArrowDown"]) vy += 1;
      if (keys["KeyA"] || keys["ArrowLeft"]) vx -= 1;
      if (keys["KeyD"] || keys["ArrowRight"]) vx += 1;
    }

    if (vx !== 0 || vy !== 0) {
      hero.meditating = false;
      moveTarget = null;
      const len = Math.hypot(vx, vy);
      vx = (vx / len) * st.spd; vy = (vy / len) * st.spd;
    } else if (hero.autoCombat && !hero.dead) {
      const tgt = findNearestTarget(460);
      if (tgt) {
        const dx = tgt.ent.x - hero.x, dy = tgt.ent.y - hero.y, d = Math.hypot(dx, dy);
        if (d > 82) { vx = (dx / d) * st.spd; vy = (dy / d) * st.spd; }
        else {
          let cast = false;
          for (let i = 5; i >= 0; i--) {
            if (hero.cds[i] <= 0 && hero.mp >= getRole().skills[i].mp) { castSkill(i); cast = true; break; }
          }
          if (!cast) castBasicAttack();
        }
      }
    } else if (moveTarget && !hero.dead) {
      const dx = moveTarget.x - hero.x, dy = moveTarget.y - hero.y, d = Math.hypot(dx, dy);
      if (d < 12) moveTarget = null;
      else { vx = (dx / d) * st.spd; vy = (dy / d) * st.spd; }
    }

    hero.moving = (Math.abs(vx) > 1 || Math.abs(vy) > 1);
    if (hero.moving) {
      hero.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? "right" : "left") : (vy > 0 ? "down" : "up");
      const nx = hero.x + vx * dt, ny = hero.y + vy * dt;
      if (!world.isBlocked(nx, hero.y)) hero.x = nx;
      if (!world.isBlocked(hero.x, ny)) hero.y = ny;
    }

    // Smooth camera
    camX += (hero.x - camX) * Math.min(1, dt * 8);
    camY += (hero.y - camY) * Math.min(1, dt * 8);

    // Subtle flying sword afterimage trail while riding [V] & moving!
    if (hero.riding && hero.moving && Math.floor(animT * 18) !== Math.floor((animT - dt) * 18)) {
      afterimages.push({ x: hero.x, y: hero.y, dir: hero.dir, roleId: hero.roleId, isFemale: hero.isFemale, life: 0.24, maxLife: 0.24 });
    }
    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= dt;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }
    for (let i = hitSparks.length - 1; i >= 0; i--) {
      const sp = hitSparks[i];
      sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vx *= 0.92; sp.vy *= 0.92; sp.life -= dt;
      if (sp.life <= 0) hitSparks.splice(i, 1);
    }
    // Seamless Realm Zone Transition Toast!
    const curBm = world.getBiomeAt(hero.x, hero.y);
    if (curBm.id !== lastBiomeId) {
      lastBiomeId = curBm.id;
      showToast(`✦ Tiến vào khu vực: ${curBm.name} (${curBm.lvTag})`);
    }

    // Spirit Pet Follow & Auto-Attack!
    const petTargetX = hero.x + (hero.dir === "left" ? 42 : -42);
    const petTargetY = hero.y - 26;
    hero.petX += (petTargetX - hero.petX) * Math.min(1, dt * 5.5);
    hero.petY += (petTargetY - hero.petY) * Math.min(1, dt * 5.5);
    hero.petCd -= dt;
    if (!hero.dead && !hero.meditating && hero.petCd <= 0) {
      const petObj = DATA.PETS.find((p) => p.id === hero.petId) || DATA.PETS[0];
      const ptgt = findNearestTarget(240);
      if (ptgt) {
        hero.petCd = petObj.interval;
        const ang = Math.atan2(ptgt.ent.y - hero.petY, ptgt.ent.x - hero.petX);
        projectiles.push({
          x: hero.petX, y: hero.petY - 8, vx: Math.cos(ang) * 380, vy: Math.sin(ang) * 380,
          color: petObj.color, dmg: st.atk * petObj.atkPct, skillName: petObj.name,
          paraAdd: petObj.id === "dragon" ? 1 : 0, life: 0.7, hitSet: new Set(),
        });
        if (petObj.id === "phoenix") hero.hp = Math.min(st.maxHp, hero.hp + Math.round(st.maxHp * 0.03));
      }
    }

    // Update Boss Red AoE Telegraphs!
    for (let i = aoeWarnings.length - 1; i >= 0; i--) {
      const a = aoeWarnings[i];
      a.t += dt;
      if (a.t >= a.dur) {
        vfxList.push({ type: "baguaBlast", x: a.x, y: a.y, r: a.r, color: "#ff4d5a", life: 0.55, maxLife: 0.55 });
        AUDIO.thunder();
        if (Math.hypot(hero.x - a.x, hero.y - a.y) <= a.r) damageHero(a.dmg, a.srcName);
        aoeWarnings.splice(i, 1);
      }
    }
    for (let i = chatBubbles.length - 1; i >= 0; i--) {
      chatBubbles[i].life -= dt;
      if (chatBubbles[i].life <= 0) chatBubbles.splice(i, 1);
    }

    // Update Dummies
    for (const dum of dummies) { if (dum.flashT > 0) dum.flashT = Math.max(0, dum.flashT - dt); }

    // Update AI Fellow Cultivators in Hoàng Thành
    for (const p of aiPeers) {
      if (p.atkAnim > 0) p.atkAnim = Math.max(0, p.atkAnim - dt);
      if (p.med) continue;
      p.waitT -= dt;
      if (p.waitT <= 0) {
        p.tx = p.homeX + (Math.random() - 0.5) * 140;
        p.ty = p.homeY + (Math.random() - 0.5) * 100;
        p.waitT = 2.5 + Math.random() * 4;
      }
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
      if (d > 8) {
        p.moving = true;
        p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
        p.x += (dx / d) * 62 * dt; p.y += (dy / d) * 62 * dt;
      } else { p.moving = false; }
    }

    // Update Open-World Monsters & Bosses
    for (const m of monsters) {
      if (m.flashT > 0) m.flashT = Math.max(0, m.flashT - dt);
      if (m.atkAnim > 0) m.atkAnim = Math.max(0, m.atkAnim - dt);
      if (m.dead) {
        m.respawnT -= dt;
        if (m.respawnT <= 0 && !m.isPkRival) { m.dead = false; m.hp = m.maxHp; m.x = m.homeX; m.y = m.homeY; m.paralyze = 0; }
        continue;
      }
      const d = Math.hypot(hero.x - m.x, hero.y - m.y);
      if (!hero.dead && d < (m.isPkRival ? 440 : 250)) {
        m.flipX = hero.x < m.x;
        if (d > 48) {
          m.moving = true;
          const spd = m.isPkRival ? 115 : (m.isBoss ? 86 : 74);
          const nx = m.x + ((hero.x - m.x) / d) * spd * dt;
          const ny = m.y + ((hero.y - m.y) / d) * spd * dt;
          if (!world.isBlocked(nx, ny)) { m.x = nx; m.y = ny; }
        } else {
          m.moving = false;
          m.atkCd -= dt;
          if (m.atkCd <= 0) {
            m.atkCd = m.isBoss ? 1.15 : 1.25;
            m.atkAnim = 0.25;
            const dmg = Math.max(6, Math.round(m.atk - st.def * 0.45));
            if (m.isBoss && Math.random() < 0.38) {
              // Boss casts dodgeable Crimson AoE Telegraph Circle!
              aoeWarnings.push({ x: hero.x, y: hero.y, r: 78, t: 0, dur: 1.15, dmg: Math.round(dmg * 1.65), srcName: m.name });
              addFloat(m.x, m.y - 84, "⚠ CHIÊU LỚN — LƯỚT [SHIFT] NÉ!", "#ff6670", true);
            } else {
              damageHero(dmg, m.name);
            }
          }
        }
      } else {
        const hd = Math.hypot(m.homeX - m.x, m.homeY - m.y);
        if (hd > 18) { m.moving = true; m.x += ((m.homeX - m.x) / hd) * 52 * dt; m.y += ((m.homeY - m.y) / hd) * 52 * dt; }
        else m.moving = false;
      }
    }

    // Update Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      for (const dum of dummies) {
        if (!pr.hitSet.has(dum.id) && Math.hypot(dum.x - pr.x, dum.y - pr.y) < 34) {
          pr.hitSet.add(dum.id); applyDamageToEntity({ kind: "dummy", ent: dum }, pr.dmg, pr.skillName, pr.paraAdd);
        }
      }
      for (const m of monsters) {
        if (!m.dead && !pr.hitSet.has(m.uid) && Math.hypot(m.x - pr.x, m.y - pr.y) < (m.isBoss ? 44 : 28)) {
          pr.hitSet.add(m.uid); applyDamageToEntity({ kind: "monster", ent: m }, pr.dmg, pr.skillName, pr.paraAdd);
        }
      }
      if (pr.life <= 0) projectiles.splice(i, 1);
    }

    // Auto-pickup drops & chests
    for (let i = drops.length - 1; i >= 0; i--) {
      const dr = drops[i];
      dr.life -= dt;
      if (Math.hypot(dr.x - hero.x, dr.y - hero.y) < 52) {
        if (hero.bag.length < 40) {
          hero.bag.push(dr.item);
          AUDIO.loot();
          const rMeta = DATA.RARITIES[dr.item.rarity] || DATA.RARITIES[0];
          addFloat(hero.x, hero.y - 62, `+ ${dr.item.name}`, rMeta.color, dr.item.rarity >= 4);
          drops.splice(i, 1);
          saveGame();
          continue;
        }
      }
      if (dr.life <= 0) drops.splice(i, 1);
    }
    for (const ch of world.chests) {
      if (!ch.opened && Math.hypot(ch.x - hero.x, ch.y - hero.y) < 44) {
        ch.opened = true;
        const bm = DATA.BIOMES[ch.biomeId] || DATA.BIOMES[1];
        const eq = DATA.makeEquip(DATA.EQUIP_SLOTS[Math.floor(Math.random() * 6)].key, Math.min(5, bm.minR + 2), bm.minLv + 10, hero.roleId, hero.isFemale, getGuild());
        if (hero.bag.length < 40) hero.bag.push(eq);
        hero.gold += 140;
        AUDIO.levelUp();
        showToast(`✦ Mở Rương Bảo Vật nhận [${eq.name}] + 140 Linh Thạch!`);
        advanceQuest("chest", 1);
        saveGame();
      }
    }

    // Update VFX & Floating Texts
    for (let i = vfxList.length - 1; i >= 0; i--) {
      const v = vfxList[i];
      if (v.delay && v.delay > 0) { v.delay -= dt; continue; }
      v.life -= dt;
      if (v.life <= 0) vfxList.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.y += f.vy * dt; f.life -= dt;
      if (f.life <= 0) floatTexts.splice(i, 1);
    }

    // Periodic Thiên Cơ Auto-Update Open-World Event
    autoWorldEventTimer -= dt;
    if (autoWorldEventTimer <= 0) {
      autoWorldEventTimer = 95;
      triggerWorldEvent();
    }

    // Broadcast player state to WebSocket server at ~12Hz
    netSyncTimer -= dt;
    if (netSyncTimer <= 0 && NET.connected) {
      netSyncTimer = 0.085;
      NET.send({
        type: "state", x: Math.round(hero.x), y: Math.round(hero.y), dir: hero.dir,
        moving: hero.moving, meditating: hero.meditating, roleId: hero.roleId, isFemale: hero.isFemale,
        guild: getGuild()?.tag || "", guildColor: getGuild()?.color || "#57e0f5",
        level: hero.level, realm: DATA.REALMS[hero.realmIdx], power: st.power,
        pkMode: hero.pkMode, pkKills: hero.pkKills, hasWings: hasWings(),
        hp: Math.round(hero.hp), maxHp: st.maxHp,
      });
    }
  }

  function damageHero(dmg, srcName) {
    if (hero.dead) return;
    hero.hp -= dmg;
    hero.flashT = 0.2;
    hero.meditating = false;
    addFloat(hero.x, hero.y - 46, `-${dmg}`, "#ff5560", false);
    if (hero.hp <= 0) {
      hero.hp = 0; hero.dead = true; hero.autoCombat = false;
      addChat("Hệ thống", "", `Đạo hữu bị [${srcName}] đánh trọng thương!`, "#ff6670");
      openModal("dead");
    }
  }

  function triggerWorldEvent() {
    const bId = 1 + Math.floor(Math.random() * 5);
    const bm = DATA.BIOMES[bId];
    const pt = world.findSafeSpotInBiome(bId);
    monsters.push(makeMonster(bm, pt.x, pt.y, true));
    world.chests.push({ id: `ev_${Date.now()}`, x: pt.x + 34, y: pt.y + 18, biomeId: bId, opened: false });
    const ban = $("eventBanner");
    ban.textContent = `⚡ THIÊN CƠ CẬP NHẬT: Thủ Lĩnh [${bm.bossName}] & Rương Thần xuất hiện tại ${bm.name}!`;
    ban.classList.remove("hidden");
    addChat("Hệ thống", "", `⚡ Sự kiện Thiên Cơ: ${bm.bossName} vừa giáng lâm tại ${bm.name}!`, "#ffd45e");
    setTimeout(() => ban.classList.add("hidden"), 9000);
  }

  // ==================== RENDERING ====================
  function render() {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const sx = shakeT > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const sy = shakeT > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

    ctx.save();
    ctx.translate(Math.round(w * 0.5 - camX + sx), Math.round(h * 0.5 - camY + sy));

    // 1. Tiles, Open-World Props & Glowing Bagua Teleportation Circle
    WORLD.renderTiles(ctx, world, camX, camY, w, h, animT);

    // 2. Collect Y-sorted depth drawables (Pagodas, Pillars, Lanterns, Chests, Dummies, NPCs, Players, Monsters!)
    const drawables = [];
    const cp = world.cityProps;
    const inView = (x, y) => Math.abs(x - camX) < w * 0.65 && Math.abs(y - camY) < h * 0.65;

    cp.pagodas.forEach((pg) => { if (inView(pg.x, pg.y)) drawables.push({ y: pg.y, fn: () => ART.drawPagoda(ctx, pg.x, pg.y, pg.label) }); });
    cp.dragonPillars.forEach((dp) => { if (inView(dp.x, dp.y)) drawables.push({ y: dp.y, fn: () => ART.drawDragonPillar(ctx, dp.x, dp.y) }); });
    cp.hangingLanterns.forEach((hl) => { if (inView(hl.x, hl.y)) drawables.push({ y: hl.y, fn: () => ART.drawHangingLantern(ctx, hl.x, hl.y, animT) }); });
    cp.stoneLanterns.forEach((sl) => { if (inView(sl.x, sl.y)) drawables.push({ y: sl.y, fn: () => ART.drawStoneLantern(ctx, sl.x, sl.y, animT) }); });

    // Chests
    for (const ch of world.chests) {
      if (ch.opened || !inView(ch.x, ch.y)) continue;
      drawables.push({
        y: ch.y,
        fn: () => {
          const glow = 16 + Math.sin(animT * 4) * 3;
          ctx.fillStyle = "rgba(255,212,94,0.28)"; ctx.beginPath(); ctx.arc(ch.x, ch.y - 8, glow, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#5c2e14"; ctx.fillRect(ch.x - 12, ch.y - 16, 24, 16);
          ctx.fillStyle = "#ffd45e"; ctx.fillRect(ch.x - 12, ch.y - 10, 24, 3); ctx.fillRect(ch.x - 3, ch.y - 12, 6, 7);
          drawTag(ch.x, ch.y - 22, "Rương Bảo Vật", "#ffd45e");
        },
      });
    }

    // Loot Drops
    for (const dr of drops) {
      if (!inView(dr.x, dr.y)) continue;
      const rMeta = DATA.RARITIES[dr.item.rarity] || DATA.RARITIES[0];
      drawables.push({
        y: dr.y,
        fn: () => {
          const bob = Math.sin(animT * 5 + dr.x) * 3;
          ctx.fillStyle = rMeta.color; ctx.globalAlpha = 0.28;
          ctx.beginPath(); ctx.arc(dr.x, dr.y - 6 + bob, 14, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillRect(dr.x - 5, dr.y - 11 + bob, 10, 10);
          ctx.fillStyle = "#fff"; ctx.fillRect(dr.x - 2, dr.y - 9 + bob, 4, 4);
          drawTag(dr.x, dr.y - 18 + bob, dr.item.name, rMeta.color);
        },
      });
    }

    // Training Dummies (Mộc Nhân)
    for (const dum of dummies) {
      if (!inView(dum.x, dum.y)) continue;
      drawables.push({
        y: dum.y,
        fn: () => {
          ART.drawMocNhan(ctx, dum.x, dum.y, dum.flashT);
          drawTag(dum.x, dum.y - 68, dum.name, "#ffdf80");
          if (dum.paralyze > 0) drawTag(dum.x, dum.y - 82, `Tê Liệt ×${dum.paralyze}`, "#cfa2ff");
        },
      });
    }

    // Boss Red AoE Warning Telegraph Circles (under characters)
    for (const a of aoeWarnings) {
      const prog = Math.min(1, a.t / a.dur);
      ctx.save();
      ctx.fillStyle = "rgba(255, 42, 58, 0.20)";
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255, 64, 80, 0.36)";
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r * prog, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ff5560"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Imperial City NPCs
    for (const n of npcs) {
      if (!inView(n.x, n.y)) continue;
      drawables.push({
        y: n.y,
        fn: () => {
          ART.drawChibiHero(ctx, n.x, n.y, 2.05, { roleId: n.roleId, isFemale: n.isFemale, customSprite: n.customSprite, guildColor: n.trim, dir: "down", animT });
          drawTag(n.x, n.y - 98, n.name, "#52e89d");
          drawTag(n.x, n.y - 86, `[${n.title}]`, "#ffe494");
        },
      });
    }

    // AI Fellow Cultivators
    for (const p of aiPeers) {
      if (!inView(p.x, p.y)) continue;
      drawables.push({
        y: p.y,
        fn: () => {
          ART.drawChibiHero(ctx, p.x, p.y, 1.95, {
            roleId: p.roleId, isFemale: p.isFemale, guildColor: p.guildColor,
            dir: p.dir, moving: p.moving, meditating: p.med, hasWings: p.wings, animT: animT + p.phase,
          });
          drawTag(p.x, p.y - 92, `${p.name}`, "#ffffff");
          drawTag(p.x, p.y - 104, `<${p.guild}> ${p.realm}`, p.guildColor);
        },
      });
    }

    // Real Online Multiplayer Remote Players!
    for (const rp of remotePlayers.values()) {
      if (!inView(rp.x, rp.y)) continue;
      drawables.push({
        y: rp.y,
        fn: () => {
          ART.drawChibiHero(ctx, rp.x, rp.y, 2.0, {
            roleId: rp.roleId, isFemale: rp.isFemale, guildColor: rp.guildColor,
            dir: rp.dir, moving: rp.moving, meditating: rp.meditating, hasWings: rp.hasWings, animT,
          });
          drawTag(rp.x, rp.y - 96, `${rp.pkMode ? "[PK] " : ""}${rp.name} (${DATA.formatLevel(rp.level || 100)})`, rp.pkMode ? "#ff6670" : "#5ee8ff");
          drawMiniHpBar(rp.x, rp.y - 89, rp.hp / Math.max(1, rp.maxHp), rp.pkMode ? "#ff4d5a" : "#52e89d");
        },
      });
    }

    // Monsters & Bosses
    for (const m of monsters) {
      if (m.dead || !inView(m.x, m.y)) continue;
      drawables.push({
        y: m.y,
        fn: () => {
          ART.drawMonster(ctx, m.x, m.y, 1.9, m, animT);
          const off = m.isBoss ? 132 : 88;
          drawTag(m.x, m.y - off - 6, `${m.name} (${DATA.formatLevel(m.level)})`, m.isBoss ? "#ffbe3b" : (m.isPkRival ? "#ff6670" : "#f0f5ff"));
          drawMiniHpBar(m.x, m.y - off, Math.max(0, m.hp) / m.maxHp, m.isBoss ? "#ff4d5a" : "#e64855");
        },
      });
    }

    // Spirit Pet Companion
    drawables.push({
      y: hero.petY,
      fn: () => { ART.drawSpiritPet(ctx, hero.petX, hero.petY, hero.petId, animT); },
    });

    // Main Hero
    drawables.push({
      y: hero.y,
      fn: () => {
        const g = getGuild();
        ART.drawChibiHero(ctx, hero.x, hero.y, 2.1, {
          roleId: hero.roleId, isFemale: hero.isFemale, guildColor: g?.color || getRole().trim,
          dir: hero.dir, moving: hero.moving, meditating: hero.meditating,
          mountId: hero.riding ? hero.mountId : null,
          atkProg: hero.atkAnim > 0 ? 1 - hero.atkAnim / 0.3 : 0, flash: hero.flashT > 0,
          hasWings: hasWings(), animT,
        });
        // Lục Kiếm Hộ Thân — 6 Real Glowing Immortal Swords Orbiting!
        if (hero.orbitTimer > 0) {
          for (let i = 0; i < 6; i++) {
            const a = animT * 4.5 + (i / 6) * Math.PI * 2;
            const ox = hero.x + Math.cos(a) * 68, oy = hero.y - 36 + Math.sin(a) * 34;
            ART.drawSwordVfx(ctx, ox, oy, a + Math.PI / 2, 30);
          }
        }
        const gTag = g ? `<${g.tag}> ` : "";
        drawTag(hero.x, hero.y - 102, `${hero.pkMode ? "[PK] " : ""}${gTag}${hero.name}`, hero.pkMode ? "#ff6670" : "#ffe89e");
        drawMiniHpBar(hero.x, hero.y - 95, hero.hp / Math.max(1, hero.maxHp), "#52e89d");
      },
    });

    // Smooth 2D Dash / Flying Sword Afterimages
    for (const af of afterimages) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, (af.life / af.maxLife) * 0.42);
      ctx.globalCompositeOperation = "lighter";
      ART.drawChibiHero(ctx, af.x, af.y, 2.05, { roleId: af.roleId, isFemale: af.isFemale, dir: af.dir, animT });
      ctx.restore();
    }

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();

    // Luminous Hit Sparks
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const sp of hitSparks) {
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 3. Projectiles & Skill VFX
    for (const pr of projectiles) {
      ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx));
      ctx.fillStyle = pr.color; ctx.fillRect(-16, -3, 28, 6);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(-10, -1.5, 20, 3);
      ctx.restore();
    }

    for (const v of vfxList) {
      if (v.delay && v.delay > 0) continue;
      const p = 1 - v.life / v.maxLife;
      ctx.save();
      if (v.type === "ring") {
        ctx.globalAlpha = 1 - p; ctx.strokeStyle = v.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(v.x, v.y, v.r + (v.maxR - v.r) * p, 0, Math.PI * 2); ctx.stroke();
      } else if (v.type === "arc") {
        ctx.globalAlpha = 1 - p; ctx.strokeStyle = v.color; ctx.lineWidth = 9 * (1 - p * 0.5);
        ctx.beginPath(); ctx.arc(v.x, v.y, v.r, v.ang - 1.05, v.ang + 1.05); ctx.stroke();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(v.x, v.y, v.r - 4, v.ang - 0.85, v.ang + 0.85); ctx.stroke();
      } else if (v.type === "fallingBlade") {
        const dropY = v.y - (1 - Math.min(1, p * 1.45)) * 165;
        ctx.globalAlpha = p < 0.8 ? 1 : (1 - p) * 5;
        ART.drawSwordVfx(ctx, v.x, dropY, Math.PI, 42);
        if (p > 0.62) {
          ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = v.color; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.ellipse(v.x, v.y, 24 * (p - 0.58), 10 * (p - 0.58), 0, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (v.type === "baguaBlast") {
        ctx.translate(v.x, v.y); ctx.globalAlpha = 1 - p * 0.82;
        ctx.globalCompositeOperation = "lighter";
        ctx.rotate(p * 3.5);
        ctx.strokeStyle = v.color; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, v.r * (0.45 + p * 0.55), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#5ee8ff"; ctx.lineWidth = 2.2;
        ctx.strokeRect(-v.r * 0.35, -v.r * 0.35, v.r * 0.7, v.r * 0.7);
      } else if (v.type === "bolt") {
        ctx.globalAlpha = 1 - p; ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = v.color; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(v.x, v.y - 185); ctx.lineTo(v.x - 16, v.y - 115); ctx.lineTo(v.x + 14, v.y - 58); ctx.lineTo(v.x, v.y); ctx.stroke();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.5; ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Overhead Speech Bubbles
    for (const b of chatBubbles) {
      ctx.save();
      ctx.font = "700 11px 'Segoe UI', sans-serif";
      const tw = Math.min(200, ctx.measureText(b.text).width + 16);
      ctx.fillStyle = "rgba(10, 17, 30, 0.88)";
      ctx.strokeStyle = "#c8a055"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(b.x - tw / 2, b.y - 134, tw, 22, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff5d6"; ctx.textAlign = "center";
      ctx.fillText(b.text.slice(0, 32), b.x, b.y - 119);
      ctx.restore();
    }

    // 5. Floating Combat Numbers
    for (const f of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.font = f.big ? "900 15px 'Segoe UI', sans-serif" : "800 12.5px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#000"; ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();

    // 6. Screen-Space Atmospheric Weather Overlay (Sakura Petals, Snow, Lava Embers, Starlight!)
    const curBiome = world.getBiomeAt(hero.x, hero.y);
    ART.drawWeatherOverlay(ctx, w, h, curBiome.id, animT);
  }

  function drawTag(x, y, txt, col) {
    ctx.font = "800 10.5px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.82)";
    ctx.fillText(txt, x + 1, y + 1);
    ctx.fillStyle = col;
    ctx.fillText(txt, x, y);
  }

  function drawMiniHpBar(x, y, pct, col) {
    const w = 44, h = 4;
    ctx.fillStyle = "rgba(0,0,0,0.75)"; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = col; ctx.fillRect(x - w / 2, y, Math.max(0, Math.min(1, pct)) * w, h);
  }

  // ==================== HUD & RADAR REFRESH ====================
  function updateHud() {
    const st = calcStats();
    $("hudHeroName").textContent = hero.name;
    $("hudGuildBadge").textContent = getGuild()?.tag || "Tán Tu";
    $("hudLevelPill").textContent = DATA.formatLevel(hero.level);
    $("hudRealmText").textContent = `${DATA.REALMS[hero.realmIdx]} • Cảm Khí ${Math.floor(hero.qi)}/${hero.qiMax}`;
    $("barHpFill").style.width = `${Math.max(0, Math.min(100, (hero.hp / st.maxHp) * 100))}%`;
    $("barHpTxt").textContent = `${Math.round(hero.hp)}/${st.maxHp}`;
    $("barMpFill").style.width = `${Math.max(0, Math.min(100, (hero.mp / st.maxMp) * 100))}%`;
    $("barMpTxt").textContent = `${Math.round(hero.mp)}/${st.maxMp}`;
    $("barQiFill").style.width = `${Math.min(100, (hero.qi / hero.qiMax) * 100)}%`;
    $("barQiTxt").textContent = `Cảm Khí ${Math.floor(hero.qi)}/${hero.qiMax}${hero.qi >= hero.qiMax ? " (Độ Kiếp!)" : ""}`;
    $("hudGold").textContent = hero.gold.toLocaleString("vi-VN");
    $("hudPower").textContent = st.power.toLocaleString("vi-VN");

    const bm = world.getBiomeAt(hero.x, hero.y);
    $("hudZoneName").textContent = bm.name;
    $("hudCoord").textContent = `(${Math.floor(hero.x / WORLD.TILE)}, ${Math.floor(hero.y / WORLD.TILE)})`;
    $("hudOnlineCount").textContent = serverOnlineCount + aiPeers.length;
    $("hudWorldSeed").textContent = world.seed;
    $("hudFps").textContent = fpsVal;
    if (engineRT && engineRT.clock) {
      const clk = engineRT.clock.getSummary();
      const cw = $("hudClockWeather");
      if (cw) cw.textContent = `${clk.canhGio.name} (${clk.clockText}) • ${clk.weather.name}`;
    }

    // Hotbar cooldown overlays
    for (let i = 0; i < 6; i++) {
      const el = $(`cd_sk_${i}`);
      if (el) {
        if (hero.cds[i] > 0.05) { el.classList.remove("hidden"); el.textContent = hero.cds[i].toFixed(1); }
        else el.classList.add("hidden");
      }
    }
    const cdDash = $("cd_dash");
    if (cdDash) { if (hero.dashCd > 0.05) { cdDash.classList.remove("hidden"); cdDash.textContent = hero.dashCd.toFixed(1); } else cdDash.classList.add("hidden"); }

    // Nearby Boss HP Bar at top-center!
    const nearBoss = monsters.find((m) => !m.dead && m.isBoss && Math.hypot(m.x - hero.x, m.y - hero.y) < 520);
    const bBar = $("bossHpOverlay");
    if (nearBoss && bBar) {
      bBar.classList.remove("hidden");
      $("bossHpName").textContent = nearBoss.name;
      $("bossHpRealm").textContent = `${DATA.formatLevel(nearBoss.level)} • ${nearBoss.isServerWorldBoss ? "WORLD BOSS ONLINE" : "THỦ LĨNH"}`;
      $("bossHpFill").style.width = `${Math.max(0, Math.min(100, (nearBoss.hp / nearBoss.maxHp) * 100))}%`;
      $("bossHpTxt").textContent = `${Math.max(0, Math.round(nearBoss.hp)).toLocaleString("vi-VN")} / ${nearBoss.maxHp.toLocaleString("vi-VN")}`;
    } else if (bBar) {
      bBar.classList.add("hidden");
    }

    // Circular Compass Radar Mini-Map
    renderRadar();
  }

  function renderRadar() {
    const rc = $("radarCanvas");
    if (!rc) return;
    const rctx = rc.getContext("2d");
    const rw = rc.width, rh = rc.height;
    rctx.clearRect(0, 0, rw, rh);
    const bw = world.mapBuf.width, bh = world.mapBuf.height;
    const mx = (hero.x / WORLD.PX_SIZE) * bw, my = (hero.y / WORLD.PX_SIZE) * bh;
    const span = 128;
    rctx.drawImage(world.mapBuf, mx - span / 2, my - span / 2, span, span, 0, 0, rw, rh);

    const plot = (wx, wy, col, r = 2.6) => {
      const rx = (((wx / WORLD.PX_SIZE) * bw - (mx - span / 2)) / span) * rw;
      const ry = (((wy / WORLD.PX_SIZE) * bh - (my - span / 2)) / span) * rh;
      if (rx < 0 || ry < 0 || rx > rw || ry > rh) return;
      rctx.fillStyle = col; rctx.beginPath(); rctx.arc(rx, ry, r, 0, Math.PI * 2); rctx.fill();
    };
    world.chests.forEach((c) => { if (!c.opened) plot(c.x, c.y, "#ffd45e", 2.4); });
    monsters.forEach((m) => { if (!m.dead) plot(m.x, m.y, m.isBoss ? "#ff4d5a" : "#ff8d7a", m.isBoss ? 3.5 : 1.8); });
    aiPeers.forEach((p) => plot(p.x, p.y, "#5ee8ff", 2.2));
    remotePlayers.forEach((rp) => plot(rp.x, rp.y, "#5ee8ff", 2.8));
    plot(hero.x, hero.y, "#52e89d", 3.8);
  }

  function renderHudAvatar() {
    const img = $("hudAvatarImg");
    if (img) img.src = ART.getPortraitUrl(hero.roleId, hero.isFemale);
  }

  function buildHotbar() {
    const role = getRole();
    const dock = $("hotbarSlots");
    dock.innerHTML = "";

    const addSlot = (id, keyTxt, iconName, accent, title, onClick, qtyId = null, cdId = null) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "hb-slot"; btn.id = id; btn.title = title;
      const cv = document.createElement("canvas"); cv.width = 32; cv.height = 32;
      ART.drawIcon(cv, iconName, accent);
      btn.appendChild(cv);
      btn.insertAdjacentHTML("beforeend", `<span class="hb-key">${keyTxt}</span>`);
      if (qtyId) btn.insertAdjacentHTML("beforeend", `<span class="hb-qty" id="${qtyId}"></span>`);
      if (cdId) btn.insertAdjacentHTML("beforeend", `<div class="hb-cd hidden" id="${cdId}"></div>`);
      btn.onclick = onClick;
      dock.appendChild(btn);
    };
    const sep = () => { const s = document.createElement("div"); s.className = "hb-sep"; dock.appendChild(s); };

    addSlot("hb_dash", "Shift", "dash", "#5ee8ff", "Thân Pháp Lướt [Shift]", useDash, null, "cd_dash");
    addSlot("hb_basic", "Spc", "basic", role.color, "Đánh Thường [Space]", castBasicAttack);
    sep();
    role.skills.forEach((sk, i) => {
      addSlot(`hb_sk_${i}`, sk.key, sk.icon, role.color, `${sk.name} (${sk.mp} MP) — ${sk.desc}`, () => castSkill(i), null, `cd_sk_${i}`);
    });
    sep();
    addSlot("hb_z", "Z", "talisman", "#ffd45e", "Lôi Kiếm Phù [Z]", useTalisman, "qty_phudanh");
    addSlot("hb_x", "X", "meditate", "#52e89d", "Ngồi Thiền Cảm Khí [X]", toggleMeditation);
    addSlot("hb_q", "Q", "hpPot", "#ff5560", "Hồi Huyết Đan [Q]", () => useQuickPotion("hoihuyet"), "qty_hoihuyet");
    addSlot("hb_e", "E", "mpPot", "#4db4ff", "Tụ Linh Đan [E]", () => useQuickPotion("hoilinh"), "qty_hoilinh");
    sep();
    addSlot("hb_h", "H", "auto", "#ffd45e", "Tự Động Chiến Đấu [H]", () => { hero.autoCombat = !hero.autoCombat; if (hero.autoCombat) hero.meditating = false; updateHotbarToggles(); showToast(hero.autoCombat ? "⚔ Bật Tự Động Chiến Đấu [H]" : "Tắt Tự Động Chiến Đấu"); });
    addSlot("hb_v", "V", "mount", "#5ee8ff", "Ngự Kiếm Phi Hành [V]", toggleMount);
    addSlot("hb_k", "K", "lotus", "#cfa2ff", "Công Pháp & Linh Văn [K]", () => openModal("skills"));
    addSlot("hb_b", "B", "bag", "#ffd45e", "Nhân Vật & Hành Trang [C/B]", () => openModal("bag"));

    refreshHotbarCounts();
    updateHotbarToggles();
  }

  function toggleMount() {
    if (hero.dead) return;
    hero.riding = !hero.riding;
    if (hero.riding) { hero.meditating = false; showToast("⚔ Đã triệu hồi Phi Kiếm — Ngự Kiếm Phi Hành (+Tốc Độ)!"); AUDIO.skill(2); }
    else showToast("Đã thu hồi Tọa Kỵ Phi Kiếm.");
    updateHotbarToggles();
  }

  function refreshHotbarCounts() {
    const qz = $("qty_phudanh"), qq = $("qty_hoihuyet"), qe = $("qty_hoilinh");
    if (qz) qz.textContent = getConsumableQty("phudanh");
    if (qq) qq.textContent = getConsumableQty("hoihuyet");
    if (qe) qe.textContent = getConsumableQty("hoilinh");
  }

  function updateHotbarToggles() {
    $("hb_x")?.classList.toggle("active-toggle", hero.meditating);
    $("hb_h")?.classList.toggle("active-toggle", hero.autoCombat);
    $("hb_v")?.classList.toggle("active-toggle", hero.riding);
  }

  function updateOnboardingUI() {
    const card = $("onboardCard");
    if (hero.onboardStep >= ONBOARD_STEPS.length) { card.classList.add("hidden"); return; }
    const step = ONBOARD_STEPS[hero.onboardStep];
    $("onboardStepBadge").textContent = `Bước ${hero.onboardStep + 1}/4`;
    $("onboardDesc").textContent = step.text;
  }

  function updateQuestUI() {
    const q = QUESTS[hero.questIdx] || QUESTS[QUESTS.length - 1];
    const chapEl = $("questChapterLabel");
    if (chapEl) chapEl.textContent = hero.mainStoryDone ? "❖ Đại Kết Cục • Hoàn Thành" : `❖ Chương ${q.chapter} • Chính Tuyến`;
    $("questTitle").textContent = hero.mainStoryDone ? "Cửu Thiên Nghịch Mệnh [Hoàn Thành]" : q.title;
    $("questProg").textContent = hero.mainStoryDone ? "Đã hoàn tất cả 5 Chương! Tiếp tục săn 8 Nhiệm Vụ Ẩn [J]." : `${q.desc} (${hero.questCount}/${q.need})`;

    const ht = $("hiddenQuestTrack");
    if (ht) {
      const unlocked = STORY.HIDDEN_QUESTS.filter((h) => getNpcAffinity(h.npc) >= h.reqAffinity && !hero.hiddenDone[h.id]);
      const tracked = unlocked.find((h) => h.id === hero.activeHiddenId) || unlocked[0];
      if (tracked) {
        const cur = hero.hiddenProg[tracked.id] || 0;
        ht.classList.remove("hidden");
        ht.innerHTML = `🗝 <b>${escapeHtml(tracked.title)}</b> (${cur}/${tracked.need})${cur >= tracked.need ? ' <b class="gold-txt">[Mở J nhận!]</b>' : ""}`;
      } else {
        ht.classList.add("hidden");
      }
    }
  }

  // ==================== MODALS ====================
  function openModal(name) {
    closeModal();
    activeModal = name;
    $("modalBackdrop").classList.remove("hidden");
    const mapId = {
      bag: "modalBag", skills: "modalSkills", cult: "modalCult", map: "modalMap",
      guild: "modalGuild", rank: "modalRank", shop: "modalShop", market: "modalMarket",
      dungeon: "modalDungeon", petmount: "modalPetMount", story: "modalStory",
      npc: "modalNpc", dead: "modalDead",
    };
    const el = $(mapId[name]);
    if (el) el.classList.remove("hidden");

    if (name === "bag") renderBagModal();
    else if (name === "skills") { if (hero.onboardStep === 2) { hero.onboardStep = 3; updateOnboardingUI(); } renderSkillsModal(); }
    else if (name === "cult") renderCultModal();
    else if (name === "map") { if (hero.onboardStep === 3) { hero.onboardStep = 4; updateOnboardingUI(); } renderMapModal(); }
    else if (name === "guild") renderGuildModal();
    else if (name === "rank") { NET.send({ type: "getRankings" }); renderRankModal(); }
    else if (name === "shop") renderShopModal();
    else if (name === "market") renderMarketModal();
    else if (name === "dungeon") renderDungeonModal();
    else if (name === "petmount") renderPetMountModal();
    else if (name === "story") renderStoryModal();
    AUDIO.click();
  }

  function closeModal() {
    activeModal = null;
    $("modalBackdrop").classList.add("hidden");
    document.querySelectorAll(".tvk-modal").forEach((m) => m.classList.add("hidden"));
  }

  // 1. CHARACTER + INVENTORY MODAL [C / B]
  function renderBagModal() {
    const st = calcStats();
    const cv = $("charModalCanvas");
    const cctx = cv.getContext("2d");
    cctx.clearRect(0, 0, cv.width, cv.height);
    ART.drawChibiHero(cctx, 60, 118, 2.45, { roleId: hero.roleId, isFemale: hero.isFemale, guildColor: getGuild()?.color, hasWings: hasWings(), dir: "down", animT });
    $("charModalRealm").textContent = `${DATA.REALMS[hero.realmIdx]} • ${DATA.formatLevel(hero.level)}`;

    // 6 Equipment Slots
    const eqBox = $("equipSlotsContainer");
    eqBox.innerHTML = "";
    DATA.EQUIP_SLOTS.forEach((sl) => {
      const it = hero.equip[sl.key];
      const rar = it ? DATA.RARITIES[it.rarity] : null;
      const div = document.createElement("div");
      div.className = "eq-slot";
      if (rar) div.style.borderColor = rar.color;
      const ic = document.createElement("canvas"); ic.width = 28; ic.height = 28;
      ART.drawIcon(ic, sl.icon, rar ? rar.color : "#4d5e7a");
      div.appendChild(ic);
      div.insertAdjacentHTML("beforeend", `<div class="eq-slot-info">
        <div class="eq-slot-label">${sl.label}</div>
        <div class="eq-slot-name" style="color:${rar ? rar.color : "#70809c"}">${it ? `${escapeHtml(it.name)}${it.plus ? ` +${it.plus}` : ""}` : "Trống"}</div>
      </div>`);
      div.onclick = () => {
        if (!it) return;
        if (hero.bag.length >= 40) { showToast("Túi đồ đã đầy!"); return; }
        hero.bag.push(it); hero.equip[sl.key] = null;
        renderBagModal(); saveGame();
      };
      eqBox.appendChild(div);
    });

    // Potential & Stats
    $("statPotPoints").textContent = hero.potPoints;
    $("valStr").textContent = hero.str; $("valVit").textContent = hero.vit; $("valInt").textContent = hero.int;
    document.querySelectorAll(".plus-btn").forEach((b) => { b.disabled = hero.potPoints <= 0; });
    $("derivedStatsGrid").innerHTML = `
      <div>Công Kích: <b class="gold-txt">${st.atk}</b></div>
      <div>Phòng Thủ: <b class="cyan-txt">${st.def}</b></div>
      <div>Huyết Khí: <b style="color:#ff7a84">${st.maxHp}</b></div>
      <div>Chân Nguyên: <b style="color:#66bfff">${st.maxMp}</b></div>
      <div>Bạo Kích: <b class="gold-txt">${Math.round(st.crit * 100)}%</b></div>
      <div>Lực Chiến: <b class="cyan-txt">${st.power.toLocaleString("vi-VN")}</b></div>
    `;

    // Ngũ Hành Linh Căn
    const lcColors = { Kim: "#ffd45e", Moc: "#52e89d", Thuy: "#5ee8ff", Hoa: "#ff6b52", Tho: "#d99b52" };
    $("linhCanBars").innerHTML = Object.entries(hero.linhCan).map(([k, v]) => `
      <div class="lc-item"><b style="color:${lcColors[k]}">${k} ${v}</b><div class="lc-bar"><div style="width:${v}%;background:${lcColors[k]}"></div></div></div>
    `).join("");

    // 40-Slot Bag Grid
    $("bagCountTxt").textContent = hero.bag.length;
    const grid = $("bagGrid");
    grid.innerHTML = "";
    for (let i = 0; i < 40; i++) {
      const it = hero.bag[i];
      const cell = document.createElement("div");
      cell.className = "bag-cell" + (i === selectedBagIdx ? " selected" : "");
      if (it) {
        const rar = DATA.RARITIES[it.rarity || 0];
        cell.style.borderColor = rar.color;
        const ic = document.createElement("canvas"); ic.width = 30; ic.height = 30;
        ART.drawIcon(ic, it.icon || "sword", rar.color);
        cell.appendChild(ic);
        if (it.plus > 0) cell.insertAdjacentHTML("beforeend", `<span class="b-plus">+${it.plus}</span>`);
        if (it.qty > 1) cell.insertAdjacentHTML("beforeend", `<span class="b-qty">${it.qty}</span>`);
        cell.onclick = () => { selectedBagIdx = i; renderBagModal(); };
      }
      grid.appendChild(cell);
    }
    renderItemInspector();
  }

  function renderItemInspector() {
    const box = $("itemInspector");
    const it = hero.bag[selectedBagIdx];
    if (!it) {
      box.innerHTML = `<div class="insp-empty">Chọn một vật phẩm hoặc trang bị để Trang bị, Cường Hóa (+1..+15), Bán hoặc Đăng Bán lên Hoán Bảo Đài.</div>`;
      return;
    }
    const rar = DATA.RARITIES[it.rarity || 0];
    if (it.kind === "gift") {
      box.innerHTML = `
        <div style="font-weight:800;color:#ff9ce6">🎁 ${escapeHtml(it.name)} ×${it.qty}</div>
        <div class="dim-txt" style="margin-top:3px;">${escapeHtml(it.desc)}</div>
        <div class="insp-btns"><button type="button" id="btnInspGift" class="tvk-btn mini gold">Mở Bảng Hảo Cảm NPC Để Tặng [J]</button></div>`;
      $("btnInspGift").onclick = () => { activeStoryTab = "affinity"; openModal("story"); };
      return;
    }
    if (it.kind === "consumable") {
      box.innerHTML = `
        <div style="font-weight:800;color:${rar.color}">${escapeHtml(it.name)} ×${it.qty}</div>
        <div class="dim-txt" style="margin-top:3px;">${escapeHtml(it.desc)}</div>
        <div class="insp-btns"><button type="button" id="btnInspUse" class="tvk-btn mini gold">Sử Dụng</button></div>`;
      $("btnInspUse").onclick = () => { useQuickPotion(it.id); renderBagModal(); };
      return;
    }
    const enhCost = 60 + (it.plus || 0) * 55;
    const sellPrice = Math.round(35 * rar.mult * (1 + (it.plus || 0) * 0.35));
    const listPrice = Math.max(90, sellPrice * 2);
    box.innerHTML = `
      <div style="font-weight:800;color:${rar.color}">[${rar.name}] ${escapeHtml(it.name)}${it.plus ? ` +${it.plus}` : ""} <span class="dim-txt">(${DATA.formatLevel(it.level)})</span></div>
      <div class="dim-txt" style="margin-top:3px;">Công +${Math.round(it.atk * (1 + (it.plus || 0) * 0.14))} • Huyết +${Math.round(it.hp * (1 + (it.plus || 0) * 0.14))} • Thủ +${Math.round(it.def * (1 + (it.plus || 0) * 0.14))}</div>
      <div class="insp-btns">
        <button type="button" id="btnInspEquip" class="tvk-btn mini gold">Trang Bị</button>
        <button type="button" id="btnInspEnh" class="tvk-btn mini cyan">Cường Hóa +${(it.plus || 0) + 1} (${enhCost}◈)</button>
        <button type="button" id="btnInspMarket" class="tvk-btn mini">Đăng Hoán Bảo (${listPrice}◈)</button>
        <button type="button" id="btnInspSell" class="tvk-btn mini red">Bán (${sellPrice}◈)</button>
      </div>`;
    $("btnInspEquip").onclick = () => {
      const prev = hero.equip[it.slot];
      hero.equip[it.slot] = it;
      hero.bag.splice(selectedBagIdx, 1);
      if (prev) hero.bag.push(prev);
      selectedBagIdx = -1;
      AUDIO.loot(); renderBagModal(); saveGame();
    };
    $("btnInspEnh").onclick = () => {
      if ((it.plus || 0) >= 15) { showToast("Đã đạt Cường Hóa tối đa +15!"); return; }
      if (hero.gold < enhCost) { showToast("Không đủ Linh Thạch để Cường Hóa!"); return; }
      hero.gold -= enhCost; it.plus = (it.plus || 0) + 1;
      AUDIO.levelUp(); showToast(`✦ Cường hóa thành công [${it.name} +${it.plus}]!`);
      renderBagModal(); saveGame();
    };
    $("btnInspMarket").onclick = () => {
      hero.bag.splice(selectedBagIdx, 1); selectedBagIdx = -1;
      NET.send({ type: "marketList", item: it, price: listPrice });
      showToast(`⚖ Đã đăng [${it.name}] lên Hoán Bảo Đài (${listPrice}◈)!`);
      renderBagModal(); saveGame();
    };
    $("btnInspSell").onclick = () => {
      hero.gold += sellPrice; hero.bag.splice(selectedBagIdx, 1); selectedBagIdx = -1;
      AUDIO.click(); renderBagModal(); saveGame();
    };
  }

  // 2. SKILLS & TECHNIQUES MODAL [K]
  function renderSkillsModal() {
    const role = getRole();
    const bar = $("skillsRoleBar");
    bar.innerHTML = `<span class="gold-txt" style="align-self:center;font-weight:800;">Đổi Đạo (Binh Khí):</span>`;
    DATA.ROLES.forEach((r) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tvk-btn mini" + (r.id === hero.roleId ? " active" : "");
      b.textContent = r.name;
      b.onclick = () => {
        hero.roleId = r.id;
        buildHotbar(); renderHudAvatar(); renderSkillsModal(); saveGame();
        showToast(`✦ Chuyển tu thành công sang [${r.name}]!`);
      };
      bar.appendChild(b);
    });

    const list = $("skillsList");
    list.innerHTML = "";
    role.skills.forEach((sk, i) => {
      const div = document.createElement("div");
      div.className = "skill-item" + (i === selectedSkillIdx ? " active" : "");
      const ic = document.createElement("canvas"); ic.width = 32; ic.height = 32;
      ART.drawIcon(ic, sk.icon, role.color);
      div.appendChild(ic);
      div.insertAdjacentHTML("beforeend", `<div>
        <div style="font-weight:800;color:${role.color}">[${sk.key}] ${escapeHtml(sk.name)} <span class="gold-txt">Lv.${hero.skillLevels[i]}</span></div>
        <div class="dim-txt">CD ${sk.cd}s • ${sk.mp} Chân Nguyên</div>
      </div>`);
      div.onclick = () => { selectedSkillIdx = i; renderSkillsModal(); };
      list.appendChild(div);
    });

    const sk = role.skills[selectedSkillIdx];
    const lv = hero.skillLevels[selectedSkillIdx] || 1;
    const upCost = lv * 95;
    const curRune = hero.skillRunes[selectedSkillIdx] || "hoa";
    const pane = $("skillDetailPane");
    pane.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <h3 style="color:${role.color};font-size:16px;">${escapeHtml(sk.name)} (Cấp ${lv})</h3>
          <div class="dim-txt">${escapeHtml(role.tag)} • Nội tại: ${escapeHtml(role.passive)}</div>
        </div>
        <button type="button" id="btnUpgradeSkill" class="tvk-btn gold">+ Nâng Cấp (${upCost}◈)</button>
      </div>
      <p style="margin:10px 0;font-size:13px;line-height:1.45;">${escapeHtml(sk.desc)}</p>
      <div class="dim-txt">Hệ số sát thương hiện tại: <b class="gold-txt">${Math.round(sk.mult * (1 + (lv - 1) * 0.14) * 100)}% Công Kích</b></div>
      <div class="sub-title" style="margin-top:12px;">Khảm Khiếu Linh Văn (Chọn 1 trong 3 ấn ký)</div>
      <div class="rune-grid" id="runeGridBox"></div>
    `;
    $("btnUpgradeSkill").onclick = () => {
      if (hero.gold < upCost) { showToast("Không đủ Linh Thạch để nâng cấp công pháp!"); return; }
      hero.gold -= upCost; hero.skillLevels[selectedSkillIdx] += 1;
      AUDIO.levelUp(); renderSkillsModal(); saveGame();
    };
    const rg = $("runeGridBox");
    DATA.LINH_VAN.forEach((rn) => {
      const c = document.createElement("div");
      c.className = "rune-card" + (rn.id === curRune ? " active" : "");
      c.innerHTML = `<div style="font-weight:800;color:${rn.color}">${rn.name}</div><div class="dim-txt" style="margin-top:3px;">${rn.desc}</div>`;
      c.onclick = () => { hero.skillRunes[selectedSkillIdx] = rn.id; AUDIO.click(); renderSkillsModal(); saveGame(); };
      rg.appendChild(c);
    });
  }

  // 3. CULTIVATION MODAL
  function renderCultModal() {
    const cv = $("cultCanvas");
    const cctx = cv.getContext("2d");
    cctx.clearRect(0, 0, cv.width, cv.height);
    ART.drawChibiHero(cctx, 85, 148, 2.9, { roleId: hero.roleId, isFemale: hero.isFemale, meditating: true, hasWings: hasWings(), animT });
    $("cultRealmBig").textContent = DATA.REALMS[hero.realmIdx];
    $("cultQiText").textContent = `${Math.floor(hero.qi)} / ${hero.qiMax} Chu Thiên Cảm Khí`;

    const bl = $("breathingList");
    bl.innerHTML = "";
    DATA.BREATHING_ARTS.forEach((b) => {
      const div = document.createElement("div");
      div.className = "breath-card" + (b.id === hero.breathingId ? " active" : "");
      div.innerHTML = `<div><b class="gold-txt">${b.name}</b><div class="dim-txt">${b.desc}</div></div>
        <span class="cyan-txt">${b.id === hero.breathingId ? "Đang vận công" : "Chọn"}</span>`;
      div.onclick = () => { hero.breathingId = b.id; AUDIO.click(); renderCultModal(); saveGame(); };
      bl.appendChild(div);
    });
  }

  // 4. WORLD MAP & AUTO-UPDATE SEED MODAL [M]
  function renderMapModal() {
    $("mapSeedNum").textContent = world.seed;
    const mc = $("worldMapCanvas");
    const mctx = mc.getContext("2d");
    mctx.clearRect(0, 0, mc.width, mc.height);
    mctx.drawImage(world.mapBuf, 0, 0, mc.width, mc.height);

    const sx = mc.width / WORLD.PX_SIZE, sy = mc.height / WORLD.PX_SIZE;
    world.chests.forEach((c) => { if (!c.opened) { mctx.fillStyle = "#ffd45e"; mctx.fillRect(c.x * sx - 2, c.y * sy - 2, 5, 5); } });
    monsters.forEach((m) => { if (!m.dead && m.isBoss) { mctx.fillStyle = "#ff4d5a"; mctx.beginPath(); mctx.arc(m.x * sx, m.y * sy, 5, 0, Math.PI * 2); mctx.fill(); } });
    remotePlayers.forEach((rp) => { mctx.fillStyle = "#5ee8ff"; mctx.beginPath(); mctx.arc(rp.x * sx, rp.y * sy, 4, 0, Math.PI * 2); mctx.fill(); });
    mctx.fillStyle = "#52e89d"; mctx.strokeStyle = "#000"; mctx.lineWidth = 2;
    mctx.beginPath(); mctx.arc(hero.x * sx, hero.y * sy, 5.5, 0, Math.PI * 2); mctx.fill(); mctx.stroke();

    const bl = $("biomeFastList");
    bl.innerHTML = "";
    DATA.BIOMES.forEach((b) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "biome-btn";
      btn.innerHTML = `<b>${b.name}</b><span>${b.lvTag}</span>`;
      btn.onclick = () => {
        const pt = world.biomeCenters[b.id];
        teleportHero(pt.x, pt.y, b.name);
        closeModal();
      };
      bl.appendChild(btn);
    });
  }

  function teleportHero(x, y, label = "") {
    hero.x = x; hero.y = y; hero.meditating = false; moveTarget = null;
    vfxList.push({ type: "baguaBlast", x, y, r: 95, color: "#cfa2ff", life: 0.65, maxLife: 0.65 });
    AUDIO.skill(4);
    if (label) showToast(`✦ Truyền tống đến [${label}]!`);
  }

  function applyWorldSeed(newSeed, byName = "Thiên Cơ") {
    world = WORLD.generate(newSeed);
    spawnWorldEntities();
    teleportHero(world.biomeCenters[0].x, world.biomeCenters[0].y + 42);
    showToast(`☀ Thế giới đã cập nhật sang Bản Đồ Seed #${newSeed} (bởi ${byName})!`);
    addChat("Hệ thống", "", `☀ Bản đồ Thế Giới Mở vừa được Thiên Cơ tái tạo sang Seed #${newSeed}!`, "#ffd45e");
    if (activeModal === "map") renderMapModal();
  }

  // 8. DUNGEON TOWER (10 FLOORS) & SERVER WORLD BOSS [F]
  function renderDungeonModal() {
    $("towerBestTxt").textContent = hero.towerBest || 0;
    const wb = serverWorldBoss;
    $("wbStatusTxt").textContent = wb.alive
      ? `HP Server: ${wb.hp.toLocaleString("vi-VN")} / ${wb.maxHp.toLocaleString("vi-VN")} • Toàn bộ người chơi Online cùng công kích!`
      : `World Boss vừa bị hạ gục! Đang tái sinh sau ${wb.respawnSec || 30}s...`;
    $("wbTopDmg").textContent = (wb.top && wb.top.length)
      ? "Top Sát Thương: " + wb.top.map((x, i) => `#${i + 1} ${x.name} (${x.dmg.toLocaleString("vi-VN")})`).join(" • ")
      : "Chưa có đạo hữu nào gây sát thương lên Cổ Long.";

    const tg = $("towerGrid");
    tg.innerHTML = "";
    DATA.TOWER_FLOORS.forEach((f) => {
      const cleared = f.floor <= (hero.towerBest || 0);
      const card = document.createElement("div");
      card.className = "tower-card" + (cleared ? " cleared" : "");
      card.innerHTML = `
        <div>
          <b class="gold-txt">Tầng ${f.floor}: ${f.name}</b>
          <div class="dim-txt">${DATA.formatLevel(f.lv)} • HP ${f.hp.toLocaleString("vi-VN")} • Thưởng +${f.gold}◈ &amp; Đồ ${DATA.RARITIES[f.rar].name}</div>
        </div>
        <button type="button" class="tvk-btn mini ${cleared ? "cyan" : "gold"}">${cleared ? "Đánh lại" : "Khiêu chiến"}</button>
      `;
      card.querySelector("button").onclick = () => {
        closeModal();
        const bm = DATA.BIOMES[Math.min(5, Math.ceil(f.floor / 2))];
        const arena = world.biomeCenters[bm.id];
        teleportHero(arena.x, arena.y + 88, `Tháp Thí Luyện Tầng ${f.floor}`);
        const boss = makeMonster(bm, arena.x, arena.y - 44, true);
        boss.name = `[Tầng ${f.floor}] ${f.name}`;
        boss.level = f.lv; boss.hp = f.hp; boss.maxHp = f.hp; boss.atk = f.atk;
        boss.gold = f.gold; boss.exp = f.exp; boss.maxR = f.rar; boss.towerFloor = f.floor;
        monsters.push(boss);
        showToast(`⚔ Đã tiến vào Tháp Thí Luyện Tầng ${f.floor} — Né vòng đỏ bằng [Shift]!`);
      };
      tg.appendChild(card);
    });
  }

  // 9. SPIRIT PET & FLYING SWORD MOUNT [P]
  function renderPetMountModal() {
    const pg = $("petListGrid");
    pg.innerHTML = "";
    DATA.PETS.forEach((p) => {
      const owned = (hero.ownedPets || ["fox"]).includes(p.id);
      const active = hero.petId === p.id;
      const card = document.createElement("div");
      card.className = "pet-card" + (active ? " active" : "");
      card.innerHTML = `
        <div style="font-weight:800;color:${p.color};font-size:13px;">${p.name}</div>
        <div class="dim-txt" style="margin:6px 0;min-height:36px;">${p.desc}</div>
        <button type="button" class="tvk-btn mini ${active ? "gold" : (owned ? "cyan" : "")}">${active ? "Đang Xuất Chiến" : (owned ? "Triệu Hồi" : `Mở khóa (${p.cost}◈)`)}</button>
      `;
      card.querySelector("button").onclick = () => {
        if (!owned) {
          if (hero.gold < p.cost) { showToast("Không đủ Linh Thạch!"); return; }
          hero.gold -= p.cost; hero.ownedPets.push(p.id); AUDIO.levelUp();
        }
        hero.petId = p.id; renderPetMountModal(); saveGame();
        showToast(`❖ Tiên Sủng [${p.name}] đã xuất chiến!`);
      };
      pg.appendChild(card);
    });

    const mg = $("mountListGrid");
    mg.innerHTML = "";
    DATA.MOUNTS.forEach((m) => {
      const owned = (hero.ownedMounts || ["sword"]).includes(m.id);
      const active = hero.mountId === m.id;
      const card = document.createElement("div");
      card.className = "pet-card" + (active ? " active" : "");
      card.innerHTML = `
        <div style="font-weight:800;color:${m.color};font-size:13px;">${m.name}</div>
        <div class="dim-txt" style="margin:6px 0;min-height:36px;">${m.desc}</div>
        <button type="button" class="tvk-btn mini ${active ? "gold" : (owned ? "cyan" : "")}">${active ? "Đang Trang Bị [V]" : (owned ? "Chọn Cưỡi" : `Mở khóa (${m.cost}◈)`)}</button>
      `;
      card.querySelector("button").onclick = () => {
        if (!owned) {
          if (hero.gold < m.cost) { showToast("Không đủ Linh Thạch!"); return; }
          hero.gold -= m.cost; hero.ownedMounts.push(m.id); AUDIO.levelUp();
        }
        hero.mountId = m.id; hero.riding = true; updateHotbarToggles(); renderPetMountModal(); saveGame();
        showToast(`⚔ Đã cưỡi [${m.name}]!`);
      };
      mg.appendChild(card);
    });
  }

  // 5. GUILD, RANK, SHOP, MARKET MODALS
  function renderGuildModal() {
    $("guildCurrentName").textContent = getGuild()?.name || "Tán Tu";
    $("guildPkKills").textContent = hero.pkKills;
    const gl = $("guildList");
    gl.innerHTML = "";
    DATA.GUILDS.forEach((g) => {
      const div = document.createElement("div");
      div.className = "guild-card" + (hero.guildId === g.id ? " active" : "");
      div.innerHTML = `
        <div style="font-weight:800;font-size:13.5px;color:${g.color}">${g.name}</div>
        <div class="dim-txt" style="margin:4px 0 8px;">${g.desc}</div>
        <button type="button" class="tvk-btn mini ${hero.guildId === g.id ? "gold" : ""}">${hero.guildId === g.id ? "Đang Gia Nhập" : "Gia Nhập Tông Môn"}</button>
      `;
      div.querySelector("button").onclick = () => {
        hero.guildId = g.id;
        showToast(`⚑ Đã gia nhập [${g.name}]!`);
        renderHudAvatar(); renderGuildModal(); saveGame();
      };
      gl.appendChild(div);
    });
  }

  function renderRankModal() {
    $("rankOnlineTxt").textContent = serverOnlineCount;
    const tb = $("rankTbody");
    const list = leaderboardData.length ? leaderboardData : [
      { name: hero.name, roleId: hero.roleId, level: hero.level, realm: DATA.REALMS[hero.realmIdx], guild: getGuild()?.name || "Tán Tu", power: calcStats().power },
    ];
    tb.innerHTML = list.map((r, i) => `
      <tr style="${r.name === hero.name ? "background:rgba(200,160,85,0.16);" : ""}">
        <td><b class="${i < 3 ? "gold-txt" : ""}">#${i + 1}</b></td>
        <td><b>${escapeHtml(r.name)}</b></td>
        <td>${escapeHtml(DATA.ROLES.find((x) => x.id === r.roleId)?.name || r.roleId)}</td>
        <td>${DATA.formatLevel(r.level || 100)} • ${escapeHtml(r.realm || "")}</td>
        <td>${escapeHtml(r.guild || "Tán Tu")}</td>
        <td class="cyan-txt"><b>${Number(r.power || 0).toLocaleString("vi-VN")}</b></td>
      </tr>
    `).join("");
  }

  function renderShopModal() {
    $("shopGoldTxt").textContent = hero.gold.toLocaleString("vi-VN");
    const sg = $("shopGrid");
    sg.innerHTML = "";
    Object.values(DATA.CONSUMABLES).forEach((c) => {
      const card = document.createElement("div");
      card.className = "shop-card";
      card.innerHTML = `<div><b class="gold-txt">${c.name}</b><div class="dim-txt">${c.desc}</div></div>
        <button type="button" class="tvk-btn mini gold">Mua (${c.cost}◈)</button>`;
      card.querySelector("button").onclick = () => {
        if (hero.gold < c.cost) { showToast("Không đủ Linh Thạch!"); return; }
        hero.gold -= c.cost; addConsumable(c.id, 3);
        AUDIO.loot(); refreshHotbarCounts(); renderShopModal(); saveGame();
        showToast(`◈ Đã mua 3 × ${c.name}!`);
      };
      sg.appendChild(card);
    });
    // Affinity Gift Items sold at Vạn Bảo Các!
    STORY.GIFTS.forEach((gf) => {
      const card = document.createElement("div");
      card.className = "shop-card";
      card.style.borderColor = "rgba(255, 130, 207, 0.55)";
      card.innerHTML = `<div><b style="color:#ff9ce6">🎁 ${gf.name}</b><div class="dim-txt">${gf.desc}</div></div>
        <button type="button" class="tvk-btn mini cyan">Mua (${gf.cost}◈)</button>`;
      card.querySelector("button").onclick = () => {
        if (hero.gold < gf.cost) { showToast("Không đủ Linh Thạch!"); return; }
        hero.gold -= gf.cost; addGiftItem(gf.id, 1);
        AUDIO.loot(); renderShopModal(); saveGame();
        showToast(`🎁 Đã mua [${gf.name}] — Tặng cho NPC để tăng Hảo Cảm!`);
      };
      sg.appendChild(card);
    });
    // Mystery Mythic Gear Box
    const boxCard = document.createElement("div");
    boxCard.className = "shop-card";
    boxCard.innerHTML = `<div><b style="color:#ffbe3b">Rương Thần Binh Ngẫu Nhiên</b><div class="dim-txt">Mở ngay trang bị Huyền ~ Thần Thoại</div></div>
      <button type="button" class="tvk-btn mini cyan">Mở (240◈)</button>`;
    boxCard.querySelector("button").onclick = () => {
      if (hero.gold < 240) { showToast("Cần 240 Linh Thạch!"); return; }
      if (hero.bag.length >= 40) { showToast("Túi đồ đã đầy!"); return; }
      hero.gold -= 240;
      const rar = Math.random() < 0.2 ? 5 : (Math.random() < 0.5 ? 4 : 3);
      const eq = DATA.makeEquip(DATA.EQUIP_SLOTS[Math.floor(Math.random() * 6)].key, rar, hero.level, hero.roleId, hero.isFemale, getGuild());
      hero.bag.push(eq); AUDIO.levelUp(); renderShopModal(); saveGame();
      showToast(`✦ Mở rương nhận [${eq.name}]!`);
    };
    sg.appendChild(boxCard);
  }

  function renderMarketModal() {
    $("mktGoldTxt").textContent = hero.gold.toLocaleString("vi-VN");
    const mg = $("marketGrid");
    mg.innerHTML = "";
    if (!marketListings.length) {
      mg.innerHTML = `<div class="dim-txt">Hiện chưa có vật phẩm rao bán trên Hoán Bảo Đài.</div>`;
      return;
    }
    marketListings.forEach((m) => {
      const rar = DATA.RARITIES[m.item.rarity || 0];
      const card = document.createElement("div");
      card.className = "shop-card";
      card.style.borderColor = rar.color;
      card.innerHTML = `
        <div>
          <b style="color:${rar.color}">${escapeHtml(m.item.name)}${m.item.plus ? ` +${m.item.plus}` : ""}</b>
          <div class="dim-txt">Công +${m.item.atk} • Huyết +${m.item.hp} • Người bán: ${escapeHtml(m.seller)}</div>
        </div>
        <button type="button" class="tvk-btn mini gold">Mua (${m.price}◈)</button>`;
      card.querySelector("button").onclick = () => {
        if (hero.gold < m.price) { showToast("Không đủ Linh Thạch để mua!"); return; }
        if (hero.bag.length >= 40) { showToast("Túi đồ đã đầy!"); return; }
        hero.gold -= m.price;
        NET.send({ type: "marketBuy", id: m.id });
        if (!NET.connected) { hero.bag.push(m.item); marketListings = marketListings.filter((x) => x.id !== m.id); renderMarketModal(); }
      };
      mg.appendChild(card);
    });
  }

  // 10. COMPLETE STORY JOURNAL, NPC AFFINITY & 8 HIDDEN QUESTS [J]
  function renderStoryModal() {
    const unlockedCount = STORY.HIDDEN_QUESTS.filter((h) => getNpcAffinity(h.npc) >= h.reqAffinity).length;
    $("hiddenUnlockedCount").textContent = unlockedCount;
    document.querySelectorAll("[data-story-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.storyTab === activeStoryTab);
    });

    const body = $("storyTabBody");
    body.innerHTML = "";

    if (activeStoryTab === "main") {
      const curQ = QUESTS[hero.questIdx];
      STORY.MAIN_CHAPTERS.forEach((ch) => {
        const isCur = !hero.mainStoryDone && curQ && curQ.chapter === ch.chapter;
        const card = document.createElement("div");
        card.className = "chapter-card" + (isCur ? " current" : "");
        const qHtml = ch.quests.map((q) => {
          const idx = QUESTS.findIndex((x) => x.id === q.id);
          const done = hero.mainStoryDone || idx < hero.questIdx;
          const active = !hero.mainStoryDone && idx === hero.questIdx;
          const statusBadge = done ? `<span style="color:#52e89d;font-weight:800;">✓ Hoàn thành</span>`
            : (active ? `<span class="gold-txt" style="font-weight:800;">Đang làm (${hero.questCount}/${q.need})</span>`
              : `<span class="dim-txt">Chưa mở</span>`);
          return `<div class="chapter-q-row">
            <div>
              <b style="color:${active ? "#ffd45e" : "#dce7fa"}">${escapeHtml(q.title)}</b>
              <div class="dim-txt">${escapeHtml(q.desc)} • Thưởng: +${q.rewardGold}◈, +${q.rewardAffinity}♥</div>
              <div style="font-size:11px;color:#9cc2e8;font-style:italic;margin-top:2px;">"${escapeHtml(q.lore)}"</div>
            </div>
            <div style="flex-shrink:0;">${statusBadge}</div>
          </div>`;
        }).join("");
        card.innerHTML = `
          <div class="chapter-head">
            <b class="gold-txt" style="font-size:13.5px;">${escapeHtml(ch.name)}</b>
            <span class="cyan-txt" style="font-size:11px;">${escapeHtml(ch.zone)}</span>
          </div>
          <div class="dim-txt">${escapeHtml(ch.summary)}</div>
          ${qHtml}
        `;
        body.appendChild(card);
      });
      return;
    }

    if (activeStoryTab === "affinity") {
      const grid = document.createElement("div");
      grid.className = "aff-grid";
      Object.values(STORY.NPC_PROFILES).forEach((prof) => {
        const val = getNpcAffinity(prof.id);
        const tier = STORY.getAffinityTier(val);
        const fav = STORY.GIFTS.find((g) => g.id === prof.favGift);
        const hqs = STORY.HIDDEN_QUESTS.filter((h) => h.npc === prof.id);
        const card = document.createElement("div");
        card.className = "aff-card";
        card.innerHTML = `
          <div class="aff-top">
            <img class="aff-portrait" src="${prof.portrait}" alt="${escapeHtml(prof.name)}" />
            <div style="flex:1;min-width:0;">
              <div style="font-weight:800;font-size:13px;color:#ffd45e;">${escapeHtml(prof.name)}</div>
              <div class="dim-txt">${escapeHtml(prof.title)}</div>
              <div style="font-size:11px;margin-top:2px;">Quan hệ: <b style="color:${tier.color}">${tier.name} (${val}/150 ♥)</b></div>
              <div class="aff-bar-track"><div class="aff-bar-fill" style="width:${Math.min(100, (val / 150) * 100)}%"></div></div>
            </div>
          </div>
          <div class="dim-txt" style="font-size:11px;">${escapeHtml(prof.bio)}</div>
          <div style="font-size:11px;color:#ff9ce6;">🎁 Quà yêu thích (+35♥): <b>${fav ? fav.name : ""}</b></div>
          <div style="font-size:10.5px;color:#b8c7e0;">
            ${hqs.map((h) => val >= h.reqAffinity
              ? `<div style="color:#52e89d;">✓ Đã mở: ${escapeHtml(h.title)}</div>`
              : `<div>🔒 Cần ${h.reqAffinity}♥: Nhiệm Vụ Ẩn ???</div>`).join("")}
          </div>
          <div class="aff-actions"></div>
        `;
        const actBox = card.querySelector(".aff-actions");
        const talkBtn = document.createElement("button");
        talkBtn.type = "button"; talkBtn.className = "tvk-btn mini gold";
        talkBtn.textContent = hero.talkedNpc[prof.id] ? "💬 Đã Tâm Giao" : "💬 Tâm Giao (+15♥)";
        talkBtn.onclick = () => {
          const npcObj = npcs.find((n) => n.id === prof.id) || { id: prof.id, name: prof.name, title: prof.title };
          openNpcDialog(npcObj, true);
        };
        actBox.appendChild(talkBtn);

        const ownedGifts = hero.bag.filter((x) => x.kind === "gift" && x.qty > 0);
        if (ownedGifts.length) {
          ownedGifts.slice(0, 2).forEach((gf) => {
            const gb = document.createElement("button");
            gb.type = "button"; gb.className = "tvk-btn mini cyan";
            gb.textContent = `🎁 Tặng ${gf.name} (${gf.qty})`;
            gb.onclick = () => giveGiftToNpc(prof.id, gf.id);
            actBox.appendChild(gb);
          });
        } else {
          const sb = document.createElement("button");
          sb.type = "button"; sb.className = "tvk-btn mini";
          sb.textContent = "Mua Quà (Bảo Các)";
          sb.onclick = () => openModal("shop");
          actBox.appendChild(sb);
        }
        grid.appendChild(card);
      });
      body.appendChild(grid);
      return;
    }

    if (activeStoryTab === "novel") {
      if (!novelReader || !NOVEL) {
        body.innerHTML = `<div class="dim-txt">Chưa tải được dữ liệu Tiểu Thuyết 1000 Chương.</div>`;
        return;
      }

      const openAndRenderChapter = (chNum) => {
        const res = novelReader.openChapter(chNum);
        if (res && res.newlyClaimed && res.newlyClaimed.length) {
          res.newlyClaimed.forEach((m) => {
            hero.bonusAtk += m.atk || 0;
            hero.gold += m.gold || 0;
            AUDIO.levelUp();
            showToast(`📖 Thành tựu đọc truyện [${m.title}]: +${m.atk} Công, +${m.gold}◈!`);
          });
          saveGame();
        }
        renderStoryModal();
      };

      const stats = novelReader.getReadingStats();
      const curNum = stats.currentChapter || 1;
      const opened = novelReader.openChapter(curNum);
      if (opened && opened.newlyClaimed && opened.newlyClaimed.length) {
        opened.newlyClaimed.forEach((m) => {
          hero.bonusAtk += m.atk || 0;
          hero.gold += m.gold || 0;
          showToast(`📖 Thành tựu đọc truyện [${m.title}]: +${m.atk} Công, +${m.gold}◈!`);
        });
        saveGame();
      }
      const ch = opened.chapter;
      const isBookmarked = stats.bookmarks.includes(ch.number);

      const toolbar = document.createElement("div");
      toolbar.className = "novel-toolbar";

      const volSel = document.createElement("select");
      volSel.className = "novel-select";
      NOVEL.volumes.forEach((v) => {
        const opt = document.createElement("option");
        opt.value = String(v.startCh);
        opt.textContent = `Quyển ${v.vol}: ${v.name} (Ch.${v.startCh}–${v.endCh})`;
        if (v.vol === ch.volume) opt.selected = true;
        volSel.appendChild(opt);
      });
      volSel.onchange = () => openAndRenderChapter(Number(volSel.value));
      toolbar.appendChild(volSel);

      const numInp = document.createElement("input");
      numInp.type = "number"; numInp.min = "1"; numInp.max = "1000";
      numInp.value = String(ch.number);
      numInp.className = "novel-input num";
      toolbar.appendChild(numInp);

      const goBtn = document.createElement("button");
      goBtn.type = "button"; goBtn.className = "tvk-btn mini gold";
      goBtn.textContent = "Đi tới";
      goBtn.onclick = () => openAndRenderChapter(Number(numInp.value) || 1);
      toolbar.appendChild(goBtn);

      const searchInp = document.createElement("input");
      searchInp.type = "text"; searchInp.className = "novel-input search";
      searchInp.placeholder = "Tìm chương (vd: Cổ Long, Độ Kiếp, Hàn Băng)...";
      searchInp.value = novelSearchQuery;
      searchInp.onkeydown = (ev) => {
        if (ev.key === "Enter") { novelSearchQuery = searchInp.value.trim(); renderStoryModal(); }
      };
      toolbar.appendChild(searchInp);

      const searchBtn = document.createElement("button");
      searchBtn.type = "button"; searchBtn.className = "tvk-btn mini cyan";
      searchBtn.textContent = "🔍 Tìm";
      searchBtn.onclick = () => { novelSearchQuery = searchInp.value.trim(); renderStoryModal(); };
      toolbar.appendChild(searchBtn);

      body.appendChild(toolbar);

      const statsBar = document.createElement("div");
      statsBar.className = "novel-stats-bar";
      statsBar.innerHTML = `
        <span>📚 <b>Cửu Thiên Nghịch Mệnh: Thanh Vân Kiếp</b> — 10 Quyển • 1,000 Chương</span>
        <span>Đã đọc: <b class="gold-txt">${stats.readCount}/1,000</b> (${stats.progressPct}%) • Dấu trang: <b>${stats.bookmarks.length}</b></span>
      `;
      body.appendChild(statsBar);

      if (novelSearchQuery) {
        const matches = novelReader.searchTitles(novelSearchQuery, 18);
        const resBox = document.createElement("div");
        resBox.className = "novel-search-results";
        if (!matches.length) {
          resBox.innerHTML = `<div class="dim-txt">Không tìm thấy chương khớp từ khóa "${escapeHtml(novelSearchQuery)}".</div>`;
        } else {
          matches.forEach((m) => {
            const mb = document.createElement("button");
            mb.type = "button"; mb.className = "novel-search-item";
            mb.innerHTML = `<b class="gold-txt">Ch.${m.number}</b> (Q.${m.volume}): ${escapeHtml(m.title)}`;
            mb.onclick = () => { novelSearchQuery = ""; openAndRenderChapter(m.number); };
            resBox.appendChild(mb);
          });
        }
        body.appendChild(resBox);
      }

      const readerBox = document.createElement("div");
      readerBox.className = "novel-reader-box";
      readerBox.innerHTML = `
        <div class="novel-chapter-head">
          <div class="novel-chapter-title">Chương ${ch.number}: ${escapeHtml(ch.title)}</div>
          <div class="novel-meta">
            <span>Quyển ${ch.volume}: ${escapeHtml(ch.volumeName)}</span>
            <span>Tiểu hồi: ${escapeHtml(ch.arc)} (${escapeHtml(ch.beat)})</span>
            <span>Địa điểm: ${escapeHtml(ch.zone)}</span>
            <span>Cảnh giới: ${escapeHtml(ch.realm)}</span>
          </div>
        </div>
        ${ch.paragraphs.map((p) => `<p class="novel-para">${escapeHtml(p)}</p>`).join("")}
      `;
      body.appendChild(readerBox);

      const navRow = document.createElement("div");
      navRow.className = "novel-nav-row";
      const prevBtn = document.createElement("button");
      prevBtn.type = "button"; prevBtn.className = "tvk-btn mini";
      prevBtn.textContent = "◀ Chương Trước";
      prevBtn.disabled = ch.number <= 1;
      prevBtn.onclick = () => openAndRenderChapter(ch.number - 1);

      const bmBtn = document.createElement("button");
      bmBtn.type = "button"; bmBtn.className = "tvk-btn mini " + (isBookmarked ? "gold" : "");
      bmBtn.textContent = isBookmarked ? "★ Đã Đánh Dấu Chương" : "☆ Đánh Dấu Chương";
      bmBtn.onclick = () => { novelReader.toggleBookmark(ch.number); renderStoryModal(); };

      const randBtn = document.createElement("button");
      randBtn.type = "button"; randBtn.className = "tvk-btn mini cyan";
      randBtn.textContent = "🎲 Chương Ngẫu Nhiên";
      randBtn.onclick = () => openAndRenderChapter(1 + Math.floor(Math.random() * 1000));

      const nextBtn = document.createElement("button");
      nextBtn.type = "button"; nextBtn.className = "tvk-btn mini gold";
      nextBtn.textContent = "Chương Tiếp ▶";
      nextBtn.disabled = ch.number >= 1000;
      nextBtn.onclick = () => openAndRenderChapter(ch.number + 1);

      navRow.append(prevBtn, bmBtn, randBtn, nextBtn);
      body.appendChild(navRow);
      return;
    }

    // Tab 3: 8 Hidden Affinity-Gated Quests
    const hgrid = document.createElement("div");
    hgrid.className = "hq-grid";
    STORY.HIDDEN_QUESTS.forEach((hq) => {
      const prof = STORY.NPC_PROFILES[hq.npc];
      const aff = getNpcAffinity(hq.npc);
      const unlocked = aff >= hq.reqAffinity;
      const done = Boolean(hero.hiddenDone[hq.id]);
      const cur = hero.hiddenProg[hq.id] || 0;
      const canClaim = unlocked && !done && cur >= hq.need;

      const card = document.createElement("div");
      card.className = "hq-card " + (done ? "done" : (unlocked ? "unlocked" : "locked"));
      if (!unlocked) {
        card.innerHTML = `
          <div style="font-weight:800;color:#96a5be;">🔒 [Nhiệm Vụ Ẩn — Chưa Kích Hoạt]</div>
          <div class="dim-txt" style="margin-top:4px;">Yêu cầu Độ Hảo Cảm với <b class="gold-txt">${escapeHtml(prof.name)}</b> đạt <b>${hq.reqAffinity}♥</b> (hiện có: ${aff}♥).</div>
          <div style="font-size:11px;color:#ff9ce6;margin-top:6px;">Mẹo: Tặng quà hoặc Trò Chuyện Tâm Giao với ${escapeHtml(prof.name)} để kích hoạt!</div>
        `;
      } else {
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b style="color:${done ? "#52e89d" : "#ff9ce6"}">🗝 ${escapeHtml(hq.title)}</b>
            <span class="dim-txt">${escapeHtml(prof.name)}</span>
          </div>
          <div style="font-size:11px;color:#a8c7e8;font-style:italic;margin:4px 0;">"${escapeHtml(hq.hook)}"</div>
          <div class="dim-txt">Mục tiêu: ${escapeHtml(hq.desc)} (<b>${done ? hq.need : cur}/${hq.need}</b>)</div>
          <div style="font-size:11px;color:#ffd45e;margin-top:4px;">Thưởng: ${escapeHtml(hq.rewardText)}</div>
          <div style="margin-top:7px;display:flex;gap:6px;">
            ${done
              ? `<span style="color:#52e89d;font-weight:800;">✓ Đã Hoàn Thành &amp; Nhận Thưởng</span>`
              : (canClaim
                ? `<button type="button" class="tvk-btn mini gold" data-claim="${hq.id}">✦ Nhận Thưởng Độc Quyền</button>`
                : `<button type="button" class="tvk-btn mini cyan" data-track="${hq.id}">${hero.activeHiddenId === hq.id ? "✓ Đang Theo Dõi" : "▶ Theo Dõi Trên HUD"}</button>`)}
          </div>
        `;
        const cb = card.querySelector("[data-claim]");
        if (cb) cb.onclick = () => claimHiddenQuest(hq.id);
        const tb = card.querySelector("[data-track]");
        if (tb) tb.onclick = () => { hero.activeHiddenId = hq.id; updateQuestUI(); renderStoryModal(); };
      }
      hgrid.appendChild(card);
    });
    body.appendChild(hgrid);
  }

  function openNpcDialog(npc, showTalkNow = false) {
    const prof = STORY.NPC_PROFILES[npc.id] || STORY.NPC_PROFILES.tanmoc;
    const val = getNpcAffinity(prof.id);
    const tier = STORY.getAffinityTier(val);

    $("npcDialogTitle").textContent = `${prof.name} — ${prof.title}`;
    $("npcAffinityHeader").innerHTML = `
      <img class="aff-portrait" src="${prof.portrait}" alt="${escapeHtml(prof.name)}" />
      <div style="flex:1;">
        <div style="font-size:12px;">Độ Hảo Cảm: <b style="color:${tier.color}">${tier.name} (${val}/150 ♥)</b></div>
        <div class="aff-bar-track"><div class="aff-bar-fill" style="width:${Math.min(100, (val / 150) * 100)}%"></div></div>
        <div class="dim-txt" style="margin-top:3px;font-size:11px;">${escapeHtml(prof.bio)}</div>
      </div>
    `;

    const talkBox = $("npcTalkBox");
    talkBox.innerHTML = "";
    if (showTalkNow && !hero.talkedNpc[prof.id]) {
      talkBox.classList.remove("hidden");
      talkBox.innerHTML = `<div style="font-weight:800;color:#ffd45e;margin-bottom:6px;">💬 ${escapeHtml(prof.talkQuestion)}</div>`;
      prof.talkChoices.forEach((ch) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "tvk-btn mini"; b.style.display = "block"; b.style.width = "100%"; b.style.textAlign = "left"; b.style.marginBottom = "5px";
        b.textContent = "▸ " + ch.text;
        b.onclick = () => {
          hero.talkedNpc[prof.id] = true;
          addAffinity(prof.id, ch.pts, "Tâm Giao");
          showToast(ch.reply);
          openNpcDialog(npc, false);
        };
        talkBox.appendChild(b);
      });
    } else {
      talkBox.classList.add("hidden");
    }

    // Quick Gift Buttons in NPC Dialog!
    const gRow = $("npcGiftRow");
    gRow.innerHTML = "";
    const gifts = hero.bag.filter((x) => x.kind === "gift" && x.qty > 0);
    if (gifts.length) {
      gifts.forEach((gf) => {
        const isFav = prof.favGift === gf.id;
        const b = document.createElement("button");
        b.type = "button"; b.className = "tvk-btn mini " + (isFav ? "gold" : "cyan");
        b.textContent = `🎁 Tặng ${gf.name} (${gf.qty}) ${isFav ? "+35♥" : "+20♥"}`;
        b.onclick = () => giveGiftToNpc(prof.id, gf.id);
        gRow.appendChild(b);
      });
    }

    const btns = $("npcDialogBtns");
    btns.innerHTML = "";
    const addBtn = (txt, cls, fn) => {
      const b = document.createElement("button"); b.type = "button"; b.className = `tvk-btn ${cls}`; b.textContent = txt;
      b.onclick = () => { closeModal(); fn(); }; btns.appendChild(b);
    };
    if (!hero.talkedNpc[prof.id] && !showTalkNow) {
      const tb = document.createElement("button"); tb.type = "button"; tb.className = "tvk-btn gold"; tb.textContent = "💬 Trò Chuyện Tâm Giao (+15♥)";
      tb.onclick = () => openNpcDialog(npc, true); btns.appendChild(tb);
    }
    addBtn("📜 Xem Cốt Truyện & Nhiệm Vụ Ẩn [J]", "cyan", () => { activeStoryTab = "hidden"; openModal("story"); });

    if (npc.id === "tanmoc") {
      $("npcDialogText").textContent = "Chào mừng đạo hữu tới Thanh Vân Hoàng Thành! Hãy tập chiêu lên Mộc Nhân để kiểm tra DPS, sau đó ngồi thiền [X] đủ 36 Chu Thiên để Độ Kiếp!";
      addBtn("Đi Tới Mộc Nhân", "gold", () => { moveTarget = { x: dummies[0].x - 52, y: dummies[0].y + 10 }; });
      addBtn("Mở Tu Luyện Cảm Khí", "", () => openModal("cult"));
    } else if (npc.id === "thienco") {
      $("npcDialogText").textContent = "Ta nắm giữ Thiên Cơ Trận của 4 Đại Lục. Đạo hữu muốn truyền tống hay tái tạo Bản Đồ Thế Giới Mới toàn server?";
      addBtn("Mở Bản Đồ Thế Giới [M]", "gold", () => openModal("map"));
      addBtn("Cập Nhật Map Mới Ngay", "", () => { if (NET.connected) NET.send({ type: "regenWorld" }); else applyWorldSeed(world.seed + 1, hero.name); });
    } else if (npc.id === "vanbao") {
      $("npcDialogText").textContent = "Vạn Bảo Các cung cấp đan dược thượng hạng, quà tặng hảo cảm NPC và kết nối trực tiếp tới Hoán Bảo Đài!";
      addBtn("Mở Vạn Bảo Các", "gold", () => openModal("shop"));
      addBtn("Mở Hoán Bảo Đài [G]", "", () => openModal("market"));
    } else {
      $("npcDialogText").textContent = "Võ Đài Sứ Long Thương kính chào! Đạo hữu muốn chọn Bang Hội, thách đấu PK 1v3 hay khiêu chiến Cổ Long Hỗn Nguyên?";
      addBtn("Bang Hội & PK", "red", () => openModal("guild"));
      addBtn("Bí Cảnh & World Boss [F]", "gold", () => openModal("dungeon"));
    }
    openModal("npc");
  }

  // ==================== WEBSOCKET MULTIPLAYER EVENTS ====================
  function initNetwork() {
    NET.on("connected", (ok) => {
      const dot = $("hudNetDot");
      dot.textContent = ok ? "● Online" : "○ Offline";
      dot.className = "net-pill " + (ok ? "online" : "offline");
    });
    NET.on("welcome", (msg) => {
      serverOnlineCount = msg.onlineCount || 1;
      marketListings = msg.market || [];
      leaderboardData = msg.leaderboard || [];
      remotePlayers.clear();
      (msg.players || []).forEach((p) => remotePlayers.set(p.id, p));
      if (msg.worldBoss) serverWorldBoss = msg.worldBoss;
      if (msg.worldSeed && msg.worldSeed !== world.seed) applyWorldSeed(msg.worldSeed, "Server");
    });
    NET.on("worldBossSync", (msg) => {
      if (msg.boss) {
        serverWorldBoss = msg.boss;
        const wbMob = monsters.find((m) => m.isServerWorldBoss && !m.dead);
        if (wbMob) { wbMob.hp = msg.boss.hp; wbMob.maxHp = msg.boss.maxHp; }
        if (activeModal === "dungeon") renderDungeonModal();
      }
    });
    NET.on("worldBossDefeated", (msg) => {
      if (msg.boss) serverWorldBoss = msg.boss;
      const wbMob = monsters.find((m) => m.isServerWorldBoss && !m.dead);
      if (wbMob) { wbMob.hp = 0; wbMob.dead = true; }
      const eq = DATA.makeEquip(DATA.EQUIP_SLOTS[Math.floor(Math.random() * 6)].key, 5, Math.max(hero.level, 350), hero.roleId, hero.isFemale, getGuild());
      if (hero.bag.length < 40) hero.bag.push(eq);
      hero.gold += 800;
      AUDIO.levelUp();
      showToast(`🏆 World Boss Cổ Long bị hạ! Nhận [${eq.name}] + 800◈!`);
      if (activeModal === "dungeon") renderDungeonModal();
      saveGame();
    });
    NET.on("playerJoin", (msg) => {
      serverOnlineCount = msg.onlineCount || (remotePlayers.size + 1);
      if (msg.player) remotePlayers.set(msg.player.id, msg.player);
    });
    NET.on("playerState", (msg) => {
      if (msg.player) remotePlayers.set(msg.player.id, msg.player);
    });
    NET.on("playerLeave", (msg) => {
      serverOnlineCount = msg.onlineCount || Math.max(1, remotePlayers.size);
      remotePlayers.delete(msg.id);
    });
    NET.on("skillVfx", (msg) => {
      const types = ["rain", "proj", "arc", "orbit", "thunder", "ult"];
      spawnSkillVfx(types[msg.skillIdx] || "rain", msg.x, msg.y, msg.fx, msg.fy, Math.atan2(msg.fy - msg.y, msg.fx - msg.x), msg.color || "#5ee8ff");
    });
    NET.on("pvpDamaged", (msg) => {
      damageHero(msg.dmg || 40, `[PK] ${msg.fromName}`);
      showToast(`⚔ Đạo hữu ${msg.fromName} vừa tấn công PK bạn (-${msg.dmg} HP)!`);
    });
    NET.on("chat", (msg) => {
      addChat(msg.ch || "Thế giới", msg.who || "", msg.msg || "", msg.color || "#5ee8ff");
      if (msg.who === hero.name) chatBubbles.push({ x: hero.x, y: hero.y, text: msg.msg, life: 4.5 });
    });
    NET.on("worldSeedUpdate", (msg) => applyWorldSeed(msg.worldSeed, msg.by));
    NET.on("marketSync", (msg) => { marketListings = msg.market || []; if (activeModal === "market") renderMarketModal(); });
    NET.on("marketBought", (msg) => {
      if (msg.entry?.item) {
        hero.bag.push(msg.entry.item);
        AUDIO.levelUp();
        showToast(`⚖ Mua thành công [${msg.entry.item.name}] từ Hoán Bảo Đài!`);
        saveGame();
        if (activeModal === "market") renderMarketModal();
      }
    });
    NET.on("rankings", (msg) => {
      leaderboardData = msg.leaderboard || [];
      serverOnlineCount = msg.onlineCount || serverOnlineCount;
      if (activeModal === "rank") renderRankModal();
    });

    const st = calcStats();
    NET.connect({
      name: hero.name, roleId: hero.roleId, isFemale: hero.isFemale,
      guild: getGuild()?.tag || "", guildColor: getGuild()?.color || "#57e0f5",
      level: hero.level, realm: DATA.REALMS[hero.realmIdx], power: st.power,
      x: hero.x, y: hero.y, hp: hero.hp, maxHp: st.maxHp, hasWings: hasWings(),
    });
  }

  // ==================== START OVERLAY & EVENTS ====================
  let startPreviewTimer = 0;
  function setupStartOverlay() {
    const grid = $("startRoleGrid");
    grid.innerHTML = "";
    DATA.ROLES.forEach((r) => {
      const c = document.createElement("div");
      c.className = "role-card" + (r.id === hero.roleId ? " active" : "");
      c.innerHTML = `<div class="rc-name" style="color:${r.color}">${r.name}</div><div class="rc-wp">${r.weapon}</div>`;
      c.onclick = () => { hero.roleId = r.id; setupStartOverlay(); AUDIO.click(); };
      grid.appendChild(c);
    });
    const role = getRole();
    $("startRoleSummary").innerHTML = `<b style="color:${role.color}">${role.name}</b> • ${role.tag}<br>${role.passive}`;
    $("btnGenderMale").classList.toggle("active", !hero.isFemale);
    $("btnGenderFemale").classList.toggle("active", hero.isFemale);
  }

  function renderStartPreview() {
    const cv = $("startPreviewCanvas");
    if (!cv || started) return;
    const pctx = cv.getContext("2d");
    pctx.clearRect(0, 0, cv.width, cv.height);
    ART.drawTeleportCircle(pctx, 80, 132, animT);
    ART.drawChibiHero(pctx, 80, 146, 2.95, { roleId: hero.roleId, isFemale: hero.isFemale, dir: "down", moving: true, hasWings: true, animT });
  }

  function enterWorld(isGuest = false) {
    if (started) return;
    const rawName = $("inputHeroName").value.trim();
    hero.name = isGuest ? (rawName || `Khách_${Math.floor(100 + Math.random() * 899)}`) : (rawName || "Thanh Vân Kiếm Khách");
    started = true;
    seedStarterGear();
    const st = calcStats();
    hero.hp = st.maxHp; hero.mp = st.maxMp;
    spawnWorldEntities();

    $("startOverlay").classList.add("hidden");
    $("hudRoot").classList.remove("hidden");
    buildHotbar();
    renderHudAvatar();
    updateOnboardingUI();
    updateQuestUI();
    renderDpsMeter();

    addChat("Hệ thống", "", `Chào mừng ${hero.name} gia nhập Thanh Vân Ký Online (Khu 1)!`, "#ffd45e");
    addChat("Thế giới", "Tô Thanh Loan", "Đạo hữu mới tới hãy thử chiêu lên Mộc Nhân Hoàng Thành để test DPS nhé!", "#5ee8ff");
    initNetwork();
    saveGame();
  }

  function bindEvents() {
    window.addEventListener("resize", () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; });
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;

    $("btnGenderMale").onclick = () => { hero.isFemale = false; setupStartOverlay(); };
    $("btnGenderFemale").onclick = () => { hero.isFemale = true; setupStartOverlay(); };
    $("btnStartPlay").onclick = () => enterWorld(false);
    $("btnQuickGuest").onclick = () => enterWorld(true);

    // Utility bar & close modals
    document.querySelectorAll("[data-modal]").forEach((b) => { b.onclick = () => openModal(b.dataset.modal); });
    document.querySelectorAll("[data-close]").forEach((b) => { b.onclick = closeModal; });
    $("modalBackdrop").addEventListener("click", (e) => { if (e.target === $("modalBackdrop") && activeModal !== "dead") closeModal(); });

    $("btnOpenCharAvatar").onclick = () => openModal("bag");
    $("btnOpenMapRadar").onclick = () => openModal("map");
    $("btnQuickTp").onclick = () => openModal("map");
    $("btnNpcShortcut").onclick = () => openNpcDialog(npcs[0]);
    $("btnMuteAudio").onclick = () => { const m = AUDIO.toggle(); $("muteIcon").textContent = m ? "✕" : "♪"; };

    $("btnPkToggle").onclick = () => {
      hero.pkMode = !hero.pkMode;
      const b = $("btnPkToggle");
      b.textContent = hero.pkMode ? "Đồ sát PK" : "Hòa bình";
      b.className = "pk-toggle " + (hero.pkMode ? "pk" : "peace");
      showToast(hero.pkMode ? "⚔ Đã bật chế độ ĐỒ SÁT PK — có thể công kích đạo hữu khác!" : "✓ Đã chuyển về chế độ Hòa Bình.");
    };

    // Onboarding & Quest buttons
    $("btnOnboardGo").onclick = () => {
      const step = ONBOARD_STEPS[hero.onboardStep];
      if (!step) return;
      if (step.action === "dummy") { moveTarget = { x: dummies[0].x - 52, y: dummies[0].y + 8 }; showToast("▶ Đang di chuyển tới Mộc Nhân Hoàng Thành..."); }
      else if (step.action === "meditate") toggleMeditation();
      else if (step.action === "skills") openModal("skills");
      else if (step.action === "map") openModal("map");
    };
    $("btnOpenStoryHud").onclick = () => openModal("story");
    document.querySelectorAll("[data-story-tab]").forEach((b) => {
      b.onclick = () => { activeStoryTab = b.dataset.storyTab; renderStoryModal(); };
    });
    $("btnAutoQuest").onclick = () => {
      const q = QUESTS[hero.questIdx];
      if (!q || hero.mainStoryDone) { openModal("story"); return; }
      if (q.type === "dummy") { moveTarget = { x: dummies[0].x - 52, y: dummies[0].y + 8 }; hero.autoCombat = true; updateHotbarToggles(); }
      else if (q.type === "breakthrough") { openModal("cult"); }
      else if (q.type === "kill") { teleportHero(world.biomeCenters[1].x, world.biomeCenters[1].y, "Thanh Vân Ngoại Thành"); hero.autoCombat = true; updateHotbarToggles(); }
      else if (q.type === "chest") {
        const ch = world.chests.find((c) => !c.opened);
        if (ch) teleportHero(ch.x - 18, ch.y, "Rương Bảo Vật");
      } else if (q.type === "tower" || q.type === "tower3" || q.type === "worldboss_dmg") {
        openModal("dungeon");
      } else if (q.type === "pk_or_kill") {
        openModal("guild");
      } else {
        teleportHero(world.biomeCenters[2].x, world.biomeCenters[2].y, "Huyền Trúc Bí Cảnh"); hero.autoCombat = true; updateHotbarToggles();
      }
    };

    // DPS Meter controls
    $("btnDpsReset").onclick = () => { dpsState.totalDmg = 0; dpsState.startTime = 0; dpsState.bySkill = {}; renderDpsMeter(); };
    $("btnDpsToggle").onclick = () => { $("dpsBody").classList.toggle("hidden"); };

    // Chat
    document.querySelectorAll(".chat-tab").forEach((t) => {
      t.onclick = () => {
        document.querySelectorAll(".chat-tab").forEach((x) => x.classList.remove("active"));
        t.classList.add("active"); activeChatChannel = t.dataset.ch; renderChat();
      };
    });
    $("btnChatCollapse").onclick = () => { $("chatPanel").classList.toggle("collapsed"); };
    $("chatForm").onsubmit = (e) => {
      e.preventDefault();
      const inp = $("chatInput"), txt = inp.value.trim();
      if (!txt) return;
      inp.value = ""; inp.blur();
      const ch = activeChatChannel === "Tất cả" || activeChatChannel === "Hệ thống" ? "Thế giới" : activeChatChannel;
      if (NET.connected) NET.send({ type: "chat", ch, msg: txt, color: "#ffd45e" });
      else addChat(ch, hero.name, txt, "#ffd45e");
    };

    // Bag buttons
    document.querySelectorAll(".plus-btn").forEach((b) => {
      b.onclick = () => {
        if (hero.potPoints <= 0) return;
        hero.potPoints -= 1; hero[b.dataset.pot] += 1;
        AUDIO.click(); renderBagModal(); saveGame();
      };
    });
    $("btnSortBag").onclick = () => { hero.bag.sort((a, b) => (b.rarity || 0) - (a.rarity || 0)); renderBagModal(); };
    $("btnSellJunk").onclick = () => {
      let sold = 0, earned = 0;
      hero.bag = hero.bag.filter((it) => {
        if (it.kind === "equip" && (it.rarity || 0) === 0) { sold++; earned += 35; return false; }
        return true;
      });
      hero.gold += earned; showToast(sold ? `Đã bán ${sold} đồ Phàm (+${earned}◈)` : "Không có trang bị Phàm nào.");
      renderBagModal(); saveGame();
    };

    // Cultivation buttons
    $("btnCultMeditate").onclick = () => { closeModal(); toggleMeditation(); };
    $("btnCultBreak").onclick = attemptBreakthrough;

    // World Map click-to-teleport & Auto-Update Seed
    $("worldMapCanvas").onclick = (e) => {
      const rect = e.target.getBoundingClientRect();
      const wx = ((e.clientX - rect.left) / rect.width) * WORLD.PX_SIZE;
      const wy = ((e.clientY - rect.top) / rect.height) * WORLD.PX_SIZE;
      if (!world.isBlocked(wx, wy)) { teleportHero(wx, wy, world.getBiomeAt(wx, wy).name); closeModal(); }
      else showToast("Vị trí đó là sông hoặc dung nham, hãy chọn vùng đất liền!");
    };
    $("btnSpawnWorldEvent").onclick = () => { triggerWorldEvent(); renderMapModal(); };
    $("btnRegenWorld").onclick = () => {
      if (NET.connected) NET.send({ type: "regenWorld" });
      else applyWorldSeed(world.seed + 1, hero.name);
    };

    // Guild PK 1v3 wave
    $("btnSummonPkWave").onclick = () => {
      closeModal();
      const bm = DATA.BIOMES[1];
      const names = ["Huyết Ma Kiếm Khách", "Sát Thần Đạo Nhân", "U Minh Nữ Tu"];
      const roles = ["DaoTu", "PhapTu", "LinhTu"];
      names.forEach((nm, i) => {
        const ang = (i / 3) * Math.PI * 2;
        monsters.push(makeMonster(bm, hero.x + Math.cos(ang) * 140, hero.y + Math.sin(ang) * 110, i === 0, {
          name: nm, roleId: roles[i], isFemale: i === 2, guildColor: "#ff5560",
        }));
      });
      showToast("⚔ 3 Cao Thủ Bang Đối Địch đã xuất hiện xung quanh bạn!");
      AUDIO.thunder();
    };

    $("btnChallengeWorldBoss").onclick = () => {
      closeModal();
      const cel = world.biomeCenters[5];
      teleportHero(cel.x, cel.y + 92, "Thượng Giới Cửu Thiên — World Boss");
      let wb = monsters.find((m) => m.isServerWorldBoss && !m.dead);
      if (!wb) {
        wb = makeMonster(DATA.BIOMES[5], cel.x, cel.y - 52, true);
        wb.name = serverWorldBoss.name;
        wb.hp = serverWorldBoss.hp || 45000;
        wb.maxHp = serverWorldBoss.maxHp || 45000;
        wb.isServerWorldBoss = true;
        monsters.push(wb);
      }
      showToast("⚡ Đang khiêu chiến Cổ Long Hỗn Nguyên [WORLD BOSS TOÀN SERVER]!");
    };
    $("btnRefreshRank").onclick = () => { NET.send({ type: "getRankings" }); renderRankModal(); };
    $("btnOpenBagToSell").onclick = () => openModal("bag");
    $("btnRespawn").onclick = () => {
      hero.dead = false; const st = calcStats(); hero.hp = st.maxHp; hero.mp = st.maxMp;
      teleportHero(world.biomeCenters[0].x, world.biomeCenters[0].y + 42, "Thanh Vân Hoàng Thành");
      closeModal();
    };

    // Canvas click (NPC dialogue / attack dummy / walk)
    canvas.addEventListener("mousedown", (e) => {
      if (!started || activeModal) return;
      const wx = e.clientX - canvas.width * 0.5 + camX;
      const wy = e.clientY - canvas.height * 0.5 + camY;
      mouseWorldX = wx; mouseWorldY = wy;

      for (const n of npcs) {
        if (Math.hypot(n.x - wx, n.y - 24 - wy) < 38) { openNpcDialog(n); return; }
      }
      if (Math.hypot(world.cityProps.teleport.x - wx, world.cityProps.teleport.y - wy) < 76) {
        openModal("map"); return;
      }
      if (world.cityProps.dungeonPortal && Math.hypot(world.cityProps.dungeonPortal.x - wx, world.cityProps.dungeonPortal.y - 20 - wy) < 52) {
        openModal("dungeon"); return;
      }
      for (const dum of dummies) {
        if (Math.hypot(dum.x - wx, dum.y - 24 - wy) < 42) {
          if (Math.hypot(dum.x - hero.x, dum.y - hero.y) < 120) castBasicAttack();
          else moveTarget = { x: dum.x - 45, y: dum.y + 8 };
          return;
        }
      }
      hero.meditating = false; hero.autoCombat = false; updateHotbarToggles();
      moveTarget = { x: wx, y: wy };
    });

    // Keyboard Controls
    window.addEventListener("keydown", (e) => {
      keys[e.code] = true;
      if (!started) { if (e.code === "Enter") enterWorld(false); return; }
      if (document.activeElement?.tagName === "INPUT") {
        if (e.code === "Escape") document.activeElement.blur();
        return;
      }
      if (e.code === "Escape") { if (activeModal && activeModal !== "dead") closeModal(); return; }
      if (e.code === "KeyT") { e.preventDefault(); $("chatPanel").classList.remove("collapsed"); $("chatInput").focus(); return; }
      if (e.code === "KeyB" || e.code === "KeyC") { activeModal === "bag" ? closeModal() : openModal("bag"); return; }
      if (e.code === "KeyK") { activeModal === "skills" ? closeModal() : openModal("skills"); return; }
      if (e.code === "KeyM") { activeModal === "map" ? closeModal() : openModal("map"); return; }
      if (e.code === "KeyG") { activeModal === "market" ? closeModal() : openModal("market"); return; }
      if (e.code === "KeyY") { activeModal === "rank" ? closeModal() : openModal("rank"); return; }
      if (e.code === "KeyF") { activeModal === "dungeon" ? closeModal() : openModal("dungeon"); return; }
      if (e.code === "KeyP") { activeModal === "petmount" ? closeModal() : openModal("petmount"); return; }
      if (e.code === "KeyJ") { activeModal === "story" ? closeModal() : openModal("story"); return; }
      if (activeModal) return;

      if (e.code === "Space") { e.preventDefault(); castBasicAttack(); }
      else if (e.code === "ShiftLeft" || e.code === "ShiftRight") useDash();
      else if (e.code === "KeyV") toggleMount();
      else if (e.code >= "Digit1" && e.code <= "Digit6") castSkill(Number(e.code.slice(5)) - 1);
      else if (e.code === "KeyZ") useTalisman();
      else if (e.code === "KeyX") toggleMeditation();
      else if (e.code === "KeyQ") useQuickPotion("hoihuyet");
      else if (e.code === "KeyE") useQuickPotion("hoilinh");
      else if (e.code === "KeyH") { hero.autoCombat = !hero.autoCombat; if (hero.autoCombat) hero.meditating = false; updateHotbarToggles(); }
    });
    window.addEventListener("keyup", (e) => { keys[e.code] = false; });
  }

  // ==================== MAIN RAF LOOP ====================
  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    fpsCount++; fpsTimer += dt;
    if (fpsTimer >= 0.6) { fpsVal = Math.round(fpsCount / fpsTimer); fpsCount = 0; fpsTimer = 0; }

    if (started) {
      update(dt);
      render();
      updateHud();
      if (activeModal === "bag") {
        const cv = $("charModalCanvas");
        if (cv) {
          const cctx = cv.getContext("2d"); cctx.clearRect(0, 0, cv.width, cv.height);
          ART.drawChibiHero(cctx, 60, 118, 2.45, { roleId: hero.roleId, isFemale: hero.isFemale, guildColor: getGuild()?.color, hasWings: hasWings(), dir: "down", animT });
        }
      } else if (activeModal === "cult") {
        const cv = $("cultCanvas");
        if (cv) {
          const cctx = cv.getContext("2d"); cctx.clearRect(0, 0, cv.width, cv.height);
          ART.drawChibiHero(cctx, 85, 148, 2.9, { roleId: hero.roleId, isFemale: hero.isFemale, meditating: true, hasWings: hasWings(), animT });
        }
      }
    } else {
      animT += dt;
      render();
      renderStartPreview();
    }
    requestAnimationFrame(frame);
  }

  // ==================== BOOT ====================
  loadGame();
  setupStartOverlay();
  bindEvents();

  // Support URL query params for instant automated verification (?autostart=1&modal=...&demo_combat=1)
  const qp = new URLSearchParams(location.search);
  if (qp.get("autostart") === "1") {
    hero.realmIdx = Math.max(hero.realmIdx, 1);
    enterWorld(false);
    if (qp.get("demo_combat") === "1") {
      // Position hero beside Mộc Nhân, riding Flying Sword / unleashing vivid skill combo + DPS meter!
      hero.x = dummies[0].x - 74;
      hero.y = dummies[0].y + 12;
      hero.riding = true;
      updateHotbarToggles();
      camX = hero.x; camY = hero.y - 26;
      setTimeout(() => { castSkill(3); castSkill(0); }, 320);
      setTimeout(() => { castSkill(4); castSkill(5); }, 780);
    }
    if (qp.get("demo_boss") === "1") {
      // Teleport right into Celestial Sanctum World Boss battle with Boss HP Bar & Red AoE Telegraph!
      const cel = world.biomeCenters[5];
      hero.x = cel.x; hero.y = cel.y + 84; hero.riding = true;
      camX = cel.x; camY = cel.y + 10;
      const wb = makeMonster(DATA.BIOMES[5], cel.x, cel.y - 54, true);
      wb.name = serverWorldBoss.name; wb.hp = 36800; wb.maxHp = 45000; wb.isServerWorldBoss = true;
      monsters.push(wb);
      aoeWarnings.push({ x: hero.x + 28, y: hero.y - 12, r: 84, t: 0.55, dur: 1.5, dmg: 180, srcName: wb.name });
      setTimeout(() => { castSkill(3); castSkill(5); }, 360);
    }
    const wantTab = qp.get("story_tab");
    if (wantTab) {
      activeStoryTab = wantTab;
      // Give sample affinity so Hidden Quests tab showcases both unlocked & locked states!
      hero.affinity = { tanmoc: 45, vanbao: 110, thienco: 20, vodai: 10 };
    }
    const wantModal = qp.get("modal");
    if (wantModal) setTimeout(() => openModal(wantModal), 320);
  }

  requestAnimationFrame(frame);
})();
