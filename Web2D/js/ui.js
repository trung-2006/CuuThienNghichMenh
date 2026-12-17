// ============================================================================
// CỬU THIÊN NGHỊCH MỆNH 2D — COMMERCIAL MMORPG UI CONTROLLER & SAVE SYSTEM
// ============================================================================

(() => {
  const DATA = window.CT_DATA;
  const AUDIO = window.CT_AUDIO;
  const ENG = window.CT_ENGINE;
  const S = ENG.state;

  const $ = (id) => document.getElementById(id);
  const canvas = $("gameCanvas");
  const miniCanvas = $("miniMapCanvas");

  let selectedBagUid = null;
  let activeChatFilter = "Tất Cả";
  const chatHistory = [];
  let toastTimer = 0;
  let ambientChatTimer = 9;
  let dragShowcaseStartX = null;

  // ==================== CANVAS RESIZE ====================
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // ==================== CHARACTER CREATION & PROFILE UI ====================
  function buildShowcaseWidgets() {
    const rail = $("roleRail");
    rail.innerHTML = "";
    for (const r of DATA.ROLES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "role-btn";
      btn.dataset.role = r.id;
      btn.innerHTML = `<div>${r.name}</div><div class="role-sub">${r.short}</div>`;
      btn.onclick = () => {
        AUDIO.click();
        S.hero.roleId = r.id;
        ENG.recalcStats(true);
        ENG.triggerShowcaseSkillPreview();
        refreshShowcase();
      };
      rail.appendChild(btn);
    }

    const og = $("originGrid");
    og.innerHTML = "";
    for (const o of DATA.ORIGINS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "origin-btn";
      btn.dataset.origin = o.id;
      btn.innerHTML = `<span>${o.code}</span>${o.name}`;
      btn.onclick = () => {
        AUDIO.click();
        S.hero.originId = o.id;
        ENG.recalcStats(true);
        refreshShowcase();
      };
      og.appendChild(btn);
    }

    $("btnMale").onclick = () => { AUDIO.click(); S.hero.isFemale = false; ENG.recalcStats(true); refreshShowcase(); };
    $("btnFemale").onclick = () => { AUDIO.click(); S.hero.isFemale = true; ENG.recalcStats(true); refreshShowcase(); };

    $("btnFlipBack").onclick = () => {
      AUDIO.click();
      S.showcaseBack = !S.showcaseBack;
      $("btnFlipBack").textContent = S.showcaseBack ? "Xoay Mặt Trước" : "Xoay Mặt Sau";
    };
    $("btnAutoSpin").onclick = () => {
      AUDIO.click();
      S.showcaseRun = !S.showcaseRun;
      $("btnAutoSpin").textContent = S.showcaseRun ? "Chạy Thử: Bật" : "Chạy Thử: Tắt";
    };
    $("btnPreset").onclick = () => {
      AUDIO.click();
      S.hero.presetIdx = (S.hero.presetIdx + 1) % DATA.PRESETS.length;
      refreshShowcase();
    };
    $("btnTestSkill").onclick = () => ENG.triggerShowcaseSkillPreview();

    const dragZone = $("showcaseDragZone");
    dragZone.addEventListener("pointerdown", (e) => { dragShowcaseStartX = e.clientX; });
    window.addEventListener("pointermove", (e) => {
      if (dragShowcaseStartX === null || S.mode === "play") return;
      if (Math.abs(e.clientX - dragShowcaseStartX) > 48) {
        S.showcaseBack = !S.showcaseBack;
        $("btnFlipBack").textContent = S.showcaseBack ? "Xoay Mặt Trước" : "Xoay Mặt Sau";
        dragShowcaseStartX = e.clientX;
      }
    });
    window.addEventListener("pointerup", () => { dragShowcaseStartX = null; });

    $("btnEnterWorld").onclick = () => {
      AUDIO.levelUp();
      if (S.mode === "creation") {
        const val = ($("heroNameInput").value || "").trim();
        S.hero.name = val || "Lâm Nghịch Thiên";
        const orig = ENG.getOrigin();
        S.hero.silver += orig.goldBonus || 0;
        S.hero.qi += orig.qiBonus || 0;
        // Refresh starter gear to match chosen class & gender
        S.equipment.weapon = DATA.makeEquipment("weapon", 1, 100, S.hero.roleId, S.hero.isFemale, null);
        S.equipment.armor = DATA.makeEquipment("armor", 1, 100, S.hero.roleId, S.hero.isFemale, null);
        S.equipment.pendant = DATA.makeEquipment("pendant", 1, 100, S.hero.roleId, S.hero.isFemale, null);
        ENG.recalcStats(true);
        saveGame();
      }
      enterGameplay();
    };
  }

  function refreshShowcase() {
    const h = S.hero;
    const role = ENG.getRole();
    const orig = ENG.getOrigin();
    const preset = DATA.PRESETS[h.presetIdx] || DATA.PRESETS[0];

    document.querySelectorAll(".role-btn").forEach((b) => b.classList.toggle("active", b.dataset.role === h.roleId));
    document.querySelectorAll(".origin-btn").forEach((b) => b.classList.toggle("active", b.dataset.origin === h.originId));
    $("btnMale").classList.toggle("active", !h.isFemale);
    $("btnFemale").classList.toggle("active", h.isFemale);

    const modelId = `Hero_${h.roleId}_${h.isFemale ? "Nu" : "Nam"}`;
    $("createPortrait").style.backgroundImage = `url('/assets/portraits/${modelId}.png')`;
    $("classNameLbl").textContent = `PHÁI: ${role.name.toUpperCase()} (${h.isFemale ? "NỮ" : "NAM"})`;
    $("difficultyLbl").textContent = `Độ khó: ${role.stars}`;
    $("roleTagLbl").textContent = role.tag;
    $("spriteReadyLbl").textContent = `Tiên Ảnh 2D: ${modelId} (Đủ Mặt Trước/Sau)`;
    $("originDetailLbl").innerHTML = `• Xuất thân <b>${orig.name}</b>: ${orig.desc}<br/>• Thiên phú: <span style="color:#4cd8f0">${orig.bonus}</span>`;
    $("btnPreset").textContent = `Tiên Y: ${preset.name.split(" ").slice(0, 2).join(" ")}`;

    // 5 Equipment slots preview
    const eqCol = $("showcaseEquipCol");
    const eqList = [
      { type: "BẢN MỆNH", name: role.weapon, icon: "/assets/ui/icon_attack.png" },
      { type: "TIÊN BÀO", name: preset.name, icon: "/assets/ui/icon_tuido.png" },
      { type: "NGỌC BỘI", name: orig.id === "DeTuTheGia" ? "Thế Gia Ngọc" : "Thanh Vân Ngọc", icon: "/assets/ui/icon_nhanthuong.png" },
      { type: "PHÁP BẢO", name: role.relic, icon: "/assets/ui/icon_dokiep.png" },
      { type: "KIẾM TÂM", name: "Mảnh Hồn Nguyên", icon: "/assets/ui/icon_skill3.png" },
    ];
    eqCol.innerHTML = `<div class="section-cap">TRANG BỊ</div>` + eqList.map((e) => `
      <div class="eq-mini-slot">
        <div class="eq-mini-tile"><img src="${e.icon}" alt="${e.type}" /></div>
        <div class="eq-mini-type">${e.type}</div>
        <div class="eq-mini-name">${e.name}</div>
      </div>`).join("");

    // Golden Lotus SVG progress arc
    const prog = S.mode === "creation" ? 0.35 + DATA.ROLES.indexOf(role) * 0.1 : Math.min(1, 0.15 + (h.realmIdx + h.qi / h.reqQi) / DATA.REALMS.length);
    $("lotusProgressArc").setAttribute("stroke-dashoffset", String(Math.round(289 * (1 - prog))));
    $("lotusRealmLbl").textContent = DATA.REALMS[h.realmIdx];
    $("lotusSubLbl").textContent = `${DATA.formatLevel(h.level)} • Huyết Khí ${h.maxHp} • Công ${h.atk}`;

    // Hex Radar Polygon
    const vals = role.radar;
    const pts = vals.map((v, i) => {
      const a = (-90 + i * 60) * Math.PI / 180;
      return `${(90 + Math.cos(a) * 50 * v).toFixed(1)},${(72 + Math.sin(a) * 50 * v).toFixed(1)}`;
    }).join(" ");
    $("radarPoly").setAttribute("points", pts);

    const barNames = ["CÔNG", "THỦ", "THÂN", "BẠO", "KHỐNG"];
    const barIdx = [0, 1, 2, 4, 5];
    $("showcaseStatBars").innerHTML = barNames.map((nm, i) => {
      const pct = Math.round(vals[barIdx[i]] * 100);
      return `<div class="stat-row"><span class="s-name">${nm}</span><div class="s-track"><div class="s-fill" style="width:${pct}%"></div></div><span class="s-val">${pct}</span></div>`;
    }).join("");
  }

  function openShowcase(mode) {
    closeAllModals();
    S.mode = mode;
    $("creationOverlay").classList.remove("hidden");
    $("hudRoot").classList.add("hidden");
    $("creationLeftPanel").classList.toggle("hidden", mode !== "creation");
    $("btnEnterWorld").textContent = mode === "creation" ? "NHẬP THẾ TU TIÊN" : "QUAY LẠI HÀNH TẨU [C]";
    refreshShowcase();
  }

  function enterGameplay() {
    S.mode = "play";
    $("creationOverlay").classList.add("hidden");
    $("hudRoot").classList.remove("hidden");
    refreshHud();
    refreshQuestStrip();
    showToast("Chào mừng Đạo Hữu! Bấm thanh Chính Tuyến bên trái để tự chạy, hoặc mở Bản Đồ 10 Khu [M] & Bang Chiến PK [G]!", "#4cd8f0");
  }

  // ==================== MODAL MANAGER ====================
  const MODAL_IDS = ["bagModal", "shopModal", "welfareModal", "powerUpModal", "worldMapModal", "guildModal", "dialogueModal", "relationModal"];

  function isAnyModalOpen() {
    return MODAL_IDS.some((id) => !$(id).classList.contains("hidden")) || !$("respawnModal").classList.contains("hidden");
  }
  function closeAllModals() {
    MODAL_IDS.forEach((id) => $(id).classList.add("hidden"));
  }
  function toggleModal(id, renderFn) {
    AUDIO.click();
    const el = $(id);
    const wasOpen = !el.classList.contains("hidden");
    closeAllModals();
    if (!wasOpen) {
      el.classList.remove("hidden");
      if (renderFn) renderFn();
    }
  }

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => { AUDIO.click(); $(btn.dataset.close).classList.add("hidden"); });
  });

  // ==================== 1. DUAL-PANEL BAG MODAL [I] ====================
  function renderBagModal() {
    const h = S.hero;
    const guild = ENG.getGuild();
    $("bagGuildBadge").textContent = guild ? guild.name : "Tán Tu (Chưa vào Bang)";
    $("bagHeroImg").src = `/assets/sprites/Hero_${h.roleId}_${h.isFemale ? "Nu" : "Nam"}_front.png`;
    $("bagHeroTitle").textContent = h.name;
    $("bagHeroSub").textContent = `${DATA.formatLevel(h.level)} • ${ENG.getRole().name} (${h.isFemale ? "Nữ" : "Nam"})`;

    const buildSlot = (slotMeta) => {
      const eq = S.equipment[slotMeta.key];
      const rar = eq ? eq.rarity : 0;
      return `<div class="item-cell eq-slot rar-${rar}" data-eqslot="${slotMeta.key}" title="${eq ? eq.name : slotMeta.label}">
        ${eq && eq.plus > 0 ? `<span class="ic-plus">+${eq.plus}</span>` : ""}
        <img src="${slotMeta.icon}" alt="${slotMeta.label}" />
        <div class="ic-name">${eq ? eq.name.split(" ").slice(-2).join(" ") : slotMeta.label}</div>
      </div>`;
    };
    $("bagLeftSlots").innerHTML = DATA.EQUIP_SLOTS.slice(0, 3).map(buildSlot).join("");
    $("bagRightSlots").innerHTML = DATA.EQUIP_SLOTS.slice(3, 6).map(buildSlot).join("");

    $("bagStatsGrid").innerHTML = `
      <div>Lực Chiến: <b style="color:#ffd86b">${ENG.getCombatPower().toLocaleString()}</b></div>
      <div>Công Kích: <b style="color:#ff8c7a">${h.atk}</b></div>
      <div>Huyết Khí: <b style="color:#46df9b">${Math.round(h.hp)}/${h.maxHp}</b></div>
      <div>Phòng Thủ: <b style="color:#4cd8f0">${h.def}</b></div>
      <div>Bạo Kích: <b>${Math.round(h.crit * 100)}%</b></div>
      <div>Kinh Mạch: <b style="color:#ffd86b">Tầng ${h.meridianLv}</b></div>
    `;

    // Inventory grid
    const grid = $("bagGrid");
    grid.innerHTML = "";
    for (const it of S.inventory) {
      const cell = document.createElement("div");
      cell.className = `item-cell rar-${it.rarity || 0}${selectedBagUid === it.uid ? " selected" : ""}`;
      cell.innerHTML = `
        ${it.plus > 0 ? `<span class="ic-plus">+${it.plus}</span>` : ""}
        <img src="${it.icon}" alt="${it.name}" />
        <div class="ic-name" style="color:${DATA.RARITIES[it.rarity || 0].color}">${it.name}</div>
        ${it.qty > 1 ? `<span class="ic-qty">x${it.qty}</span>` : ""}
      `;
      cell.onclick = () => { AUDIO.click(); selectedBagUid = it.uid; renderBagModal(); };
      grid.appendChild(cell);
    }
    const emptySlots = Math.max(0, 20 - S.inventory.length);
    for (let i = 0; i < emptySlots; i++) {
      const empty = document.createElement("div");
      empty.className = "item-cell empty-slot";
      grid.appendChild(empty);
    }

    // Also allow clicking equipped slots to enhance directly!
    document.querySelectorAll("[data-eqslot]").forEach((el) => {
      el.onclick = () => {
        const eq = S.equipment[el.dataset.eqslot];
        if (!eq) return;
        AUDIO.click();
        selectedBagUid = "EQ_" + el.dataset.eqslot;
        renderBagModal();
      };
    });

    renderBagInspector();
    $("bagCapLbl").textContent = `Ô túi: ${S.inventory.length} / 40`;
    $("bagGoldFooter").textContent = `Bạc: ${h.silver.toLocaleString()}`;
  }

  function renderBagInspector() {
    const box = $("bagItemInspector");
    if (!selectedBagUid) {
      box.innerHTML = `<span class="muted-small">Chọn một vật phẩm trong túi hoặc ô trang bị để Mặc / Dùng / Cường Hóa (+1..+15) / Bán.</span>`;
      return;
    }

    if (selectedBagUid.startsWith("EQ_")) {
      const slotKey = selectedBagUid.slice(3);
      const eq = S.equipment[slotKey];
      if (!eq) { selectedBagUid = null; return renderBagInspector(); }
      const rar = DATA.RARITIES[eq.rarity];
      const cost = 80 + (eq.plus || 0) * 65;
      box.innerHTML = `
        <div>
          <div style="font-weight:800;color:${rar.color}">[${rar.name}] ${eq.name} ${eq.plus > 0 ? `+${eq.plus}` : ""} (Đang Mặc)</div>
          <div class="muted-small">Công +${Math.round(eq.atk * (1 + eq.plus * 0.14))} • HP +${Math.round(eq.hp * (1 + eq.plus * 0.14))} • Thủ +${Math.round(eq.def * (1 + eq.plus * 0.14))} ${eq.guildTag ? `• Bang ${eq.guildTag}` : ""}</div>
        </div>
        <button id="btnEnhanceEq" class="tt-btn gold-fill" type="button">Cường Hóa +${eq.plus + 1} (${cost} Bạc)</button>
      `;
      $("btnEnhanceEq").onclick = () => enhanceEquipment(eq);
      return;
    }

    const it = S.inventory.find((x) => x.uid === selectedBagUid);
    if (!it) { selectedBagUid = null; return renderBagInspector(); }
    const rar = DATA.RARITIES[it.rarity || 0];

    if (it.kind === "consumable") {
      box.innerHTML = `
        <div>
          <div style="font-weight:800;color:${rar.color}">${it.name} (x${it.qty})</div>
          <div class="muted-small">${it.desc}</div>
        </div>
        <button id="btnUseBagItem" class="tt-btn gold-fill" type="button">Sử Dụng</button>
      `;
      $("btnUseBagItem").onclick = () => useConsumable(it);
    } else {
      const sellVal = Math.round(35 * (it.rarity + 1) * (1 + (it.level - 100) * 0.02));
      box.innerHTML = `
        <div>
          <div style="font-weight:800;color:${rar.color}">[${rar.name}] ${it.name} (${DATA.formatLevel(it.level)})</div>
          <div class="muted-small">Công +${it.atk} • HP +${it.hp} • Thủ +${it.def} • Giới: ${it.genderTag}${it.guildTag ? ` • Bang ${it.guildTag}` : ""}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button id="btnEquipItem" class="tt-btn gold-fill" type="button">Trang Bị</button>
          <button id="btnSellItem" class="tt-btn" type="button">Bán +${sellVal}</button>
        </div>
      `;
      $("btnEquipItem").onclick = () => {
        const old = S.equipment[it.slot];
        S.equipment[it.slot] = it;
        S.inventory = S.inventory.filter((x) => x.uid !== it.uid);
        if (old) S.inventory.push(old);
        selectedBagUid = "EQ_" + it.slot;
        AUDIO.loot();
        ENG.recalcStats(false);
        showToast(`Đã mặc ${it.name}! Lực Chiến: ${ENG.getCombatPower().toLocaleString()}`, rar.color);
        renderBagModal();
        saveGame();
      };
      $("btnSellItem").onclick = () => {
        S.inventory = S.inventory.filter((x) => x.uid !== it.uid);
        S.hero.silver += sellVal;
        selectedBagUid = null;
        AUDIO.loot();
        showToast(`Đã bán ${it.name}: +${sellVal} Bạc`, "#ffd86b");
        renderBagModal();
        refreshHud();
      };
    }
  }

  function enhanceEquipment(eq) {
    if (eq.plus >= 15) { showToast("Trang bị đã đạt cường hóa tối đa +15!", "#ffe066"); return; }
    const cost = 80 + eq.plus * 65;
    if (S.hero.silver < cost) { showToast(`Cần ${cost} Bạc để cường hóa!`, "#ff7272"); return; }
    S.hero.silver -= cost;
    eq.plus++;
    AUDIO.levelUp();
    ENG.recalcStats(false);
    showToast(`Cường hóa thành công ${eq.name} +${eq.plus}! (+14% chỉ số)`, "#ffe066");
    renderBagModal();
    refreshHud();
    saveGame();
  }

  function useConsumable(it) {
    const h = S.hero;
    if (it.id === "cuonghoa") {
      if (S.equipment.weapon) enhanceEquipment(S.equipment.weapon);
      return;
    }
    it.qty--;
    if (it.qty <= 0) {
      S.inventory = S.inventory.filter((x) => x.uid !== it.uid);
      selectedBagUid = null;
    }
    if (it.id === "tukhi") { ENG.gainRewards(120, 120, 0); showToast("Dùng Tụ Khí Đan: +120 Linh Khí & EXP!", "#ffe066"); }
    else if (it.id === "hoihuyet") { h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.6)); showToast("Hồi phục 60% Huyết Khí!", "#46df9b"); }
    else if (it.id === "hoilinh") { h.mp = h.maxMp; showToast("Hồi đầy 100% Chân Nguyên!", "#4cd8f0"); }
    else if (it.id === "kiemy") { h.bonusAtk += 15; ENG.recalcStats(false); showToast("Hấp thu Kiếm Ý Phù: +15 Công vĩnh viễn!", "#c26eff"); }
    else if (it.id === "hothe") { h.bonusHp += 110; ENG.recalcStats(false); showToast("Hấp thu Hộ Thể Phù: +110 Max HP vĩnh viễn!", "#46df9b"); }
    AUDIO.loot();
    renderBagModal();
    refreshHud();
    saveGame();
  }

  $("btnSortBag").onclick = () => {
    AUDIO.click();
    S.inventory.sort((a, b) => (b.rarity || 0) - (a.rarity || 0));
    renderBagModal();
  };
  $("btnSellJunk").onclick = () => {
    let earned = 0, cnt = 0;
    S.inventory = S.inventory.filter((it) => {
      if (it.kind === "equip" && it.rarity <= 1) { earned += 45 * (it.rarity + 1); cnt++; return false; }
      return true;
    });
    if (cnt === 0) { showToast("Không có trang bị Trắng/Lục nào để bán.", "#9fb0c8"); return; }
    S.hero.silver += earned;
    AUDIO.loot();
    showToast(`Đã bán nhanh ${cnt} trang bị rác: +${earned} Bạc!`, "#ffd86b");
    renderBagModal();
    refreshHud();
  };
  $("btnBagToShop").onclick = () => toggleModal("shopModal", renderShopModal);

  // ==================== 2. SHOP MODAL ====================
  function renderShopModal() {
    $("shopSilverLbl").textContent = `Bạc hiện có: ${S.hero.silver.toLocaleString()} (Vật phẩm mua sẽ vào Túi Đồ [I])`;
    const list = $("shopList");
    list.innerHTML = "";
    for (const c of Object.values(DATA.CONSUMABLES)) {
      const card = document.createElement("div");
      card.className = "list-card";
      card.innerHTML = `
        <div class="list-card-info">
          <div class="gold-bold">${c.name}</div>
          <div class="muted-small">${c.desc}</div>
        </div>
        <button class="tt-btn gold-fill" type="button">Mua • ${c.cost} Bạc</button>
      `;
      card.querySelector("button").onclick = () => {
        if (S.hero.silver < c.cost) { showToast(`Không đủ Bạc (cần ${c.cost})!`, "#ff7272"); return; }
        S.hero.silver -= c.cost;
        ENG.addConsumable(c.id, 1);
        AUDIO.loot();
        showToast(`Đã mua 1x ${c.name} vào Túi [I]!`, "#ffd86b");
        renderShopModal();
        refreshHud();
      };
      list.appendChild(card);
    }

    // Mystery Golden/Mythic Gear Chest!
    const chestCard = document.createElement("div");
    chestCard.className = "list-card ready";
    chestCard.innerHTML = `
      <div class="list-card-info">
        <div style="font-weight:800;color:#ffbe3b">Rương Thần Binh Hoàng Kim / Thần Thoại</div>
        <div class="muted-small">Mở ngay 1 trang bị cấp hiện tại (Hoàng Kim hoặc Đỏ Thần Thoại theo Phái &amp; Bang!)</div>
      </div>
      <button class="tt-btn gold-fill" type="button">Mở • 320 Bạc</button>
    `;
    chestCard.querySelector("button").onclick = () => {
      if (S.hero.silver < 320) { showToast("Cần 320 Bạc để mở Rương Thần Binh!", "#ff7272"); return; }
      S.hero.silver -= 320;
      const slots = DATA.EQUIP_SLOTS.map((s) => s.key);
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const rar = Math.random() < 0.35 ? 5 : 4;
      const eq = DATA.makeEquipment(slot, rar, S.hero.level, S.hero.roleId, S.hero.isFemale, ENG.getGuild());
      if (ENG.addEquipmentToBag(eq)) {
        AUDIO.levelUp();
        showToast(`Mở rương nhận [${DATA.RARITIES[rar].name}] ${eq.name}! Mở Túi [I] mặc ngay!`, DATA.RARITIES[rar].color);
      }
      renderShopModal();
      refreshHud();
    };
    list.appendChild(chestCard);
  }

  // ==================== 3. WELFARE & REWARDS MODAL ====================
  function hasClaimableWelfare() {
    return !S.welfare.starter || !S.hero.hasSpiritSword || S.elapsed >= S.welfare.nextOnlineAt
      || (S.quest.cluesFound >= 1 && !S.welfare.clue)
      || (S.quest.bossDefeated && !S.welfare.boss)
      || (S.pkKills >= 1 && !S.welfare.pkFirst);
  }

  function claimOnlineReward() {
    if (S.elapsed < S.welfare.nextOnlineAt) {
      toggleModal("welfareModal", renderWelfareModal);
      return;
    }
    S.welfare.nextOnlineAt = S.elapsed + 60;
    ENG.gainRewards(90, 75, 180);
    AUDIO.loot();
    showToast("Nhận Quà Online: +180 Bạc, +75 Linh Khí & +90 EXP!", "#ffe066");
    refreshHud();
  }

  function renderWelfareModal() {
    const list = $("welfareList");
    list.innerHTML = "";
    const onlineReady = S.elapsed >= S.welfare.nextOnlineAt;
    const waitSec = Math.max(0, Math.ceil(S.welfare.nextOnlineAt - S.elapsed));

    const rows = [
      {
        title: "Quà Tân Thủ Đạo Hữu", desc: "+400 Bạc, +3 Tụ Khí Đan, +1 Rương Vũ Khí Hoàng Kim!",
        ready: !S.welfare.starter, btn: S.welfare.starter ? "Đã Nhận" : "Nhận Ngay",
        action: () => {
          S.welfare.starter = true;
          ENG.gainRewards(120, 80, 400);
          ENG.addConsumable("tukhi", 3);
          const goldWep = DATA.makeEquipment("weapon", 4, S.hero.level, S.hero.roleId, S.hero.isFemale, ENG.getGuild());
          ENG.addEquipmentToBag(goldWep);
          AUDIO.levelUp();
          showToast(`Nhận Quà Tân Thủ: +400 Bạc & Vũ khí Hoàng Kim [${goldWep.name}] trong Túi [I]!`, "#ffbe3b");
        },
      },
      {
        title: "Thần Kiếm Hộ Thể (Tặng 3 Ngày)", desc: "+20% Công Kích & triệu hồi Kiếm Linh Băng bay hộ vệ quanh nhân vật",
        ready: !S.hero.hasSpiritSword, btn: S.hero.hasSpiritSword ? "Đã Kích Hoạt" : "Nhận Thần Kiếm",
        action: () => activateSpiritSword(),
      },
      {
        title: "Quà Online Mỗi Phút", desc: "+180 Bạc & +75 Linh Khí (lặp lại mỗi 60 giây)",
        ready: onlineReady, btn: onlineReady ? "Nhận Thưởng" : `Chờ ${waitSec}s`,
        action: () => claimOnlineReward(),
      },
      {
        title: "Thành Tựu: Điều Tra Huyết Ấn", desc: "Tìm ít nhất 1 Huyết Ấn ➔ +300 Bạc & +1 Kiếm Ý Phù",
        ready: S.quest.cluesFound >= 1 && !S.welfare.clue,
        btn: S.welfare.clue ? "Đã Nhận" : (S.quest.cluesFound >= 1 ? "Nhận Thưởng" : `(${S.quest.cluesFound}/1)`),
        action: () => { S.welfare.clue = true; ENG.gainRewards(100, 60, 300); ENG.addConsumable("kiemy", 1); AUDIO.loot(); showToast("Nhận thành tựu Huyết Ấn: +300 Bạc & +1 Kiếm Ý Phù!", "#4cd8f0"); },
      },
      {
        title: "Thành Tựu: Trảm Boss Đàn Pháp", desc: "Hạ Thủ Lĩnh Huyền Thiên ➔ +700 Bạc & +250 Linh Khí",
        ready: S.quest.bossDefeated && !S.welfare.boss,
        btn: S.welfare.boss ? "Đã Nhận" : (S.quest.bossDefeated ? "Nhận Thưởng" : "Chưa Hạ Boss"),
        action: () => { S.welfare.boss = true; ENG.gainRewards(300, 250, 700); AUDIO.levelUp(); showToast("Nhận thưởng Trảm Boss: +700 Bạc & +250 Linh Khí!", "#ffe066"); },
      },
      {
        title: "Thành Tựu: Thủ Thắng Lôi Đài PK", desc: "Hạ ít nhất 1 Tu Sĩ đối địch trong Bang Chiến [G] ➔ +500 Bạc & Trang Bị Thần Thoại!",
        ready: S.pkKills >= 1 && !S.welfare.pkFirst,
        btn: S.welfare.pkFirst ? "Đã Nhận" : (S.pkKills >= 1 ? "Nhận Thưởng" : "Chưa PK"),
        action: () => {
          S.welfare.pkFirst = true;
          S.hero.silver += 500;
          const myth = DATA.makeEquipment("armor", 5, S.hero.level, S.hero.roleId, S.hero.isFemale, ENG.getGuild());
          ENG.addEquipmentToBag(myth);
          AUDIO.levelUp();
          showToast(`Nhận thưởng PK: +500 Bạc & [${myth.name}] Đỏ Thần Thoại!`, "#ff4d5a");
        },
      },
    ];

    for (const r of rows) {
      const card = document.createElement("div");
      card.className = `list-card${r.ready ? " ready" : ""}`;
      card.innerHTML = `
        <div class="list-card-info"><div class="gold-bold">${r.title}</div><div class="muted-small">${r.desc}</div></div>
        <button class="tt-btn ${r.ready ? "gold-fill" : ""}" type="button" ${r.ready ? "" : "disabled"}>${r.btn}</button>
      `;
      if (r.ready) card.querySelector("button").onclick = () => { r.action(); renderWelfareModal(); refreshHud(); saveGame(); };
      list.appendChild(card);
    }
  }

  function activateSpiritSword() {
    if (S.hero.hasSpiritSword) {
      showToast("Thần Kiếm Hộ Thể đang hộ vệ quanh bạn (+20% Công Kích)!", "#4cd8f0");
      return;
    }
    S.hero.hasSpiritSword = true;
    ENG.recalcStats(false);
    AUDIO.levelUp();
    showToast("Kích hoạt Thần Kiếm Hộ Thể (Tặng 3 Ngày): +20% Công Kích & Kiếm Linh hộ vệ!", "#4cd8f0");
    refreshHud();
    saveGame();
  }

  // ==================== 4. POWER-UP MODAL (MẠNH LÊN) ====================
  function renderPowerUpModal() {
    const h = S.hero;
    const mCost = 100 + h.meridianLv * 65;
    $("powerUpSummary").innerHTML = `Cảnh Giới: <b style="color:#ffd86b">${DATA.REALMS[h.realmIdx]}</b> • Cấp: <b>${DATA.formatLevel(h.level)}</b> • Lực Chiến: <b style="color:#4cd8f0">${ENG.getCombatPower().toLocaleString()}</b> • Bạc: <b style="color:#ffd86b">${h.silver.toLocaleString()}</b>`;

    const cards = $("powerUpCards");
    cards.innerHTML = "";

    const addCard = (title, desc, btnTxt, ready, fn) => {
      const c = document.createElement("div");
      c.className = `list-card${ready ? " ready" : ""}`;
      c.innerHTML = `<div class="list-card-info"><div class="gold-bold">${title}</div><div class="muted-small">${desc}</div></div><button class="tt-btn ${ready ? "gold-fill" : ""}" type="button">${btnTxt}</button>`;
      c.querySelector("button").onclick = () => { fn(); renderPowerUpModal(); refreshHud(); saveGame(); };
      cards.appendChild(c);
    };

    addCard(
      `Đả Thông Kinh Mạch (Tầng ${h.meridianLv} ➔ ${h.meridianLv + 1})`,
      "Tăng vĩnh viễn +55 Max HP, +9 Công Kích, +4 Phòng Thủ",
      `Cường Hóa (${mCost} Bạc)`,
      h.silver >= mCost,
      () => {
        if (h.silver < mCost) { showToast(`Cần ${mCost} Bạc để đả thông Kinh Mạch!`, "#ff7272"); return; }
        h.silver -= mCost;
        h.meridianLv++;
        ENG.recalcStats(false);
        AUDIO.levelUp();
        showToast(`Kinh Mạch đạt Tầng ${h.meridianLv}! Lực Chiến tăng vọt!`, "#ffe066");
      }
    );

    const canBt = h.qi >= h.reqQi;
    addCard(
      "Độ Kiếp Đột Phá Cảnh Giới [B]",
      `Linh Khí hiện tại: ${h.qi} / ${h.reqQi} — Đột phá tăng +170 HP, +24 Công & mở cảnh giới mới`,
      canBt ? "ĐỘ KIẾP NGAY!" : `Thiếu ${Math.max(0, h.reqQi - h.qi)} Linh Khí`,
      canBt,
      () => ENG.tryBreakthrough()
    );

    if (S.equipment.weapon) {
      const w = S.equipment.weapon;
      const wCost = 80 + w.plus * 65;
      addCard(
        `Cường Hóa Vũ Khí: ${w.name} (+${w.plus})`,
        "Tăng +14% toàn bộ chỉ số của vũ khí đang mặc",
        `Cường Hóa +${w.plus + 1} (${wCost} Bạc)`,
        h.silver >= wCost && w.plus < 15,
        () => enhanceEquipment(w)
      );
    }
  }

  // ==================== 5. 10 ZONES WORLD MAP MODAL [M] ====================
  function renderWorldMapModal() {
    const grid = $("zonesGrid");
    grid.innerHTML = "";
    for (const z of DATA.ZONES) {
      const isCur = S.zoneId === z.id && !S.pkMode;
      const card = document.createElement("div");
      card.className = `zone-card${isCur ? " current" : ""}`;
      card.innerHTML = `
        <div>
          <div style="font-weight:800;color:${z.isPeak ? "#ffbe3b" : "#4cd8f0"}">Khu ${z.id + 1}: ${z.name} <span style="color:#fff;font-size:10px">[${z.levelTag}]</span></div>
          <div class="muted-small">Boss: <b style="color:#ff8484">${z.bossName}</b> • ${z.desc}</div>
        </div>
        <button class="tt-btn ${isCur ? "" : "gold-fill"}" type="button">${isCur ? "Đang Ở Đây" : "Dịch Chuyển"}</button>
      `;
      card.querySelector("button").onclick = () => {
        AUDIO.click();
        ENG.setupZone(z.id, true);
        closeAllModals();
        refreshHud();
        refreshQuestStrip();
      };
      grid.appendChild(card);
    }
  }

  // ==================== 6. GUILDS & PK ARENA MODAL [G] ====================
  function renderGuildModal() {
    const cur = ENG.getGuild();
    $("guildStatusBar").innerHTML = cur
      ? `Bang hiện tại: <b style="color:${cur.color}">${cur.name}</b> • Công Huân PK: <b style="color:#ffe066">${S.pkMerit}</b> • Đã hạ gục: <b>${S.pkKills}</b> Tu Sĩ đối địch`
      : `Bạn hiện là <b>Tán Tu</b> — Chọn gia nhập 1 trong 4 Tông Môn để nhận Quang Hoàn Bang Phái, Buff Chiến Lực và Trang Bị Độc Quyền!`;

    const grid = $("guildsGrid");
    grid.innerHTML = "";
    for (const g of DATA.GUILDS) {
      const joined = S.hero.guildId === g.id;
      const card = document.createElement("div");
      card.className = `guild-card${joined ? " active" : ""}`;
      card.innerHTML = `
        <div>
          <div style="font-weight:900;font-size:13px;color:${g.color}">${g.name}</div>
          <div class="muted-small">${g.bonusDesc}</div>
        </div>
        <button class="tt-btn ${joined ? "" : "gold-fill"}" type="button">${joined ? "Đang Gia Nhập" : "Gia Nhập"}</button>
      `;
      card.querySelector("button").onclick = () => {
        S.hero.guildId = g.id;
        ENG.recalcStats(false);
        AUDIO.levelUp();
        addChat("Bang", "Bang Chủ", `Chào mừng ${S.hero.name} gia nhập ${g.name}! Cùng nhau xưng bá Lôi Đài PK!`, g.color);
        showToast(`Đã gia nhập ${g.name}! Kích hoạt Quang Hoàn & Buff Bang Phái!`, g.color);
        renderGuildModal();
        refreshHud();
        saveGame();
      };
      grid.appendChild(card);
    }
  }

  $("btnStartPkArena").onclick = () => {
    if (!S.hero.guildId) {
      S.hero.guildId = DATA.GUILDS[0].id;
      ENG.recalcStats(false);
    }
    closeAllModals();
    ENG.startPkArena();
    refreshHud();
  };
  $("btnLeavePk").onclick = () => { AUDIO.click(); ENG.leavePkArena(); refreshHud(); };

  // ==================== 7. DIALOGUE & RELATIONSHIP ====================
  ENG.on("dialogue", (d) => {
    closeAllModals();
    $("dlgSpeaker").textContent = d.speaker;
    $("dlgBody").textContent = d.body;
    $("dlgPortrait").style.backgroundImage = `url('${d.portrait}')`;
    const mc = $("moralChoices");
    if (d.moral) {
      mc.classList.remove("hidden");
      $("btnDlgClose").classList.add("hidden");
      mc.innerHTML = `
        <button class="tt-btn cyan-border" data-m="expose" type="button">1. Công khai chân tướng (Giải oan Thanh Vân Trấn • +30 Thiện cảm Tô Vân Ninh)</button>
        <button class="tt-btn" data-m="ally" type="button">2. Bắt tay với Tông môn (+900 Bạc &amp; Linh Khí • +45 Oán hận Tô Vân Ninh)</button>
        <button class="tt-btn gold-fill" data-m="quiet" type="button">3. Âm thầm giải quyết (Cứu người sống sót, giữ kín sự thật • +20 Tin tưởng)</button>
      `;
      mc.querySelectorAll("button").forEach((b) => {
        b.onclick = () => { $("dialogueModal").classList.add("hidden"); ENG.applyMoralChoice(b.dataset.m); saveGame(); };
      });
    } else {
      mc.classList.add("hidden");
      $("btnDlgClose").classList.remove("hidden");
    }
    $("dialogueModal").classList.remove("hidden");
  });
  $("btnDlgClose").onclick = () => { AUDIO.click(); $("dialogueModal").classList.add("hidden"); };

  function renderRelationModal() {
    const r = S.quest.relation;
    $("relPortrait").style.backgroundImage = `url('/assets/portraits/NPC_ToVanNinh.png')`;
    $("relBody").textContent =
      `${r.name} — ${r.title}\n\n` +
      `• Thiện cảm: ${r.thienCam}   |   • Tin tưởng: ${r.tinTuong}\n` +
      `• Kính trọng: ${r.kinhTrong}   |   • Oán hận: ${r.oanHan}\n` +
      `• Nhân quả định mệnh: ${r.nhanQua}\n\n` +
      `Kỷ niệm đã trải qua:\n  - ${r.kyNiem.join("\n  - ")}`;
  }

  // ==================== CHAT SYSTEM ====================
  function addChat(ch, who, msg, color = "#6bdcff") {
    chatHistory.push({ ch, who, msg, color });
    if (chatHistory.length > 50) chatHistory.shift();
    if (activeChatFilter === "Tất Cả" || activeChatFilter === ch) renderChatLog();
  }
  function renderChatLog() {
    const log = $("chatLog");
    log.innerHTML = chatHistory
      .filter((x) => activeChatFilter === "Tất Cả" || activeChatFilter === x.ch)
      .map((x) => `<div><span style="color:${x.color};font-weight:800">[${x.ch}]</span> ${x.who ? `<b style="color:#ffd86b">${x.who}:</b> ` : ""}${x.msg}</div>`)
      .join("");
    log.scrollTop = log.scrollHeight;
  }

  document.querySelectorAll(".chat-tab").forEach((tab) => {
    tab.onclick = () => {
      AUDIO.click();
      activeChatFilter = tab.dataset.ch;
      document.querySelectorAll(".chat-tab").forEach((t) => t.classList.toggle("active", t === tab));
      renderChatLog();
    };
  });

  $("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = $("chatInput");
    const txt = inp.value.trim();
    inp.value = "";
    inp.blur();
    if (!txt) return;
    const ch = activeChatFilter === "Bang" ? "Bang" : "Thế Giới";
    addChat(ch, S.hero.name, txt, ch === "Bang" ? "#5ef2a5" : "#69dcff");
  });

  // ==================== TOAST & HUD REFRESH ====================
  function showToast(text, color = "#ffe066") {
    const el = $("toastBanner");
    el.textContent = text;
    el.style.color = color;
    el.classList.remove("hidden");
    toastTimer = 4.2;
    addChat("Hệ Thống", "", text, color);
  }

  function refreshQuestStrip() {
    const z = ENG.getZone();
    $("zoneBannerPill").textContent = S.pkMode ? "Đang ở: Lôi Đài Bang Chiến PK" : `Khu ${z.id + 1}: ${z.name} (${z.levelTag})`;
    $("miniMapTitle").textContent = S.pkMode ? "LÔI ĐÀI PK" : z.name.toUpperCase();

    if (S.zoneId !== 0) {
      $("questTitleLbl").textContent = `[Luyện Cấp] ${z.name}`;
      $("questBodyLbl").textContent = `Tiêu diệt quái & Boss ${z.bossName} săn trang bị ${DATA.RARITIES[z.maxRarity].name}!`;
      return;
    }
    const q = S.quest;
    $("questTitleLbl").textContent = "[Chính Tuyến] Huyết Ấn";
    const steps = [
      "Gặp Tô Vân Ninh tại quảng trường Thanh Vân Trấn [F].",
      `Điều tra 3 Huyết Ấn đỏ quanh trấn & cầu Suối Linh (${q.cluesFound}/3).`,
      "Vượt cầu qua Rừng Trúc, hạ Thủ Lĩnh Huyền Thiên [BOSS].",
      "Quay về gặp Tô Vân Ninh định đoạt chân tướng (3 kết cục).",
      "Đã phá án Thanh Vân! Mở Bản Đồ 10 Khu [M] hoặc Bang Chiến [G]!",
    ];
    $("questBodyLbl").textContent = steps[q.step] || steps[4];
  }

  function refreshHud() {
    const h = S.hero;
    const role = ENG.getRole();
    const modelId = `Hero_${h.roleId}_${h.isFemale ? "Nu" : "Nam"}`;

    $("hudPortrait").style.backgroundImage = `url('/assets/portraits/${modelId}.png')`;
    $("hudHeroName").textContent = h.name;
    $("hudRoleSeal").textContent = role.name;
    $("hudLevelBadge").textContent = DATA.formatLevel(h.level);
    $("hudRealmTag").textContent = DATA.REALMS[h.realmIdx];
    $("hudPowerLbl").textContent = `LC: ${ENG.getCombatPower().toLocaleString()}`;

    $("hpFill").style.width = `${Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100))}%`;
    $("hpTxt").textContent = `HP ${Math.round(h.hp)} / ${h.maxHp}`;
    $("mpFill").style.width = `${Math.max(0, Math.min(100, (h.mp / h.maxMp) * 100))}%`;
    $("mpTxt").textContent = `MP ${Math.round(h.mp)} / ${h.maxMp}`;
    $("qiFill").style.width = `${Math.max(0, Math.min(100, (h.qi / h.reqQi) * 100))}%`;
    $("qiTxt").textContent = h.qi >= h.reqQi ? "VIÊN MÃN • ĐỘ KIẾP [B]!" : `Tu Vi ${h.qi} / ${h.reqQi}`;

    $("btnSilverPill").textContent = `Bạc: ${h.silver.toLocaleString()}`;
    $("bagCountBadge").textContent = String(S.inventory.length);
    $("skill1OrbLbl").textContent = role.skill1Name;

    // Online reward countdown & red badges
    const onlineReady = S.elapsed >= S.welfare.nextOnlineAt;
    if (onlineReady) {
      $("onlineTimerLbl").textContent = "NHẬN!";
      $("onlineTimerLbl").style.color = "#ffe46b";
    } else {
      const s = Math.max(0, Math.ceil(S.welfare.nextOnlineAt - S.elapsed));
      $("onlineTimerLbl").textContent = `00:${String(s).padStart(2, "0")}`;
      $("onlineTimerLbl").style.color = "#6ef7a0";
    }
    $("dotOnline").classList.toggle("hidden", !onlineReady);
    $("dotNhanThuong").classList.toggle("hidden", !onlineReady);

    const hasW = hasClaimableWelfare();
    $("dotPhucLoi").classList.toggle("hidden", !hasW);
    $("reminderBubble").classList.toggle("hidden", !hasW);

    const canPower = h.qi >= h.reqQi || h.silver >= (100 + h.meridianLv * 65);
    $("dotManhLen").classList.toggle("hidden", !canPower);
    $("btnBreakOrb").classList.toggle("ready-pulse", h.qi >= h.reqQi);
    $("breakOrbLbl").textContent = h.qi >= h.reqQi ? "ĐỘ KIẾP!" : "Độ Kiếp";

    $("spiritSwordRibbon").innerHTML = h.hasSpiritSword ? "Kiếm<br/>Linh" : "Tặng<br/>3 ngày";

    // Auto-battle & Auto-nav state
    $("btnAutoPill").classList.toggle("active", h.autoBattle);
    $("btnAutoPill").textContent = h.autoBattle ? "Treo: BẬT" : "Treo [T]";
    $("autoOrbLbl").textContent = h.autoBattle ? "ĐANG TREO" : "Treo";
    $("autoOrbLbl").style.color = h.autoBattle ? "#5ef7a8" : "#fff";

    const navPill = $("autoNavPill");
    if (h.autoNav) {
      navPill.textContent = `Đang tự chạy tới: ${h.autoNav.label}...`;
      navPill.classList.remove("hidden");
    } else {
      navPill.classList.add("hidden");
    }

    $("pkHudBanner").classList.toggle("hidden", !S.pkMode);
    $("pkHudScore").textContent = `LÔI ĐÀI BANG CHIẾN • Hạ: ${S.pkKills}`;

    // Skill Cooldown Masks
    for (let i = 0; i < 3; i++) {
      const m = $(`cdMask${i + 1}`);
      if (h.skillCds[i] > 0.05) {
        m.classList.remove("hidden");
        m.textContent = h.skillCds[i].toFixed(1);
      } else {
        m.classList.add("hidden");
      }
    }

    // Interact prompt
    const ip = $("interactPrompt");
    if (S.mode === "play" && !isAnyModalOpen() && S.nearestInteract) {
      ip.textContent = S.nearestInteract.label;
      ip.classList.remove("hidden");
    } else {
      ip.classList.add("hidden");
    }
  }

  // ==================== HUD BUTTON BINDINGS ====================
  $("btnOpenProfileFromHud").onclick = () => openShowcase("profile");
  $("btnProfile").onclick = () => openShowcase("profile");
  $("btnOnlineBonus").onclick = claimOnlineReward;
  $("btnClaimTop").onclick = claimOnlineReward;
  $("btnSpiritSword").onclick = activateSpiritSword;
  $("btnMute").onclick = () => {
    const m = AUDIO.toggleMute();
    $("btnMute").textContent = m ? "Tắt" : "Âm";
  };

  $("btnQuestAutoRun").onclick = () => {
    AUDIO.click();
    const t = ENG.getActiveQuestTarget();
    if (!t) return;
    S.hero.autoBattle = false;
    S.hero.clickMove = null;
    S.hero.autoNav = t;
    showToast(`Đang tự động tìm đường tới: ${t.label}...`, "#4cd8f0");
  };

  $("btnShop").onclick = () => toggleModal("shopModal", renderShopModal);
  $("btnSilverPill").onclick = () => toggleModal("shopModal", renderShopModal);
  $("btnWelfare").onclick = () => toggleModal("welfareModal", renderWelfareModal);
  $("reminderBubble").onclick = () => toggleModal("welfareModal", renderWelfareModal);
  $("btnManhLen").onclick = () => toggleModal("powerUpModal", renderPowerUpModal);
  $("btnWorldMap").onclick = () => toggleModal("worldMapModal", renderWorldMapModal);
  $("btnGuildPk").onclick = () => toggleModal("guildModal", renderGuildModal);
  $("btnGuildPill").onclick = () => toggleModal("guildModal", renderGuildModal);
  $("btnRelation").onclick = () => toggleModal("relationModal", renderRelationModal);
  $("btnBagPill").onclick = () => toggleModal("bagModal", renderBagModal);

  $("btnToggleMiniMap").onclick = () => { AUDIO.click(); $("miniMapDrawer").classList.toggle("hidden"); };
  $("btnCloseMiniMap").onclick = () => { AUDIO.click(); $("miniMapDrawer").classList.add("hidden"); };

  const toggleAuto = () => {
    AUDIO.click();
    S.hero.autoNav = null; S.hero.clickMove = null;
    S.hero.autoBattle = !S.hero.autoBattle;
    showToast(S.hero.autoBattle ? "Bật Treo Máy: tự tìm quái, tự đánh chiêu, tự nhặt đồ & tự uống máu!" : "Đã tắt Treo Máy.", "#4cd8f0");
    refreshHud();
  };
  $("btnAutoPill").onclick = toggleAuto;
  $("btnAutoOrb").onclick = toggleAuto;

  $("btnCycleRolePill").onclick = () => {
    const idx = DATA.ROLES.findIndex((r) => r.id === S.hero.roleId);
    S.hero.roleId = DATA.ROLES[(idx + 1) % DATA.ROLES.length].id;
    ENG.recalcStats(false);
    AUDIO.skill(0);
    showToast(`Đổi môn phái: ${ENG.getRole().name} — ${ENG.getRole().skill1Name}!`, ENG.getRole().color);
    refreshHud();
  };

  $("btnBasicAtk").onclick = () => ENG.tryBasicAttack();
  $("btnSkill1").onclick = () => ENG.tryCastSkill(0);
  $("btnSkill2").onclick = () => ENG.tryCastSkill(1);
  $("btnSkill3").onclick = () => ENG.tryCastSkill(2);
  $("btnBreakOrb").onclick = () => ENG.tryBreakthrough();
  $("interactPrompt").onclick = () => ENG.triggerInteraction(S.nearestInteract);
  $("btnRespawn").onclick = () => {
    $("respawnModal").classList.add("hidden");
    S.hero.hp = S.hero.maxHp; S.hero.mp = S.hero.maxMp;
    if (S.pkMode) ENG.leavePkArena();
    else { S.hero.x = 800; S.hero.y = 2375; }
    AUDIO.levelUp();
    refreshHud();
  };

  // ==================== WORLD CLICK-TO-MOVE / CLICK-ENEMY ====================
  canvas.addEventListener("pointerdown", (e) => {
    if (S.mode !== "play" || isAnyModalOpen()) return;
    if (document.activeElement === $("chatInput")) $("chatInput").blur();
    const wp = ENG.screenToWorld(canvas, e.clientX, e.clientY);

    // Check if clicked near an alive enemy -> face & attack or run to attack!
    for (const en of S.enemies) {
      if (!en.alive) continue;
      if (Math.hypot(en.x - wp.x, (en.y - en.h * 0.5) - wp.y) < 88) {
        const dx = en.x - S.hero.x, dy = en.y - S.hero.y;
        const d = Math.hypot(dx, dy) || 1;
        S.hero.facingX = dx / d; S.hero.facingY = dy / d;
        S.hero.flipX = S.hero.facingX > 0;
        if (d < 155) ENG.tryBasicAttack();
        else S.hero.autoNav = { x: en.x, y: en.y, label: en.name, interact: false };
        return;
      }
    }

    // Check if clicked near an NPC or Clue -> run & interact!
    for (const n of S.npcs) {
      if (Math.hypot(n.x - wp.x, (n.y - 75) - wp.y) < 75) {
        S.hero.autoNav = { x: n.x, y: n.y, label: n.name, interact: true };
        return;
      }
    }

    // Otherwise smooth Click-to-Move!
    const clamped = ENG.clampWalkable(wp.x, wp.y);
    S.hero.autoBattle = false;
    S.hero.autoNav = null;
    S.hero.clickMove = clamped;
  });

  canvas.addEventListener("wheel", (e) => {
    if (S.mode !== "play") return;
    S.cam.zoom = Math.max(0.78, Math.min(1.38, S.cam.zoom - Math.sign(e.deltaY) * 0.08));
  }, { passive: true });

  // ==================== KEYBOARD CONTROLS ====================
  window.addEventListener("keydown", (e) => {
    if (document.activeElement && (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA")) {
      if (e.key === "Escape") document.activeElement.blur();
      return;
    }
    S.keys[e.code] = true;
    if (S.mode !== "play") {
      if (e.code === "Escape" && S.mode === "profile") enterGameplay();
      return;
    }

    if (e.code === "Escape") { closeAllModals(); return; }
    if (e.code === "KeyI") { toggleModal("bagModal", renderBagModal); return; }
    if (e.code === "KeyM") { toggleModal("worldMapModal", renderWorldMapModal); return; }
    if (e.code === "KeyG") { toggleModal("guildModal", renderGuildModal); return; }
    if (e.code === "KeyN") { toggleModal("relationModal", renderRelationModal); return; }
    if (e.code === "KeyC") { openShowcase("profile"); return; }
    if (e.code === "KeyT") { toggleAuto(); return; }
    if (e.code === "Tab") { e.preventDefault(); $("btnCycleRolePill").click(); return; }

    if (isAnyModalOpen()) return;
    if (e.code === "KeyF" && S.nearestInteract) ENG.triggerInteraction(S.nearestInteract);
    if (e.code === "KeyJ" || e.code === "Space") { e.preventDefault(); ENG.tryBasicAttack(); }
    if (e.code === "Digit1") ENG.tryCastSkill(0);
    if (e.code === "Digit2") ENG.tryCastSkill(1);
    if (e.code === "Digit3") ENG.tryCastSkill(2);
    if (e.code === "KeyB") ENG.tryBreakthrough();
  });
  window.addEventListener("keyup", (e) => { S.keys[e.code] = false; });

  // ==================== ENGINE EVENTS ====================
  ENG.on("toast", (t) => showToast(t.text, t.color));
  ENG.on("chat", (c) => addChat(c.ch, c.who, c.msg, c.color));
  ENG.on("quest", () => refreshQuestStrip());
  ENG.on("zone", () => refreshQuestStrip());
  ENG.on("pk", () => { refreshQuestStrip(); refreshHud(); });
  ENG.on("pkScore", () => refreshHud());
  ENG.on("heroDied", () => { closeAllModals(); $("respawnModal").classList.remove("hidden"); });

  // ==================== LOCALSTORAGE SAVE / LOAD ====================
  function saveGame() {
    try {
      const payload = {
        hero: {
          name: S.hero.name, roleId: S.hero.roleId, isFemale: S.hero.isFemale,
          originId: S.hero.originId, presetIdx: S.hero.presetIdx, guildId: S.hero.guildId,
          level: S.hero.level, exp: S.hero.exp, reqExp: S.hero.reqExp,
          realmIdx: S.hero.realmIdx, qi: S.hero.qi, reqQi: S.hero.reqQi,
          meridianLv: S.hero.meridianLv, silver: S.hero.silver,
          hasSpiritSword: S.hero.hasSpiritSword, bonusAtk: S.hero.bonusAtk, bonusHp: S.hero.bonusHp,
        },
        equipment: S.equipment,
        inventory: S.inventory,
        quest: S.quest,
        welfare: S.welfare,
        pkKills: S.pkKills,
        pkMerit: S.pkMerit,
      };
      localStorage.setItem("cuu_thien_2d_save_v1", JSON.stringify(payload));
    } catch { /* ignore storage quota */ }
  }

  // ==================== MAIN ANIMATION LOOP ====================
  buildShowcaseWidgets();
  refreshShowcase();
  addChat("Hệ Thống", "", "Chào mừng đến Cửu Thiên Nghịch Mệnh 2D! Bấm dòng Chính Tuyến bên trái để tự chạy nhiệm vụ.", "#ffd86b");
  addChat("Thế Giới", "Nghiêm Dũng", "Ai lập tổ đội săn Boss Khu 6 lên Đỉnh hoặc vào Lôi Đài Bang Chiến [G] không!", "#69dcff");

  // Support optional URL query `?autostart=1` & `?modal=bag` for fast testing/inspection
  const params = new URLSearchParams(window.location.search);
  if (params.get("autostart") === "1") {
    enterGameplay();
    if (params.get("modal") === "bag") toggleModal("bagModal", renderBagModal);
    if (params.get("modal") === "zones") toggleModal("worldMapModal", renderWorldMapModal);
    if (params.get("modal") === "guild") toggleModal("guildModal", renderGuildModal);
  }

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    ENG.update(dt, isAnyModalOpen());
    ENG.renderMain(canvas);

    if (S.mode === "play") {
      refreshHud();
      if (!$("miniMapDrawer").classList.contains("hidden")) {
        ENG.renderMiniMap(miniCanvas);
      }
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) $("toastBanner").classList.add("hidden");
      }
      ambientChatTimer -= dt;
      if (ambientChatTimer <= 0) {
        ambientChatTimer = 11 + Math.random() * 10;
        const who = ["Nghiêm Dũng", "HuynhVũ", "Đông Hải Long Nữ", "Mạc Tuyết", "Thanh Phong"][Math.floor(Math.random() * 5)];
        const msg = [
          "Treo máy [T] tự đánh tự nhặt đồ Hoàng Kim sướng quá anh em!",
          "Bấm vào thanh Chính Tuyến bên trái là tự chạy qua Cầu Suối Linh luôn!",
          "Vào Bang Chiến [G] hạ 3 Tu Sĩ đối địch được tặng giáp Đỏ Thần Thoại kìa!",
          "Khu 7 Bí Cảnh Cổ Thần (Đỉnh 1-100) rớt đồ Hoàng Kim liên tục!",
        ][Math.floor(Math.random() * 4)];
        addChat("Thế Giới", who, msg, "#69dcff");
      }
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
