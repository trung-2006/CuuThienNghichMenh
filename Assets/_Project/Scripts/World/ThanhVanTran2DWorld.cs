using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using CuuThien.Core;
using CuuThien.Player;
using CuuThien.VFX;

namespace CuuThien.World
{
    /// <summary>
    /// 2D Painted World Controller for "Thanh Vân Trấn – Huyết Ấn Thanh Vân" (WebGL 2D):
    /// - Hand-painted Dark Xianxia 2D map (Map_ThanhVanTran_2D)
    /// - Living SpriteDeformAnimator2D on Hero, NPCs (breathing/robe sway), Enemies, and Boss (stride + attack lunge)
    /// - Floating MMORPG World Nameplates + Active Quest Auto-Nav targeting
    /// </summary>
    public class ThanhVanTran2DWorld : MonoBehaviour, ICuuThienWorld
    {
        public static ThanhVanTran2DWorld Instance { get; private set; }

        [SerializeField] private Sprite mapSprite;
        [SerializeField] private Material baseSpriteMaterial;

        public Hero2DController Hero { get; private set; }
        public ICuuThienHero HeroEntity => Hero;
        public HuyetAnStep QuestStep { get; private set; } = HuyetAnStep.TalkToVanNinh;
        public int CluesFound { get; private set; }
        public bool BossDefeated { get; private set; }
        public MoralChoiceType FinalChoice { get; private set; } = MoralChoiceType.None;
        public NpcRelationshipProfile ToVanNinhRelation { get; private set; }
        public string NearestInteractLabel => NearestInteractable != null ? NearestInteractable.label : string.Empty;
        public WorldInteractable3D NearestInteractable { get; private set; }

        public event Action<string, string, bool> OnOpenDialogue;
        public event Action<string, Color> OnWorldNotice;
        public event Action OnQuestUpdated;

        private readonly List<WorldInteractable3D> _interactables = new();
        private readonly List<SpriteRenderer> _lanternHalos = new();
        private readonly List<SpriteDeformAnimator2D> _npcAnimators = new();
        private readonly List<Enemy2DAI> _enemies = new();
        private readonly Vector2 _townSpawnPos = new(0f, -15.6f);

        private Transform _npcVanNinhTf, _npcLacVoTranTf;
        private Enemy2DAI _bossAi;

        // Walkable regions mapped precisely onto Map_ThanhVanTran_2D (24w x 42.66h)
        private static readonly Rect[] WalkableZones =
        {
            new(-6.2f, -18.2f, 12.4f,  9.2f), // Town Stone Courtyard (Bagua center)
            new(-2.3f,  -9.5f,  4.6f,  3.8f), // Pagoda Gate Opening
            new(-2.8f,  -6.2f,  5.6f,  4.4f), // South Cobblestone Path
            new(-1.45f, -2.5f,  2.9f,  5.0f), // Arched Stone Bridge over Suối Linh
            new(-3.8f,   2.1f,  7.6f,  8.8f), // Misty Bamboo Forest Road
            new(-5.4f,  10.3f, 10.8f,  6.3f)  // Đàn Pháp Linh Mạch Boss Altar
        };

        private void Awake()
        {
            Instance = this;
            if (baseSpriteMaterial != null) SkillVfxManager2D.SharedParticleBaseMat = baseSpriteMaterial;
            if (SkillVfxManager2D.Instance == null)
                gameObject.AddComponent<SkillVfxManager2D>();

            ToVanNinhRelation = new NpcRelationshipProfile
            {
                NpcName = "Tô Vân Ninh",
                Title = "Nữ Kiếm Tu Lạnh Lùng (Từng bị Thiên Đình xóa ký ức)",
                ThienCam = 15, TinTuong = 10, KinhTrong = 15, OanHan = 0, NhanQua = 25,
                KyNiem = new List<string> { "Gặp nhau giữa tro tàn Thanh Vân Trấn dưới ánh trăng lạnh." }
            };

            BuildPaintedWorldMap();
            SpawnLanternAndRiverAmbience();
            SpawnNpcsAndClues2D();
            SpawnHero2D();
            SpawnEnemiesAndBoss2D();
        }

        private void BuildPaintedWorldMap()
        {
            var mapGo = new GameObject("Map_ThanhVanTran_2D");
            var sr = mapGo.AddComponent<SpriteRenderer>();
            if (mapSprite == null)
            {
                var tex = Resources.Load<Texture2D>("Maps/Map_ThanhVanTran_2D");
                if (tex != null)
                {
                    float ppu = tex.width / 24f;
                    mapSprite = Sprite.Create(tex, new Rect(0, 0, tex.width, tex.height), new Vector2(0.5f, 0.5f), ppu);
                }
            }
            sr.sprite = mapSprite;
            if (baseSpriteMaterial != null) sr.sharedMaterial = baseSpriteMaterial;
            sr.sortingOrder = -5000;
            mapGo.transform.position = Vector3.zero;
        }

        private void SpawnLanternAndRiverAmbience()
        {
            var root = new GameObject("_Ambience2D").transform;
            Vector2[] lanternSpots =
            {
                new(-6.6f, -15.5f), new(6.6f, -15.5f),
                new(-5.6f, -12.6f), new(5.6f, -12.6f),
                new(-5.4f, -10.5f), new(5.4f, -10.5f),
                new(-0.8f,  -2.9f), new(5.4f,  -0.8f),
                new(-4.8f,   2.2f)
            };
            Sprite glow = SkillVfxManager2D.GetGlowCircleSprite();
            foreach (var p in lanternSpots)
            {
                var go = new GameObject("LanternGlow");
                go.transform.SetParent(root, false);
                go.transform.position = new Vector3(p.x, p.y, 0f);
                go.transform.localScale = Vector3.one * 4.2f;
                var sr = go.AddComponent<SpriteRenderer>();
                sr.sprite = glow;
                if (baseSpriteMaterial != null) sr.sharedMaterial = baseSpriteMaterial;
                sr.sortingOrder = 4800;
                sr.color = new Color(CuuThienPalette.AccentGold.r, CuuThienPalette.AccentGold.g, CuuThienPalette.AccentGold.b, 0.20f);
                _lanternHalos.Add(sr);
            }
        }

        private void SpawnNpcsAndClues2D()
        {
            var root = new GameObject("_NPCs_And_Clues_2D").transform;

            _npcVanNinhTf = SpawnNpc2D(root, "Tô Vân Ninh", new Vector2(-2.2f, -10.9f), "NPC_ToVanNinh", InteractableKind.NpcToVanNinh, CuuThienPalette.AccentCyan);
            _npcLacVoTranTf = SpawnNpc2D(root, "Lạc Vô Trần", new Vector2(2.7f, -11.3f), "NPC_LacVoTran", InteractableKind.NpcLacVoTran, CuuThienPalette.AccentGold);

            SpawnClue2D(root, 1, new Vector2(-5.4f, -13.6f), "Huyết Ấn #1 — Khắc trên cột gỗ cháy sém: mang kiếm ý chuẩn mực của tu sĩ Chính Đạo, không phải Ma tộc!");
            SpawnClue2D(root, 2, new Vector2(2.2f, -3.5f),    "Huyết Ấn #2 — Mảnh ngọc bài vỡ bên Cầu Suối Linh: dấu hiệu phong ấn dẫn thẳng tới Đàn Pháp phía Bắc.");
            SpawnClue2D(root, 3, new Vector2(-2.7f, 7.6f),   "Huyết Ấn #3 — Bùa trận hút linh khí giấu trong rừng trúc: Tông môn Chính Đạo đã tàn sát trấn để đoạt linh mạch!");
        }

        private Transform SpawnNpc2D(Transform parent, string npcName, Vector2 pos, string spriteId, InteractableKind kind, Color auraColor)
        {
            var go = new GameObject("NPC_" + npcName);
            go.transform.SetParent(parent, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);

            int sortOrder = Mathf.RoundToInt(-pos.y * 100f);
            float h = kind == InteractableKind.NpcToVanNinh ? 2.24f : 2.38f;

            var sh = new GameObject("Shadow").AddComponent<SpriteRenderer>();
            sh.transform.SetParent(go.transform, false);
            sh.transform.localScale = new Vector3(1.1f, 0.42f, 1f);
            sh.sprite = SkillVfxManager2D.GetGlowCircleSprite();
            sh.color = new Color(0f, 0f, 0f, 0.58f);
            sh.sortingOrder = sortOrder - 5;

            var visGo = new GameObject("SpriteDeform");
            visGo.transform.SetParent(go.transform, false);
            Sprite spr = BillboardCharacter3D.LoadSprite(spriteId + "_front", h);
            var deform = visGo.AddComponent<SpriteDeformAnimator2D>();
            deform.Initialize(baseSpriteMaterial ?? SkillVfxManager2D.SharedParticleBaseMat, h);
            deform.SetSprite(spr);
            deform.SetSortingOrder(sortOrder);
            _npcAnimators.Add(deform);

            // Soft overhead quest beacon orb
            var beacon = new GameObject("QuestBeacon").AddComponent<SpriteRenderer>();
            beacon.transform.SetParent(go.transform, false);
            beacon.transform.localPosition = new Vector3(0f, h + 0.35f, 0f);
            beacon.transform.localScale = Vector3.one * 0.42f;
            beacon.sprite = SkillVfxManager2D.GetGlowCircleSprite();
            beacon.color = auraColor;
            beacon.sortingOrder = 4900;

            var inter = go.AddComponent<WorldInteractable3D>();
            inter.kind = kind;
            inter.label = $"[F] Đối thoại với {npcName}";
            _interactables.Add(inter);
            return go.transform;
        }

        private void SpawnClue2D(Transform parent, int index, Vector2 pos, string text)
        {
            var go = new GameObject($"HuyetAnClue_{index}");
            go.transform.SetParent(parent, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);

            var outer = new GameObject("BloodAura").AddComponent<SpriteRenderer>();
            outer.transform.SetParent(go.transform, false);
            outer.transform.localScale = new Vector3(1.35f, 0.9f, 1f);
            outer.sprite = SkillVfxManager2D.GetGlowCircleSprite();
            outer.color = new Color(CuuThienPalette.AccentCrimson.r, CuuThienPalette.AccentCrimson.g, CuuThienPalette.AccentCrimson.b, 0.72f);
            outer.sortingOrder = Mathf.RoundToInt(-pos.y * 100f);

            var core = new GameObject("Core").AddComponent<SpriteRenderer>();
            core.transform.SetParent(go.transform, false);
            core.transform.localPosition = new Vector3(0f, 0.35f, 0f);
            core.transform.localScale = Vector3.one * 0.65f;
            core.sprite = SkillVfxManager2D.GetGlowCircleSprite();
            core.color = CuuThienPalette.AccentGold;
            core.sortingOrder = outer.sortingOrder + 2;

            var inter = go.AddComponent<WorldInteractable3D>();
            inter.kind = InteractableKind.HuyetAnClue;
            inter.clueIndex = index;
            inter.clueText = text;
            inter.label = $"[F] Điều tra Huyết Ấn #{index}";
            _interactables.Add(inter);
        }

        private void SpawnHero2D()
        {
            var go = new GameObject("HeroCultivator2D");
            go.transform.position = new Vector3(_townSpawnPos.x, _townSpawnPos.y, 0f);
            Hero = go.AddComponent<Hero2DController>();
            Hero.ClampWalkableFunc = ClampToWalkable;
            Hero.SetShowcaseMode(true);
            Hero.OnNotice += (m, c) => OnWorldNotice?.Invoke(m, c);
        }

        private void SpawnEnemiesAndBoss2D()
        {
            var root = new GameObject("_Enemies_2D").transform;
            Vector2[] mobPositions =
            {
                new(-1.8f, -5.6f), new(2.1f, -5.0f),
                new(-2.4f,  4.8f), new(2.5f,  6.2f),
                new(-1.8f,  9.2f), new(2.2f,  9.5f)
            };
            for (int i = 0; i < mobPositions.Length; i++)
            {
                bool isBeast = i % 2 == 1;
                SpawnEnemyUnit2D(root, isBeast ? "Yêu Thú Trúc Lâm" : "Tu Sĩ Huyết Ấn", mobPositions[i], isBoss: false, isBeast: isBeast);
            }

            _bossAi = SpawnEnemyUnit2D(root, "Thủ Lĩnh Huyền Thiên", new Vector2(0f, 14.3f), isBoss: true, isBeast: false);
        }

        private Enemy2DAI SpawnEnemyUnit2D(Transform parent, string name, Vector2 pos, bool isBoss, bool isBeast)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.position = new Vector3(pos.x, pos.y, 0f);

            string spriteId = isBoss ? "Boss_ThuLinhHuyenThien" : (isBeast ? "Mob_MaThuTrucLam" : "Mob_TuSiHuyetAn");
            float h = isBoss ? 3.10f : (isBeast ? 1.65f : 2.25f);

            var sh = new GameObject("Shadow").AddComponent<SpriteRenderer>();
            sh.transform.SetParent(go.transform, false);
            sh.transform.localScale = new Vector3(isBoss ? 1.85f : 1.15f, isBoss ? 0.65f : 0.45f, 1f);
            sh.sprite = SkillVfxManager2D.GetGlowCircleSprite();
            sh.color = new Color(0f, 0f, 0f, 0.58f);

            var visGo = new GameObject("SpriteDeform");
            visGo.transform.SetParent(go.transform, false);
            Sprite spr = BillboardCharacter3D.LoadSprite(spriteId + "_front", h);
            var deform = visGo.AddComponent<SpriteDeformAnimator2D>();
            deform.Initialize(baseSpriteMaterial ?? SkillVfxManager2D.SharedParticleBaseMat, h);
            deform.SetSprite(spr);

            var ai = go.AddComponent<Enemy2DAI>();
            ai.enemyName = name;
            ai.isBoss = isBoss;
            ai.worldHeight = h;
            ai.maxHp = isBoss ? 680 : 180;
            ai.attackDamage = isBoss ? 34 : 16;
            ai.qiReward = isBoss ? 180 : 48;
            ai.goldReward = isBoss ? 350 : 45;
            ai.Init2D(deform, sh);
            _enemies.Add(ai);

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
                    OnWorldNotice?.Invoke("ĐÃ HẠ THỦ LĨNH TÔNG MÔN! Quay về Quảng trường gặp Tô Vân Ninh để quyết định chân tướng!", CuuThienPalette.AccentCrimson);
                    OnQuestUpdated?.Invoke();
                }
                else
                {
                    StartCoroutine(RespawnEnemyAfter(go, ai, 12f));
                }
            };
            return ai;
        }

        private static IEnumerator RespawnEnemyAfter(GameObject go, Enemy2DAI ai, float delay)
        {
            go.SetActive(false);
            yield return new WaitForSeconds(delay);
            ai.ResetForRespawn();
            go.SetActive(true);
        }

        public static Vector2 ClampToWalkable(Vector2 p)
        {
            Vector2 best = p;
            float bestDistSq = float.MaxValue;
            foreach (var r in WalkableZones)
            {
                float cx = Mathf.Clamp(p.x, r.xMin, r.xMax);
                float cy = Mathf.Clamp(p.y, r.yMin, r.yMax);
                float d2 = (p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy);
                if (d2 < bestDistSq)
                {
                    bestDistSq = d2;
                    best = new Vector2(cx, cy);
                    if (d2 <= 0.0001f) return best;
                }
            }
            return best;
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            for (int i = 0; i < _lanternHalos.Count; i++)
            {
                if (_lanternHalos[i] == null) continue;
                float pulse = 0.16f + Mathf.Sin(Time.time * 2.4f + i * 1.1f) * 0.045f;
                var c = _lanternHalos[i].color;
                _lanternHalos[i].color = new Color(c.r, c.g, c.b, pulse);
            }

            // Living idle breathing & gentle moonlight robe breeze on NPCs
            for (int i = 0; i < _npcAnimators.Count; i++)
            {
                var anim = _npcAnimators[i];
                if (anim == null) continue;
                anim.EnsureRenderable(baseSpriteMaterial ?? SkillVfxManager2D.SharedParticleBaseMat);
                anim.TickAnimation(dt, 0f, Vector2.down, 0f, 0, 0f);
            }

            if (Hero == null) return;
            FindNearestInteractable();
            if (!Hero.inputBlockedByUi && Input.GetKeyDown(KeyCode.F) && NearestInteractable != null)
                TriggerInteraction(NearestInteractable);
        }

        private void FindNearestInteractable()
        {
            NearestInteractable = null;
            float best = 2.6f;
            Vector2 hp = Hero.transform.position;
            foreach (var it in _interactables)
            {
                if (it == null || it.used) continue;
                float d = Vector2.Distance(hp, it.transform.position);
                if (d < best) { best = d; NearestInteractable = it; }
            }
        }

        public void TriggerNearestInteraction()
        {
            FindNearestInteractable();
            if (NearestInteractable != null) TriggerInteraction(NearestInteractable);
        }

        public bool TryGetActiveQuestTarget(out Vector2 worldPos, out string targetName, out bool interactOnArrive)
        {
            if (QuestStep == HuyetAnStep.TalkToVanNinh || QuestStep == HuyetAnStep.MakeMoralChoice)
            {
                worldPos = _npcVanNinhTf != null ? (Vector2)_npcVanNinhTf.position : new Vector2(-2.2f, -10.9f);
                targetName = "Tô Vân Ninh";
                interactOnArrive = true;
                return true;
            }
            if (QuestStep == HuyetAnStep.InvestigateClues)
            {
                WorldInteractable3D nearest = null;
                float best = float.MaxValue;
                Vector2 hp = Hero != null ? (Vector2)Hero.transform.position : _townSpawnPos;
                foreach (var it in _interactables)
                {
                    if (it == null || it.used || it.kind != InteractableKind.HuyetAnClue) continue;
                    float d = Vector2.Distance(hp, it.transform.position);
                    if (d < best) { best = d; nearest = it; }
                }
                if (nearest != null)
                {
                    worldPos = nearest.transform.position;
                    targetName = $"Huyết Ấn #{nearest.clueIndex}";
                    interactOnArrive = true;
                    return true;
                }
            }
            if (QuestStep == HuyetAnStep.DefeatSectBoss && _bossAi != null && _bossAi.IsAlive)
            {
                worldPos = _bossAi.transform.position;
                targetName = "Thủ Lĩnh Huyền Thiên [BOSS]";
                interactOnArrive = false;
                return true;
            }

            // Default: nearest alive monster for farming
            Enemy2DAI bestMob = null;
            float bestD = float.MaxValue;
            Vector2 hPos = Hero != null ? (Vector2)Hero.transform.position : _townSpawnPos;
            foreach (var e in _enemies)
            {
                if (e == null || !e.IsAlive) continue;
                float d = Vector2.Distance(hPos, e.transform.position);
                if (d < bestD) { bestD = d; bestMob = e; }
            }
            if (bestMob != null)
            {
                worldPos = bestMob.transform.position;
                targetName = bestMob.enemyName;
                interactOnArrive = false;
                return true;
            }

            worldPos = Vector2.zero;
            targetName = string.Empty;
            interactOnArrive = false;
            return false;
        }

        public void CollectNameplates(List<WorldNameplateInfo> output)
        {
            output.Clear();
            if (Hero != null && !Hero.isShowcaseMode)
            {
                output.Add(new WorldNameplateInfo
                {
                    Target = Hero.transform,
                    Title = Hero.HasSpiritSwordBuff ? "<Thần Kiếm Hộ Thể>" : $"<{CuuThienLore.OriginName(Hero.Origin)}>",
                    Name = Hero.HeroName,
                    TitleColor = Hero.HasSpiritSwordBuff ? new Color(0.45f, 0.92f, 1f, 1f) : new Color(0.95f, 0.80f, 0.38f, 1f),
                    NameColor = Color.white,
                    HeightOffset = Hero.IsFemale ? 2.45f : 2.58f,
                    HpRatio = Hero.MaxHp > 0 ? (float)Hero.CurrentHp / Hero.MaxHp : 1f,
                    ShowHpBar = false,
                    IsBoss = false
                });
            }

            if (_npcVanNinhTf != null)
            {
                output.Add(new WorldNameplateInfo
                {
                    Target = _npcVanNinhTf,
                    Title = "<Thanh Vân Kiếm Nữ>",
                    Name = "Tô Vân Ninh",
                    TitleColor = new Color(0.42f, 0.92f, 0.72f, 1f),
                    NameColor = new Color(0.65f, 1f, 0.86f, 1f),
                    HeightOffset = 2.48f,
                    ShowHpBar = false
                });
            }
            if (_npcLacVoTranTf != null)
            {
                output.Add(new WorldNameplateInfo
                {
                    Target = _npcLacVoTranTf,
                    Title = "<Cổ Đại Kiếm Tu>",
                    Name = "Lạc Vô Trần",
                    TitleColor = new Color(0.95f, 0.78f, 0.36f, 1f),
                    NameColor = new Color(1f, 0.93f, 0.72f, 1f),
                    HeightOffset = 2.60f,
                    ShowHpBar = false
                });
            }

            foreach (var it in _interactables)
            {
                if (it == null || it.used || it.kind != InteractableKind.HuyetAnClue) continue;
                output.Add(new WorldNameplateInfo
                {
                    Target = it.transform,
                    Title = string.Empty,
                    Name = $"◆ Huyết Ấn #{it.clueIndex}",
                    TitleColor = CuuThienPalette.AccentGold,
                    NameColor = new Color(1f, 0.48f, 0.42f, 1f),
                    HeightOffset = 1.05f,
                    ShowHpBar = false
                });
            }

            foreach (var e in _enemies)
            {
                if (e == null || !e.IsAlive || !e.gameObject.activeInHierarchy) continue;
                output.Add(new WorldNameplateInfo
                {
                    Target = e.transform,
                    Title = e.isBoss ? "<Đàn Pháp Linh Mạch BOSS>" : string.Empty,
                    Name = e.enemyName,
                    TitleColor = new Color(1f, 0.72f, 0.28f, 1f),
                    NameColor = e.isBoss ? new Color(1f, 0.38f, 0.36f, 1f) : new Color(1f, 0.86f, 0.62f, 1f),
                    HeightOffset = e.worldHeight + 0.32f,
                    HpRatio = e.maxHp > 0 ? Mathf.Clamp01((float)e.currentHp / e.maxHp) : 0f,
                    ShowHpBar = true,
                    IsBoss = e.isBoss
                });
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
                OnOpenDialogue?.Invoke("Tô Vân Ninh", $"\"Ngươi đã tìm thấy {CluesFound}/3 Huyết Ấn. Đừng bỏ sót dấu vết nào quanh cột gỗ cháy, cầu đá và rừng trúc phía Bắc.\"", false);
            }
            else if (QuestStep == HuyetAnStep.DefeatSectBoss)
            {
                OnOpenDialogue?.Invoke("Tô Vân Ninh", "\"Chứng cứ đã rõ ràng: chính tu sĩ Tông Môn Chính Đạo đang hút cạn Linh Mạch dưới Đàn Pháp phía Bắc! Hãy tiêu diệt Thủ Lĩnh của chúng rồi quay lại đây.\"", false);
            }
            else if (QuestStep == HuyetAnStep.MakeMoralChoice)
            {
                OnOpenDialogue?.Invoke("Tô Vân Ninh — Quyết Định Chân Tướng Huyết Ấn", "\"Thủ Lĩnh đã đền tội, nhưng cả Tông Môn lớn đứng sau hắn sẽ không để yên. Ngươi muốn xử lý bí mật này thế nào?\"", true);
            }
            else
            {
                OnOpenDialogue?.Invoke("Tô Vân Ninh", $"\"Nhân quả Thanh Vân Trấn đã định ({FinalChoice}). Đường lên Cửu Thiên còn dài — ta sẽ nhớ quyết định hôm nay của ngươi.\"", false);
            }
        }

        public void ApplyMoralChoice(MoralChoiceType choice)
        {
            FinalChoice = choice;
            QuestStep = HuyetAnStep.Completed;

            switch (choice)
            {
                case MoralChoiceType.ExposeTruth:
                    ToVanNinhRelation.ThienCam += 30; ToVanNinhRelation.TinTuong += 25; ToVanNinhRelation.NhanQua += 30;
                    ToVanNinhRelation.KyNiem.Add("Ngươi công khai chân tướng giải oan cho Thanh Vân Trấn.");
                    Hero.AddCultivationRewards(150, 200);
                    Hero.SectReputation -= 40;
                    OnWorldNotice?.Invoke("KẾT CỤC: Công khai chân tướng! Thanh Vân Trấn được giải oan (+30 Thiện cảm Tô Vân Ninh).", CuuThienPalette.AccentCyan);
                    break;
                case MoralChoiceType.AllyWithSect:
                    ToVanNinhRelation.ThienCam -= 35; ToVanNinhRelation.OanHan += 45; ToVanNinhRelation.NhanQua += 20;
                    ToVanNinhRelation.KyNiem.Add("Ngươi chọn bắt tay với Tông môn, che lấp máu Thanh Vân Trấn.");
                    Hero.AddCultivationRewards(220, 800);
                    Hero.SectReputation += 60;
                    OnWorldNotice?.Invoke("KẾT CỤC: Bắt tay Tông môn! Nhận +800 Bạc & +220 Linh Khí (+45 Oán hận Tô Vân Ninh).", CuuThienPalette.AccentCrimson);
                    break;
                case MoralChoiceType.ResolveQuietly:
                    ToVanNinhRelation.TinTuong += 20; ToVanNinhRelation.KinhTrong += 20; ToVanNinhRelation.NhanQua += 15;
                    ToVanNinhRelation.KyNiem.Add("Ngươi âm thầm cứu người sống sót và giấu chân tướng để tránh họa diệt môn.");
                    Hero.AddCultivationRewards(180, 420);
                    Hero.SectReputation += 10;
                    OnWorldNotice?.Invoke("KẾT CỤC: Âm thầm giải quyết! Bảo toàn người sống sót (+20 Tin tưởng & Kính trọng).", CuuThienPalette.AccentGold);
                    break;
            }
            OnQuestUpdated?.Invoke();
        }

        public void RespawnHero() => Hero?.RespawnAtTown(_townSpawnPos);
    }

    public class Enemy2DAI : MonoBehaviour
    {
        public string enemyName = "Tu Sĩ Huyết Ấn";
        public bool isBoss;
        public float worldHeight = 2.25f;
        public int maxHp = 180;
        public int currentHp = 180;
        public int attackDamage = 16;
        public int qiReward = 48;
        public int goldReward = 45;
        public bool IsAlive => currentHp > 0;

        public event Action<Enemy2DAI> OnDefeated;

        private Vector2 _homePos;
        private SpriteDeformAnimator2D _anim;
        private SpriteRenderer _shadowSr;
        private float _atkTimer, _atkAnimTimer, _flashTimer, _moveBlend;
        private Vector2 _facing = Vector2.down;

        public void Init2D(SpriteDeformAnimator2D anim, SpriteRenderer shadow)
        {
            _homePos = transform.position;
            _anim = anim;
            _shadowSr = shadow;
            currentHp = maxHp;
        }

        public void ResetForRespawn()
        {
            transform.position = _homePos;
            currentHp = maxHp;
            _anim?.SetColor(Color.white);
        }

        private void Update()
        {
            if (!IsAlive || ThanhVanTran2DWorld.Instance == null || ThanhVanTran2DWorld.Instance.Hero == null) return;
            var hero = ThanhVanTran2DWorld.Instance.Hero;
            float dt = Time.deltaTime;

            if (_flashTimer > 0f)
            {
                _flashTimer -= dt;
                _anim?.SetColor(_flashTimer > 0f ? CuuThienPalette.AccentCrimson : Color.white);
            }
            if (_atkTimer > 0f) _atkTimer -= dt;
            if (_atkAnimTimer > 0f) _atkAnimTimer = Mathf.Max(0f, _atkAnimTimer - dt);

            Vector2 myPos = transform.position;
            Vector2 heroPos = hero.transform.position;
            float dist = Vector2.Distance(myPos, heroPos);
            float aggroRange = isBoss ? 6.5f : 5.2f;
            float atkRange = isBoss ? 1.85f : 1.38f;
            bool moving = false;

            if (hero.IsAlive && !hero.inputBlockedByUi && dist < aggroRange)
            {
                Vector2 dir = (heroPos - myPos).normalized;
                _facing = dir;
                if (Mathf.Abs(dir.x) > 0.1f)
                    _anim?.SetFlipX(enemyName.Contains("Yêu Thú") ? dir.x > 0f : dir.x < 0f);

                if (dist > atkRange)
                {
                    myPos += dir * ((isBoss ? 2.85f : 2.35f) * dt);
                    myPos = ThanhVanTran2DWorld.ClampToWalkable(myPos);
                    transform.position = new Vector3(myPos.x, myPos.y, 0f);
                    moving = true;
                }
                else if (_atkTimer <= 0f)
                {
                    _atkTimer = isBoss ? 1.45f : 1.35f;
                    _atkAnimTimer = 0.28f;
                    hero.TakeDamage(attackDamage);
                }
            }
            else if (Vector2.Distance(myPos, _homePos) > 0.3f)
            {
                Vector2 back = (_homePos - myPos).normalized;
                _facing = back;
                if (Mathf.Abs(back.x) > 0.1f)
                    _anim?.SetFlipX(enemyName.Contains("Yêu Thú") ? back.x > 0f : back.x < 0f);
                myPos += back * (2.0f * dt);
                transform.position = new Vector3(myPos.x, myPos.y, 0f);
                moving = true;
            }

            _moveBlend = Mathf.MoveTowards(_moveBlend, moving ? (isBoss ? 0.92f : 0.85f) : 0f, dt * 6f);
            if (_anim != null)
            {
                _anim.EnsureRenderable(SkillVfxManager2D.SharedParticleBaseMat);
                int order = Mathf.RoundToInt(-transform.position.y * 100f);
                _anim.SetSortingOrder(order);
                if (_shadowSr != null) _shadowSr.sortingOrder = order - 5;
                float atkProg = _atkAnimTimer > 0f ? 1f - (_atkAnimTimer / 0.28f) : 0f;
                _anim.TickAnimation(dt, _moveBlend, _facing, atkProg, 1, 0f);
            }
        }

        public void TakeDamage(int amount, Hero2DController attacker)
        {
            if (!IsAlive) return;
            currentHp = Mathf.Max(0, currentHp - amount);
            _flashTimer = 0.15f;
            _anim?.SetColor(CuuThienPalette.AccentCrimson);

            SkillVfxManager2D.Instance?.EmitSparks(transform.position + Vector3.up * 0.8f, CuuThienPalette.AccentGold, isBoss ? 18 : 12);
            if (!isBoss && attacker != null)
            {
                Vector2 push = ((Vector2)transform.position - (Vector2)attacker.transform.position).normalized;
                Vector2 np = ThanhVanTran2DWorld.ClampToWalkable((Vector2)transform.position + push * 0.35f);
                transform.position = new Vector3(np.x, np.y, 0f);
            }

            if (currentHp <= 0)
            {
                SkillVfxManager2D.Instance?.SpawnShockwaveRing(transform.position, CuuThienPalette.AccentCrimson, isBoss ? 4.2f : 2.1f, 0.38f);
                SkillVfxManager2D.Instance?.EmitSparks(transform.position + Vector3.up * 0.6f, CuuThienPalette.AccentCrimson, isBoss ? 36 : 20);
                OnDefeated?.Invoke(this);
            }
        }
    }
}
