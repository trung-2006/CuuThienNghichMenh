// ============================================================================
// MODULE 45: ENGINE BENCHMARK SUITE & COMPLETE TVK_ENGINE EXPORT AGGREGATOR
// Exposes all 45 subsystems to Browser (window.TVK_ENGINE) & Node.js (CommonJS)
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE v2.5)
// ============================================================================

const TVK_Export = (() => {
  function runFullEngineBenchmark() {
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const coreDiag = TVK_Manifest.verifyAllSubsystems();

    // Verify Modules 35..44
    const wbCoord = new TVK_WorldBoss.WorldBossRaidCoordinator();
    const wbHit = wbCoord.applyPlayerHit("p1", "KiemKhach", "ThanhVan", 6500);

    const mail = new TVK_Commerce.MailBoxEngine();
    const ah = new TVK_Commerce.AuctionHouseEngine(mail);
    const l = ah.createListing({
      sellerId: "s1", sellerName: "Tô Vân Ninh",
      item: { uid: "it1", name: "Thanh Vân Tổ Sư Kiếm", rarity: 5, slot: "weapon" },
      startBid: 200, buyoutPrice: 500,
    });
    const buyRes = ah.buyout(l.id, "b1", "Khách Đạo Hữu");
    const inboxClaim = mail.claimAll("b1");

    const trade = new TVK_Commerce.TradeEscrowSession("pA", "pB");
    trade.setOffer("pA", { gold: 250, items: [] });
    trade.setOffer("pB", { gold: 0, items: [{ name: "Băng Tâm Liên Hoa" }] });
    trade.lock("pA"); trade.lock("pB");
    trade.confirm("pA");
    const tradeDone = trade.confirm("pB");

    const pass = new TVK_LiveOps.SeasonPassEngine();
    pass.addSeasonExp(1600);
    const passClaims = pass.claimAllAvailable();

    const summon = new TVK_LiveOps.RelicSummonEngine(2026);
    const tenPull = summon.pullTen();

    const manuals = new TVK_Manuals.ManualLibraryEngine();
    manuals.learn("man_01", 400); manuals.learn("man_03", 900);
    manuals.equip(0, "man_01"); manuals.equip(1, "man_03");
    const synergies = manuals.getActiveSynergies();

    const atlas = new TVK_WorldAtlas.WorldAtlasEngine();
    atlas.checkDiscovery(896, 1020, 160);

    const speech = new TVK_NpcSpeech.NpcConversationEngine(42);
    const greet = speech.getContextualGreeting("vanbao", { affinity: 110, hour: 22 });

    const tourney = new TVK_Tournament.TournamentBracketEngine("Đại Hội Thanh Vân", 2026);
    tourney.fillWithAiMasters();
    const tourneyRes = tourney.runFullTournament();

    const bonds = new TVK_Bonds.DaoCompanionEngine();
    const cpl = bonds.formBond("hero1", "hero2");
    const dual = bonds.evaluateDualCultivation(cpl.couple.id, { x: 100, y: 100 }, { x: 140, y: 110 }, true);

    const music = new TVK_MusicDirector.AdaptiveMusicDirector();
    music.setBiome(5); music.setCombatIntensity(3);
    const beat = music.update(0.8);

    const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const allOk = Boolean(
      coreDiag.ok &&
      wbHit.ok &&
      buyRes.ok && inboxClaim.items.length === 1 &&
      tradeDone.ok && tradeDone.completed &&
      passClaims.length >= 3 &&
      tenPull.some((x) => x.rarity >= 4) &&
      synergies.length === 1 &&
      greet.text.length > 10 &&
      tourneyRes.finished && tourneyRes.champion &&
      dual.active && dual.qiMultiplier > 1.0 &&
      beat && beat.intensity === 3
    );

    return {
      ok: allOk,
      version: "2.5.0-Xianxia",
      totalModules: 45,
      elapsedMs: Number((t1 - t0).toFixed(2)),
      tournamentChampion: tourneyRes.champion?.name,
      activeSynergy: synergies[0]?.name,
      dualCultivationMult: dual.qiMultiplier,
      worldBossHpLeft: wbHit.hp,
      coreDiagnostics: coreDiag,
    };
  }

  return { runFullEngineBenchmark };
})();

const TVK_ENGINE = {
  version: "2.5.0-Xianxia",
  moduleCount: 45,
  math: TVK_Math,
  core: TVK_Core,
  physics: TVK_Physics,
  ai: TVK_AI,
  renderer: TVK_Renderer,
  vfx: TVK_VFX,
  audio: TVK_Audio,
  input: TVK_Input,
  world: TVK_World,
  combat: TVK_Combat,
  cultivation: TVK_Cultivation,
  economy: TVK_Economy,
  social: TVK_Social,
  narrative: TVK_Narrative,
  network: TVK_Network,
  system: TVK_System,
  dungeon: TVK_Dungeon,
  companions: TVK_Companions,
  skills: TVK_Skills,
  codex: TVK_Codex,
  ui: TVK_UI,
  planner: TVK_Planner,
  security: TVK_Security,
  runtime: TVK_Runtime,
  skillCatalog: TVK_SkillCatalog,
  territoryWar: TVK_TerritoryWar,
  spiritCave: TVK_SpiritCave,
  crafting: TVK_Crafting,
  livingWorld: TVK_LivingWorld,
  novelEngine: TVK_NovelEngine,
  encounters: TVK_Encounters,
  cinematics: TVK_Cinematics,
  balance: TVK_Balance,
  manifest: TVK_Manifest,
  worldBoss: TVK_WorldBoss,
  commerce: TVK_Commerce,
  liveOps: TVK_LiveOps,
  canvasFX: TVK_CanvasFX,
  manuals: TVK_Manuals,
  worldAtlas: TVK_WorldAtlas,
  npcSpeech: TVK_NpcSpeech,
  tournament: TVK_Tournament,
  bonds: TVK_Bonds,
  musicDirector: TVK_MusicDirector,
  bossPatterns: TVK_BossPatterns,
  tutorial: TVK_Tutorial,
  runFullEngineBenchmark: TVK_Export.runFullEngineBenchmark,
  createRuntime: (opts) => new TVK_Runtime.TVKEngineRuntime(opts),
};
