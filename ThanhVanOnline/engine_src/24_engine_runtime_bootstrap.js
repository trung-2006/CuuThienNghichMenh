// ============================================================================
// MODULE 24: UNIFIED TVK_ENGINE RUNTIME BOOTSTRAP & SELF-DIAGNOSTICS FACADE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE v2.4)
// ============================================================================

const TVK_Runtime = (() => {
  class TVKEngineRuntime {
    constructor(opts = {}) {
      this.version = "2.4.0-Xianxia";
      this.bus = new TVK_Core.EventBus();
      this.services = new TVK_Core.ServiceLocator();
      this.ecs = new TVK_Core.ECSWorld(this.bus);
      this.tweens = new TVK_Core.TweenManager();
      this.timers = new TVK_Core.TimerScheduler();
      this.scenes = new TVK_Core.SceneManager(this.bus);

      this.physics = new TVK_Physics.PhysicsWorld2D({
        cellSize: opts.cellSize || 128,
        worldBounds: new TVK_Math.AABB(0, 0, opts.worldSize || 3584, opts.worldSize || 3584),
      });
      this.navGrid = new TVK_AI.NavGrid(opts.navCols || 56, opts.navRows || 56, opts.navCell || 64);
      this.flowField = new TVK_AI.FlowField(this.navGrid);

      this.camera = new TVK_Renderer.Camera2D({ viewW: opts.viewW || 1280, viewH: opts.viewH || 720 });
      this.renderQueue = new TVK_Renderer.RenderQueue();
      this.lighting = new TVK_Renderer.LightingEngine2D();
      this.postFx = new TVK_Renderer.PostFXController();

      this.particles = new TVK_VFX.ParticleSystem(opts.maxParticles || 1600);
      this.telegraphs = new TVK_VFX.TelegraphManager();
      this.floatingText = new TVK_VFX.FloatingTextManager();
      this.audio = new TVK_Audio.AudioEngine();
      this.input = new TVK_Input.InputManager();

      this.clock = new TVK_World.WorldClock({ seed: opts.seed || 1 });
      this.chunks = new TVK_World.ChunkManager({ seed: opts.seed || 1 });
      this.events = new TVK_World.WorldEventDirector(this.bus);

      this.dps = new TVK_Combat.DpsTelemetry();
      this.cultivation = new TVK_Cultivation.CultivationEngine();
      this.achievements = new TVK_Cultivation.AchievementManager(this.bus);

      this.lootGen = new TVK_Economy.LootGenerator(opts.seed || 2026);
      this.forge = new TVK_Economy.EnhancementForge();
      this.alchemy = new TVK_Economy.AlchemyFurnace();

      this.party = new TVK_Social.PartyManager();
      this.guilds = new TVK_Social.GuildSystem();
      this.pvp = new TVK_Social.PvpEngine();
      this.chat = new TVK_Social.ChatEngine();

      this.affinity = new TVK_Narrative.AffinityEngine(this.bus);
      this.quests = new TVK_Narrative.QuestEngine(this.affinity, this.bus);

      this.netInterp = new TVK_Network.InterpolationBuffer();
      this.netPredictor = new TVK_Network.ClientPredictor();
      this.netDelta = new TVK_Network.DeltaCompressor();
      this.ping = new TVK_Network.PingMonitor();

      this.save = new TVK_System.SaveManager();
      this.profiler = new TVK_System.PerformanceProfiler();
      this.console = new TVK_System.DevConsole();

      this.lootRoller = new TVK_Dungeon.RaidLootRoller();
      this.dungeonBoard = new TVK_Dungeon.DungeonLeaderboard();
      this.pet = new TVK_Companions.SpiritPetController("fox");
      this.mount = new TVK_Companions.FlyingMountController("sword");
      this.formations = new TVK_Companions.FormationArrayManager();

      this.cooldowns = new TVK_Skills.CooldownManager();
      this.skillTimeline = new TVK_Skills.SkillTimelineExecutor();
      this.projectiles = new TVK_Skills.ProjectileManager();

      this.codex = new TVK_Codex.BestiaryCodex();
      this.fogOfWar = new TVK_UI.FogOfWarGrid(opts.worldSize || 3584, 64);
      this.notifications = new TVK_UI.NotificationQueue();
      this.uiStore = new TVK_UI.ReactiveStore({ fps: 60, onlineCount: 1, worldSeed: 1 });

      this.planner = TVK_Planner.createCultivatorPlanner();
      this.marketSim = new TVK_Planner.MarketEconomySimulator();

      this.recorder = new TVK_Security.ReplayRecorder();
      this.antiCheat = new TVK_Security.AntiCheatValidator();
      this.telemetry = new TVK_Security.TelemetryAggregator();

      this._registerDefaultServices();
      this._registerDefaultConsoleCommands();
    }

    _registerDefaultServices() {
      const map = {
        bus: this.bus, ecs: this.ecs, physics: this.physics, navGrid: this.navGrid,
        camera: this.camera, lighting: this.lighting, particles: this.particles,
        audio: this.audio, input: this.input, clock: this.clock, events: this.events,
        dps: this.dps, cultivation: this.cultivation, achievements: this.achievements,
        lootGen: this.lootGen, forge: this.forge, alchemy: this.alchemy,
        guilds: this.guilds, pvp: this.pvp, chat: this.chat,
        affinity: this.affinity, quests: this.quests, codex: this.codex,
        save: this.save, profiler: this.profiler, marketSim: this.marketSim,
      };
      for (const [k, v] of Object.entries(map)) this.services.register(k, v);
    }

    _registerDefaultConsoleCommands() {
      this.console
        .register("version", "Hiển thị phiên bản TVK Engine", () => `TVK_ENGINE v${this.version} (${this.services.list().length} subsystems)`)
        .register("fps", "Xem báo cáo hiệu năng FPS & Frame time", () => JSON.stringify(this.profiler.getReport()))
        .register("time", "Xem Canh Giờ & Thời Tiết hiện tại", () => {
          const s = this.clock.getSummary();
          return `Ngày ${s.day} • ${s.clockText} (${s.canhGio.name}) • ${s.weather.name}`;
        })
        .register("codex", "Xem tiến độ Bách Khoa Yêu Ma & Tiên Khí", () => JSON.stringify(this.codex.getCompletionStats()))
        .register("market", "Xem chỉ số giá sàn Hoán Bảo Đài", () => JSON.stringify(this.marketSim.getMarketBoard()));
    }

    tick(dt, heroPos = null) {
      this.profiler.begin("engine_tick");
      this.tweens.update(dt);
      this.timers.update(dt);
      this.ecs.runPhase("update", dt);
      this.physics.step(dt);
      this.camera.update(dt);
      this.lighting.update(dt);
      this.postFx.update(dt);
      this.particles.update(dt);
      this.telegraphs.update(dt);
      this.floatingText.update(dt);
      this.clock.update(dt);
      this.lighting.setTimeOfDay(this.clock.timeOfDay);
      this.events.update(dt);
      this.cooldowns.update(dt);
      this.notifications.update(dt);
      if (heroPos) {
        this.chunks.updateAround(heroPos.x, heroPos.y);
        this.fogOfWar.revealAt(heroPos.x, heroPos.y, 340);
        this.audio.setListener(heroPos.x, heroPos.y);
      }
      this.input.endFrame();
      const ms = this.profiler.end("engine_tick");
      this.profiler.recordFrameMs(Math.max(0.5, ms));
    }

    runSelfDiagnostics() {
      const path = this.navGrid.findPath(100, 100, 500, 500);
      const plan = this.planner.plan({ lowHp: true, hasPotion: false, hasGold: true }, { realmUp: true });
      const sampleItem = this.lootGen.rollItem({ level: 150, minRarity: 4, maxRarity: 5 });
      const saveRaw = this.save.serialize({ test: true, power: 9999 });
      const loaded = this.save.deserialize(saveRaw);
      return {
        version: this.version,
        servicesCount: this.services.list().length,
        pathNodes: path.length,
        goapSteps: plan.map((p) => p.name),
        sampleLoot: sampleItem.name,
        saveIntegrityOk: Boolean(loaded.ok && loaded.data.power === 9999),
        canhGio: this.clock.getCurrentCanhGio().name,
      };
    }
  }

  return { TVKEngineRuntime };
})();
