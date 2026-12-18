// ============================================================================
// MODULE 09: OPEN-WORLD STREAMING, 12 CANH GIỜ CLOCK & WORLD EVENT DIRECTOR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_World = (() => {
  const { Vec2, AABB, Noise2D, PRNG, clamp } = TVK_Math;

  // 12 Ancient Xianxia Hours (Thập Nhị Địa Chi) — each grants a live Thiên Thời Buff!
  const CANH_GIO = [
    { idx: 0,  name: "Giờ Tý",   label: "23:00 - 01:00", element: "Thuy", buff: "+18% Tốc Độ Cảm Khí Ban Đêm", qiMult: 1.18, atkMult: 1.0,  dropMult: 1.05 },
    { idx: 1,  name: "Giờ Sửu",  label: "01:00 - 03:00", element: "Tho",  buff: "+15% Phòng Thủ & Kháng Nguyên Tố", qiMult: 1.10, atkMult: 1.0,  dropMult: 1.05 },
    { idx: 2,  name: "Giờ Dần",  label: "03:00 - 05:00", element: "Moc",  buff: "+20% Hồi Huyết Khí Tự Nhiên", qiMult: 1.12, atkMult: 1.04, dropMult: 1.0 },
    { idx: 3,  name: "Giờ Mão",  label: "05:00 - 07:00", element: "Moc",  buff: "+15% EXP Đánh Quái Bình Minh", qiMult: 1.08, atkMult: 1.05, dropMult: 1.10 },
    { idx: 4,  name: "Giờ Thìn", label: "07:00 - 09:00", element: "Tho",  buff: "+12% Tỷ Lệ Rơi Trang Bị", qiMult: 1.05, atkMult: 1.05, dropMult: 1.12 },
    { idx: 5,  name: "Giờ Tỵ",   label: "09:00 - 11:00", element: "Hoa",  buff: "+14% Công Kích Kiếm Đạo", qiMult: 1.0,  atkMult: 1.14, dropMult: 1.05 },
    { idx: 6,  name: "Giờ Ngọ",  label: "11:00 - 13:00", element: "Hoa",  buff: "+18% Sát Thương Bạo Kích Giữa Trưa", qiMult: 1.0,  atkMult: 1.18, dropMult: 1.0 },
    { idx: 7,  name: "Giờ Mùi",  label: "13:00 - 15:00", element: "Tho",  buff: "+15% Tỷ Lệ Cường Hóa & Luyện Đan", qiMult: 1.06, atkMult: 1.04, dropMult: 1.08 },
    { idx: 8,  name: "Giờ Thân", label: "15:00 - 17:00", element: "Kim",  buff: "+15% Xuyên Giáp & Công Kích Kim", qiMult: 1.04, atkMult: 1.15, dropMult: 1.05 },
    { idx: 9,  name: "Giờ Dậu",  label: "17:00 - 19:00", element: "Kim",  buff: "+20% Linh Thạch Rơi Hoàng Hôn", qiMult: 1.05, atkMult: 1.08, dropMult: 1.20 },
    { idx: 10, name: "Giờ Tuất", label: "19:00 - 21:00", element: "Tho",  buff: "+25% Sát Thương Lên World Boss", qiMult: 1.10, atkMult: 1.12, dropMult: 1.15 },
    { idx: 11, name: "Giờ Hợi",  label: "21:00 - 23:00", element: "Thuy", buff: "+22% Hồi Chân Nguyên & Độ Kiếp", qiMult: 1.22, atkMult: 1.02, dropMult: 1.10 },
  ];

  const WEATHERS = [
    { id: "clear",   name: "Trời Quang Mây Tạnh", qiBonus: 0.05, critBonus: 0,    desc: "Thiên địa hài hòa, thích hợp du ngoạn & tu luyện." },
    { id: "sakura",  name: "Hoa Đào Linh Vũ",     qiBonus: 0.15, critBonus: 0.03, desc: "Mưa cánh đào mang theo linh khí +15% Cảm Khí." },
    { id: "storm",   name: "Thiên Lôi Tụ Đỉnh",   qiBonus: 0.10, critBonus: 0.08, desc: "Sấm sét giao hòa, tăng +8% Bạo Kích & uy lực hệ Lôi!" },
    { id: "frost",   name: "Hàn Sương Tuyết Lạc", qiBonus: 0.12, critBonus: 0.04, desc: "Hàn khí ngưng tụ, tăng sức mạnh hệ Băng & Thủy." },
    { id: "eclipse", name: "Huyết Nguyệt Ma Triều",qiBonus: 0.25, critBonus: 0.12, desc: "Ma khí bùng phát! Quái mạnh hơn nhưng rơi đồ Thần Thoại gấp đôi!" },
  ];

  // ==================== DAY-NIGHT & WEATHER CLOCK ====================
  class WorldClock {
    constructor(opts = {}) {
      this.daySeconds = opts.daySeconds || 480; // 8 real minutes = 1 Xianxia day
      this.timeOfDay = opts.startHour || 9.5;   // 0..24
      this.dayCount = 1;
      this.weather = WEATHERS[1];
      this._weatherTimer = 140;
      this._rng = new PRNG(opts.seed || 2026);
    }

    update(dt) {
      const hoursPerSec = 24 / this.daySeconds;
      this.timeOfDay += dt * hoursPerSec;
      if (this.timeOfDay >= 24) {
        this.timeOfDay -= 24;
        this.dayCount++;
      }
      this._weatherTimer -= dt;
      if (this._weatherTimer <= 0) {
        this._weatherTimer = 110 + this._rng.range(0, 80);
        this.weather = this._rng.pick(WEATHERS);
      }
    }

    getCurrentCanhGio() {
      const h = Math.floor(this.timeOfDay) % 24;
      const idx = Math.floor(((h + 1) % 24) / 2);
      return CANH_GIO[idx] || CANH_GIO[0];
    }

    getFormattedTime() {
      const h = Math.floor(this.timeOfDay);
      const m = Math.floor((this.timeOfDay - h) * 60);
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }

    getSummary() {
      const cg = this.getCurrentCanhGio();
      return {
        day: this.dayCount,
        hour: this.timeOfDay,
        clockText: this.getFormattedTime(),
        canhGio: cg,
        weather: this.weather,
      };
    }
  }

  // ==================== CHUNK STREAMING MANAGER ====================
  class ChunkManager {
    constructor(opts = {}) {
      this.chunkSize = opts.chunkSize || 512;
      this.viewRadius = opts.viewRadius || 2;
      this.seed = opts.seed || 1;
      this._noise = new Noise2D(this.seed);
      this._loaded = new Map(); // "cx,cy" -> chunkData
      this.onChunkLoad = opts.onChunkLoad || null;
      this.onChunkUnload = opts.onChunkUnload || null;
    }

    _key(cx, cy) { return `${cx},${cy}`; }

    setSeed(newSeed) {
      this.seed = newSeed;
      this._noise = new Noise2D(newSeed);
      for (const [k, ch] of this._loaded.entries()) {
        if (this.onChunkUnload) this.onChunkUnload(ch);
      }
      this._loaded.clear();
    }

    updateAround(worldX, worldY) {
      const ccx = Math.floor(worldX / this.chunkSize);
      const ccy = Math.floor(worldY / this.chunkSize);
      const keep = new Set();

      for (let dy = -this.viewRadius; dy <= this.viewRadius; dy++) {
        for (let dx = -this.viewRadius; dx <= this.viewRadius; dx++) {
          const cx = ccx + dx, cy = ccy + dy;
          const k = this._key(cx, cy);
          keep.add(k);
          if (!this._loaded.has(k)) {
            const chunk = this._generateChunk(cx, cy);
            this._loaded.set(k, chunk);
            if (this.onChunkLoad) this.onChunkLoad(chunk);
          }
        }
      }

      for (const [k, ch] of Array.from(this._loaded.entries())) {
        if (!keep.has(k)) {
          this._loaded.delete(k);
          if (this.onChunkUnload) this.onChunkUnload(ch);
        }
      }
    }

    _generateChunk(cx, cy) {
      const rng = new PRNG((cx * 73856093) ^ (cy * 19349663) ^ (this.seed * 83492791));
      const x = cx * this.chunkSize, y = cy * this.chunkSize;
      const elevation = this._noise.fbm(cx * 0.35, cy * 0.35, 3);
      const moisture = this._noise.fbm(cx * 0.35 + 100, cy * 0.35 + 100, 3);
      let biome = "meadow";
      if (Math.abs(cx) <= 1 && Math.abs(cy) <= 1) biome = "imperial_city";
      else if (elevation > 0.72) biome = "celestial";
      else if (moisture < 0.32) biome = "volcano";
      else if (moisture > 0.65) biome = "snow";
      else biome = "bamboo";

      const spawnNodes = [];
      const count = biome === "imperial_city" ? 0 : rng.int(2, 5);
      for (let i = 0; i < count; i++) {
        spawnNodes.push({
          x: x + rng.range(48, this.chunkSize - 48),
          y: y + rng.range(48, this.chunkSize - 48),
          kind: rng.chance(0.18) ? "chest" : (rng.chance(0.22) ? "herb" : "mob"),
        });
      }
      return { cx, cy, key: this._key(cx, cy), bounds: new AABB(x, y, this.chunkSize, this.chunkSize), biome, elevation, moisture, spawnNodes };
    }

    getLoadedChunks() {
      return Array.from(this._loaded.values());
    }
    get loadedCount() { return this._loaded.size; }
  }

  // ==================== DYNAMIC WORLD EVENT DIRECTOR ====================
  const WORLD_EVENT_TEMPLATES = [
    { id: "meteor_shower",   name: "Thiên Thạch Linh Vũ",    duration: 90,  desc: "Mưa tinh thạch rơi khắp Đại Lục — nhặt ngay Tinh Thạch & Rương Hoàng Kim!" },
    { id: "demon_invasion",  name: "Ma Triều Công Thành",    duration: 120, desc: "Đội quân Xích Diễm Ma Tướng tiến đánh Thanh Vân Ngoại Thành!" },
    { id: "ancient_caravan", name: "Thương Đội Vạn Bảo Các", duration: 100, desc: "Thương đội thần bí xuất hiện bán Đan Dược & Quà Hảo Cảm giảm giá 40%!" },
    { id: "world_boss_awaken",name: "Cổ Long Hỗn Nguyên Giáng Lâm", duration: 180, desc: "World Boss Cổ Long thức tỉnh tại Thượng Giới Cửu Thiên!" },
    { id: "spirit_tide",     name: "Linh Triều Bộc Phát",    duration: 110, desc: "Thiên địa linh khí dồi dào gấp đôi — Ngồi Thiền [X] nhận ×2 Chu Thiên!" },
  ];

  class WorldEventDirector {
    constructor(bus = null) {
      this.bus = bus;
      this.activeEvents = [];
      this.cooldown = 60;
      this._rng = new PRNG(Date.now() & 0xFFFF);
    }

    trigger(templateId = null, zoneName = "Thanh Vân Ngoại Thành") {
      const tpl = templateId
        ? WORLD_EVENT_TEMPLATES.find((e) => e.id === templateId) || WORLD_EVENT_TEMPLATES[0]
        : this._rng.pick(WORLD_EVENT_TEMPLATES);
      const ev = {
        uid: `wev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        ...tpl,
        zone: zoneName,
        remaining: tpl.duration,
        startedAt: Date.now(),
      };
      this.activeEvents.push(ev);
      if (this.bus) this.bus.emit("world:eventStarted", ev);
      return ev;
    }

    update(dt) {
      for (let i = this.activeEvents.length - 1; i >= 0; i--) {
        const ev = this.activeEvents[i];
        ev.remaining -= dt;
        if (ev.remaining <= 0) {
          this.activeEvents.splice(i, 1);
          if (this.bus) this.bus.emit("world:eventEnded", ev);
        }
      }
      this.cooldown -= dt;
      if (this.cooldown <= 0 && this.activeEvents.length < 2) {
        this.cooldown = 95 + this._rng.range(0, 60);
        this.trigger();
      }
    }

    hasActiveEvent(id) {
      return this.activeEvents.some((e) => e.id === id);
    }
  }

  return { CANH_GIO, WEATHERS, WORLD_EVENT_TEMPLATES, WorldClock, ChunkManager, WorldEventDirector };
})();
