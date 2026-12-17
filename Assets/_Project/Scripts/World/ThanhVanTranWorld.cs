using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using CuuThien.Core;
using CuuThien.Player;
using CuuThien.VFX;

namespace CuuThien.World
{
    public enum InteractableKind { NpcToVanNinh, NpcLacVoTran, HuyetAnClue }

    public class WorldInteractable3D : MonoBehaviour
    {
        public InteractableKind kind;
        public string label;
        public string clueText;
        public int clueIndex;
        public bool used;
    }

    /// <summary>
    /// 3D Dark Xianxia Vertical Slice World: "Thanh Vân Trấn – Huyết Ấn Thanh Vân".
    /// Builds Thanh Vân Trấn stone courtyard, grand pagoda gate, amber lanterns, stone bridge over
    /// turquoise spirit stream, night bamboo wilds, 3 Huyết Ấn clues, NPCs Tô Vân Ninh & Lạc Vô Trần,
    /// patrolling rogue cultivators, and the Sect Leader Boss at the Linh Mạch Altar.
    /// </summary>
    public class ThanhVanTranWorld : MonoBehaviour, ICuuThienWorld
    {
        public static ThanhVanTranWorld Instance { get; private set; }

        [SerializeField] private Material baseLitMaterial;
        [SerializeField] private Material baseAlphaLitMaterial;
        [SerializeField] private Material baseParticleMaterial;

        public Hero3DController Hero { get; private set; }
        public ICuuThienHero HeroEntity => Hero;
        public HuyetAnStep QuestStep { get; private set; } = HuyetAnStep.TalkToVanNinh;
        public int CluesFound { get; private set; }
        public bool BossDefeated { get; private set; }
        public MoralChoiceType FinalChoice { get; private set; } = MoralChoiceType.None;
        public NpcRelationshipProfile ToVanNinhRelation { get; private set; }
        public string NearestInteractLabel => NearestInteractable != null ? NearestInteractable.label : string.Empty;
        public WorldInteractable3D NearestInteractable { get; private set; }

        public event Action<string, string, bool> OnOpenDialogue; // (speaker, body, showMoralChoices)
        public event Action<string, Color> OnWorldNotice;
        public event Action OnQuestUpdated;

        private readonly List<WorldInteractable3D> _interactables = new();
        private readonly Vector3 _townSpawnPos = new(0f, 0.2f, -14f);
        private Material _riverAnimMat;
        private Material _matDarkRock, _matStoneTiled, _matWoodTiled, _matRoofTiled, _matCrimsonWood, _matGoldMetal, _matBronze;

        private void Awake()
        {
            Instance = this;
            CuuThienPalette.ClearCache();
            XianxiaMeshBuilder.ClearCache();
            if (baseLitMaterial != null) CuuThienPalette.SetBaseLitMaterial(baseLitMaterial);
            if (baseAlphaLitMaterial != null) CuuThienPalette.SetBaseAlphaLitMaterial(baseAlphaLitMaterial);
            if (baseParticleMaterial != null) SkillVfxManager3D.SharedParticleBaseMat = baseParticleMaterial;
            if (SkillVfxManager3D.Instance == null)
                gameObject.AddComponent<SkillVfxManager3D>();

            ToVanNinhRelation = new NpcRelationshipProfile
            {
                NpcName = "Tô Vân Ninh",
                Title = "Nữ Kiếm Tu Lạnh Lùng (Từng bị Thiên Đình xóa ký ức)",
                ThienCam = 15, TinTuong = 10, KinhTrong = 15, OanHan = 0, NhanQua = 25,
                KyNiem = new List<string> { "Gặp nhau giữa tro tàn Thanh Vân Trấn dưới ánh trăng lạnh." }
            };

            BuildThanhVanTranArchitecture();
            BuildBambooForestAndSpiritStream();
            BuildLinhMachBossAltar();
            BuildDistantSkyAndMountains();
            SpawnNpcsAndClues();
            SpawnHero();
            SpawnEnemiesAndBoss();
        }

        private void BuildThanhVanTranArchitecture()
        {
            var root = new GameObject("_ThanhVanTran_3D").transform;

            var matGround = CuuThienPalette.GetLitMaterialTiled("GroundEarth", new Color(0.20f, 0.23f, 0.25f, 1f), ProceduralTexKind.ForestEarth, new Vector2(28f, 30f), smoothness: 0.05f, metallic: 0.0f, bumpScale: 1.35f);
            var matPlaza = CuuThienPalette.GetLitMaterialTiled("PlazaStone", new Color(0.28f, 0.32f, 0.39f, 1f), ProceduralTexKind.StoneCobble, new Vector2(6.5f, 5.5f), smoothness: 0.14f, metallic: 0.04f, bumpScale: 1.45f);
            var matRoad = CuuThienPalette.GetLitMaterialTiled("RoadStone", new Color(0.30f, 0.34f, 0.41f, 1f), ProceduralTexKind.StoneCobble, new Vector2(1.8f, 14f), smoothness: 0.16f, metallic: 0.04f, bumpScale: 1.45f);
            _matStoneTiled = CuuThienPalette.GetLitMaterialTiled("StonePlinth", new Color(0.32f, 0.36f, 0.42f, 1f), ProceduralTexKind.StoneCobble, new Vector2(2.2f, 1.2f), smoothness: 0.12f, metallic: 0.05f, bumpScale: 1.35f);
            _matDarkRock = CuuThienPalette.GetLitMaterialTiled("DarkCliffRock", new Color(0.22f, 0.25f, 0.29f, 1f), ProceduralTexKind.ForestEarth, new Vector2(2.5f, 2.5f), smoothness: 0.07f, metallic: 0.02f, bumpScale: 1.6f);
            _matWoodTiled = CuuThienPalette.GetLitMaterialTiled("WallTimber", new Color(0.38f, 0.29f, 0.23f, 1f), ProceduralTexKind.TimberWood, new Vector2(2.4f, 1.8f), smoothness: 0.11f, metallic: 0.02f, bumpScale: 1.25f);
            _matRoofTiled = CuuThienPalette.GetLitMaterialTiled("RoofTile", new Color(0.24f, 0.28f, 0.34f, 1f), ProceduralTexKind.RoofTile, new Vector2(1f, 1f), smoothness: 0.20f, metallic: 0.08f, bumpScale: 1.55f);
            _matCrimsonWood = CuuThienPalette.GetLitMaterialTiled("GateCrimson", new Color(0.46f, 0.18f, 0.19f, 1f), ProceduralTexKind.TimberWood, new Vector2(1.2f, 2.8f), smoothness: 0.14f, metallic: 0.05f, bumpScale: 1.0f);
            _matBronze = CuuThienPalette.GetLitMaterial("AncientBronze", new Color(0.42f, 0.34f, 0.22f, 1f), smoothness: 0.42f, metallic: 0.72f, null, 0f, ProceduralTexKind.BrushedMetal, 2f, 1.1f);
            _matGoldMetal = CuuThienPalette.GetLitMaterial("AgedGold", CuuThienPalette.AccentGold * 0.85f, smoothness: 0.52f, metallic: 0.82f, CuuThienPalette.AccentGold, 0.45f, ProceduralTexKind.BrushedMetal, 2f, 0.9f);
            var matLantern = CuuThienPalette.GetLitMaterial("LanternPaper", new Color(1.0f, 0.74f, 0.32f, 1f), smoothness: 0.06f, metallic: 0f, new Color(1.0f, 0.66f, 0.22f, 1f), 1.95f, ProceduralTexKind.FabricWeave, 1f, 0.5f);

            // Base earth terrain + damp stone courtyard + northern pilgrim stone road
            CreateBox("GroundTerrain", root, new Vector3(0f, -0.5f, 18f), new Vector3(130f, 1f, 140f), matGround);
            CreateBox("TownPlaza", root, new Vector3(0f, 0.02f, -10f), new Vector3(26f, 0.15f, 22f), matPlaza);
            CreateBox("TownPlazaCurbN", root, new Vector3(0f, 0.09f, 0.9f), new Vector3(26.4f, 0.18f, 0.55f), _matStoneTiled);
            CreateBox("NorthStoneRoad", root, new Vector3(0f, 0.03f, 22f), new Vector3(6.5f, 0.14f, 52f), matRoad);

            // Carved Ancient Bagua Formation Pedestal at Hero Spawn (_townSpawnPos = (0, 0.2f, -14f))
            var pedestal = new GameObject("DaiPhapTran_TaoNhanVat").transform;
            pedestal.SetParent(root, false);
            pedestal.position = new Vector3(0f, 0.08f, -14f);
            var matRuneSlab = CuuThienPalette.GetLitMaterial("PedestalRuneSlab", new Color(0.88f, 0.92f, 0.96f, 1f), smoothness: 0.16f, metallic: 0.08f, CuuThienPalette.AccentCyan, 0.42f, ProceduralTexKind.PedestalRune, 1f, 1.5f);
            CreateCylinder("PedestalStepOuter", pedestal, new Vector3(0f, 0.02f, 0f), new Vector3(4.6f, 0.045f, 4.6f), _matStoneTiled, withCollider: false);
            CreateCylinder("PedestalCarvedTop", pedestal, new Vector3(0f, 0.065f, 0f), new Vector3(3.7f, 0.025f, 3.7f), matRuneSlab, withCollider: false);

            // Soft natural moonlit fill & warm lantern bounce around Hero Pedestal (calibrated so nothing blows out!)
            var heroStageLight = new GameObject("HeroShowcaseKeyLight").AddComponent<Light>();
            heroStageLight.transform.SetParent(pedestal, false);
            heroStageLight.transform.localPosition = new Vector3(-2.4f, 3.2f, -3.2f);
            heroStageLight.type = LightType.Point;
            heroStageLight.color = CuuThienPalette.MoonKeyLight;
            heroStageLight.intensity = 3.2f;
            heroStageLight.range = 10f;

            var heroWarmRim = new GameObject("HeroShowcaseWarmRim").AddComponent<Light>();
            heroWarmRim.transform.SetParent(pedestal, false);
            heroWarmRim.transform.localPosition = new Vector3(2.8f, 2.5f, 2.2f);
            heroWarmRim.type = LightType.Point;
            heroWarmRim.color = CuuThienPalette.AccentGold;
            heroWarmRim.intensity = 2.4f;
            heroWarmRim.range = 9f;

            // Grand Thanh Vân Trấn Archway Gate (Cổng Trấn Mái Đao Cong)
            var gate = new GameObject("CongTran_ThanhVan").transform;
            gate.SetParent(root, false);
            gate.position = new Vector3(0f, 0f, -2f);
            CreateCylinder("PlinthL", gate, new Vector3(-4.2f, 0.35f, 0f), new Vector3(1.15f, 0.35f, 1.15f), _matStoneTiled);
            CreateCylinder("PlinthR", gate, new Vector3(4.2f, 0.35f, 0f), new Vector3(1.15f, 0.35f, 1.15f), _matStoneTiled);
            CreateCylinder("PillarL", gate, new Vector3(-4.2f, 3.2f, 0f), new Vector3(0.58f, 3.1f, 0.58f), _matCrimsonWood);
            CreateCylinder("PillarR", gate, new Vector3(4.2f, 3.2f, 0f), new Vector3(0.58f, 3.1f, 0.58f), _matCrimsonWood);
            CreateBox("CrossbeamLower", gate, new Vector3(0f, 4.95f, 0f), new Vector3(10.8f, 0.45f, 0.72f), _matWoodTiled);
            CreateBox("CrossbeamUpper", gate, new Vector3(0f, 5.85f, 0f), new Vector3(9.6f, 0.42f, 0.68f), _matCrimsonWood);
            CreateMeshObject("GateRoofLower", gate, new Vector3(0f, 5.75f, 0f), XianxiaMeshBuilder.GetPagodaRoof(12.8f, 3.2f, 1.25f, 0.55f), _matRoofTiled, withCollider: false);
            CreateMeshObject("GateRoofUpper", gate, new Vector3(0f, 6.75f, 0f), XianxiaMeshBuilder.GetPagodaRoof(9.8f, 2.3f, 1.05f, 0.48f), _matRoofTiled, withCollider: false);
            CreateBox("GateRidgeGold", gate, new Vector3(0f, 7.82f, 0f), new Vector3(7.4f, 0.18f, 0.24f), _matGoldMetal, withCollider: false);
            CreateBox("PlaqueFrame", gate, new Vector3(0f, 5.35f, -0.42f), new Vector3(3.1f, 0.92f, 0.16f), _matBronze, withCollider: false);
            CreateBox("PlaqueCore", gate, new Vector3(0f, 5.35f, -0.47f), new Vector3(2.75f, 0.66f, 0.12f), matLantern, withCollider: false);

            // Flanking Pagoda Pavilions with curved upturned eaves, crimson columns, & warm paper windows
            BuildTownPavilion(root, new Vector3(-11.5f, 0f, -11f), 90f, matLantern);
            BuildTownPavilion(root, new Vector3(11.5f, 0f, -11f), -90f, matLantern);
            BuildTownPavilion(root, new Vector3(-10.5f, 0f, -20.5f), 25f, matLantern);

            // 6 Bronze & Wood Hexagonal Lantern Posts with softer realistic amber light pools
            Vector3[] lanternCoords = {
                new(-4.8f, 0f, -3.5f), new(4.8f, 0f, -3.5f),
                new(-6.6f, 0f, -14f),  new(6.6f, 0f, -14f),
                new(-3.8f, 0f, 14f),   new(3.8f, 0f, 14f)
            };
            foreach (var pos in lanternCoords)
            {
                var lp = new GameObject("LanternPost").transform;
                lp.SetParent(root, false);
                lp.position = pos;
                CreateCylinder("Base", lp, new Vector3(0f, 0.22f, 0f), new Vector3(0.45f, 0.22f, 0.45f), _matStoneTiled);
                CreateCylinder("Pole", lp, new Vector3(0f, 1.75f, 0f), new Vector3(0.14f, 1.75f, 0.14f), _matWoodTiled);
                CreateBox("LanternCore", lp, new Vector3(0f, 3.45f, 0f), new Vector3(0.40f, 0.56f, 0.40f), matLantern);
                CreateMeshObject("LanternCap", lp, new Vector3(0f, 3.74f, 0f), XianxiaMeshBuilder.GetPagodaRoof(0.95f, 0.95f, 0.28f, 0.14f), _matBronze, withCollider: false);
                var pt = new GameObject("AmberLight").AddComponent<Light>();
                pt.transform.SetParent(lp, false);
                pt.transform.localPosition = new Vector3(0f, 3.40f, 0f);
                pt.type = LightType.Point;
                pt.color = new Color(0.96f, 0.64f, 0.28f, 1f);
                pt.intensity = 3.6f;
                pt.range = 13.5f;
            }
        }

        private void BuildTownPavilion(Transform parent, Vector3 pos, float yaw, Material matLantern)
        {
            var b = new GameObject("TownPavilion").transform;
            b.SetParent(parent, false);
            b.position = pos;
            b.rotation = Quaternion.Euler(0f, yaw, 0f);

            // Stepped stone foundation
            CreateBox("FoundationBase", b, new Vector3(0f, 0.20f, 0f), new Vector3(8.2f, 0.40f, 6.2f), _matStoneTiled);
            CreateBox("FoundationTop", b, new Vector3(0f, 0.48f, 0f), new Vector3(7.4f, 0.18f, 5.4f), _matStoneTiled);
            // Recessed timber walls + glowing lattice windows
            CreateBox("Walls", b, new Vector3(0f, 2.15f, 0f), new Vector3(6.4f, 3.2f, 4.4f), _matWoodTiled);
            CreateBox("PaperWindowFront", b, new Vector3(0f, 2.25f, 2.22f), new Vector3(2.4f, 1.35f, 0.08f), matLantern, withCollider: false);
            CreateBox("PaperWindowSideL", b, new Vector3(-3.22f, 2.25f, 0f), new Vector3(0.08f, 1.35f, 2.1f), matLantern, withCollider: false);
            CreateBox("PaperWindowSideR", b, new Vector3(3.22f, 2.25f, 0f), new Vector3(0.08f, 1.35f, 2.1f), matLantern, withCollider: false);

            // 4 Crimson wooden corner pillars
            float[] px = { -3.25f, 3.25f };
            float[] pz = { -2.25f, 2.25f };
            foreach (float x in px)
            foreach (float z in pz)
                CreateCylinder("Column", b, new Vector3(x, 2.2f, z), new Vector3(0.28f, 1.75f, 0.28f), _matCrimsonWood);

            // Curved double-tiered upturned pagoda roofs
            CreateMeshObject("RoofTier1", b, new Vector3(0f, 3.85f, 0f), XianxiaMeshBuilder.GetPagodaRoof(9.4f, 7.2f, 1.25f, 0.52f), _matRoofTiled, withCollider: false);
            CreateBox("UpperNeck", b, new Vector3(0f, 4.75f, 0f), new Vector3(4.8f, 0.9f, 3.4f), _matWoodTiled, withCollider: false);
            CreateMeshObject("RoofTier2", b, new Vector3(0f, 5.15f, 0f), XianxiaMeshBuilder.GetPagodaRoof(6.8f, 5.0f, 1.05f, 0.45f), _matRoofTiled, withCollider: false);
            CreateBox("RoofRidge", b, new Vector3(0f, 6.22f, 0f), new Vector3(4.2f, 0.16f, 0.22f), _matBronze, withCollider: false);
        }

        private void BuildBambooForestAndSpiritStream()
        {
            var root = new GameObject("_BambooWilds_3D").transform;
            _riverAnimMat = CuuThienPalette.GetLitMaterialTiled("SpiritRiver", new Color(0.22f, 0.64f, 0.72f, 1f), ProceduralTexKind.SpiritWater, new Vector2(18f, 2.2f), smoothness: 0.78f, metallic: 0.10f, bumpScale: 1.4f, CuuThienPalette.RiverSpirit, 0.35f);
            var matBamboo = CuuThienPalette.GetLitMaterialTiled("BambooJade", new Color(0.24f, 0.38f, 0.30f, 1f), ProceduralTexKind.BambooBark, new Vector2(1f, 3.5f), smoothness: 0.12f, metallic: 0.02f, bumpScale: 1.3f);
            var matFoliage = CuuThienPalette.GetLitMaterial("BambooFoliage", new Color(0.32f, 0.54f, 0.40f, 1f), smoothness: 0.08f, metallic: 0f, null, 0f, ProceduralTexKind.BambooFoliage, 1f, 0.9f, alphaCutout: true);

            // Luminous Spirit Stream crossing east-west at z = 14 + sculpted stone riverbanks
            CreateBox("SuoiLinhRiver", root, new Vector3(0f, 0.01f, 14f), new Vector3(110f, 0.08f, 7.2f), _riverAnimMat, withCollider: false);
            Mesh bridgeMesh = XianxiaMeshBuilder.GetArchedBridgeDeck(6.6f, 9.2f, 0.48f);
            var bridgeObj = CreateMeshObject("ArchedStoneBridge", root, new Vector3(0f, 0.18f, 14f), bridgeMesh, _matStoneTiled, withCollider: true);
            bridgeObj.name = "BridgeDeck";

            // Carved bridge railings & stone lotus posts
            for (int p = -1; p <= 1; p++)
            {
                float pz = 14f + p * 3.8f;
                float py = 0.65f + (p == 0 ? 0.48f : 0.12f);
                CreateBox($"BridgePostL_{p}", root, new Vector3(-3.1f, py, pz), new Vector3(0.38f, 1.05f, 0.38f), _matStoneTiled);
                CreateBox($"BridgePostR_{p}", root, new Vector3(3.1f, py, pz), new Vector3(0.38f, 1.05f, 0.38f), _matStoneTiled);
            }
            CreateBox("BridgeRailL", root, new Vector3(-3.1f, 0.92f, 14f), new Vector3(0.24f, 0.22f, 8.2f), _matStoneTiled);
            CreateBox("BridgeRailR", root, new Vector3(3.1f, 0.92f, 14f), new Vector3(0.24f, 0.22f, 8.2f), _matStoneTiled);

            // Bamboo clusters with segmented bark & feathery alpha-cutout leaf canopies (NO green boxes!)
            Mesh leafClusterMesh = XianxiaMeshBuilder.GetCrossedLeafCluster();
            var rng = new System.Random(999);
            for (int i = 0; i < 48; i++)
            {
                float side = i % 2 == 0 ? -1f : 1f;
                float x = side * (5.4f + (float)rng.NextDouble() * 20f);
                float z = -2f + (float)rng.NextDouble() * 44f;
                if (Mathf.Abs(z - 14f) < 4.8f) continue;

                float h = 5.6f + (float)rng.NextDouble() * 5.2f;
                var stalk = CreateCylinder($"Bamboo_{i}", root, new Vector3(x, h * 0.5f, z), new Vector3(0.18f, h * 0.5f, 0.18f), matBamboo);
                float tiltX = (float)(rng.NextDouble() - 0.5) * 7f;
                float tiltZ = (float)(rng.NextDouble() - 0.5) * 7f;
                stalk.localRotation = Quaternion.Euler(tiltX, 0f, tiltZ);

                // Two feathery crossed leaf clusters near top of stalk
                for (int c = 0; c < 2; c++)
                {
                    var leaves = CreateMeshObject($"Leaves_{i}_{c}", root, new Vector3(x, h - 1.3f + c * 0.95f, z), leafClusterMesh, matFoliage, withCollider: false);
                    float ls = 1.15f + (float)rng.NextDouble() * 0.65f;
                    leaves.localScale = Vector3.one * ls;
                    leaves.localRotation = Quaternion.Euler(tiltX, (float)rng.NextDouble() * 180f, tiltZ);
                }
            }

            // Sculpted jagged rocky outcrops along the road & spirit stream banks (no rectangular boxes!)
            for (int r = 0; r < 18; r++)
            {
                float side = r % 2 == 0 ? -1f : 1f;
                float rx = r < 8 ? side * (6.8f + r * 3.2f) : side * (6.2f + (float)rng.NextDouble() * 14f);
                float rz = r < 8 ? (r < 4 ? 10.2f : 17.8f) : (2f + (r - 8) * 3.8f);
                var rock = CreateMeshObject($"RockOutcrop_{r}", root, new Vector3(rx, 0.55f, rz), XianxiaMeshBuilder.GetJaggedRock(r), _matDarkRock, withCollider: true);
                float sx = 1.9f + (float)rng.NextDouble() * 1.8f;
                float sy = 1.1f + (float)rng.NextDouble() * 1.3f;
                float sz = 1.7f + (float)rng.NextDouble() * 1.6f;
                rock.localScale = new Vector3(sx, sy, sz);
                rock.localRotation = Quaternion.Euler(0f, (float)rng.NextDouble() * 360f, 0f);
            }
        }

        private void BuildLinhMachBossAltar()
        {
            var root = new GameObject("_LinhMachAltar_3D").transform;
            root.position = new Vector3(0f, 0f, 48f);

            var matAltar = CuuThienPalette.GetLitMaterialTiled("AltarDark", new Color(0.22f, 0.20f, 0.26f, 1f), ProceduralTexKind.StoneCobble, new Vector2(3.5f, 3.5f), smoothness: 0.14f, metallic: 0.08f, bumpScale: 1.5f);
            var matCrimsonGlow = CuuThienPalette.GetLitMaterial("BloodRune", CuuThienPalette.AccentCrimson, 0.35f, 0.1f, CuuThienPalette.AccentCrimson, 1.9f, ProceduralTexKind.PedestalRune, 1f, 1.3f);
            var matGoldGlow = CuuThienPalette.GetLitMaterial("VeinGold", CuuThienPalette.AccentGold, 0.55f, 0.5f, CuuThienPalette.AccentGold, 1.5f, ProceduralTexKind.BrushedMetal, 1f, 1f);

            CreateCylinder("AltarBase", root, new Vector3(0f, 0.25f, 0f), new Vector3(16f, 0.25f, 16f), matAltar);
            CreateCylinder("AltarRuneCore", root, new Vector3(0f, 0.51f, 0f), new Vector3(7.2f, 0.02f, 7.2f), matCrimsonGlow, withCollider: false);

            for (int i = 0; i < 4; i++)
            {
                float ang = (i * 90f + 45f) * Mathf.Deg2Rad;
                Vector3 p = new(Mathf.Cos(ang) * 7.2f, 2.8f, Mathf.Sin(ang) * 7.2f);
                CreateBox($"Obelisk_{i}", root, p, new Vector3(1.1f, 5.6f, 1.1f), matAltar);
                CreateBox($"ObeliskCrystal_{i}", root, p + Vector3.up * 3.1f, new Vector3(0.55f, 0.85f, 0.55f), i % 2 == 0 ? matCrimsonGlow : matGoldGlow, withCollider: false);
            }

            var bossLight = new GameObject("AltarCrimsonLight").AddComponent<Light>();
            bossLight.transform.SetParent(root, false);
            bossLight.transform.localPosition = new Vector3(0f, 5.5f, 0f);
            bossLight.type = LightType.Point;
            bossLight.color = CuuThienPalette.AccentCrimson;
            bossLight.intensity = 6.5f;
            bossLight.range = 24f;
        }

        private void BuildDistantSkyAndMountains()
        {
            var root = new GameObject("_SkyAndMountains_3D").transform;
            var matMountain = CuuThienPalette.GetLitMaterialTiled("DistantMountain", new Color(0.10f, 0.13f, 0.19f, 1f), ProceduralTexKind.ForestEarth, new Vector2(6f, 4f), smoothness: 0.03f, metallic: 0f, bumpScale: 0.8f);

            // Ring of misty jagged Xianxia peaks framing Thanh Vân Trấn horizon
            for (int i = 0; i < 16; i++)
            {
                float ang = (i / 16f) * Mathf.PI * 2f;
                float dist = 54f + (i % 3) * 11f;
                Vector3 mp = new(Mathf.Cos(ang) * dist, -1.5f, 16f + Mathf.Sin(ang) * dist);
                var peak = CreateMeshObject($"MountainPeak_{i}", root, mp, XianxiaMeshBuilder.GetJaggedRock(i + 20), matMountain, withCollider: false);
                float h = 18f + (i % 4) * 7.5f;
                peak.localScale = new Vector3(24f + (i % 3) * 8f, h, 20f);
                peak.localRotation = Quaternion.Euler(0f, ang * Mathf.Rad2Deg, 0f);
            }

            // Pale Luminous Full Moon suspended behind the northern mountains & pagoda gate
            var matMoon = CuuThienPalette.GetLitMaterial("MoonSphere", new Color(0.86f, 0.92f, 1f, 1f), 0.1f, 0f, new Color(0.76f, 0.86f, 1.0f, 1f), 1.45f);
            var moon = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            moon.name = "XianxiaNightMoon";
            Destroy(moon.GetComponent<Collider>());
            moon.transform.SetParent(root, false);
            moon.transform.position = new Vector3(16f, 28f, 92f);
            moon.transform.localScale = Vector3.one * 11f;
            moon.GetComponent<Renderer>().sharedMaterial = matMoon;
        }

        private void SpawnNpcsAndClues()
        {
            var root = new GameObject("_NPCs_And_Clues").transform;

            // NPC 1: Tô Vân Ninh (standing in Thanh Vân Trấn square looking toward the northern gate)
            SpawnNpcFigure(root, "Tô Vân Ninh", new Vector3(-2.6f, 0f, -8.5f), CuuThienPalette.NpcToVanNinh, CuuThienPalette.AccentCyan, InteractableKind.NpcToVanNinh);
            // NPC 2: Lạc Vô Trần (Ancient Swordsman near the gate)
            SpawnNpcFigure(root, "Lạc Vô Trần", new Vector3(4.2f, 0f, -7.8f), CuuThienPalette.NpcLacVoTran, CuuThienPalette.AccentGold, InteractableKind.NpcLacVoTran);

            // 3 Huyết Ấn Clues for quest "Huyết Ấn Thanh Vân"
            SpawnClue(root, 1, new Vector3(-6.2f, 0.5f, -13.5f), "Huyết Ấn #1 — Khắc trên cột gỗ cháy sém: mang kiếm ý chuẩn mực của tu sĩ Chính Đạo, không phải Ma tộc!");
            SpawnClue(root, 2, new Vector3(2.8f, 0.6f, 13.5f),   "Huyết Ấn #2 — Mảnh ngọc bài vỡ bên Cầu Suối Linh: dấu hiệu phong ấn dẫn thẳng tới Linh Mạch phía Bắc.");
            SpawnClue(root, 3, new Vector3(-3.8f, 0.5f, 29.0f),  "Huyết Ấn #3 — Bùa trận hút linh khí giấu trong rừng trúc: Tông môn Chính Đạo đã tàn sát trấn để đoạt linh mạch!");
        }

        private void SpawnNpcFigure(Transform parent, string npcName, Vector3 pos, Color robeCol, Color auraCol, InteractableKind kind)
        {
            var go = new GameObject("NPC_" + npcName);
            go.transform.SetParent(parent, false);
            go.transform.position = pos;

            var matRobe = CuuThienPalette.GetLitMaterial("Npc_" + npcName, robeCol, 0.25f);
            var matSkin = CuuThienPalette.GetLitMaterial("HeroSkin", CuuThienPalette.HeroSkin, 0.18f);
            var matAura = CuuThienPalette.GetLitMaterial("NpcAura_" + npcName, auraCol, 0.8f, 0f, auraCol, 2.0f);

            string npcId = kind == InteractableKind.NpcToVanNinh ? "NPC_ToVanNinh" : "NPC_LacVoTran";
            go.transform.rotation = Quaternion.Euler(0f, 180f, 0f);
            if (ExternalModelLoader3D.TrySpawnExternalUnit(go.transform, "NPCs/" + npcId, 1.82f, out _) == null &&
                BillboardCharacter3D.Create(go.transform, go.transform, npcId, kind == InteractableKind.NpcToVanNinh ? 1.78f : 1.88f, Color.white) == null)
            {
                CreateCylinder("Body", go.transform, new Vector3(0f, 0.9f, 0f), new Vector3(0.55f, 0.9f, 0.55f), matRobe);
                var head = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                head.transform.SetParent(go.transform, false);
                head.transform.localPosition = new Vector3(0f, 1.95f, 0f);
                head.transform.localScale = Vector3.one * 0.44f;
                head.GetComponent<Renderer>().sharedMaterial = matSkin;
                Destroy(head.GetComponent<Collider>());
            }

            // Floating quest beacon diamond above head
            var beacon = GameObject.CreatePrimitive(PrimitiveType.Cube);
            beacon.transform.SetParent(go.transform, false);
            beacon.transform.localPosition = new Vector3(0f, 2.75f, 0f);
            beacon.transform.localScale = Vector3.one * 0.28f;
            beacon.transform.localRotation = Quaternion.Euler(45f, 45f, 0f);
            beacon.GetComponent<Renderer>().sharedMaterial = matAura;
            Destroy(beacon.GetComponent<Collider>());

            var inter = go.AddComponent<WorldInteractable3D>();
            inter.kind = kind;
            inter.label = $"[F] Đối thoại với {npcName}";
            _interactables.Add(inter);
        }

        private void SpawnClue(Transform parent, int index, Vector3 pos, string text)
        {
            var go = new GameObject($"HuyetAnClue_{index}");
            go.transform.SetParent(parent, false);
            go.transform.position = pos;

            var matCrimson = CuuThienPalette.GetLitMaterial("ClueCrimson", CuuThienPalette.AccentCrimson, 0.85f, 0f, CuuThienPalette.AccentCrimson, 3.0f);
            var crystal = GameObject.CreatePrimitive(PrimitiveType.Cube);
            crystal.transform.SetParent(go.transform, false);
            crystal.transform.localPosition = Vector3.up * 0.6f;
            crystal.transform.localScale = new Vector3(0.45f, 0.85f, 0.45f);
            crystal.transform.localRotation = Quaternion.Euler(35f, 45f, 0f);
            crystal.GetComponent<Renderer>().sharedMaterial = matCrimson;
            Destroy(crystal.GetComponent<Collider>());

            var inter = go.AddComponent<WorldInteractable3D>();
            inter.kind = InteractableKind.HuyetAnClue;
            inter.clueIndex = index;
            inter.clueText = text;
            inter.label = $"[F] Điều tra Huyết Ấn #{index}";
            _interactables.Add(inter);
        }

        private void SpawnHero()
        {
            var go = new GameObject("HeroCultivator3D");
            go.transform.position = _townSpawnPos;
            go.transform.rotation = Quaternion.Euler(0f, 180f, 0f);
            Hero = go.AddComponent<Hero3DController>();
            Hero.SetShowcaseMode(true);
            Hero.OnNotice += (m, c) => OnWorldNotice?.Invoke(m, c);
        }

        private void SpawnEnemiesAndBoss()
        {
            var root = new GameObject("_Enemies_3D").transform;

            // Patrolling Rogue Cultivators & Demon Beasts in Bamboo Wilds
            Vector3[] mobPositions = {
                new(-3.2f, 0f, 8.5f), new(3.5f, 0f, 9.2f),
                new(-4.0f, 0f, 22.0f), new(3.8f, 0f, 25.5f),
                new(-2.5f, 0f, 34.0f), new(3.2f, 0f, 35.5f)
            };
            for (int i = 0; i < mobPositions.Length; i++)
            {
                SpawnEnemyUnit(root, i % 2 == 0 ? "Tu Sĩ Huyết Ấn" : "Yêu Thú Trúc Lâm", mobPositions[i], isBoss: false);
            }

            // Boss: Thủ Lĩnh Tu Sĩ Chính Đạo at Linh Mạch Altar
            SpawnEnemyUnit(root, "Thủ Lĩnh Huyền Thiên [BOSS]", new Vector3(0f, 0.5f, 48f), isBoss: true);
        }

        private void SpawnEnemyUnit(Transform parent, string name, Vector3 pos, bool isBoss)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.position = pos;

            var col = go.AddComponent<CapsuleCollider>();
            col.height = isBoss ? 3.2f : 2.0f;
            col.radius = isBoss ? 0.9f : 0.55f;
            col.center = new Vector3(0f, col.height * 0.5f, 0f);

            var matBody = CuuThienPalette.GetLitMaterial(isBoss ? "BossBody" : "EnemyBody",
                isBoss ? CuuThienPalette.BossArmor : CuuThienPalette.EnemyRobe, 0.10f, 0.08f, null, 0f, ProceduralTexKind.FabricWeave, 2f, 1.1f);
            var matAccent = CuuThienPalette.GetLitMaterial(isBoss ? "BossGlow" : "EnemyGlow",
                isBoss ? CuuThienPalette.AccentCrimson : CuuThienPalette.AccentGold, 0.45f, 0.4f,
                isBoss ? CuuThienPalette.AccentCrimson : CuuThienPalette.AccentGold, 1.5f, ProceduralTexKind.BrushedMetal, 1.5f, 0.8f);

            float s = isBoss ? 1.65f : 1.0f;
            bool isBeast = name.Contains("Yêu Thú");
            string unitId = isBoss ? "Boss_ThuLinhHuyenThien" : (isBeast ? "Mob_MaThuTrucLam" : "Mob_TuSiHuyetAn");
            float unitH = isBoss ? 2.9f : (isBeast ? 1.35f : 1.8f);
            Renderer bodyRend;
            BillboardCharacter3D bb = null;
            if (ExternalModelLoader3D.TrySpawnExternalUnit(go.transform, "Monsters/" + unitId, isBoss ? 2.85f : 1.55f, out Renderer extRend) != null)
            {
                bodyRend = extRend;
            }
            else if ((bb = BillboardCharacter3D.Create(go.transform, go.transform, unitId, unitH, Color.white)) != null)
            {
                bb.autoMeasureMovement = true;
                bodyRend = bb.body;
                s = Mathf.Max(0.75f, unitH / 1.9f);
            }
            else
            {
                var body = CreateCylinder("Body", go.transform, new Vector3(0f, 0.95f * s, 0f), new Vector3(0.62f * s, 0.95f * s, 0.62f * s), matBody, withCollider: false);
                bodyRend = body.GetComponent<Renderer>();
            }
            var crown = CreateBox("AuraCrown", go.transform, new Vector3(0f, 2.15f * s, 0f), new Vector3(0.45f * s, 0.45f * s, 0.45f * s), matAccent, withCollider: false);
            crown.localRotation = Quaternion.Euler(45f, 45f, 0f);

            // Overhead 3D HP bar
            var hpBar = CreateBox("HpBar3D", go.transform, new Vector3(0f, 2.75f * s, 0f), new Vector3(1.6f * s, 0.14f, 0.14f), matAccent, withCollider: false);

            var ai = go.AddComponent<Enemy3DAI>();
            ai.enemyName = name;
            ai.isBoss = isBoss;
            ai.maxHp = isBoss ? 680 : 180;
            ai.attackDamage = isBoss ? 34 : 16;
            ai.qiReward = isBoss ? 180 : 48;
            ai.goldReward = isBoss ? 350 : 45;
            ai.billboard = bb;
            ai.InitVisuals(bodyRend, hpBar, 1.6f * s, bodyRend != null ? bodyRend.sharedMaterial : matBody);
            ai.OnDefeated += defeated =>
            {
                Hero.AddCultivationRewards(defeated.qiReward, defeated.goldReward);
                OnWorldNotice?.Invoke($"Hạ gục {defeated.enemyName}: +{defeated.qiReward} Linh Khí, +{defeated.goldReward} Bạc!", CuuThienPalette.AccentGold);
                if (defeated.isBoss && !BossDefeated)
                {
                    BossDefeated = true;
                    if (QuestStep <= HuyetAnStep.DefeatSectBoss)
                        QuestStep = HuyetAnStep.MakeMoralChoice;
                    ToVanNinhRelation.KinhTrong += 15;
                    ToVanNinhRelation.KyNiem.Add("Cùng phá hủy đàn pháp hút linh mạch tại Thanh Vân Trấn.");
                    OnWorldNotice?.Invoke("ĐÃ HẠ THỦ LĨNH TÔNG MÔN! Hãy quay về Quảng trường gặp Tô Vân Ninh để quyết định chân tướng!", CuuThienPalette.AccentCrimson);
                    OnQuestUpdated?.Invoke();
                }
                else
                {
                    StartCoroutine(RespawnEnemyAfter(go, ai, 12f));
                }
            };
        }

        private static IEnumerator RespawnEnemyAfter(GameObject go, Enemy3DAI ai, float delay)
        {
            go.SetActive(false);
            yield return new WaitForSeconds(delay);
            ai.ResetForRespawn();
            go.SetActive(true);
        }

        private void Update()
        {
            if (_riverAnimMat != null)
            {
                Vector2 off = new(Time.time * 0.045f, Mathf.Sin(Time.time * 0.4f) * 0.015f);
                _riverAnimMat.SetTextureOffset("_BaseMap", off);
                if (_riverAnimMat.HasProperty("_BumpMap")) _riverAnimMat.SetTextureOffset("_BumpMap", off * 1.4f);
            }

            if (Hero == null) return;
            FindNearestInteractable();

            if (!Hero.inputBlockedByUi && Input.GetKeyDown(KeyCode.F) && NearestInteractable != null)
            {
                TriggerInteraction(NearestInteractable);
            }
        }

        private void FindNearestInteractable()
        {
            NearestInteractable = null;
            float best = 3.6f;
            Vector3 hp = Hero.transform.position;
            foreach (var it in _interactables)
            {
                if (it == null || it.used) continue;
                float d = Vector3.Distance(hp, it.transform.position);
                if (d < best)
                {
                    best = d;
                    NearestInteractable = it;
                }
            }
        }

        public void TriggerInteraction(WorldInteractable3D inter)
        {
            if (inter.kind == InteractableKind.HuyetAnClue)
            {
                inter.used = true;
                inter.gameObject.SetActive(false);
                CluesFound++;
                Hero.AddCultivationRewards(35, 30);
                if (QuestStep == HuyetAnStep.TalkToVanNinh) QuestStep = HuyetAnStep.InvestigateClues;
                if (CluesFound >= 3 && QuestStep < HuyetAnStep.DefeatSectBoss)
                    QuestStep = BossDefeated ? HuyetAnStep.MakeMoralChoice : HuyetAnStep.DefeatSectBoss;

                OnOpenDialogue?.Invoke($"Manh Mối Huyết Ấn ({CluesFound}/3)", inter.clueText, false);
                OnQuestUpdated?.Invoke();
                return;
            }

            if (inter.kind == InteractableKind.NpcLacVoTran)
            {
                OnOpenDialogue?.Invoke(
                    "Lạc Vô Trần — Kiếm Tu Cổ Đại",
                    "\"Thiên Đạo muốn chúng sinh tin rằng mọi đau khổ đều do tự do lựa chọn. Nhưng kẻ vừa đồ sát Thanh Vân Trấn đêm qua lại khoác áo Chính Đạo... Hãy dùng mắt mình mà phán xét, đừng tin lời Thiên Đình.\"",
                    false);
                return;
            }

            // NPC Tô Vân Ninh — Quest giver & Moral Choice Resolution
            if (QuestStep == HuyetAnStep.TalkToVanNinh)
            {
                QuestStep = HuyetAnStep.InvestigateClues;
                OnOpenDialogue?.Invoke(
                    "Tô Vân Ninh — Nữ Kiếm Tu",
                    "\"Thanh Vân Trấn bị diệt trong một đêm, dân thường đều nói do Ma tộc gây ra. Ta không tin. Hãy giúp ta điều tra 3 Huyết Ấn phát sáng đỏ quanh trấn và dọc Cầu Suối Linh, rồi tiến lên Đàn Pháp Linh Mạch phía Bắc tìm ra kẻ đứng sau.\"",
                    false);
                OnQuestUpdated?.Invoke();
            }
            else if (QuestStep == HuyetAnStep.InvestigateClues)
            {
                OnOpenDialogue?.Invoke(
                    "Tô Vân Ninh",
                    $"\"Ngươi đã tìm thấy {CluesFound}/3 Huyết Ấn. Đừng bỏ sót dấu vết nào quanh cột gỗ cháy, cầu đá và rừng trúc phía Bắc.\"",
                    false);
            }
            else if (QuestStep == HuyetAnStep.DefeatSectBoss)
            {
                OnOpenDialogue?.Invoke(
                    "Tô Vân Ninh",
                    "\"Chứng cứ đã rõ ràng: chính tu sĩ Tông Môn Chính Đạo đang hút cạn Linh Mạch dưới Đàn Pháp phía Bắc! Hãy tiêu diệt Thủ Lĩnh của chúng rồi quay lại đây.\"",
                    false);
            }
            else if (QuestStep == HuyetAnStep.MakeMoralChoice)
            {
                OnOpenDialogue?.Invoke(
                    "Tô Vân Ninh — Quyết Định Chân Tướng Huyết Ấn",
                    "\"Thủ Lĩnh đã đền tội, nhưng cả Tông Môn lớn đứng sau hắn sẽ không để yên. Ngươi muốn xử lý bí mật này thế nào? Lựa chọn của ngươi sẽ khắc vào nhân quả Thanh Vân Trấn mãi mãi.\"",
                    true);
            }
            else
            {
                OnOpenDialogue?.Invoke(
                    "Tô Vân Ninh",
                    $"\"Nhân quả Thanh Vân Trấn đã định ({FinalChoice}). Đường lên Cửu Thiên còn dài — ta sẽ nhớ quyết định hôm nay của ngươi.\"",
                    false);
            }
        }

        public void ApplyMoralChoice(MoralChoiceType choice)
        {
            FinalChoice = choice;
            QuestStep = HuyetAnStep.Completed;

            switch (choice)
            {
                case MoralChoiceType.ExposeTruth:
                    ToVanNinhRelation.ThienCam += 30;
                    ToVanNinhRelation.TinTuong += 25;
                    ToVanNinhRelation.NhanQua += 30;
                    ToVanNinhRelation.KyNiem.Add("Ngươi công khai chân tướng giải oan cho Thanh Vân Trấn.");
                    Hero.AddCultivationRewards(150, 200);
                    Hero.sectReputation -= 40;
                    OnWorldNotice?.Invoke("KẾT CỤC: Công khai chân tướng! Thanh Vân Trấn được giải oan (+30 Thiện cảm Tô Vân Ninh).", CuuThienPalette.AccentCyan);
                    break;

                case MoralChoiceType.AllyWithSect:
                    ToVanNinhRelation.ThienCam -= 35;
                    ToVanNinhRelation.OanHan += 45;
                    ToVanNinhRelation.NhanQua += 20;
                    ToVanNinhRelation.KyNiem.Add("Ngươi chọn bắt tay với Tông môn, che lấp máu Thanh Vân Trấn.");
                    Hero.AddCultivationRewards(220, 800);
                    Hero.sectReputation += 60;
                    OnWorldNotice?.Invoke("KẾT CỤC: Bắt tay Tông môn! Nhận +800 Bạc & +220 Linh Khí (+45 Oán hận Tô Vân Ninh).", CuuThienPalette.AccentCrimson);
                    break;

                case MoralChoiceType.ResolveQuietly:
                    ToVanNinhRelation.TinTuong += 20;
                    ToVanNinhRelation.KinhTrong += 20;
                    ToVanNinhRelation.NhanQua += 15;
                    ToVanNinhRelation.KyNiem.Add("Ngươi âm thầm cứu người sống sót và giấu chân tướng để tránh họa diệt môn.");
                    Hero.AddCultivationRewards(180, 420);
                    Hero.sectReputation += 10;
                    OnWorldNotice?.Invoke("KẾT CỤC: Âm thầm giải quyết! Bảo toàn người sống sót (+20 Tin tưởng & Kính trọng).", CuuThienPalette.AccentGold);
                    break;
            }
            OnQuestUpdated?.Invoke();
        }

        public void RespawnHero() => Hero?.RespawnAtTown(_townSpawnPos);

        public bool TryGetActiveQuestTarget(out Vector2 worldPos, out string targetName, out bool interactOnArrive)
        {
            worldPos = Vector2.zero;
            targetName = string.Empty;
            interactOnArrive = false;
            return false;
        }

        public void TriggerNearestInteraction()
        {
            if (NearestInteractable != null) TriggerInteraction(NearestInteractable);
        }

        public void CollectNameplates(List<WorldNameplateInfo> output) { }

        private static Transform CreateBox(string name, Transform parent, Vector3 pos, Vector3 scale, Material mat, bool withCollider = true)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            if (!withCollider) Destroy(go.GetComponent<Collider>());
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go.transform;
        }

        private static Transform CreateCylinder(string name, Transform parent, Vector3 pos, Vector3 scale, Material mat, bool withCollider = true)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            go.name = name;
            if (!withCollider) Destroy(go.GetComponent<Collider>());
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go.transform;
        }

        private static Transform CreateMeshObject(string name, Transform parent, Vector3 pos, Mesh mesh, Material mat, bool withCollider = true)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            go.AddComponent<MeshRenderer>().sharedMaterial = mat;
            if (withCollider)
                go.AddComponent<MeshCollider>().sharedMesh = mesh;
            return go.transform;
        }
    }

    /// <summary>3D Enemy & Boss AI patrolling the Bamboo Wilds & Linh Mạch Altar.</summary>
    public class Enemy3DAI : MonoBehaviour
    {
        public string enemyName = "Tu Sĩ Huyết Ấn";
        public bool isBoss;
        public int maxHp = 180;
        public int currentHp = 180;
        public int attackDamage = 16;
        public int qiReward = 48;
        public int goldReward = 45;
        public bool IsAlive => currentHp > 0;
        public BillboardCharacter3D billboard;

        public event Action<Enemy3DAI> OnDefeated;

        private Vector3 _homePos;
        private Renderer _bodyRenderer;
        private Transform _hpBar;
        private float _hpBarMaxW;
        private Material _baseMat;
        private float _atkTimer, _flashTimer;

        public void InitVisuals(Renderer bodyRenderer, Transform hpBar, float barMaxW, Material baseMat)
        {
            _homePos = transform.position;
            _bodyRenderer = bodyRenderer;
            _hpBar = hpBar;
            _hpBarMaxW = barMaxW;
            _baseMat = baseMat;
            currentHp = maxHp;
        }

        public void ResetForRespawn()
        {
            transform.position = _homePos;
            currentHp = maxHp;
            if (_bodyRenderer != null && billboard == null) _bodyRenderer.sharedMaterial = _baseMat;
        }

        private void Update()
        {
            if (!IsAlive || ThanhVanTranWorld.Instance == null || ThanhVanTranWorld.Instance.Hero == null) return;
            var hero = ThanhVanTranWorld.Instance.Hero;

            if (_hpBar != null)
            {
                float pct = maxHp > 0 ? Mathf.Clamp01((float)currentHp / maxHp) : 0f;
                _hpBar.localScale = new Vector3(_hpBarMaxW * pct, 0.14f, 0.14f);
            }

            if (_flashTimer > 0f)
            {
                _flashTimer -= Time.deltaTime;
                if (_flashTimer <= 0f && _bodyRenderer != null && billboard == null) _bodyRenderer.sharedMaterial = _baseMat;
            }

            if (_atkTimer > 0f) _atkTimer -= Time.deltaTime;

            float distToHero = Vector3.Distance(transform.position, hero.transform.position);
            float aggroRange = isBoss ? 12f : 8.5f;
            float attackRange = isBoss ? 2.8f : 2.1f;

            if (hero.IsAlive && !hero.inputBlockedByUi && distToHero < aggroRange)
            {
                Vector3 dir = hero.transform.position - transform.position;
                dir.y = 0f;
                if (dir.sqrMagnitude > 0.01f)
                    transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), 8f * Time.deltaTime);

                if (distToHero > attackRange)
                {
                    transform.position += dir.normalized * ((isBoss ? 3.8f : 3.2f) * Time.deltaTime);
                }
                else if (_atkTimer <= 0f)
                {
                    _atkTimer = isBoss ? 1.45f : 1.35f;
                    hero.TakeDamage(attackDamage);
                }
            }
            else if (Vector3.Distance(transform.position, _homePos) > 0.5f)
            {
                Vector3 back = _homePos - transform.position;
                back.y = 0f;
                transform.position += back.normalized * (2.6f * Time.deltaTime);
            }
        }

        public void TakeDamage(int amount, Hero3DController attacker)
        {
            if (!IsAlive) return;
            currentHp = Mathf.Max(0, currentHp - amount);
            _flashTimer = 0.14f;
            if (billboard != null)
                billboard.Flash(CuuThienPalette.AccentCrimson);
            else if (_bodyRenderer != null)
                _bodyRenderer.sharedMaterial = CuuThienPalette.GetLitMaterial("HitFlash", CuuThienPalette.AccentCrimson, 0.8f, 0f, CuuThienPalette.AccentCrimson, 3.2f);

            // Hit sparks + brief knockback for crisp 3D impact feel
            SkillVfxManager3D.Instance?.EmitSparks(transform.position + Vector3.up * 1.1f, CuuThienPalette.AccentGold, isBoss ? 20 : 14);
            if (!isBoss && attacker != null)
            {
                Vector3 push = (transform.position - attacker.transform.position);
                push.y = 0f;
                if (push.sqrMagnitude > 0.01f) transform.position += push.normalized * 0.45f;
            }

            if (currentHp <= 0)
            {
                SkillVfxManager3D.Instance?.SpawnShockwaveRing(transform.position + Vector3.up * 0.2f, CuuThienPalette.AccentCrimson, isBoss ? 5.5f : 2.5f, 0.4f);
                SkillVfxManager3D.Instance?.EmitSparks(transform.position + Vector3.up, CuuThienPalette.AccentCrimson, isBoss ? 40 : 22);
                OnDefeated?.Invoke(this);
            }
        }
    }
}
