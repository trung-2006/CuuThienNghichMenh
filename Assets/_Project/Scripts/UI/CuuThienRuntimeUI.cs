using UnityEngine;
using UnityEngine.UIElements;
using CuuThien.Core;
using CuuThien.World;

namespace CuuThien.UI
{
    /// <summary>
    /// Full Vietnamese UI Toolkit interface for "Cửu Thiên Nghịch Mệnh" (Canon 1.0, zero OnGUI):
    /// - Character Creation (6 Xuất thân + 5 Vai trò)
    /// - 3D Action HUD (Cảnh giới, Sinh Lực, Linh Lực, Linh Khí đột phá, Quest Tracker)
    /// - Interactive [F] Prompt, Branching Dialogue + 3-Way Moral Choice Modal ("Huyết Ấn Thanh Vân")
    /// - 6-Axis NPC Relationship Profile Modal ([N] — Tô Vân Ninh)
    /// </summary>
    [RequireComponent(typeof(UIDocument))]
    public class CuuThienRuntimeUI : MonoBehaviour
    {
        [SerializeField] private PanelSettings fallbackPanelSettings;
        [SerializeField] private Font vietnameseFont;

        private UIDocument _doc;
        private ThanhVanTranWorld _world;

        private VisualElement _createOverlay, _dialogueOverlay, _relationOverlay, _respawnOverlay, _moralChoicesRow;
        private VisualElement _hpFill, _mpFill, _qiFill;
        private Label _heroLbl, _realmLbl, _currencyLbl, _hpTxt, _mpTxt, _qiTxt;
        private Label _questTitleLbl, _questBodyLbl, _interactPromptLbl, _toastLbl;
        private Label _dlgSpeakerLbl, _dlgBodyLbl, _relationBodyLbl;
        private Button _skill1Btn, _skill2Btn, _skill3Btn, _breakthroughBtn, _dlgCloseBtn;

        private bool _pickFemale;
        private OriginType _pickOrigin = OriginType.TanTu;
        private CombatRole _pickRole = CombatRole.KiemTu;
        private float _toastTimer;

        private void Start()
        {
            _doc = GetComponent<UIDocument>();
            _world = ThanhVanTranWorld.Instance;
            if (_doc == null || _world == null) return;

            if (_doc.panelSettings == null && fallbackPanelSettings != null)
                _doc.panelSettings = fallbackPanelSettings;
            if (_doc.rootVisualElement == null) return;

            Font activeFont = vietnameseFont != null ? vietnameseFont : Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            if (activeFont != null)
            {
                _doc.rootVisualElement.style.unityFont = activeFont;
                _doc.rootVisualElement.style.unityFontDefinition = FontDefinition.FromFont(activeFont);
            }

            BuildAllUI(_doc.rootVisualElement);
            _world.OnOpenDialogue += ShowDialogue;
            _world.OnWorldNotice += ShowToast;
            _world.OnQuestUpdated += RefreshQuestTracker;
            _world.Hero.OnStatsUpdated += RefreshHud;

            RefreshQuestTracker();
            RefreshHud();
        }

        private void Update()
        {
            if (_world == null || _world.Hero == null || _createOverlay == null) return;

            bool createOpen = _createOverlay.style.display == DisplayStyle.Flex;
            bool dlgOpen = _dialogueOverlay.style.display == DisplayStyle.Flex;
            bool relOpen = _relationOverlay.style.display == DisplayStyle.Flex;

            if (!createOpen)
            {
                if (Input.GetKeyDown(KeyCode.N) && !dlgOpen)
                {
                    bool show = !relOpen;
                    _relationOverlay.style.display = show ? DisplayStyle.Flex : DisplayStyle.None;
                    if (show) RefreshRelationModal();
                    relOpen = show;
                }
                if (Input.GetKeyDown(KeyCode.Escape))
                {
                    if (dlgOpen && _moralChoicesRow.style.display != DisplayStyle.Flex) _dialogueOverlay.style.display = DisplayStyle.None;
                    _relationOverlay.style.display = DisplayStyle.None;
                }
            }

            _world.Hero.inputBlockedByUi = createOpen || dlgOpen || relOpen || !_world.Hero.IsAlive;
            _respawnOverlay.style.display = !createOpen && !_world.Hero.IsAlive ? DisplayStyle.Flex : DisplayStyle.None;

            // Contextual [F] interact prompt
            var near = _world.NearestInteractable;
            if (!createOpen && !dlgOpen && !relOpen && near != null)
            {
                _interactPromptLbl.text = near.label;
                _interactPromptLbl.style.display = DisplayStyle.Flex;
            }
            else _interactPromptLbl.style.display = DisplayStyle.None;

            RefreshHud();

            if (_toastTimer > 0f)
            {
                _toastTimer -= Time.deltaTime;
                if (_toastTimer <= 0f) _toastLbl.style.display = DisplayStyle.None;
            }
        }

        private void BuildAllUI(VisualElement root)
        {
            root.Clear();
            root.style.flexGrow = 1;

            BuildTopLeftHud(root);
            BuildTopRightQuestTracker(root);
            BuildToastAndInteractPrompt(root);
            BuildBottomActionBar(root);
            BuildDialogueModal(root);
            BuildRelationModal(root);
            BuildRespawnModal(root);
            BuildCharacterCreateModal(root);
        }

        private void BuildTopLeftHud(VisualElement root)
        {
            var box = MakePanel(320, -1);
            box.style.position = Position.Absolute;
            box.style.left = 14;
            box.style.top = 14;
            box.style.paddingLeft = box.style.paddingRight = 12;
            box.style.paddingTop = box.style.paddingBottom = 10;

            _heroLbl = MakeLabel("Nghịch Mệnh Giả (Kiếm Tu)", 15, CuuThienPalette.AccentGold, FontStyle.Bold);
            _realmLbl = MakeLabel("Luyện Thể • Sơ Kỳ", 12, CuuThienPalette.AccentCyan);
            _currencyLbl = MakeLabel("Bạc: 120  |  Danh vọng Chính Đạo: 0", 11, CuuThienPalette.UiTextMuted);

            box.Add(_heroLbl);
            box.Add(_realmLbl);
            box.Add(MakeBar(CuuThienPalette.UiBarHp, out _hpFill, out _hpTxt));
            box.Add(MakeBar(CuuThienPalette.UiBarMp, out _mpFill, out _mpTxt));
            box.Add(MakeBar(CuuThienPalette.UiBarQi, out _qiFill, out _qiTxt));
            box.Add(_currencyLbl);
            root.Add(box);
        }

        private void BuildTopRightQuestTracker(VisualElement root)
        {
            var box = MakePanel(330, -1);
            box.style.position = Position.Absolute;
            box.style.right = 14;
            box.style.top = 14;
            box.style.paddingLeft = box.style.paddingRight = 12;
            box.style.paddingTop = box.style.paddingBottom = 10;

            _questTitleLbl = MakeLabel("CHÍNH TUYẾN: HUYẾT ẤN THANH VÂN", 13, CuuThienPalette.AccentCrimson, FontStyle.Bold);
            _questBodyLbl = MakeLabel("", 12, CuuThienPalette.UiTextPrimary);
            _questBodyLbl.style.whiteSpace = WhiteSpace.Normal;
            _questBodyLbl.style.marginTop = 5;

            var camTip = MakeLabel("Điều khiển: WASD đi • Chuột phải/Q-E xoay 360° • Cuộn zoom", 10, CuuThienPalette.UiTextMuted);
            camTip.style.marginTop = 8;
            camTip.style.whiteSpace = WhiteSpace.Normal;

            box.Add(_questTitleLbl);
            box.Add(_questBodyLbl);
            box.Add(camTip);
            root.Add(box);
        }

        private void BuildToastAndInteractPrompt(VisualElement root)
        {
            _toastLbl = MakeLabel("", 13, CuuThienPalette.AccentGold, FontStyle.Bold);
            _toastLbl.style.position = Position.Absolute;
            _toastLbl.style.top = 140;
            _toastLbl.style.right = 14;
            _toastLbl.style.maxWidth = 340;
            _toastLbl.style.whiteSpace = WhiteSpace.Normal;
            _toastLbl.style.backgroundColor = CuuThienPalette.UiPanelBg;
            ApplyBorder(_toastLbl, 2, CuuThienPalette.AccentGold, 8);
            _toastLbl.style.paddingLeft = _toastLbl.style.paddingRight = 12;
            _toastLbl.style.paddingTop = _toastLbl.style.paddingBottom = 8;
            _toastLbl.style.display = DisplayStyle.None;
            root.Add(_toastLbl);

            _interactPromptLbl = MakeLabel("[F] Tương tác", 14, CuuThienPalette.AccentGold, FontStyle.Bold);
            _interactPromptLbl.style.position = Position.Absolute;
            _interactPromptLbl.style.bottom = 78;
            _interactPromptLbl.style.alignSelf = Align.Center;
            _interactPromptLbl.style.backgroundColor = CuuThienPalette.UiPanelBg;
            ApplyBorder(_interactPromptLbl, 2, CuuThienPalette.AccentCyan, 8);
            _interactPromptLbl.style.paddingLeft = _interactPromptLbl.style.paddingRight = 16;
            _interactPromptLbl.style.paddingTop = _interactPromptLbl.style.paddingBottom = 7;
            _interactPromptLbl.style.display = DisplayStyle.None;
            root.Add(_interactPromptLbl);
        }

        private void BuildBottomActionBar(VisualElement root)
        {
            var bar = MakePanel(-1, -1);
            bar.style.position = Position.Absolute;
            bar.style.bottom = 14;
            bar.style.alignSelf = Align.Center;
            bar.style.flexDirection = FlexDirection.Row;
            bar.style.paddingLeft = bar.style.paddingRight = 10;
            bar.style.paddingTop = bar.style.paddingBottom = 7;

            bar.Add(MakeBtn("[LMB] Combo 3 Nhịp", () => _world.Hero.TryBasicAttack()));
            _skill1Btn = MakeBtn("[1] Vạn Kiếm", () => _world.Hero.TryCastSkill(0));
            _skill2Btn = MakeBtn("[2] Huyết Ảnh Bộ", () => _world.Hero.TryCastSkill(1));
            _skill3Btn = MakeBtn("[3] Cửu Thiên Trận", () => _world.Hero.TryCastSkill(2));
            bar.Add(_skill1Btn);
            bar.Add(_skill2Btn);
            bar.Add(_skill3Btn);
            bar.Add(MakeBtn("[Tab] Đổi Vai Trò", () => _world.Hero.CycleCombatRole()));
            _breakthroughBtn = MakeBtn("[B] Độ Kiếp", () => _world.Hero.TryBreakthrough());
            bar.Add(_breakthroughBtn);
            bar.Add(MakeBtn("[N] Quan Hệ NPC", () =>
            {
                _relationOverlay.style.display = DisplayStyle.Flex;
                RefreshRelationModal();
            }));

            root.Add(bar);
        }

        private void BuildDialogueModal(VisualElement root)
        {
            _dialogueOverlay = MakeDimOverlay();
            var panel = MakePanel(580, -1);
            panel.style.paddingLeft = panel.style.paddingRight = 20;
            panel.style.paddingTop = panel.style.paddingBottom = 16;

            _dlgSpeakerLbl = MakeLabel("", 17, CuuThienPalette.AccentGold, FontStyle.Bold);
            _dlgBodyLbl = MakeLabel("", 13, CuuThienPalette.UiTextPrimary);
            _dlgBodyLbl.style.whiteSpace = WhiteSpace.Normal;
            _dlgBodyLbl.style.marginTop = 10;

            _moralChoicesRow = new VisualElement { style = { marginTop = 14, display = DisplayStyle.None } };
            var c1 = MakeBtn("1. Công khai chân tướng (Giải oan Thanh Vân Trấn • +Thiện cảm Tô Vân Ninh)", () => ChooseMoral(MoralChoiceType.ExposeTruth));
            var c2 = MakeBtn("2. Bắt tay với Tông môn (Nhận +800 Bạc & Linh Khí • +Oán hận Tô Vân Ninh)", () => ChooseMoral(MoralChoiceType.AllyWithSect));
            var c3 = MakeBtn("3. Âm thầm giải quyết (Cứu người sống sót, che giấu sự thật • +Tin tưởng)", () => ChooseMoral(MoralChoiceType.ResolveQuietly));
            c1.style.marginBottom = c2.style.marginBottom = 6;
            _moralChoicesRow.Add(c1);
            _moralChoicesRow.Add(c2);
            _moralChoicesRow.Add(c3);

            _dlgCloseBtn = MakeBtn("Tiếp tục", () => _dialogueOverlay.style.display = DisplayStyle.None);
            _dlgCloseBtn.style.marginTop = 14;
            _dlgCloseBtn.style.alignSelf = Align.FlexEnd;

            panel.Add(_dlgSpeakerLbl);
            panel.Add(_dlgBodyLbl);
            panel.Add(_moralChoicesRow);
            panel.Add(_dlgCloseBtn);

            _dialogueOverlay.Add(panel);
            _dialogueOverlay.style.display = DisplayStyle.None;
            root.Add(_dialogueOverlay);
        }

        private void BuildRelationModal(VisualElement root)
        {
            _relationOverlay = MakeDimOverlay();
            var panel = MakePanel(500, -1);
            panel.style.paddingLeft = panel.style.paddingRight = 20;
            panel.style.paddingTop = panel.style.paddingBottom = 16;

            var top = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween } };
            top.Add(MakeLabel("HỒ SƠ QUAN HỆ NPC (6 TRỤC NHÂN QUẢ)", 15, CuuThienPalette.AccentGold, FontStyle.Bold));
            top.Add(MakeBtn("[X] Đóng", () => _relationOverlay.style.display = DisplayStyle.None));
            panel.Add(top);

            _relationBodyLbl = MakeLabel("", 13, CuuThienPalette.UiTextPrimary);
            _relationBodyLbl.style.whiteSpace = WhiteSpace.Normal;
            _relationBodyLbl.style.marginTop = 10;
            panel.Add(_relationBodyLbl);

            _relationOverlay.Add(panel);
            _relationOverlay.style.display = DisplayStyle.None;
            root.Add(_relationOverlay);
        }

        private void BuildRespawnModal(VisualElement root)
        {
            _respawnOverlay = MakeDimOverlay();
            var panel = MakePanel(360, 160);
            panel.style.alignItems = Align.Center;
            panel.style.justifyContent = Justify.Center;
            panel.Add(MakeLabel("BẠN ĐÃ TRỌNG THƯƠNG!", 18, CuuThienPalette.AccentCrimson, FontStyle.Bold));
            var btn = MakeBtn("Hồi Sinh Tại Thanh Vân Trấn", () => _world.RespawnHero());
            btn.style.marginTop = 14;
            panel.Add(btn);
            _respawnOverlay.Add(panel);
            _respawnOverlay.style.display = DisplayStyle.None;
            root.Add(_respawnOverlay);
        }

        private void BuildCharacterCreateModal(VisualElement root)
        {
            _createOverlay = MakeDimOverlay();
            var card = MakePanel(580, -1);
            card.style.paddingLeft = card.style.paddingRight = 24;
            card.style.paddingTop = card.style.paddingBottom = 20;
            card.style.alignItems = Align.Center;

            card.Add(MakeLabel("CỬU THIÊN NGHỊCH MỆNH — 3D VERTICAL SLICE", 20, CuuThienPalette.AccentGold, FontStyle.Bold));
            card.Add(MakeLabel("\"Tiên không nhất định là thiện. Ma không nhất định là ác.\"", 12, CuuThienPalette.UiTextMuted));

            var nameRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center, marginTop = 14 } };
            var nameLbl = MakeLabel("Danh xưng:", 13, CuuThienPalette.UiTextPrimary, FontStyle.Bold);
            nameLbl.style.marginRight = 8;
            var nameInput = new TextField { value = "Lâm Nghịch Thiên" };
            nameInput.style.width = 240;
            nameRow.Add(nameLbl);
            nameRow.Add(nameInput);
            card.Add(nameRow);

            var summaryLbl = MakeLabel("", 12, CuuThienPalette.AccentCyan);
            summaryLbl.style.marginTop = 10;
            summaryLbl.style.whiteSpace = WhiteSpace.Normal;

            void UpdateSummary() =>
                summaryLbl.text = $"Giới tính: {(_pickFemale ? "Nữ" : "Nam")}  •  Xuất thân: {CuuThienLore.OriginName(_pickOrigin)}  •  Vai trò: {CuuThienLore.RoleName(_pickRole)}\n{CuuThienLore.OriginDesc(_pickOrigin)}";

            var genderRow = new VisualElement { style = { flexDirection = FlexDirection.Row, marginTop = 10 } };
            genderRow.Add(MakeBtn("Nam", () => { _pickFemale = false; UpdateSummary(); }));
            genderRow.Add(MakeBtn("Nữ", () => { _pickFemale = true; UpdateSummary(); }));
            card.Add(genderRow);

            card.Add(MakeLabel("Chọn Xuất Thân (6 tuyến mở đầu Canon 1.0):", 12, CuuThienPalette.AccentGold, FontStyle.Bold));
            var originRow = new VisualElement { style = { flexDirection = FlexDirection.Row, flexWrap = Wrap.Wrap, justifyContent = Justify.Center, marginTop = 4 } };
            foreach (OriginType o in System.Enum.GetValues(typeof(OriginType)))
            {
                OriginType cap = o;
                var b = MakeBtn(CuuThienLore.OriginName(cap), () => { _pickOrigin = cap; UpdateSummary(); });
                b.style.marginBottom = 4;
                originRow.Add(b);
            }
            card.Add(originRow);

            card.Add(MakeLabel("Chọn Vai Trò Chiến Đấu Ban Đầu (5 hướng):", 12, CuuThienPalette.AccentGold, FontStyle.Bold));
            var roleRow = new VisualElement { style = { flexDirection = FlexDirection.Row, flexWrap = Wrap.Wrap, justifyContent = Justify.Center, marginTop = 4 } };
            foreach (CombatRole r in System.Enum.GetValues(typeof(CombatRole)))
            {
                CombatRole cap = r;
                var b = MakeBtn(CuuThienLore.RoleName(cap), () => { _pickRole = cap; UpdateSummary(); });
                b.style.marginBottom = 4;
                roleRow.Add(b);
            }
            card.Add(roleRow);

            UpdateSummary();
            card.Add(summaryLbl);

            var startBtn = MakeBtn("BƯỚC VÀO THANH VÂN TRẤN", () =>
            {
                _world.Hero.ApplyCharacterConfig(nameInput.value, _pickFemale, _pickOrigin, _pickRole);
                _createOverlay.style.display = DisplayStyle.None;
                ShowToast("Đến trước mặt Tô Vân Ninh và bấm [F] để mở nhiệm vụ Huyết Ấn Thanh Vân!", CuuThienPalette.AccentCyan);
            });
            startBtn.style.marginTop = 16;
            startBtn.style.height = 40;
            startBtn.style.width = 280;
            startBtn.style.backgroundColor = CuuThienPalette.AccentGold;
            startBtn.style.color = CuuThienPalette.ShadowMist;
            startBtn.style.unityFontStyleAndWeight = FontStyle.Bold;
            card.Add(startBtn);

            _createOverlay.Add(card);
            _createOverlay.style.display = DisplayStyle.Flex;
            root.Add(_createOverlay);
        }

        private void ShowDialogue(string speaker, string body, bool showMoralChoices)
        {
            _dlgSpeakerLbl.text = speaker;
            _dlgBodyLbl.text = body;
            _moralChoicesRow.style.display = showMoralChoices ? DisplayStyle.Flex : DisplayStyle.None;
            _dlgCloseBtn.style.display = showMoralChoices ? DisplayStyle.None : DisplayStyle.Flex;
            _dialogueOverlay.style.display = DisplayStyle.Flex;
        }

        private void ChooseMoral(MoralChoiceType choice)
        {
            _dialogueOverlay.style.display = DisplayStyle.None;
            _world.ApplyMoralChoice(choice);
        }

        private void RefreshHud()
        {
            if (_world == null || _world.Hero == null || _heroLbl == null) return;
            var h = _world.Hero;
            _heroLbl.text = $"{h.heroName} ({CuuThienLore.RoleName(h.combatRole)} • {CuuThienLore.OriginName(h.origin)})";
            _realmLbl.text = $"Cảnh Giới: {CuuThienLore.FormatRealm(h.realmMajor, h.realmMinor)}";
            _currencyLbl.text = $"Bạc: {h.silverGold:N0}  |  Danh vọng Chính Đạo: {h.sectReputation}";

            SetBar(_hpFill, _hpTxt, h.currentHp, h.maxHp, "Sinh Lực");
            SetBar(_mpFill, _mpTxt, Mathf.FloorToInt(h.currentMp), Mathf.FloorToInt(h.maxMp), "Linh Lực");
            SetBar(_qiFill, _qiTxt, h.currentQi, h.requiredQi, h.CanBreakthrough ? "SẴN SÀNG ĐỘ KIẾP [B]" : "Linh Khí");

            if (_skill1Btn != null)
            {
                string s1 = CuuThien.Player.Hero3DController.GetSkill1Name(h.combatRole);
                _skill1Btn.text = h.SkillCooldowns[0] > 0.05f ? $"[1] {h.SkillCooldowns[0]:0.0}s" : $"[1] {s1}";
            }
            if (_skill2Btn != null)
                _skill2Btn.text = h.SkillCooldowns[1] > 0.05f ? $"[2] {h.SkillCooldowns[1]:0.0}s" : "[2] Huyết Ảnh Bộ";
            if (_skill3Btn != null)
                _skill3Btn.text = h.SkillCooldowns[2] > 0.05f ? $"[3] {h.SkillCooldowns[2]:0.0}s" : "[3] Cửu Thiên Trận";

            if (_breakthroughBtn != null)
            {
                _breakthroughBtn.style.borderTopColor = _breakthroughBtn.style.borderBottomColor =
                    _breakthroughBtn.style.borderLeftColor = _breakthroughBtn.style.borderRightColor =
                    h.CanBreakthrough ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextMuted;
            }
        }

        private void RefreshQuestTracker()
        {
            if (_questBodyLbl == null || _world == null) return;
            _questBodyLbl.text = _world.QuestStep switch
            {
                HuyetAnStep.TalkToVanNinh => "• Gặp nữ kiếm tu Tô Vân Ninh tại Quảng trường Thanh Vân Trấn (bấm [F]).",
                HuyetAnStep.InvestigateClues => $"• Điều tra 3 Huyết Ấn đỏ quanh Thanh Vân Trấn & Cầu Suối Linh ({_world.CluesFound}/3).",
                HuyetAnStep.DefeatSectBoss => "• Tiến lên Đàn Pháp Linh Mạch phía Bắc, đánh bại Thủ Lĩnh Tông Môn [BOSS].",
                HuyetAnStep.MakeMoralChoice => "• Quay về Quảng trường gặp Tô Vân Ninh để quyết định chân tướng (3 kết cục).",
                _ => $"• Hoàn thành Huyết Ấn Thanh Vân!\n• Lựa chọn của bạn: {_world.FinalChoice}\n• Tiếp tục tu luyện đánh quái và Độ Kiếp [B] lên Trúc Cơ / Kim Đan!"
            };
        }

        private void RefreshRelationModal()
        {
            var r = _world.ToVanNinhRelation;
            string mems = string.Join("\n  - ", r.KyNiem);
            _relationBodyLbl.text =
                $"{r.NpcName} — {r.Title}\n\n" +
                $"• Thiện cảm: {r.ThienCam}   |   • Tin tưởng: {r.TinTuong}\n" +
                $"• Kính trọng: {r.KinhTrong}   |   • Oán hận: {r.OanHan}\n" +
                $"• Nhân quả định mệnh: {r.NhanQua}\n\n" +
                $"Kỷ niệm đã trải qua:\n  - {mems}";
        }

        private void ShowToast(string msg, Color col)
        {
            if (_toastLbl == null) return;
            _toastLbl.text = msg;
            _toastLbl.style.color = col;
            _toastLbl.style.display = DisplayStyle.Flex;
            _toastTimer = 4.5f;
        }

        private static void SetBar(VisualElement fill, Label txt, int cur, int max, string label)
        {
            float pct = max > 0 ? Mathf.Clamp01((float)cur / max) * 100f : 0f;
            if (fill != null) fill.style.width = Length.Percent(pct);
            if (txt != null) txt.text = $"{label}: {cur:N0} / {max:N0}";
        }

        private static VisualElement MakeBar(Color col, out VisualElement fill, out Label txt)
        {
            var track = new VisualElement();
            track.style.height = 20;
            track.style.marginTop = 4;
            track.style.justifyContent = Justify.Center;
            track.style.backgroundColor = CuuThienPalette.ShadowMist;
            ApplyBorder(track, 1, CuuThienPalette.HeroSecondary, 5);
            track.style.overflow = Overflow.Hidden;

            fill = new VisualElement();
            fill.style.position = Position.Absolute;
            fill.style.left = fill.style.top = 0;
            fill.style.height = Length.Percent(100);
            fill.style.width = Length.Percent(100);
            fill.style.backgroundColor = col;
            track.Add(fill);

            txt = MakeLabel("", 11, CuuThienPalette.UiTextPrimary, FontStyle.Bold);
            txt.style.marginLeft = 8;
            txt.style.unityTextAlign = TextAnchor.MiddleLeft;
            track.Add(txt);
            return track;
        }

        private static VisualElement MakeDimOverlay()
        {
            var ov = new VisualElement();
            ov.style.position = Position.Absolute;
            ov.style.left = ov.style.right = ov.style.top = ov.style.bottom = 0;
            ov.style.backgroundColor = CuuThienPalette.UiOverlayDim;
            ov.style.alignItems = Align.Center;
            ov.style.justifyContent = Justify.Center;
            return ov;
        }

        private static VisualElement MakePanel(float w, float h)
        {
            var p = new VisualElement();
            if (w > 0) p.style.width = w;
            if (h > 0) p.style.height = h;
            p.style.backgroundColor = CuuThienPalette.UiPanelBg;
            ApplyBorder(p, 2, CuuThienPalette.AccentGold, 10);
            return p;
        }

        private static Label MakeLabel(string text, int size, Color col, FontStyle style = FontStyle.Normal)
        {
            var l = new Label(text);
            l.style.fontSize = size;
            l.style.color = col;
            l.style.unityFontStyleAndWeight = style;
            return l;
        }

        private static Button MakeBtn(string text, System.Action onClick)
        {
            var b = new Button(onClick) { text = text };
            b.style.backgroundColor = CuuThienPalette.UiButtonBg;
            b.style.color = CuuThienPalette.UiTextPrimary;
            b.style.fontSize = 11;
            b.style.marginRight = 5;
            b.style.paddingLeft = b.style.paddingRight = 9;
            b.style.paddingTop = b.style.paddingBottom = 6;
            ApplyBorder(b, 1, CuuThienPalette.AccentGold, 6);
            return b;
        }

        private static void ApplyBorder(VisualElement el, float width, Color col, float radius)
        {
            el.style.borderTopWidth = el.style.borderBottomWidth = el.style.borderLeftWidth = el.style.borderRightWidth = width;
            el.style.borderTopColor = el.style.borderBottomColor = el.style.borderLeftColor = el.style.borderRightColor = col;
            el.style.borderTopLeftRadius = el.style.borderTopRightRadius = el.style.borderBottomLeftRadius = el.style.borderBottomRightRadius = radius;
        }
    }
}
