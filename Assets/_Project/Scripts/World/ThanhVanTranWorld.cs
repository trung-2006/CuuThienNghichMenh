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
    public class ThanhVanTranWorld : MonoBehaviour
    {
        public static ThanhVanTranWorld Instance { get; private set; }

        [SerializeField] private Material baseLitMaterial;
        [SerializeField] private Material baseParticleMaterial;

        public Hero3DController Hero { get; private set; }
        public HuyetAnStep QuestStep { get; private set; } = HuyetAnStep.TalkToVanNinh;
        public int CluesFound { get; private set; }
        public bool BossDefeated { get; private set; }
        public MoralChoiceType FinalChoice { get; private set; } = MoralChoiceType.None;
        public NpcRelationshipProfile ToVanNinhRelation { get; private set; }
        public WorldInteractable3D NearestInteractable { get; private set; }

        public event Action<string, string, bool> OnOpenDialogue; // (speaker, body, showMoralChoices)
        public event Action<string, Color> OnWorldNotice;
        public event Action OnQuestUpdated;

        private readonly List<WorldInteractable3D> _interactables = new();
        private readonly Vector3 _townSpawnPos = new(0f, 0.2f, -14f);

        private void Awake()
        {
            Instance = this;
            CuuThienPalette.ClearCache();
            if (baseLitMaterial != null) CuuThienPalette.SetBaseLitMaterial(baseLitMaterial);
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
            SpawnNpcsAndClues();
            SpawnHero();
            SpawnEnemiesAndBoss();
        }

        private void BuildThanhVanTranArchitecture()
        {
            var root = new GameObject("_ThanhVanTran_3D").transform;

            var matStone = CuuThienPalette.GetLitMaterial("FloorStone", CuuThienPalette.FloorStone, 0.28f);
            var matPath = CuuThienPalette.GetLitMaterial("FloorPath", CuuThienPalette.FloorPath, 0.32f);
            var matWood = CuuThienPalette.GetLitMaterial("WallTimber", CuuThienPalette.WallTimber, 0.18f);
            var matRoof = CuuThienPalette.GetLitMaterial("RoofTile", CuuThienPalette.RoofTile, 0.35f);
            var matCrimson = CuuThienPalette.GetLitMaterial("GateCrimson", CuuThienPalette.AccentCrimson * 0.72f, 0.25f);
            var matLantern = CuuThienPalette.GetLitMaterial("LanternGlow", CuuThienPalette.AccentGold, 0.8f, 0f, CuuThienPalette.AccentGold, 2.8f);

            // Base terrain slab (dark damp stone & earth)
            CreateBox("GroundTerrain", root, new Vector3(0f, -0.5f, 18f), new Vector3(110f, 1f, 120f), matStone);

            // Thanh Vân Trấn main stone courtyard + main road north to Bridge & Linh Mạch Altar
            CreateBox("TownPlaza", root, new Vector3(0f, 0.02f, -10f), new Vector3(26f, 0.15f, 22f), matPath);
            CreateBox("NorthStoneRoad", root, new Vector3(0f, 0.03f, 22f), new Vector3(6.5f, 0.14f, 52f), matPath);

            // Carved Formation Pedestal at Hero Spawn (_townSpawnPos = (0, 0.2f, -14f)) for 3D Character Creation Showcase!
            var pedestal = new GameObject("DaiPhapTran_TaoNhanVat").transform;
            pedestal.SetParent(root, false);
            pedestal.position = new Vector3(0f, 0.08f, -14f);
            var matPedestal = CuuThienPalette.GetLitMaterial("PedestalStone", CuuThienPalette.FloorPath * 1.18f, 0.38f, 0.10f);
            var matRuneCyan = CuuThienPalette.GetLitMaterial("PedestalRuneCyan", CuuThienPalette.AccentCyan, 0.85f, 0.2f, CuuThienPalette.AccentCyan, 1.9f);
            var matRuneGold = CuuThienPalette.GetLitMaterial("PedestalRuneGold", CuuThienPalette.AccentGold, 0.85f, 0.3f, CuuThienPalette.AccentGold, 1.7f);
            CreateCylinder("PedestalOuter", pedestal, new Vector3(0f, 0.03f, 0f), new Vector3(4.3f, 0.04f, 4.3f), matPedestal, withCollider: false);
            CreateCylinder("PedestalInner", pedestal, new Vector3(0f, 0.055f, 0f), new Vector3(3.1f, 0.03f, 3.1f), matStone, withCollider: false);
            CreateCylinder("PedestalRuneRing", pedestal, new Vector3(0f, 0.072f, 0f), new Vector3(3.45f, 0.008f, 3.45f), matRuneCyan, withCollider: false);
            CreateCylinder("PedestalCenterCore", pedestal, new Vector3(0f, 0.084f, 0f), new Vector3(1.55f, 0.008f, 1.55f), matRuneGold, withCollider: false);

            // Dedicated soft hero studio key/rim light illuminating the character on the Thanh Vân Trấn pedestal
            var heroStageLight = new GameObject("HeroShowcaseKeyLight").AddComponent<Light>();
            heroStageLight.transform.SetParent(pedestal, false);
            heroStageLight.transform.localPosition = new Vector3(-1.8f, 2.8f, -2.6f);
            heroStageLight.type = LightType.Point;
            heroStageLight.color = CuuThienPalette.MoonKeyLight;
            heroStageLight.intensity = 7.5f;
            heroStageLight.range = 9.5f;

            var heroWarmRim = new GameObject("HeroShowcaseWarmRim").AddComponent<Light>();
            heroWarmRim.transform.SetParent(pedestal, false);
            heroWarmRim.transform.localPosition = new Vector3(2.2f, 2.4f, 1.8f);
            heroWarmRim.type = LightType.Point;
            heroWarmRim.color = CuuThienPalette.AccentGold;
            heroWarmRim.intensity = 5.5f;
            heroWarmRim.range = 8.5f;

            // Grand Thanh Vân Trấn Archway Gate (Cổng Trấn cổ)
            var gate = new GameObject("CongTran_ThanhVan").transform;
            gate.SetParent(root, false);
            gate.position = new Vector3(0f, 0f, -2f);
            CreateCylinder("PillarL", gate, new Vector3(-4.2f, 3.2f, 0f), new Vector3(0.65f, 3.2f, 0.65f), matCrimson);
            CreateCylinder("PillarR", gate, new Vector3(4.2f, 3.2f, 0f), new Vector3(0.65f, 3.2f, 0.65f), matCrimson);
            CreateBox("Crossbeam", gate, new Vector3(0f, 5.4f, 0f), new Vector3(10.6f, 0.65f, 0.9f), matWood);
            CreateBox("RoofLower", gate, new Vector3(0f, 6.2f, 0f), new Vector3(12.2f, 0.45f, 2.6f), matRoof);
            CreateBox("RoofUpper", gate, new Vector3(0f, 7.1f, 0f), new Vector3(9.4f, 0.45f, 1.9f), matRoof);
            CreateBox("Plaque", gate, new Vector3(0f, 5.4f, -0.52f), new Vector3(3.4f, 0.9f, 0.15f), matLantern);

            // Ruined houses flanking Thanh Vân Trấn plaza
            BuildTownPavilion(root, new Vector3(-11.5f, 0f, -11f), 90f, matWood, matRoof, matStone);
            BuildTownPavilion(root, new Vector3(11.5f, 0f, -11f), -90f, matWood, matRoof, matStone);
            BuildTownPavilion(root, new Vector3(-10.5f, 0f, -20f), 25f, matWood, matRoof, matStone);

            // 6 Warm Amber Lantern Posts casting rich Dark Xianxia light pools
            Vector3[] lanternCoords = {
                new(-4.8f, 0f, -3.5f), new(4.8f, 0f, -3.5f),
                new(-6.5f, 0f, -14f),  new(6.5f, 0f, -14f),
                new(-3.8f, 0f, 14f),   new(3.8f, 0f, 14f)
            };
            foreach (var pos in lanternCoords)
            {
                var lp = new GameObject("LanternPost").transform;
                lp.SetParent(root, false);
                lp.position = pos;
                CreateCylinder("Pole", lp, new Vector3(0f, 1.7f, 0f), new Vector3(0.16f, 1.7f, 0.16f), matWood);
                CreateBox("LanternCore", lp, new Vector3(0f, 3.4f, 0f), new Vector3(0.48f, 0.62f, 0.48f), matLantern);
                var pt = new GameObject("AmberLight").AddComponent<Light>();
                pt.transform.SetParent(lp, false);
                pt.transform.localPosition = new Vector3(0f, 3.3f, 0f);
                pt.type = LightType.Point;
                pt.color = CuuThienPalette.AccentGold;
                pt.intensity = 6.5f;
                pt.range = 12f;
            }
        }

        private static void BuildTownPavilion(Transform parent, Vector3 pos, float yaw, Material wood, Material roof, Material stone)
        {
            var b = new GameObject("TownHouse").transform;
            b.SetParent(parent, false);
            b.position = pos;
            b.rotation = Quaternion.Euler(0f, yaw, 0f);
            CreateBox("Foundation", b, new Vector3(0f, 0.25f, 0f), new Vector3(7.6f, 0.5f, 5.6f), stone);
            CreateBox("Walls", b, new Vector3(0f, 2.2f, 0f), new Vector3(6.8f, 3.6f, 4.8f), wood);
            CreateBox("Eaves", b, new Vector3(0f, 4.3f, 0f), new Vector3(8.6f, 0.45f, 6.4f), roof);
            CreateBox("Ridge", b, new Vector3(0f, 5.0f, 0f), new Vector3(6.6f, 0.65f, 3.8f), roof);
        }

        private void BuildBambooForestAndSpiritStream()
        {
            var root = new GameObject("_BambooWilds_3D").transform;
            var matRiver = CuuThienPalette.GetLitMaterial("SpiritRiver", CuuThienPalette.RiverSpirit, 0.85f, 0.1f, CuuThienPalette.RiverSpirit, 0.85f);
            var matBamboo = CuuThienPalette.GetLitMaterial("BambooJade", CuuThienPalette.PropJade, 0.30f);
            var matRock = CuuThienPalette.GetLitMaterial("DarkRock", CuuThienPalette.RoofTile, 0.22f);
            var matBridge = CuuThienPalette.GetLitMaterial("BridgeStone", CuuThienPalette.FloorPath * 1.15f, 0.28f);

            // Luminous Spirit Stream crossing east-west at z = 14
            CreateBox("SuoiLinhRiver", root, new Vector3(0f, 0.01f, 14f), new Vector3(95f, 0.08f, 6.8f), matRiver, withCollider: false);
            CreateBox("BridgeDeck", root, new Vector3(0f, 0.28f, 14f), new Vector3(6.8f, 0.35f, 8.4f), matBridge);
            CreateBox("BridgeRailL", root, new Vector3(-3.2f, 0.9f, 14f), new Vector3(0.35f, 0.9f, 8.4f), matBridge);
            CreateBox("BridgeRailR", root, new Vector3(3.2f, 0.9f, 14f), new Vector3(0.35f, 0.9f, 8.4f), matBridge);

            // Bamboo clusters & dark jade boulders flanking the wilds road (z = 2..38)
            var rng = new System.Random(999);
            for (int i = 0; i < 42; i++)
            {
                float side = i % 2 == 0 ? -1f : 1f;
                float x = side * (5.2f + (float)rng.NextDouble() * 18f);
                float z = 1f + (float)rng.NextDouble() * 38f;
                if (Mathf.Abs(z - 14f) < 4.2f) continue; // Keep stream clear

                float h = 5.5f + (float)rng.NextDouble() * 5.0f;
                var stalk = CreateCylinder($"Bamboo_{i}", root, new Vector3(x, h * 0.5f, z), new Vector3(0.24f, h * 0.5f, 0.24f), matBamboo);
                stalk.localRotation = Quaternion.Euler((float)(rng.NextDouble() - 0.5) * 6f, 0f, (float)(rng.NextDouble() - 0.5) * 6f);
                CreateBox($"Leaves_{i}", root, new Vector3(x, h - 0.4f, z), new Vector3(1.6f, 0.55f, 1.6f), matBamboo, withCollider: false);
            }

            for (int r = 0; r < 10; r++)
            {
                float side = r % 2 == 0 ? -1f : 1f;
                CreateBox($"Boulder_{r}", root, new Vector3(side * (7f + r * 1.1f), 0.7f, 6f + r * 3.1f), new Vector3(2.2f, 1.5f, 1.9f), matRock);
            }
        }

        private void BuildLinhMachBossAltar()
        {
            var root = new GameObject("_LinhMachAltar_3D").transform;
            root.position = new Vector3(0f, 0f, 48f);

            var matAltar = CuuThienPalette.GetLitMaterial("AltarDark", CuuThienPalette.BossArmor, 0.35f, 0.15f);
            var matCrimsonGlow = CuuThienPalette.GetLitMaterial("BloodRune", CuuThienPalette.AccentCrimson, 0.8f, 0f, CuuThienPalette.AccentCrimson, 2.8f);
            var matGoldGlow = CuuThienPalette.GetLitMaterial("VeinGold", CuuThienPalette.AccentGold, 0.8f, 0f, CuuThienPalette.AccentGold, 2.2f);

            CreateCylinder("AltarBase", root, new Vector3(0f, 0.25f, 0f), new Vector3(16f, 0.25f, 16f), matAltar);
            CreateCylinder("AltarRuneCore", root, new Vector3(0f, 0.52f, 0f), new Vector3(6.5f, 0.04f, 6.5f), matCrimsonGlow, withCollider: false);

            for (int i = 0; i < 4; i++)
            {
                float ang = (i * 90f + 45f) * Mathf.Deg2Rad;
                Vector3 p = new(Mathf.Cos(ang) * 7.2f, 2.8f, Mathf.Sin(ang) * 7.2f);
                CreateBox($"Obelisk_{i}", root, p, new Vector3(1.1f, 5.6f, 1.1f), matAltar);
                CreateBox($"ObeliskCrystal_{i}", root, p + Vector3.up * 3.1f, new Vector3(0.65f, 0.9f, 0.65f), i % 2 == 0 ? matCrimsonGlow : matGoldGlow, withCollider: false);
            }

            var bossLight = new GameObject("AltarCrimsonLight").AddComponent<Light>();
            bossLight.transform.SetParent(root, false);
            bossLight.transform.localPosition = new Vector3(0f, 5.5f, 0f);
            bossLight.type = LightType.Point;
            bossLight.color = CuuThienPalette.AccentCrimson;
            bossLight.intensity = 12f;
            bossLight.range = 24f;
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
                isBoss ? CuuThienPalette.BossArmor : CuuThienPalette.EnemyRobe, 0.30f);
            var matAccent = CuuThienPalette.GetLitMaterial(isBoss ? "BossGlow" : "EnemyGlow",
                isBoss ? CuuThienPalette.AccentCrimson : CuuThienPalette.AccentGold, 0.8f, 0f,
                isBoss ? CuuThienPalette.AccentCrimson : CuuThienPalette.AccentGold, 2.2f);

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
