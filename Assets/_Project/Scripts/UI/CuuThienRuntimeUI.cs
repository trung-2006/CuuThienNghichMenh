using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;
using CuuThien.Core;
using CuuThien.Player;
using CuuThien.VFX;
using CuuThien.World;

namespace CuuThien.UI
{
    /// <summary>
    /// Authentic Tu Tiên / Tiên Hiệp UI Toolkit Interface for "Cửu Thiên Nghịch Mệnh":
    /// - Ornate Gold & Deep-Jade Filigree Frames (Painter2D Hồi Văn Cổ Phong corner brackets + double border)
    /// - 3-Column Character Creation & Profile Screen (Tạo Đạo Hữu / Đạo Quả & Trang Bị / Đài Sen / Radar 6 chỉ số)
    /// - Tu Tiên Top-Left Khí Hải Frame (Circular Bagua Portrait + Chiến Lực + Cảnh Giới + Huyết/Chân Nguyên/Tu Vi bars)
    /// - Top-Right Quest Scroll + Live Painter2D Mini-Map (Thanh Vân Trấn • Cầu Suối Linh • Đàn Pháp Boss)
    /// - Bottom Circular Skill Medallion Bar ([LMB], [1], [2], [3], central pulsing [B] Độ Kiếp Lotus, [Tab], [C], [N])
    /// - Branching Moral Choice Dialogue & 6-Axis NPC Relationship Scroll
    /// </summary>
    [RequireComponent(typeof(UIDocument))]
    public class CuuThienRuntimeUI : MonoBehaviour
    {
        [SerializeField] private PanelSettings fallbackPanelSettings;
        [SerializeField] private Font vietnameseFont;

        private UIDocument _doc;
        private ICuuThienWorld _world;
        private bool _is2DMode;

        // Gameplay HUD containers
        private VisualElement _hudTopLeft, _hudTopRight, _hudBottomBar;
        private VisualElement _hpFill, _mpFill, _qiFill;
        private Label _heroLbl, _roleSealLbl, _combatPowerLbl, _realmBadgeLbl, _realmLbl, _currencyLbl, _hpTxt, _mpTxt, _qiTxt;
        private Label _questTitleLbl, _questBodyLbl, _interactPromptLbl, _toastLbl;
        private VisualElement _miniMapCanvas;
        private VisualElement _baguaRing;
        private Vector2 _lastMiniMapPos = new(-999f, -999f);
        private bool _uiBuilt;

        // Circular Skill Medallion buttons & cooldown overlays
        private Button _basicBtn, _skill1Btn, _skill2Btn, _skill3Btn, _breakthroughBtn;
        private Button _autoBtn;
        private ScrollView _chatScroll;
        private float _chatTimer = 5f;
        private float _rewardReadyAt;
        private int _chatLineCount;
        private VisualElement _skill1Glyph, _breakthroughRing;
        private Label _skill1NameLbl, _skill1CdLbl, _skill2CdLbl, _skill3CdLbl, _breakSubLbl;
        private CombatRole _lastHudRole = (CombatRole)(-1);

        // Modals
        private VisualElement _showcaseOverlay, _leftCreatePanel, _rightProfilePanel, _bottomShowcaseBar;
        private VisualElement _dialogueOverlay, _relationOverlay, _respawnOverlay, _moralChoicesRow;
        private Button _dlgCloseBtn;
        private Label _dlgSpeakerLbl, _dlgBodyLbl, _relationBodyLbl;

        // Character Creation & Profile live widgets
        private TextField _nameInput;
        private Button _maleBtn, _femaleBtn, _autoRotateBtn, _presetBtn, _enterOrCloseBtn;
        private readonly Dictionary<CombatRole, Button> _roleBtns = new();
        private readonly Dictionary<OriginType, Button> _originBtns = new();
        private VisualElement _createPortraitImg, _hudPortraitImg, _dlgPortraitImg, _relPortraitImg;
        private Label _classNameLbl, _difficultyLbl, _roleTagLbl, _originDetailLbl, _model3dStatusLbl;
        private Label _eqWeaponLbl, _eqArmorLbl, _eqPendantLbl, _eqRelicLbl, _eqHeartLbl;
        private VisualElement _eqWeaponTile;
        private Label _lotusRealmLbl, _lotusSubLbl;
        private VisualElement _lotusCanvas, _radarCanvas;
        private readonly VisualElement[] _statBarFills = new VisualElement[5];
        private readonly Label[] _statBarValLbls = new Label[5];
        private readonly Dictionary<string, Texture2D> _portraitCache = new();

        // State
        private bool _isCreationFlow = true;
        private bool _isProfileOpen;
        private bool _pickFemale;
        private OriginType _pickOrigin = OriginType.TanTu;
        private CombatRole _pickRole = CombatRole.KiemTu;
        private int _pickPreset;
        private float _toastTimer;
        private bool _draggingHero;
        private Vector2 _lastDragPos;
        private float[] _currentRadarValues = { 0.86f, 0.56f, 0.90f, 0.72f, 0.92f, 0.62f };
        private float _lotusProgress = 0.25f;

        // Tu Tiên Cổ Phong Palette
        private static readonly Color JadeObsidian = new(0.045f, 0.068f, 0.098f, 0.93f);
        private static readonly Color JadeCardDark = new(0.032f, 0.048f, 0.072f, 0.90f);
        private static readonly Color GoldTrim = new(0.86f, 0.68f, 0.31f, 0.94f);
        private static readonly Color GoldHairline = new(0.78f, 0.60f, 0.25f, 0.48f);
        private static readonly Color GoldGlowBg = new(0.32f, 0.22f, 0.08f, 0.94f);
        private static readonly Color JadeSlotBg = new(0.065f, 0.095f, 0.135f, 0.96f);
        private static readonly Color SealCrimson = new(0.56f, 0.13f, 0.16f, 0.95f);

        private void Start() => TryBuildUi();

        private void TryBuildUi()
        {
            if (_uiBuilt) return;
            _doc = GetComponent<UIDocument>();
            _world = (ICuuThienWorld)ThanhVanTran2DWorld.Instance ?? ThanhVanTranWorld.Instance;
            _is2DMode = ThanhVanTran2DWorld.Instance != null;
            if (_doc == null || _world == null || _world.HeroEntity == null) return;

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
            _world.HeroEntity.OnStatsUpdated += OnHeroStatsChanged;

            OpenShowcase(creationMode: true);
            RefreshQuestTracker();
            RefreshHud();
            _uiBuilt = true;
        }

        private void OnHeroStatsChanged()
        {
            RefreshHud();
            if (_showcaseOverlay != null && _showcaseOverlay.style.display == DisplayStyle.Flex)
                RefreshShowcasePanel();
        }

        private void Update()
        {
            if (!_uiBuilt)
            {
                TryBuildUi();
                if (!_uiBuilt) return;
            }
            if (_world == null || _world.HeroEntity == null || _showcaseOverlay == null) return;

            bool showcaseOpen = _showcaseOverlay.style.display == DisplayStyle.Flex;
            bool dlgOpen = _dialogueOverlay.style.display == DisplayStyle.Flex;
            bool relOpen = _relationOverlay.style.display == DisplayStyle.Flex;

            if (!_isCreationFlow)
            {
                if (Input.GetKeyDown(KeyCode.C) && !dlgOpen)
                {
                    if (_isProfileOpen) CloseShowcaseToGameplay();
                    else OpenShowcase(creationMode: false);
                    showcaseOpen = _showcaseOverlay.style.display == DisplayStyle.Flex;
                }
                if (Input.GetKeyDown(KeyCode.T) && !dlgOpen && !showcaseOpen) ToggleAutoBattle();
                if (Input.GetKeyDown(KeyCode.N) && !dlgOpen && !showcaseOpen)
                {
                    bool show = !relOpen;
                    _relationOverlay.style.display = show ? DisplayStyle.Flex : DisplayStyle.None;
                    if (show) RefreshRelationModal();
                    relOpen = show;
                }
                if (Input.GetKeyDown(KeyCode.Escape))
                {
                    if (_isProfileOpen) CloseShowcaseToGameplay();
                    if (dlgOpen && _moralChoicesRow.style.display != DisplayStyle.Flex) _dialogueOverlay.style.display = DisplayStyle.None;
                    _relationOverlay.style.display = DisplayStyle.None;
                }
            }

            _world.HeroEntity.InputBlockedByUi = showcaseOpen || dlgOpen || relOpen || !_world.HeroEntity.IsAlive;
            _respawnOverlay.style.display = !showcaseOpen && !_world.HeroEntity.IsAlive ? DisplayStyle.Flex : DisplayStyle.None;

            DisplayStyle hudVis = showcaseOpen ? DisplayStyle.None : DisplayStyle.Flex;
            _hudTopLeft.style.display = hudVis;
            _hudTopRight.style.display = hudVis;
            _hudBottomBar.style.display = hudVis;

            string interactLabel = _world.NearestInteractLabel;
            if (!showcaseOpen && !dlgOpen && !relOpen && !string.IsNullOrEmpty(interactLabel))
            {
                _interactPromptLbl.text = interactLabel;
                _interactPromptLbl.style.display = DisplayStyle.Flex;
            }
            else _interactPromptLbl.style.display = DisplayStyle.None;

            RefreshHud();

            _chatTimer -= Time.deltaTime;
            if (_chatTimer <= 0f && !_isCreationFlow)
            {
                _chatTimer = UnityEngine.Random.Range(8f, 16f);
                string[] who = { "Nghiêm Dũng", "HuynhVũ", "Long Nữ", "Mạc Tuyết", "Thanh Phong", "Đông Hải" };
                string[] msg =
                {
                    "Ai đi đánh Thủ Lĩnh Huyền Thiên cùng không?",
                    "Huyết Ấn ở cầu Suối Linh sáng đỏ lắm, đừng bỏ sót nhé.",
                    "Treo máy [T] đánh Yêu Thú Trúc Lâm cho nhanh độ kiếp!",
                    "Bán Huyết Sát Đao, cần thì nhắn riêng.",
                    "Ai biết Tô Vân Ninh thật sự là ai không?"
                };
                AddChat("Thế Giới", who[UnityEngine.Random.Range(0, who.Length)], msg[UnityEngine.Random.Range(0, msg.Length)], new Color(0.45f, 0.85f, 1f));
            }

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
            BuildThreeColumnShowcaseUI(root);
        }

        // =========================================================================
        // 3-COLUMN TU TIÊN CHARACTER CREATION & PROFILE UI
        // =========================================================================

        private void BuildThreeColumnShowcaseUI(VisualElement root)
        {
            _showcaseOverlay = new VisualElement();
            _showcaseOverlay.style.position = Position.Absolute;
            _showcaseOverlay.style.left = _showcaseOverlay.style.right = _showcaseOverlay.style.top = _showcaseOverlay.style.bottom = 0;
            _showcaseOverlay.style.flexDirection = FlexDirection.Row;
            _showcaseOverlay.style.justifyContent = Justify.SpaceBetween;
            _showcaseOverlay.style.paddingLeft = _showcaseOverlay.style.paddingRight = 14;
            _showcaseOverlay.style.paddingTop = 14;
            _showcaseOverlay.style.paddingBottom = 14;
            _showcaseOverlay.style.backgroundColor = Color.clear;

            _leftCreatePanel = BuildLeftCreationPanel();
            _showcaseOverlay.Add(_leftCreatePanel);

            var centerStage = new VisualElement();
            centerStage.style.flexGrow = 1;
            centerStage.style.justifyContent = Justify.SpaceBetween;
            centerStage.style.alignItems = Align.Center;
            centerStage.style.paddingLeft = centerStage.style.paddingRight = 10;

            var titleBanner = new VisualElement { style = { alignItems = Align.Center, marginTop = 2 } };
            titleBanner.pickingMode = PickingMode.Ignore;
            var mainTitle = MakeLabel("CỬU THIÊN NGHỊCH MỆNH", 21, CuuThienPalette.AccentGold, FontStyle.Bold);
            mainTitle.style.letterSpacing = 3;
            var subTitle = MakeLabel(_is2DMode
                ? "Thanh Vân Trấn • Kéo chuột hoặc bấm Xoay xem Mặt Trước / Sau"
                : "Thanh Vân Trấn • Kéo chuột giữa màn hình xoay 360°", 11, CuuThienPalette.UiTextMuted);
            subTitle.style.marginTop = 2;
            titleBanner.Add(mainTitle);
            titleBanner.Add(subTitle);
            centerStage.Add(titleBanner);

            var dragZone = new VisualElement { style = { flexGrow = 1, width = Length.Percent(100) } };
            dragZone.RegisterCallback<PointerDownEvent>(e =>
            {
                if (e.button == 0 || e.button == 1)
                {
                    _draggingHero = true;
                    _lastDragPos = e.position;
                    dragZone.CapturePointer(e.pointerId);
                }
            });
            dragZone.RegisterCallback<PointerMoveEvent>(e =>
            {
                if (!_draggingHero || _world?.HeroEntity == null) return;
                float dx = e.position.x - _lastDragPos.x;
                _lastDragPos = e.position;
                _world.HeroEntity.ShowcaseYaw -= dx * 0.65f;
            });
            dragZone.RegisterCallback<PointerUpEvent>(e =>
            {
                if (_draggingHero)
                {
                    _draggingHero = false;
                    dragZone.ReleasePointer(e.pointerId);
                }
            });
            centerStage.Add(dragZone);

            _bottomShowcaseBar = BuildBottomShowcaseToolbar();
            centerStage.Add(_bottomShowcaseBar);
            _showcaseOverlay.Add(centerStage);

            _rightProfilePanel = BuildRightProfilePanel();
            _showcaseOverlay.Add(_rightProfilePanel);

            root.Add(_showcaseOverlay);
        }

        private VisualElement BuildLeftCreationPanel()
        {
            var panel = MakeTuTienPanel(340, -1, 12);
            panel.style.justifyContent = Justify.SpaceBetween;

            var hdr = MakeScrollHeader("◆  TẠO ĐẠO HỮU  ◆", "CHỌN HƯỚNG TU & XUẤT THÂN");
            panel.Add(hdr);

            var body = new VisualElement { style = { flexDirection = FlexDirection.Row, flexGrow = 1 } };

            // Left vertical rail: 5 Cultivation Paths
            var roleRail = new VisualElement { style = { width = 92, marginRight = 10, justifyContent = Justify.SpaceBetween } };
            _roleBtns.Clear();
            foreach (CombatRole r in Enum.GetValues(typeof(CombatRole)))
            {
                CombatRole cap = r;
                var rb = new Button(() =>
                {
                    _pickRole = cap;
                    ApplyLivePreview(playBurst: true);
                });
                rb.style.height = 64;
                rb.style.marginBottom = 5;
                rb.style.paddingLeft = rb.style.paddingRight = 4;
                rb.style.paddingTop = rb.style.paddingBottom = 4;
                rb.style.backgroundColor = JadeSlotBg;
                rb.style.color = CuuThienPalette.UiTextPrimary;
                rb.style.whiteSpace = WhiteSpace.Normal;
                rb.style.unityTextAlign = TextAnchor.MiddleCenter;
                rb.style.fontSize = 11;
                rb.style.unityFontStyleAndWeight = FontStyle.Bold;
                rb.text = $"{CuuThienLore.RoleSymbol(cap)}\n{CuuThienLore.RoleName(cap)}";
                ApplyBorder(rb, 1.5f, GoldTrim, 8);
                _roleBtns[cap] = rb;
                roleRail.Add(rb);
            }
            body.Add(roleRail);

            var rightCol = new VisualElement { style = { flexGrow = 1, justifyContent = Justify.SpaceBetween } };

            // Gender Switcher
            var genderRow = new VisualElement { style = { flexDirection = FlexDirection.Row, marginBottom = 6 } };
            _maleBtn = MakeSegmentBtn("♂ NAM", () => { _pickFemale = false; ApplyLivePreview(playBurst: true); });
            _maleBtn.style.flexBasis = 0;
            _maleBtn.style.marginRight = 6;
            _femaleBtn = MakeSegmentBtn("♀ NỮ", () => { _pickFemale = true; ApplyLivePreview(playBurst: true); });
            _femaleBtn.style.flexBasis = 0;
            _femaleBtn.style.marginRight = 0;
            genderRow.Add(_maleBtn);
            genderRow.Add(_femaleBtn);
            rightCol.Add(genderRow);

            // 6 Circular Bagua Origin Emblems
            var originTitle = MakeLabel("LỤC ĐẠI XUẤT THÂN", 10, CuuThienPalette.AccentGold, FontStyle.Bold);
            originTitle.style.unityTextAlign = TextAnchor.MiddleCenter;
            originTitle.style.marginBottom = 5;
            rightCol.Add(originTitle);

            var originGrid = new VisualElement
            {
                style = { flexDirection = FlexDirection.Row, flexWrap = Wrap.Wrap, justifyContent = Justify.SpaceBetween, marginBottom = 6 }
            };
            _originBtns.Clear();
            foreach (OriginType o in Enum.GetValues(typeof(OriginType)))
            {
                OriginType cap = o;
                var ob = new Button(() =>
                {
                    _pickOrigin = cap;
                    ApplyLivePreview(playBurst: false);
                });
                ob.style.width = 68;
                ob.style.height = 54;
                ob.style.marginBottom = 5;
                ob.style.backgroundColor = JadeSlotBg;
                ob.style.color = CuuThienPalette.UiTextPrimary;
                ob.style.fontSize = 10;
                ob.style.whiteSpace = WhiteSpace.Normal;
                ob.style.unityTextAlign = TextAnchor.MiddleCenter;
                ob.text = $"{CuuThienLore.OriginShortSymbol(cap)}\n{ShortOriginLabel(cap)}";
                ApplyBorder(ob, 1.5f, GoldTrim, 22);
                _originBtns[cap] = ob;
                originGrid.Add(ob);
            }
            rightCol.Add(originGrid);

            // Spec Card + Real Painted Portrait
            var infoCard = new VisualElement
            {
                style =
                {
                    backgroundColor = JadeCardDark,
                    paddingLeft = 8, paddingRight = 8, paddingTop = 8, paddingBottom = 8,
                    marginBottom = 6
                }
            };
            ApplyBorder(infoCard, 1f, GoldHairline, 6);

            var topInfoRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center } };
            _createPortraitImg = MakePortraitFrame(64, circular: true);
            _createPortraitImg.style.marginRight = 8;
            var specCol = new VisualElement { style = { flexGrow = 1 } };

            _classNameLbl = MakeLabel("PHÁI: KIẾM TU", 12, CuuThienPalette.AccentGold, FontStyle.Bold);
            _difficultyLbl = MakeLabel("ĐỘ KHÓ: ★★★★☆", 11, CuuThienPalette.AccentGold);
            _difficultyLbl.style.marginTop = 2;
            _roleTagLbl = MakeLabel("CẬN CHIẾN DPS / KIẾM KHÍ", 9, CuuThienPalette.AccentCyan, FontStyle.Bold);
            _roleTagLbl.style.marginTop = 2;
            _roleTagLbl.style.whiteSpace = WhiteSpace.Normal;
            _model3dStatusLbl = MakeLabel("Sprite 2D: Sẵn sàng", 9, CuuThienPalette.UiTextMuted);
            _model3dStatusLbl.style.marginTop = 2;

            specCol.Add(_classNameLbl);
            specCol.Add(_difficultyLbl);
            specCol.Add(_roleTagLbl);
            specCol.Add(_model3dStatusLbl);
            topInfoRow.Add(_createPortraitImg);
            topInfoRow.Add(specCol);

            _originDetailLbl = MakeLabel("", 10, CuuThienPalette.UiTextMuted);
            _originDetailLbl.style.marginTop = 5;
            _originDetailLbl.style.whiteSpace = WhiteSpace.Normal;

            infoCard.Add(topInfoRow);
            infoCard.Add(_originDetailLbl);
            rightCol.Add(infoCard);

            // Daoist Title Input
            var nameBox = new VisualElement();
            var nameLbl = MakeLabel("ĐẠO HIỆU TU SĨ:", 10, CuuThienPalette.AccentGold, FontStyle.Bold);
            nameLbl.style.marginBottom = 3;
            _nameInput = new TextField { value = "Lâm Nghịch Thiên" };
            _nameInput.style.height = 28;
            _nameInput.style.fontSize = 12;
            _nameInput.style.backgroundColor = JadeSlotBg;
            _nameInput.style.color = CuuThienPalette.UiTextPrimary;
            nameBox.Add(nameLbl);
            nameBox.Add(_nameInput);
            rightCol.Add(nameBox);

            body.Add(rightCol);
            panel.Add(body);
            return panel;
        }

        private VisualElement BuildBottomShowcaseToolbar()
        {
            var bar = MakeTuTienPanel(-1, -1, 8);
            bar.style.flexDirection = FlexDirection.Row;
            bar.style.flexWrap = Wrap.Wrap;
            bar.style.justifyContent = Justify.Center;
            bar.style.alignItems = Align.Center;
            bar.style.maxWidth = 370;

            bar.Add(MakeBtn("◄ Xoay Trái", () => { if (_world?.HeroEntity != null) _world.HeroEntity.ShowcaseYaw -= _is2DMode ? 120f : 45f; }));
            _autoRotateBtn = MakeBtn("Tự Xoay: Tắt", () =>
            {
                if (_world?.HeroEntity == null) return;
                _world.HeroEntity.AutoRotateShowcase = !_world.HeroEntity.AutoRotateShowcase;
                _autoRotateBtn.text = _world.HeroEntity.AutoRotateShowcase ? "Tự Xoay: Bật" : "Tự Xoay: Tắt";
            });
            bar.Add(_autoRotateBtn);
            bar.Add(MakeBtn("Xoay Phải ►", () => { if (_world?.HeroEntity != null) _world.HeroEntity.ShowcaseYaw += _is2DMode ? 120f : 45f; }));

            bar.Add(MakeBtn("Thu −", () =>
            {
                if (_world?.HeroEntity != null)
                    _world.HeroEntity.ShowcaseZoom = Mathf.Clamp(_world.HeroEntity.ShowcaseZoom + 0.45f, 2.2f, 5.4f);
            }));
            bar.Add(MakeBtn("Phóng +", () =>
            {
                if (_world?.HeroEntity != null)
                    _world.HeroEntity.ShowcaseZoom = Mathf.Clamp(_world.HeroEntity.ShowcaseZoom - 0.45f, 2.2f, 5.4f);
            }));

            _presetBtn = MakeBtn("Tiên Y: Thanh Vân", () =>
            {
                _pickPreset = (_pickPreset + 1) % 4;
                if (_isCreationFlow) ApplyLivePreview(playBurst: true);
                else if (_world?.HeroEntity != null)
                {
                    _world.HeroEntity.AppearancePreset = _pickPreset;
                    _world.HeroEntity.RebuildCharacterVisuals();
                    RefreshShowcasePanel();
                }
            });
            bar.Add(_presetBtn);

            var skillTestBtn = MakeBtn(_is2DMode ? "★ Thử Chiêu 2D" : "★ Thử Chiêu 3D", () => _world?.HeroEntity?.TriggerShowcaseSkillPreview());
            skillTestBtn.style.marginRight = 0;
            skillTestBtn.style.borderTopColor = skillTestBtn.style.borderBottomColor =
                skillTestBtn.style.borderLeftColor = skillTestBtn.style.borderRightColor = CuuThienPalette.AccentCyan;
            bar.Add(skillTestBtn);

            return bar;
        }

        private VisualElement BuildRightProfilePanel()
        {
            var outer = new VisualElement { style = { width = 354, justifyContent = Justify.SpaceBetween } };

            var panel = MakeTuTienPanel(354, -1, 12);
            panel.style.flexGrow = 1;

            panel.Add(MakeScrollHeader("HỒ SƠ ĐẠO QUẢ", "◆  PHÁP BẢO & LINH CĂN  ◆"));

            var body = new VisualElement { style = { flexDirection = FlexDirection.Row, flexGrow = 1 } };

            var equipCol = new VisualElement { style = { width = 106, marginRight = 10, justifyContent = Justify.SpaceBetween } };
            var eqHeader = MakeLabel("TRANG BỊ", 10, CuuThienPalette.AccentGold, FontStyle.Bold);
            eqHeader.style.unityTextAlign = TextAnchor.MiddleCenter;
            eqHeader.style.marginBottom = 3;
            equipCol.Add(eqHeader);

            equipCol.Add(MakeEquipSlot("BẢN MỆNH", 0, out _eqWeaponLbl, out _eqWeaponTile));
            equipCol.Add(MakeEquipSlot("TIÊN BÀO", 1, out _eqArmorLbl, out _));
            equipCol.Add(MakeEquipSlot("NGỌC BỘI", 2, out _eqPendantLbl, out _));
            equipCol.Add(MakeEquipSlot("PHÁP BẢO", 3, out _eqRelicLbl, out _));
            equipCol.Add(MakeEquipSlot("KIẾM TÂM", 4, out _eqHeartLbl, out _));
            body.Add(equipCol);

            var statsCol = new VisualElement { style = { flexGrow = 1, justifyContent = Justify.SpaceBetween } };

            var realmBox = new VisualElement { style = { alignItems = Align.Center } };
            realmBox.Add(MakeLabel("ĐÀI SEN CẢNH GIỚI", 10, CuuThienPalette.AccentGold, FontStyle.Bold));

            _lotusCanvas = new VisualElement { style = { width = 110, height = 110, marginTop = 2, marginBottom = 2 } };
            _lotusCanvas.generateVisualContent += DrawGoldenLotusGauge;
            realmBox.Add(_lotusCanvas);

            _lotusRealmLbl = MakeLabel("Luyện Thể • Sơ Kỳ", 12, CuuThienPalette.AccentGold, FontStyle.Bold);
            _lotusSubLbl = MakeLabel("Linh Khí: 0 / 100", 10, CuuThienPalette.UiTextMuted);
            realmBox.Add(_lotusRealmLbl);
            realmBox.Add(_lotusSubLbl);
            statsCol.Add(realmBox);

            var radarBox = new VisualElement { style = { alignItems = Align.Center, marginTop = 3 } };
            radarBox.Add(MakeLabel("LỤC MẠCH THUỘC TÍNH", 10, CuuThienPalette.AccentGold, FontStyle.Bold));

            _radarCanvas = new VisualElement { style = { width = 166, height = 132, marginTop = 2 } };
            _radarCanvas.generateVisualContent += DrawHexStatRadar;
            AddRadarAxisTag(_radarCanvas, "CÔNG", 64, 0);
            AddRadarAxisTag(_radarCanvas, "THỦ", 132, 30);
            AddRadarAxisTag(_radarCanvas, "THÂN", 128, 90);
            AddRadarAxisTag(_radarCanvas, "LINH", 66, 116);
            AddRadarAxisTag(_radarCanvas, "BẠO", 4, 90);
            AddRadarAxisTag(_radarCanvas, "KHỐNG", 0, 30);
            radarBox.Add(_radarCanvas);
            statsCol.Add(radarBox);

            var barsBox = new VisualElement { style = { marginTop = 3 } };
            string[] barNames = { "CÔNG", "THỦ", "THÂN", "BẠO", "KHỐNG" };
            for (int i = 0; i < 5; i++)
            {
                var row = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center, marginBottom = 4 } };
                var lbl = MakeLabel(barNames[i], 9, CuuThienPalette.UiTextMuted, FontStyle.Bold);
                lbl.style.width = 40;
                var track = new VisualElement { style = { flexGrow = 1, height = 7, backgroundColor = new Color(0.11f, 0.14f, 0.20f, 0.95f) } };
                ApplyBorder(track, 1f, GoldHairline, 3);
                var fill = new VisualElement { style = { height = Length.Percent(100), width = Length.Percent(70), backgroundColor = CuuThienPalette.AccentGold } };
                track.Add(fill);
                var valLbl = MakeLabel("86", 9, CuuThienPalette.UiTextPrimary);
                valLbl.style.width = 24;
                valLbl.style.unityTextAlign = TextAnchor.MiddleRight;
                row.Add(lbl);
                row.Add(track);
                row.Add(valLbl);
                barsBox.Add(row);

                _statBarFills[i] = fill;
                _statBarValLbls[i] = valLbl;
            }
            statsCol.Add(barsBox);

            body.Add(statsCol);
            panel.Add(body);
            outer.Add(panel);

            _enterOrCloseBtn = new Button(OnPrimaryShowcaseAction)
            {
                text = "◆  NHẬP THẾ TU TIÊN  ◆"
            };
            _enterOrCloseBtn.style.height = 44;
            _enterOrCloseBtn.style.marginTop = 8;
            _enterOrCloseBtn.style.backgroundColor = CuuThienPalette.AccentGold;
            _enterOrCloseBtn.style.color = new Color(0.08f, 0.05f, 0.03f, 1f);
            _enterOrCloseBtn.style.fontSize = 15;
            _enterOrCloseBtn.style.unityFontStyleAndWeight = FontStyle.Bold;
            _enterOrCloseBtn.style.letterSpacing = 1.5f;
            ApplyBorder(_enterOrCloseBtn, 2f, new Color(1f, 0.92f, 0.65f, 1f), 8);
            outer.Add(_enterOrCloseBtn);

            return outer;
        }

        private void OnPrimaryShowcaseAction()
        {
            if (_isCreationFlow)
            {
                _world.HeroEntity.ApplyCharacterConfig(_nameInput.value, _pickFemale, _pickOrigin, _pickRole, _pickPreset);
                _isCreationFlow = false;
                _isProfileOpen = false;
                _showcaseOverlay.style.display = DisplayStyle.None;
                ShowToast("Chào mừng Đạo Hữu đến Thanh Vân Trấn! Gặp Tô Vân Ninh bấm [F] • Bấm [C] mở Đạo Quả.", CuuThienPalette.AccentCyan);
            }
            else
            {
                CloseShowcaseToGameplay();
            }
        }

        private void OpenShowcase(bool creationMode)
        {
            _isCreationFlow = creationMode;
            _isProfileOpen = !creationMode;
            _showcaseOverlay.style.display = DisplayStyle.Flex;
            _leftCreatePanel.style.display = creationMode ? DisplayStyle.Flex : DisplayStyle.None;
            _enterOrCloseBtn.text = creationMode ? "◆  NHẬP THẾ TU TIÊN  ◆" : "◆  QUAY LẠI HÀNH TẨU [C]  ◆";

            if (_world?.HeroEntity != null)
            {
                if (!creationMode)
                {
                    _pickFemale = _world.HeroEntity.IsFemale;
                    _pickOrigin = _world.HeroEntity.Origin;
                    _pickRole = _world.HeroEntity.CombatRole;
                    _pickPreset = _world.HeroEntity.AppearancePreset;
                }
                _world.HeroEntity.SetShowcaseMode(true);
                if (creationMode) ApplyLivePreview(playBurst: false);
                else RefreshShowcasePanel();
            }
        }

        private void CloseShowcaseToGameplay()
        {
            _isProfileOpen = false;
            _showcaseOverlay.style.display = DisplayStyle.None;
            _world?.HeroEntity?.SetShowcaseMode(false);
        }

        private void ApplyLivePreview(bool playBurst)
        {
            if (_world?.HeroEntity != null)
                _world.HeroEntity.PreviewCharacterConfig(_pickFemale, _pickOrigin, _pickRole, _pickPreset, playBurst);
            RefreshShowcasePanel();
        }

        private void RefreshShowcasePanel()
        {
            if (_world?.HeroEntity == null) return;
            var h = _world.HeroEntity;
            CombatRole role = _isCreationFlow ? _pickRole : h.CombatRole;
            OriginType origin = _isCreationFlow ? _pickOrigin : h.Origin;
            bool female = _isCreationFlow ? _pickFemale : h.IsFemale;
            int preset = _isCreationFlow ? _pickPreset : h.AppearancePreset;
            Color roleCol = SkillVfxManager3D.GetRoleColor(role);

            foreach (var kv in _roleBtns)
            {
                bool active = kv.Key == role;
                kv.Value.style.backgroundColor = active ? GoldGlowBg : JadeSlotBg;
                kv.Value.style.color = active ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextPrimary;
                ApplyBorder(kv.Value, active ? 2.2f : 1.2f, active ? roleCol : GoldHairline, 8);
            }

            StyleSegment(_maleBtn, !female);
            StyleSegment(_femaleBtn, female);

            foreach (var kv in _originBtns)
            {
                bool active = kv.Key == origin;
                kv.Value.style.backgroundColor = active ? GoldGlowBg : JadeSlotBg;
                kv.Value.style.color = active ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextPrimary;
                ApplyBorder(kv.Value, active ? 2.2f : 1.2f, active ? CuuThienPalette.AccentGold : GoldHairline, 22);
            }

            string modelId = ExternalModelLoader3D.GetHeroModelId(role, female);
            SetPortrait(_createPortraitImg, modelId);
            if (_model3dStatusLbl != null)
            {
                if (_is2DMode)
                {
                    bool has2D = BillboardCharacter3D.HasSprites(modelId);
                    _model3dStatusLbl.text = has2D ? $"Tiên Ảnh 2D: {modelId}" : "Tiên Ảnh 2D: Chuẩn đồng phái";
                    _model3dStatusLbl.style.color = new Color(0.32f, 0.90f, 0.62f, 1f);
                }
                else
                {
                    bool hasExternal3D = Resources.Load<GameObject>("Models3D/Heroes/" + modelId) != null;
                    _model3dStatusLbl.text = hasExternal3D ? $"3D: Đã nạp {modelId}" : $"3D: Chờ {modelId}.fbx";
                    _model3dStatusLbl.style.color = hasExternal3D ? new Color(0.32f, 0.90f, 0.62f, 1f) : CuuThienPalette.UiTextMuted;
                }
            }
            _classNameLbl.text = $"PHÁI: {CuuThienLore.RoleName(role).ToUpper()} ({(female ? "NỮ" : "NAM")})";
            _difficultyLbl.text = $"ĐỘ KHÓ: {CuuThienLore.RoleDifficultyStars(role)}";
            _roleTagLbl.text = CuuThienLore.RoleCombatTag(role);
            _originDetailLbl.text = $"• Xuất thân {CuuThienLore.OriginName(origin)}: {CuuThienLore.OriginDesc(origin)}\n• Thiên phú: {CuuThienLore.OriginBonusTag(origin)}";

            if (_presetBtn != null)
                _presetBtn.text = $"Tiên Y: {CuuThienLore.AppearancePresetName(preset)}";

            _eqWeaponLbl.text = CuuThienLore.RoleWeaponName(role);
            _eqArmorLbl.text = CuuThienLore.AppearancePresetName(preset);
            _eqPendantLbl.text = origin == OriginType.DeTuTheGia ? "Thế Gia Ngọc Bội" : "Thanh Vân Ngọc Bội";
            _eqRelicLbl.text = CuuThienLore.RoleRelicName(role);
            _eqHeartLbl.text = "Mảnh Hồn Nguyên";
            if (_eqWeaponTile != null)
                ApplyBorder(_eqWeaponTile, 2f, roleCol, 8);

            _lotusRealmLbl.text = CuuThienLore.FormatRealm(h.RealmMajor, h.RealmMinor);
            int stepIdx = (int)h.RealmMajor * 4 + (int)h.RealmMinor;
            float qiFrac = h.RequiredQi > 0 ? Mathf.Clamp01((float)h.CurrentQi / h.RequiredQi) : 0f;
            _lotusProgress = _isCreationFlow ? 0.35f + (int)role * 0.10f : Mathf.Clamp01((stepIdx + qiFrac) / 16f + 0.12f);
            _lotusSubLbl.text = _isCreationFlow
                ? $"Khởi đầu Mùa 1 • Huyết Khí {h.MaxHp}"
                : $"Linh Khí: {h.CurrentQi}/{h.RequiredQi} • Bạc: {h.SilverGold:N0}";
            _lotusCanvas?.MarkDirtyRepaint();

            _currentRadarValues = CuuThienLore.GetRoleRadarStats(role, origin, h.RealmMajor, h.RealmMinor);
            _radarCanvas?.MarkDirtyRepaint();

            int[] barMap = { 0, 1, 2, 4, 5 };
            for (int i = 0; i < 5; i++)
            {
                float v = _currentRadarValues[barMap[i]];
                _statBarFills[i].style.width = Length.Percent(v * 100f);
                _statBarValLbls[i].text = Mathf.RoundToInt(v * 100f).ToString();
            }
        }

        // =========================================================================
        // AUTHENTIC TU TIÊN HUD: KHÍ HẢI PORTRAIT, QUEST SCROLL + MINI-MAP, SKILL WHEEL
        // =========================================================================

        private void BuildTopLeftHud(VisualElement root)
        {
            _hudTopLeft = MakeTuTienPanel(412, -1, 10);
            _hudTopLeft.style.position = Position.Absolute;
            _hudTopLeft.style.left = 12;
            _hudTopLeft.style.top = 12;

            var mainRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center } };

            // Left: Circular Jade/Gold Bagua Portrait + Realm Seal Pill
            var portraitWrap = new VisualElement { style = { alignItems = Align.Center, marginRight = 12 } };
            var baguaRing = new VisualElement
            {
                style =
                {
                    width = 76, height = 76,
                    alignItems = Align.Center, justifyContent = Justify.Center
                }
            };
            baguaRing.generateVisualContent += DrawBaguaPortraitRing;
            _baguaRing = baguaRing;
            _hudPortraitImg = MakePortraitFrame(64, circular: true);
            baguaRing.Add(_hudPortraitImg);
            portraitWrap.Add(baguaRing);

            _realmBadgeLbl = MakeLabel("Luyện Thể", 10, new Color(0.08f, 0.05f, 0.02f, 1f), FontStyle.Bold);
            _realmBadgeLbl.style.backgroundColor = CuuThienPalette.AccentGold;
            _realmBadgeLbl.style.paddingLeft = _realmBadgeLbl.style.paddingRight = 7;
            _realmBadgeLbl.style.paddingTop = _realmBadgeLbl.style.paddingBottom = 2;
            _realmBadgeLbl.style.marginTop = -8;
            ApplyBorder(_realmBadgeLbl, 1f, new Color(1f, 0.92f, 0.68f, 1f), 7);
            portraitWrap.Add(_realmBadgeLbl);
            mainRow.Add(portraitWrap);

            // Right: Dao Title, Role Seal, Chiến Lực, 3 Essence Bars, Currency
            var rightCol = new VisualElement { style = { flexGrow = 1 } };

            var nameLine = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center } };
            _heroLbl = MakeLabel("Lâm Nghịch Thiên", 14, CuuThienPalette.AccentGold, FontStyle.Bold);
            _roleSealLbl = MakeLabel("Kiếm Tu", 10, CuuThienPalette.UiTextPrimary, FontStyle.Bold);
            _roleSealLbl.style.backgroundColor = SealCrimson;
            _roleSealLbl.style.paddingLeft = _roleSealLbl.style.paddingRight = 6;
            _roleSealLbl.style.paddingTop = _roleSealLbl.style.paddingBottom = 2;
            ApplyBorder(_roleSealLbl, 1f, GoldTrim, 4);
            nameLine.Add(_heroLbl);
            nameLine.Add(_roleSealLbl);
            rightCol.Add(nameLine);

            var cpLine = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, marginTop = 2, marginBottom = 2 } };
            _realmLbl = MakeLabel("Sơ Kỳ • Tán Tu", 11, CuuThienPalette.AccentCyan);
            _combatPowerLbl = MakeLabel("Chiến Lực: 1,180", 11, new Color(1f, 0.85f, 0.42f, 1f), FontStyle.Bold);
            cpLine.Add(_realmLbl);
            cpLine.Add(_combatPowerLbl);
            rightCol.Add(cpLine);

            rightCol.Add(MakeTuTienBar(CuuThienPalette.UiBarHp, out _hpFill, out _hpTxt));
            rightCol.Add(MakeTuTienBar(CuuThienPalette.UiBarMp, out _mpFill, out _mpTxt));
            rightCol.Add(MakeTuTienBar(CuuThienPalette.UiBarQi, out _qiFill, out _qiTxt));

            _currencyLbl = MakeLabel("◆ Linh Thạch / Bạc: 120   |   Danh Vọng: 0", 10, CuuThienPalette.UiTextMuted);
            _currencyLbl.style.marginTop = 4;
            rightCol.Add(_currencyLbl);

            mainRow.Add(rightCol);
            _hudTopLeft.Add(mainRow);
            root.Add(_hudTopLeft);
        }

        private void BuildTopRightQuestTracker(VisualElement root)
        {
            _hudTopRight = MakeTuTienPanel(410, -1, 10);
            _hudTopRight.style.position = Position.Absolute;
            _hudTopRight.style.right = 12;
            _hudTopRight.style.top = 12;

            var row = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Stretch } };

            // Left: Quest Scroll Details
            var questCol = new VisualElement { style = { flexGrow = 1, marginRight = 10, justifyContent = Justify.SpaceBetween } };
            var ribbon = new VisualElement
            {
                style =
                {
                    backgroundColor = SealCrimson,
                    paddingLeft = 8, paddingRight = 8, paddingTop = 3, paddingBottom = 3,
                    marginBottom = 5
                }
            };
            ApplyBorder(ribbon, 1f, GoldTrim, 4);
            _questTitleLbl = MakeLabel("◆ CHÍNH TUYẾN: HUYẾT ẤN", 11, new Color(1f, 0.90f, 0.65f, 1f), FontStyle.Bold);
            ribbon.Add(_questTitleLbl);
            questCol.Add(ribbon);

            _questBodyLbl = MakeLabel("", 11, CuuThienPalette.UiTextPrimary);
            _questBodyLbl.style.whiteSpace = WhiteSpace.Normal;
            _questBodyLbl.style.flexGrow = 1;
            questCol.Add(_questBodyLbl);

            var tip = MakeLabel("WASD đi • Chuột phải/LMB đánh • [F] Tương tác", 9, CuuThienPalette.UiTextMuted);
            tip.style.whiteSpace = WhiteSpace.Normal;
            tip.style.marginTop = 5;
            questCol.Add(tip);
            row.Add(questCol);

            // Right: Live Thanh Vân Trấn Mini-Map
            var mapFrame = new VisualElement { style = { width = 94, alignItems = Align.Center } };
            mapFrame.Add(MakeLabel("THANH VÂN", 9, CuuThienPalette.AccentGold, FontStyle.Bold));
            _miniMapCanvas = new VisualElement
            {
                style =
                {
                    width = 90, height = 124,
                    marginTop = 3,
                    backgroundColor = new Color(0.03f, 0.05f, 0.08f, 0.98f)
                }
            };
            ApplyBorder(_miniMapCanvas, 1.5f, GoldTrim, 6);
            _miniMapCanvas.generateVisualContent += DrawMiniMap;
            mapFrame.Add(_miniMapCanvas);
            row.Add(mapFrame);

            _hudTopRight.Add(row);
            root.Add(_hudTopRight);
        }

        private void BuildToastAndInteractPrompt(VisualElement root)
        {
            _toastLbl = MakeLabel("", 12, CuuThienPalette.AccentGold, FontStyle.Bold);
            _toastLbl.style.position = Position.Absolute;
            _toastLbl.style.top = 172;
            _toastLbl.style.left = 12;
            _toastLbl.style.maxWidth = 390;
            _toastLbl.style.whiteSpace = WhiteSpace.Normal;
            _toastLbl.style.backgroundColor = JadeObsidian;
            ApplyBorder(_toastLbl, 1.5f, GoldTrim, 8);
            _toastLbl.style.paddingLeft = _toastLbl.style.paddingRight = 12;
            _toastLbl.style.paddingTop = _toastLbl.style.paddingBottom = 8;
            _toastLbl.style.display = DisplayStyle.None;
            root.Add(_toastLbl);

            _interactPromptLbl = MakeLabel("[F] Tương tác", 13, CuuThienPalette.AccentGold, FontStyle.Bold);
            _interactPromptLbl.style.position = Position.Absolute;
            _interactPromptLbl.style.bottom = 112;
            _interactPromptLbl.style.left = Length.Percent(50);
            _interactPromptLbl.style.translate = new Translate(Length.Percent(-50), 0);
            _interactPromptLbl.style.backgroundColor = JadeObsidian;
            ApplyBorder(_interactPromptLbl, 2, CuuThienPalette.AccentCyan, 10);
            _interactPromptLbl.style.paddingLeft = _interactPromptLbl.style.paddingRight = 18;
            _interactPromptLbl.style.paddingTop = _interactPromptLbl.style.paddingBottom = 7;
            _interactPromptLbl.style.display = DisplayStyle.None;
            root.Add(_interactPromptLbl);
        }

        private void ToggleAutoBattle()
        {
            if (_world?.HeroEntity == null) return;
            var h = _world.HeroEntity;
            h.AutoBattle = !h.AutoBattle;
            ShowToast(h.AutoBattle ? "Bật Treo Máy: nhân vật tự tìm quái, đánh và dùng chiêu. Bấm WASD để tắt." : "Tắt Treo Máy.", CuuThienPalette.AccentCyan);
        }

        private void ClaimReward()
        {
            if (_world?.HeroEntity == null) return;
            if (Time.time < _rewardReadyAt)
            {
                ShowToast($"Phần thưởng tiếp theo mở sau {Mathf.CeilToInt(_rewardReadyAt - Time.time)} giây.", CuuThienPalette.UiTextMuted);
                return;
            }
            _rewardReadyAt = Time.time + 60f;
            _world.HeroEntity.AddCultivationRewards(40, 120);
            ShowToast("Nhận thưởng hoàn tất: +40 Linh Khí, +120 Bạc!", CuuThienPalette.AccentGold);
        }

        private void AddChat(string channel, string who, string msg, Color chanColor)
        {
            if (_chatScroll == null) return;
            string hex = ColorUtility.ToHtmlStringRGB(chanColor);
            string line = string.IsNullOrEmpty(who)
                ? $"<color=#{hex}>[{channel}]</color> {msg}"
                : $"<color=#{hex}>[{channel}]</color> <color=#F2AE30>{who}</color>: {msg}";
            var lbl = MakeLabel(line, 11, CuuThienPalette.UiTextPrimary);
            lbl.enableRichText = true;
            lbl.style.whiteSpace = WhiteSpace.Normal;
            lbl.style.marginBottom = 2;
            _chatScroll.Add(lbl);
            _chatLineCount++;
            if (_chatLineCount > 40)
            {
                _chatScroll.RemoveAt(0);
                _chatLineCount--;
            }
            _chatScroll.schedule.Execute(() => _chatScroll.scrollOffset = new Vector2(0f, 99999f)).ExecuteLater(30);
        }

        private void BuildChatBox(VisualElement parent)
        {
            var box = MakeTuTienPanel(340, 150, 6);
            box.style.position = Position.Absolute;
            box.style.left = 12;
            box.style.bottom = 10;
            box.style.backgroundColor = new Color(0.03f, 0.05f, 0.08f, 0.82f);

            var tabs = new VisualElement { style = { flexDirection = FlexDirection.Row, flexShrink = 0, marginBottom = 5 } };
            string[] names = { "Thế Giới", "Hệ Thống", "Bang Hội" };
            for (int i = 0; i < names.Length; i++)
            {
                var t = MakeLabel(names[i], 10, i == 0 ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextMuted, FontStyle.Bold);
                t.style.marginRight = 12;
                t.style.paddingBottom = 2;
                t.style.borderBottomWidth = i == 0 ? 2 : 0;
                t.style.borderBottomColor = CuuThienPalette.AccentGold;
                tabs.Add(t);
            }
            box.Add(tabs);

            _chatScroll = new ScrollView(ScrollViewMode.Vertical);
            _chatScroll.style.flexGrow = 1;
            _chatScroll.style.flexShrink = 1;
            _chatScroll.style.minHeight = 0;
            _chatScroll.style.overflow = Overflow.Hidden;
            box.Add(_chatScroll);
            parent.Add(box);

            AddChat("Hệ Thống", "", "Chào mừng đến Cửu Thiên Nghịch Mệnh!", CuuThienPalette.AccentGold);
            AddChat("Thế Giới", "Nghiêm Dũng", "Server mới mở, anh em cùng cày nhé!", new Color(0.45f, 0.85f, 1f));
        }

        private void BuildBottomActionBar(VisualElement root)
        {
            _hudBottomBar = new VisualElement();
            _hudBottomBar.style.position = Position.Absolute;
            _hudBottomBar.style.left = _hudBottomBar.style.right = _hudBottomBar.style.top = _hudBottomBar.style.bottom = 0;
            _hudBottomBar.pickingMode = PickingMode.Ignore;

            BuildChatBox(_hudBottomBar);

            // Right-side utility / reward icon row (below Quest + Mini-map)
            var iconRow = new VisualElement { style = { position = Position.Absolute, right = 12, top = 196, flexDirection = FlexDirection.Row } };
            iconRow.Add(MakeSealUtilityBtn("★", "Nhận Thưởng", 7, ClaimReward));
            iconRow.Add(MakeSealUtilityBtn("★", "Phúc Lợi", 9, () => ShowToast("Sảnh Phúc Lợi: Đăng nhập mỗi ngày nhận Linh Thạch (sắp ra mắt).", CuuThienPalette.AccentGold)));
            iconRow.Add(MakeSealUtilityBtn("Tab", "Đổi Phái", 4, () => _world.HeroEntity.CycleCombatRole()));
            iconRow.Add(MakeSealUtilityBtn("C", "Đạo Quả", 5, () => OpenShowcase(creationMode: false)));
            iconRow.Add(MakeSealUtilityBtn("N", "Nhân Quả", 6, () =>
            {
                _relationOverlay.style.display = DisplayStyle.Flex;
                RefreshRelationModal();
            }));
            _hudBottomBar.Add(iconRow);

            // Bottom-right combat cluster (mobile-MMO layout: big attack + curved skill arc)
            var cluster = new VisualElement { style = { position = Position.Absolute, right = 14, bottom = 12, width = 248, height = 188 } };
            cluster.pickingMode = PickingMode.Ignore;

            var big = new Button(() => _world.HeroEntity.TryBasicAttack());
            big.style.position = Position.Absolute; big.style.right = 0; big.style.bottom = 0;
            big.style.width = 84; big.style.height = 84;
            big.style.backgroundColor = new Color(0.10f, 0.07f, 0.04f, 0.96f);
            big.style.alignItems = Align.Center; big.style.justifyContent = Justify.Center;
            ApplyBorder(big, 3f, GoldTrim, 42);
            var bigGlyph = new VisualElement { style = { width = 40, height = 40 } };
            bigGlyph.pickingMode = PickingMode.Ignore;
            bigGlyph.generateVisualContent += ctx => DrawSkillMedallionGlyph(ctx, 0);
            big.Add(bigGlyph);
            var bigLbl = MakeLabel("ĐÁNH", 10, CuuThienPalette.AccentGold, FontStyle.Bold);
            bigLbl.pickingMode = PickingMode.Ignore;
            big.Add(bigLbl);
            _basicBtn = big;
            cluster.Add(big);

            _skill1Btn = MakeSkillMedallion("1", "Tuyệt Kỹ", 1, () => _world.HeroEntity.TryCastSkill(0), out _skill1Glyph, out _skill1NameLbl, out _skill1CdLbl);
            _skill2Btn = MakeSkillMedallion("2", "Thân Pháp", 2, () => _world.HeroEntity.TryCastSkill(1), out _, out _, out _skill2CdLbl);
            _skill3Btn = MakeSkillMedallion("3", "Đại Trận", 3, () => _world.HeroEntity.TryCastSkill(2), out _, out _, out _skill3CdLbl);
            PlaceAbs(_skill1Btn, 98, 4);
            PlaceAbs(_skill2Btn, 82, 82);
            PlaceAbs(_skill3Btn, 10, 102);
            cluster.Add(_skill1Btn);
            cluster.Add(_skill2Btn);
            cluster.Add(_skill3Btn);

            // Auto-battle (Treo May) toggle
            _autoBtn = new Button(ToggleAutoBattle) { text = "TREO\nMÁY" };
            _autoBtn.style.position = Position.Absolute; _autoBtn.style.right = 170; _autoBtn.style.bottom = 8;
            _autoBtn.style.width = 58; _autoBtn.style.height = 58;
            _autoBtn.style.backgroundColor = JadeSlotBg;
            _autoBtn.style.color = CuuThienPalette.UiTextPrimary;
            _autoBtn.style.fontSize = 10;
            _autoBtn.style.unityFontStyleAndWeight = FontStyle.Bold;
            _autoBtn.style.whiteSpace = WhiteSpace.Normal;
            _autoBtn.style.unityTextAlign = TextAnchor.MiddleCenter;
            ApplyBorder(_autoBtn, 2f, GoldTrim, 29);
            cluster.Add(_autoBtn);

            // Golden Lotus Do Kiep
            var btWrap = new VisualElement { style = { position = Position.Absolute, right = 170, bottom = 82, alignItems = Align.Center } };
            _breakthroughBtn = new Button(() => _world.HeroEntity.TryBreakthrough());
            _breakthroughBtn.style.width = 58; _breakthroughBtn.style.height = 58;
            _breakthroughBtn.style.backgroundColor = new Color(0.11f, 0.08f, 0.03f, 0.98f);
            ApplyBorder(_breakthroughBtn, 2.2f, GoldTrim, 29);
            _breakthroughRing = new VisualElement { style = { position = Position.Absolute, left = 0, right = 0, top = 0, bottom = 0 } };
            _breakthroughRing.pickingMode = PickingMode.Ignore;
            _breakthroughRing.generateVisualContent += ctx => DrawGoldenLotusMini(ctx, 29f);
            _breakthroughBtn.Add(_breakthroughRing);
            var bKey = MakeLabel("B", 10, new Color(0.08f, 0.05f, 0.02f, 1f), FontStyle.Bold);
            bKey.style.position = Position.Absolute; bKey.style.top = -4; bKey.style.right = -4;
            bKey.style.backgroundColor = CuuThienPalette.AccentGold;
            bKey.style.paddingLeft = bKey.style.paddingRight = 4;
            bKey.pickingMode = PickingMode.Ignore;
            _breakthroughBtn.Add(bKey);
            btWrap.Add(_breakthroughBtn);
            _breakSubLbl = MakeLabel("Độ Kiếp", 9, CuuThienPalette.AccentGold, FontStyle.Bold);
            _breakSubLbl.style.marginTop = 2;
            btWrap.Add(_breakSubLbl);
            cluster.Add(btWrap);

            _hudBottomBar.Add(cluster);
            root.Add(_hudBottomBar);
        }

        private static void PlaceAbs(VisualElement el, float right, float bottom)
        {
            el.style.position = Position.Absolute;
            el.style.right = right;
            el.style.bottom = bottom;
            el.style.marginRight = 0;
        }

        private Button MakeSkillMedallion(string hotkey, string shortName, int iconKind, Action onClick, out VisualElement glyphBox, out Label nameLbl, out Label cdLbl)
        {
            var container = new Button(onClick);
            container.style.width = 58;
            container.style.height = 68;
            container.style.marginRight = 6;
            container.style.backgroundColor = Color.clear;
            container.style.borderTopWidth = container.style.borderBottomWidth =
                container.style.borderLeftWidth = container.style.borderRightWidth = 0;
            container.style.alignItems = Align.Center;
            container.style.justifyContent = Justify.SpaceBetween;
            container.style.paddingLeft = container.style.paddingRight = container.style.paddingTop = container.style.paddingBottom = 0;

            var socket = new VisualElement
            {
                style =
                {
                    width = 48, height = 48,
                    backgroundColor = JadeSlotBg,
                    alignItems = Align.Center,
                    justifyContent = Justify.Center
                }
            };
            socket.pickingMode = PickingMode.Ignore;
            ApplyBorder(socket, 1.8f, GoldTrim, 24);

            glyphBox = new VisualElement { style = { width = 44, height = 44 } };
            glyphBox.pickingMode = PickingMode.Ignore;
            int capKind = iconKind;
            glyphBox.generateVisualContent += ctx => DrawSkillMedallionGlyph(ctx, capKind);
            socket.Add(glyphBox);

            cdLbl = MakeLabel("", 12, Color.white, FontStyle.Bold);
            cdLbl.style.position = Position.Absolute;
            cdLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
            cdLbl.style.backgroundColor = new Color(0.02f, 0.03f, 0.06f, 0.78f);
            cdLbl.style.left = cdLbl.style.right = cdLbl.style.top = cdLbl.style.bottom = 2;
            ApplyBorder(cdLbl, 0f, Color.clear, 22);
            cdLbl.style.display = DisplayStyle.None;
            cdLbl.pickingMode = PickingMode.Ignore;
            socket.Add(cdLbl);

            var keyTag = MakeLabel(hotkey, 9, CuuThienPalette.AccentGold, FontStyle.Bold);
            keyTag.style.position = Position.Absolute;
            keyTag.style.top = -4;
            keyTag.style.left = -4;
            keyTag.style.backgroundColor = JadeObsidian;
            keyTag.style.paddingLeft = keyTag.style.paddingRight = 4;
            ApplyBorder(keyTag, 1f, GoldTrim, 5);
            keyTag.pickingMode = PickingMode.Ignore;
            socket.Add(keyTag);

            nameLbl = MakeLabel(shortName, 9, CuuThienPalette.UiTextPrimary, FontStyle.Bold);
            nameLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
            nameLbl.pickingMode = PickingMode.Ignore;

            container.Add(socket);
            container.Add(nameLbl);
            return container;
        }

        private Button MakeSealUtilityBtn(string hotkey, string label, int iconKind, Action onClick)
        {
            var container = new Button(onClick);
            container.style.width = 50;
            container.style.height = 64;
            container.style.marginRight = 6;
            container.style.backgroundColor = Color.clear;
            container.style.borderTopWidth = container.style.borderBottomWidth =
                container.style.borderLeftWidth = container.style.borderRightWidth = 0;
            container.style.alignItems = Align.Center;
            container.style.justifyContent = Justify.SpaceBetween;
            container.style.paddingLeft = container.style.paddingRight = container.style.paddingTop = container.style.paddingBottom = 0;

            var tile = new VisualElement
            {
                style =
                {
                    width = 42, height = 42,
                    backgroundColor = JadeSlotBg,
                    alignItems = Align.Center,
                    justifyContent = Justify.Center
                }
            };
            tile.pickingMode = PickingMode.Ignore;
            ApplyBorder(tile, 1.5f, GoldTrim, 8);

            var glyph = new VisualElement { style = { width = 38, height = 38 } };
            glyph.pickingMode = PickingMode.Ignore;
            int cap = iconKind;
            glyph.generateVisualContent += ctx => DrawSkillMedallionGlyph(ctx, cap);
            tile.Add(glyph);

            var keyTag = MakeLabel(hotkey, 8, CuuThienPalette.AccentCyan, FontStyle.Bold);
            keyTag.style.position = Position.Absolute;
            keyTag.style.top = -4;
            keyTag.style.right = -4;
            keyTag.style.backgroundColor = JadeObsidian;
            keyTag.style.paddingLeft = keyTag.style.paddingRight = 3;
            ApplyBorder(keyTag, 1f, GoldTrim, 4);
            keyTag.pickingMode = PickingMode.Ignore;
            tile.Add(keyTag);

            var lbl = MakeLabel(label, 9, CuuThienPalette.UiTextMuted, FontStyle.Bold);
            lbl.pickingMode = PickingMode.Ignore;
            container.Add(tile);
            container.Add(lbl);
            return container;
        }

        // =========================================================================
        // VECTOR PAINTER2D: TU TIÊN ORNAMENTS, BAGUA RING, MINI-MAP, SKILL GLYPHS
        // =========================================================================

        private static void DrawTuTienFrame(MeshGenerationContext ctx)
        {
            var el = ctx.visualElement;
            float w = el.resolvedStyle.width;
            float h = el.resolvedStyle.height;
            if (w < 20f || h < 20f) return;

            var p = ctx.painter2D;

            // Inner subtle gold hairline inset
            p.strokeColor = GoldHairline;
            p.lineWidth = 1.0f;
            p.BeginPath();
            p.MoveTo(new Vector2(6f, 6f));
            p.LineTo(new Vector2(w - 6f, 6f));
            p.LineTo(new Vector2(w - 6f, h - 6f));
            p.LineTo(new Vector2(6f, h - 6f));
            p.ClosePath();
            p.Stroke();

            // 4 Antique Corner Hồi Văn Cloud Brackets
            float len = Mathf.Min(18f, Mathf.Min(w, h) * 0.24f);
            float inset = 3f;
            p.strokeColor = new Color(1f, 0.87f, 0.50f, 0.95f);
            p.lineWidth = 2.0f;

            void Corner(Vector2 c, float sx, float sy)
            {
                p.BeginPath();
                p.MoveTo(c + new Vector2(sx * len, 0f));
                p.LineTo(c);
                p.LineTo(c + new Vector2(0f, sy * len));
                p.Stroke();

                // Inner spiral tick
                p.BeginPath();
                p.MoveTo(c + new Vector2(sx * 6f, sy * 2f));
                p.LineTo(c + new Vector2(sx * 6f, sy * 6f));
                p.LineTo(c + new Vector2(sx * 2f, sy * 6f));
                p.Stroke();
            }

            Corner(new Vector2(inset, inset), 1f, 1f);
            Corner(new Vector2(w - inset, inset), -1f, 1f);
            Corner(new Vector2(inset, h - inset), 1f, -1f);
            Corner(new Vector2(w - inset, h - inset), -1f, -1f);
        }

        private void TickLiveUiMotion()
        {
            _baguaRing?.MarkDirtyRepaint();
            if (_isCreationFlow && _enterOrCloseBtn != null)
            {
                float s = 1f + Mathf.Sin(Time.time * 3.1f) * 0.028f;
                _enterOrCloseBtn.style.scale = new Scale(new Vector3(s, s, 1f));
            }
            else if (_enterOrCloseBtn != null)
                _enterOrCloseBtn.style.scale = new Scale(Vector3.one);

            if (_breakthroughBtn != null && _world?.HeroEntity != null)
            {
                bool ready = _world.HeroEntity.CanBreakthrough;
                float s = ready ? 1f + Mathf.Sin(Time.time * 5.2f) * 0.07f : 1f;
                _breakthroughBtn.style.scale = new Scale(new Vector3(s, s, 1f));
            }
        }

        private void DrawBaguaPortraitRing(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D;
            Vector2 c = new(38f, 38f);
            p.strokeColor = GoldTrim;
            p.lineWidth = 2.2f;
            p.BeginPath();
            p.Arc(c, 35.5f, 0f, 360f);
            p.Stroke();

            float spin = Time.time * 28f;
            p.fillColor = new Color(0.95f, 0.82f, 0.44f, 0.95f);
            for (int i = 0; i < 8; i++)
            {
                float a = (i * 45f + spin) * Mathf.Deg2Rad;
                Vector2 dot = c + new Vector2(Mathf.Cos(a) * 35.5f, Mathf.Sin(a) * 35.5f);
                p.BeginPath();
                p.Arc(dot, 2.0f, 0f, 360f);
                p.Fill();
            }
        }

        private void DrawMiniMap(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D;
            float w = 90f, h = 124f;

            // Stone courtyard south + Boss altar north + cobbled path
            p.fillColor = new Color(0.11f, 0.14f, 0.19f, 1f);
            p.BeginPath();
            p.MoveTo(new Vector2(18f, 84f)); p.LineTo(new Vector2(72f, 84f)); p.LineTo(new Vector2(72f, 118f)); p.LineTo(new Vector2(18f, 118f)); p.ClosePath();
            p.Fill();

            p.fillColor = new Color(0.15f, 0.13f, 0.18f, 1f);
            p.BeginPath();
            p.Arc(new Vector2(45f, 20f), 16f, 0f, 360f);
            p.Fill();

            // Spirit Stream horizontal glow band
            p.fillColor = new Color(0.13f, 0.48f, 0.56f, 0.72f);
            p.BeginPath();
            p.MoveTo(new Vector2(4f, 56f)); p.LineTo(new Vector2(86f, 56f)); p.LineTo(new Vector2(86f, 68f)); p.LineTo(new Vector2(4f, 68f)); p.ClosePath();
            p.Fill();

            // Center stone road & arched bridge
            p.fillColor = new Color(0.24f, 0.28f, 0.34f, 1f);
            p.BeginPath();
            p.MoveTo(new Vector2(39f, 30f)); p.LineTo(new Vector2(51f, 30f)); p.LineTo(new Vector2(51f, 88f)); p.LineTo(new Vector2(39f, 88f)); p.ClosePath();
            p.Fill();

            Vector2 WorldToMini(Vector3 wp)
            {
                float wy = _is2DMode ? wp.y : wp.z;
                float nx = Mathf.InverseLerp(-11f, 11f, wp.x);
                float ny = _is2DMode ? Mathf.InverseLerp(17f, -18f, wy) : Mathf.InverseLerp(50f, -18f, wy);
                return new Vector2(Mathf.Clamp(nx * w, 5f, w - 5f), Mathf.Clamp(ny * h, 5f, h - 5f));
            }

            // NPCs: Tô Vân Ninh (cyan), Lạc Vô Trần (gold)
            p.fillColor = CuuThienPalette.AccentCyan;
            p.BeginPath(); p.Arc(WorldToMini(new Vector3(-2.2f, -10.9f, -8.5f)), 2.8f, 0f, 360f); p.Fill();
            p.fillColor = CuuThienPalette.AccentGold;
            p.BeginPath(); p.Arc(WorldToMini(new Vector3(2.7f, -11.3f, -7.8f)), 2.6f, 0f, 360f); p.Fill();

            // Boss Altar Seal
            if (_world != null && !_world.BossDefeated)
            {
                p.fillColor = CuuThienPalette.AccentCrimson;
                p.BeginPath(); p.Arc(WorldToMini(new Vector3(0f, 14.3f, 48f)), 4.2f, 0f, 360f); p.Fill();
            }

            // Live Player Beacon
            if (_world?.HeroEntity is Component hc)
            {
                Vector2 hp = WorldToMini(hc.transform.position);
                p.strokeColor = Color.white;
                p.lineWidth = 1.4f;
                p.fillColor = new Color(0.28f, 0.94f, 0.65f, 1f);
                p.BeginPath(); p.Arc(hp, 4.0f, 0f, 360f); p.Fill(); p.Stroke();
            }
        }

        private void DrawSkillMedallionGlyph(MeshGenerationContext ctx, int kind)
        {
            var p = ctx.painter2D;
            float sz = kind >= 4 ? 19f : 22f;
            Vector2 c = new(sz, sz);
            Color roleCol = _world?.HeroEntity != null ? SkillVfxManager3D.GetRoleColor(_world.HeroEntity.CombatRole) : CuuThienPalette.AccentCyan;

            switch (kind)
            {
                case 0: // Basic Attack Slash
                    p.strokeColor = CuuThienPalette.UiTextPrimary;
                    p.lineWidth = 2.8f;
                    p.BeginPath();
                    p.Arc(c + new Vector2(-2f, 2f), 11f, -125f, 30f);
                    p.Stroke();
                    break;

                case 1: // Role Signature Skill [1]
                    p.strokeColor = roleCol;
                    p.lineWidth = 2.6f;
                    p.BeginPath();
                    p.MoveTo(c + new Vector2(-10f, 10f)); p.LineTo(c + new Vector2(10f, -10f));
                    p.MoveTo(c + new Vector2(-11f, 1f));  p.LineTo(c + new Vector2(2f, -12f));
                    p.MoveTo(c + new Vector2(-1f, 11f));  p.LineTo(c + new Vector2(12f, -2f));
                    p.Stroke();
                    break;

                case 2: // Dash Huyết Ảnh Bộ [2]
                    p.strokeColor = CuuThienPalette.AccentCrimson;
                    p.lineWidth = 2.6f;
                    p.BeginPath();
                    p.MoveTo(c + new Vector2(-11f, 4f)); p.QuadraticCurveTo(c, c + new Vector2(11f, -6f));
                    p.MoveTo(c + new Vector2(-9f, 9f)); p.QuadraticCurveTo(c + new Vector2(1f, 4f), c + new Vector2(10f, 1f));
                    p.Stroke();
                    break;

                case 3: // Grand 8-Sword Formation [3]
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.lineWidth = 2.0f;
                    p.BeginPath(); p.Arc(c, 12f, 0f, 360f); p.Stroke();
                    p.BeginPath();
                    for (int i = 0; i < 6; i++)
                    {
                        float a = (i * 60f - 90f) * Mathf.Deg2Rad;
                        Vector2 pt = c + new Vector2(Mathf.Cos(a) * 11f, Mathf.Sin(a) * 11f);
                        if (i == 0) p.MoveTo(pt); else p.LineTo(pt);
                    }
                    p.ClosePath();
                    p.Stroke();
                    break;

                case 4: // [Tab] Cycle Role Yin-Yang Switch
                    p.strokeColor = CuuThienPalette.AccentCyan;
                    p.lineWidth = 2.0f;
                    p.BeginPath(); p.Arc(c, 9.5f, 0f, 150f); p.Stroke();
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.BeginPath(); p.Arc(c, 9.5f, 180f, 330f); p.Stroke();
                    break;

                case 5: // [C] Profile Scroll
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.lineWidth = 2.0f;
                    p.BeginPath(); p.Arc(c + new Vector2(0f, -4f), 4.2f, 0f, 360f); p.Stroke();
                    p.BeginPath(); p.Arc(c + new Vector2(0f, 10f), 9f, 200f, 340f); p.Stroke();
                    break;

                case 7: // Gift / reward box
                    p.fillColor = new Color(0.62f, 0.14f, 0.16f, 1f);
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.lineWidth = 2.0f;
                    p.BeginPath();
                    p.MoveTo(c + new Vector2(-10f, -2f)); p.LineTo(c + new Vector2(10f, -2f));
                    p.LineTo(c + new Vector2(10f, 11f)); p.LineTo(c + new Vector2(-10f, 11f)); p.ClosePath();
                    p.Fill(); p.Stroke();
                    p.BeginPath(); p.MoveTo(c + new Vector2(0f, -2f)); p.LineTo(c + new Vector2(0f, 11f)); p.Stroke();
                    p.BeginPath(); p.Arc(c + new Vector2(-4f, -6f), 4f, 0f, 360f); p.Stroke();
                    p.BeginPath(); p.Arc(c + new Vector2(4f, -6f), 4f, 0f, 360f); p.Stroke();
                    break;

                case 8: // Auto-battle crossed swords in circle
                    p.strokeColor = new Color(0.45f, 1f, 0.7f, 1f);
                    p.lineWidth = 2.4f;
                    p.BeginPath(); p.Arc(c, 12f, 20f, 330f); p.Stroke();
                    p.BeginPath();
                    p.MoveTo(c + new Vector2(-6f, 6f)); p.LineTo(c + new Vector2(6f, -6f));
                    p.MoveTo(c + new Vector2(-6f, -6f)); p.LineTo(c + new Vector2(6f, 6f));
                    p.Stroke();
                    break;

                case 9: // Shop pouch
                    p.fillColor = new Color(0.70f, 0.52f, 0.20f, 1f);
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.lineWidth = 2.0f;
                    p.BeginPath(); p.Arc(c + new Vector2(0f, 4f), 10f, 0f, 360f); p.Fill(); p.Stroke();
                    p.BeginPath(); p.MoveTo(c + new Vector2(-5f, -8f)); p.LineTo(c + new Vector2(5f, -8f)); p.Stroke();
                    break;

                default: // [N] Relationship Jade Link
                    p.strokeColor = new Color(0.28f, 0.90f, 0.62f, 1f);
                    p.lineWidth = 2.0f;
                    p.BeginPath(); p.Arc(c + new Vector2(-4f, 0f), 6.2f, 0f, 360f); p.Stroke();
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.BeginPath(); p.Arc(c + new Vector2(4f, 0f), 6.2f, 0f, 360f); p.Stroke();
                    break;
            }
        }

        private void DrawGoldenLotusMini(MeshGenerationContext ctx, float r)
        {
            var p = ctx.painter2D;
            Vector2 c = new(r, r);
            float prog = 0.08f;
            if (_world?.HeroEntity != null && _world.HeroEntity.RequiredQi > 0)
                prog = Mathf.Clamp01((float)_world.HeroEntity.CurrentQi / _world.HeroEntity.RequiredQi);

            p.strokeColor = new Color(0.24f, 0.19f, 0.10f, 0.85f);
            p.lineWidth = 4.0f;
            p.BeginPath(); p.Arc(c, r - 4f, 0f, 360f); p.Stroke();

            p.strokeColor = prog >= 0.99f ? new Color(1f, 0.94f, 0.55f, 1f) : CuuThienPalette.AccentGold;
            p.lineWidth = 4.0f;
            p.BeginPath(); p.Arc(c, r - 4f, -90f, -90f + 360f * Mathf.Max(0.05f, prog)); p.Stroke();

            DrawLotusPetal(p, c + new Vector2(0f, 8f), 0f, 19f, 8.5f, new Color(0.96f, 0.78f, 0.32f, 0.95f));
            DrawLotusPetal(p, c + new Vector2(-3f, 9f), -34f, 16f, 7f, new Color(0.86f, 0.64f, 0.22f, 0.88f));
            DrawLotusPetal(p, c + new Vector2(3f, 9f), 34f, 16f, 7f, new Color(0.86f, 0.64f, 0.22f, 0.88f));
        }

        private void DrawGoldenLotusGauge(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D;
            Vector2 c = new(55f, 55f);

            p.strokeColor = new Color(0.32f, 0.25f, 0.14f, 0.65f);
            p.lineWidth = 6f;
            p.BeginPath();
            p.Arc(c, 45f, 0f, 360f);
            p.Stroke();

            p.strokeColor = CuuThienPalette.AccentGold;
            p.lineWidth = 5.5f;
            p.BeginPath();
            p.Arc(c, 45f, -90f, -90f + 360f * Mathf.Clamp(_lotusProgress, 0.12f, 1f));
            p.Stroke();

            p.strokeColor = new Color(0.95f, 0.78f, 0.36f, 0.45f);
            p.lineWidth = 1.5f;
            p.BeginPath();
            p.Arc(c, 35f, 0f, 360f);
            p.Stroke();

            DrawLotusPetal(p, c + new Vector2(0f, 16f), 0f, 33f, 15f, new Color(0.96f, 0.78f, 0.32f, 0.95f));
            DrawLotusPetal(p, c + new Vector2(-5f, 17f), -32f, 29f, 13f, new Color(0.88f, 0.65f, 0.22f, 0.88f));
            DrawLotusPetal(p, c + new Vector2(5f, 17f), 32f, 29f, 13f, new Color(0.88f, 0.65f, 0.22f, 0.88f));
            DrawLotusPetal(p, c + new Vector2(-10f, 18f), -60f, 24f, 11f, new Color(0.75f, 0.52f, 0.18f, 0.82f));
            DrawLotusPetal(p, c + new Vector2(10f, 18f), 60f, 24f, 11f, new Color(0.75f, 0.52f, 0.18f, 0.82f));

            p.fillColor = new Color(1f, 0.94f, 0.72f, 0.95f);
            p.BeginPath();
            p.Arc(c + new Vector2(0f, 4f), 4.5f, 0f, 360f);
            p.Fill();
        }

        private static void DrawLotusPetal(Painter2D p, Vector2 basePt, float angleDeg, float len, float halfW, Color col)
        {
            float rad = angleDeg * Mathf.Deg2Rad;
            Vector2 up = new(Mathf.Sin(rad), -Mathf.Cos(rad));
            Vector2 right = new(Mathf.Cos(rad), Mathf.Sin(rad));

            Vector2 tip = basePt + up * len;
            Vector2 leftMid = basePt + up * (len * 0.48f) - right * halfW;
            Vector2 rightMid = basePt + up * (len * 0.48f) + right * halfW;

            p.fillColor = col;
            p.strokeColor = new Color(1f, 0.92f, 0.65f, 0.85f);
            p.lineWidth = 1.1f;
            p.BeginPath();
            p.MoveTo(basePt);
            p.QuadraticCurveTo(leftMid, tip);
            p.QuadraticCurveTo(rightMid, basePt);
            p.ClosePath();
            p.Fill();
            p.Stroke();
        }

        private void DrawHexStatRadar(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D;
            Vector2 c = new(83f, 66f);
            float maxR = 46f;

            float[] rings = { 0.35f, 0.68f, 1.0f };
            foreach (float rf in rings)
            {
                p.strokeColor = new Color(0.72f, 0.58f, 0.30f, rf >= 0.99f ? 0.55f : 0.28f);
                p.lineWidth = rf >= 0.99f ? 1.4f : 1.0f;
                p.BeginPath();
                for (int i = 0; i < 6; i++)
                {
                    Vector2 pt = HexPoint(c, maxR * rf, i);
                    if (i == 0) p.MoveTo(pt);
                    else p.LineTo(pt);
                }
                p.ClosePath();
                p.Stroke();
            }

            p.strokeColor = new Color(0.72f, 0.58f, 0.30f, 0.28f);
            p.lineWidth = 1.0f;
            for (int i = 0; i < 6; i++)
            {
                p.BeginPath();
                p.MoveTo(c);
                p.LineTo(HexPoint(c, maxR, i));
                p.Stroke();
            }

            p.fillColor = new Color(0.95f, 0.68f, 0.19f, 0.36f);
            p.strokeColor = CuuThienPalette.AccentGold;
            p.lineWidth = 2.0f;
            p.BeginPath();
            for (int i = 0; i < 6; i++)
            {
                float val = _currentRadarValues != null && i < _currentRadarValues.Length ? _currentRadarValues[i] : 0.5f;
                Vector2 pt = HexPoint(c, maxR * val, i);
                if (i == 0) p.MoveTo(pt);
                else p.LineTo(pt);
            }
            p.ClosePath();
            p.Fill();
            p.Stroke();

            p.fillColor = new Color(1f, 0.93f, 0.68f, 1f);
            for (int i = 0; i < 6; i++)
            {
                float val = _currentRadarValues != null && i < _currentRadarValues.Length ? _currentRadarValues[i] : 0.5f;
                Vector2 pt = HexPoint(c, maxR * val, i);
                p.BeginPath();
                p.Arc(pt, 2.6f, 0f, 360f);
                p.Fill();
            }
        }

        private static Vector2 HexPoint(Vector2 center, float radius, int index)
        {
            float ang = (-90f + index * 60f) * Mathf.Deg2Rad;
            return new Vector2(center.x + Mathf.Cos(ang) * radius, center.y + Mathf.Sin(ang) * radius);
        }

        private static void AddRadarAxisTag(VisualElement parent, string text, float left, float top)
        {
            var l = MakeLabel(text, 9, CuuThienPalette.UiTextPrimary, FontStyle.Bold);
            l.style.position = Position.Absolute;
            l.style.left = left;
            l.style.top = top;
            l.pickingMode = PickingMode.Ignore;
            parent.Add(l);
        }

        private VisualElement MakeEquipSlot(string slotType, int iconKind, out Label itemNameLbl, out VisualElement tile)
        {
            var wrap = new VisualElement { style = { alignItems = Align.Center, marginBottom = 3 } };
            tile = new VisualElement
            {
                style =
                {
                    width = 48, height = 48,
                    backgroundColor = JadeSlotBg,
                    alignItems = Align.Center,
                    justifyContent = Justify.Center
                }
            };
            ApplyBorder(tile, 1.5f, GoldTrim, 8);
            int capKind = iconKind;
            tile.generateVisualContent += ctx => DrawEquipVectorIcon(ctx, capKind);

            var typeLbl = MakeLabel(slotType, 9, CuuThienPalette.UiTextMuted, FontStyle.Bold);
            typeLbl.style.marginTop = 2;
            itemNameLbl = MakeLabel("", 9, CuuThienPalette.UiTextPrimary);
            itemNameLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
            itemNameLbl.style.whiteSpace = WhiteSpace.Normal;

            wrap.Add(tile);
            wrap.Add(typeLbl);
            wrap.Add(itemNameLbl);
            return wrap;
        }

        private static void DrawEquipVectorIcon(MeshGenerationContext ctx, int kind)
        {
            var p = ctx.painter2D;
            Vector2 c = new(24f, 24f);
            p.strokeColor = CuuThienPalette.AccentGold;
            p.lineWidth = 2.0f;

            switch (kind)
            {
                case 0:
                    p.strokeColor = CuuThienPalette.AccentCyan;
                    p.lineWidth = 3.0f;
                    p.BeginPath(); p.MoveTo(new Vector2(12f, 36f)); p.LineTo(new Vector2(36f, 12f)); p.Stroke();
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.lineWidth = 2.4f;
                    p.BeginPath(); p.MoveTo(new Vector2(14f, 25f)); p.LineTo(new Vector2(23f, 34f)); p.Stroke();
                    break;
                case 1:
                    p.fillColor = new Color(0.85f, 0.80f, 0.72f, 0.85f);
                    p.BeginPath();
                    p.MoveTo(new Vector2(16f, 11f)); p.LineTo(new Vector2(32f, 11f));
                    p.LineTo(new Vector2(38f, 21f)); p.LineTo(new Vector2(33f, 24f));
                    p.LineTo(new Vector2(31f, 37f)); p.LineTo(new Vector2(17f, 37f));
                    p.LineTo(new Vector2(15f, 24f)); p.LineTo(new Vector2(10f, 21f));
                    p.ClosePath();
                    p.Fill(); p.Stroke();
                    break;
                case 2:
                    p.strokeColor = new Color(0.28f, 0.86f, 0.62f, 0.95f);
                    p.lineWidth = 4.6f;
                    p.BeginPath(); p.Arc(c, 10.5f, 0f, 360f); p.Stroke();
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.lineWidth = 1.6f;
                    p.BeginPath(); p.MoveTo(new Vector2(24f, 6f)); p.LineTo(new Vector2(24f, 14f)); p.Stroke();
                    break;
                case 3:
                    p.fillColor = new Color(0.18f, 0.25f, 0.36f, 0.95f);
                    p.BeginPath();
                    p.MoveTo(new Vector2(14f, 10f)); p.LineTo(new Vector2(34f, 10f));
                    p.LineTo(new Vector2(34f, 38f)); p.LineTo(new Vector2(14f, 38f));
                    p.ClosePath();
                    p.Fill(); p.Stroke();
                    p.strokeColor = CuuThienPalette.AccentCyan;
                    p.lineWidth = 1.8f;
                    p.BeginPath(); p.Arc(c, 5.2f, 0f, 360f); p.Stroke();
                    break;
                default:
                    p.fillColor = new Color(0.29f, 0.83f, 0.91f, 0.88f);
                    p.strokeColor = new Color(0.85f, 0.97f, 1f, 0.95f);
                    p.lineWidth = 1.8f;
                    p.BeginPath();
                    p.MoveTo(new Vector2(24f, 8f)); p.LineTo(new Vector2(35f, 24f));
                    p.LineTo(new Vector2(24f, 40f)); p.LineTo(new Vector2(13f, 24f));
                    p.ClosePath();
                    p.Fill(); p.Stroke();
                    break;
            }
        }

        // =========================================================================
        // DIALOGUE, MORAL CHOICES & 6-AXIS NPC RELATIONSHIP SCROLLS
        // =========================================================================

        private void BuildDialogueModal(VisualElement root)
        {
            _dialogueOverlay = MakeDimOverlay();
            var panel = MakeTuTienPanel(590, -1, 18);

            var dlgHead = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center } };
            _dlgPortraitImg = MakePortraitFrame(76, circular: false);
            _dlgPortraitImg.style.marginRight = 14;
            var dlgTextCol = new VisualElement { style = { flexGrow = 1 } };

            _dlgSpeakerLbl = MakeLabel("", 17, CuuThienPalette.AccentGold, FontStyle.Bold);
            _dlgBodyLbl = MakeLabel("", 13, CuuThienPalette.UiTextPrimary);
            _dlgBodyLbl.style.whiteSpace = WhiteSpace.Normal;
            _dlgBodyLbl.style.marginTop = 8;

            dlgTextCol.Add(_dlgSpeakerLbl);
            dlgTextCol.Add(_dlgBodyLbl);
            dlgHead.Add(_dlgPortraitImg);
            dlgHead.Add(dlgTextCol);

            _moralChoicesRow = new VisualElement { style = { marginTop = 14, display = DisplayStyle.None } };
            var c1 = MakeBtn("1. Công khai chân tướng (Giải oan Thanh Vân Trấn • +Thiện cảm Tô Vân Ninh)", () => ChooseMoral(MoralChoiceType.ExposeTruth));
            var c2 = MakeBtn("2. Bắt tay với Tông môn (Nhận +800 Bạc & Linh Khí • +Oán hận Tô Vân Ninh)", () => ChooseMoral(MoralChoiceType.AllyWithSect));
            var c3 = MakeBtn("3. Âm thầm giải quyết (Cứu người sống sót, che giấu sự thật • +Tin tưởng)", () => ChooseMoral(MoralChoiceType.ResolveQuietly));
            c1.style.marginBottom = c2.style.marginBottom = 6;
            _moralChoicesRow.Add(c1);
            _moralChoicesRow.Add(c2);
            _moralChoicesRow.Add(c3);

            _dlgCloseBtn = MakeBtn("◆ Tiếp Tục ◆", () => _dialogueOverlay.style.display = DisplayStyle.None);
            _dlgCloseBtn.style.marginTop = 14;
            _dlgCloseBtn.style.alignSelf = Align.FlexEnd;

            panel.Add(dlgHead);
            panel.Add(_moralChoicesRow);
            panel.Add(_dlgCloseBtn);

            _dialogueOverlay.Add(panel);
            _dialogueOverlay.style.display = DisplayStyle.None;
            root.Add(_dialogueOverlay);
        }

        private void BuildRelationModal(VisualElement root)
        {
            _relationOverlay = MakeDimOverlay();
            var panel = MakeTuTienPanel(520, -1, 18);

            var top = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center } };
            top.Add(MakeLabel("◆ NHÂN QUẢ ĐẠO HỮU (LỤC TRỤC) ◆", 15, CuuThienPalette.AccentGold, FontStyle.Bold));
            top.Add(MakeBtn("[X] Đóng", () => _relationOverlay.style.display = DisplayStyle.None));
            panel.Add(top);
            panel.Add(MakeGoldDivider());

            var relBodyRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.FlexStart, marginTop = 12 } };
            _relPortraitImg = MakePortraitFrame(82, circular: true);
            _relPortraitImg.style.marginRight = 14;
            SetPortrait(_relPortraitImg, "NPC_ToVanNinh");

            _relationBodyLbl = MakeLabel("", 13, CuuThienPalette.UiTextPrimary);
            _relationBodyLbl.style.whiteSpace = WhiteSpace.Normal;
            _relationBodyLbl.style.flexGrow = 1;
            relBodyRow.Add(_relPortraitImg);
            relBodyRow.Add(_relationBodyLbl);
            panel.Add(relBodyRow);

            _relationOverlay.Add(panel);
            _relationOverlay.style.display = DisplayStyle.None;
            root.Add(_relationOverlay);
        }

        private void BuildRespawnModal(VisualElement root)
        {
            _respawnOverlay = MakeDimOverlay();
            var panel = MakeTuTienPanel(380, 170, 16);
            panel.style.alignItems = Align.Center;
            panel.style.justifyContent = Justify.Center;
            panel.Add(MakeLabel("NGUYÊN THẦN TRỌNG THƯƠNG!", 18, CuuThienPalette.AccentCrimson, FontStyle.Bold));
            var btn = MakeBtn("◆ Tụ Khí Hồi Sinh Tại Thanh Vân Trấn ◆", () => _world.RespawnHero());
            btn.style.marginTop = 14;
            panel.Add(btn);
            _respawnOverlay.Add(panel);
            _respawnOverlay.style.display = DisplayStyle.None;
            root.Add(_respawnOverlay);
        }

        private void ShowDialogue(string speaker, string body, bool showMoralChoices)
        {
            _dlgSpeakerLbl.text = speaker;
            _dlgBodyLbl.text = body;
            if (speaker.Contains("Tô Vân Ninh")) SetPortrait(_dlgPortraitImg, "NPC_ToVanNinh");
            else if (speaker.Contains("Lạc Vô Trần")) SetPortrait(_dlgPortraitImg, "NPC_LacVoTran");
            else SetPortrait(_dlgPortraitImg, "Boss_ThuLinhHuyenThien");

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
            if (_world == null || _world.HeroEntity == null || _heroLbl == null) return;
            var h = _world.HeroEntity;
            SetPortrait(_hudPortraitImg, ExternalModelLoader3D.GetHeroModelId(h.CombatRole, h.IsFemale));

            _heroLbl.text = h.HeroName;
            _roleSealLbl.text = CuuThienLore.RoleName(h.CombatRole);
            _realmBadgeLbl.text = h.RealmMajor switch
            {
                RealmMajor.LuyenThe => "Luyện Thể",
                RealmMajor.LuyenKhi => "Luyện Khí",
                RealmMajor.TrucCo => "Trúc Cơ",
                _ => "Kim Đan"
            };
            string minorTxt = h.RealmMinor switch
            {
                RealmMinor.SoKy => "Sơ Kỳ",
                RealmMinor.TrungKy => "Trung Kỳ",
                RealmMinor.HauKy => "Hậu Kỳ",
                _ => "Đỉnh Phong"
            };
            _realmLbl.text = $"{minorTxt} • {CuuThienLore.OriginName(h.Origin)}";
            int realmTier = (int)h.RealmMajor * 4 + (int)h.RealmMinor;
            int cp = 950 + h.MaxHp + realmTier * 420 + (h.CurrentQi * 2);
            _combatPowerLbl.text = $"Chiến Lực: {cp:N0}";
            _currencyLbl.text = $"◆ Bạc: {h.SilverGold:N0}   |   Danh Vọng: {h.SectReputation}";

            SetBar(_hpFill, _hpTxt, h.CurrentHp, h.MaxHp, "Huyết Khí");
            SetBar(_mpFill, _mpTxt, Mathf.FloorToInt(h.CurrentMp), Mathf.FloorToInt(h.MaxMp), "Chân Nguyên");
            SetBar(_qiFill, _qiTxt, h.CurrentQi, h.RequiredQi, h.CanBreakthrough ? "VIÊN MÃN • ĐỘ KIẾP [B]" : "Tu Vi");

            if (_lastHudRole != h.CombatRole)
            {
                _lastHudRole = h.CombatRole;
                _skill1Glyph?.MarkDirtyRepaint();
                if (_skill1NameLbl != null) _skill1NameLbl.text = ShortSkill1Name(h.CombatRole);
            }

            UpdateCooldownOverlay(_skill1CdLbl, h.SkillCooldowns[0]);
            UpdateCooldownOverlay(_skill2CdLbl, h.SkillCooldowns[1]);
            UpdateCooldownOverlay(_skill3CdLbl, h.SkillCooldowns[2]);

            if (_autoBtn != null)
            {
                bool on = h.AutoBattle;
                _autoBtn.text = on ? "TREO\nBẬT" : "TREO\nMÁY";
                _autoBtn.style.color = on ? new Color(0.45f, 1f, 0.7f, 1f) : CuuThienPalette.UiTextPrimary;
                ApplyBorder(_autoBtn, on ? 3f : 2f, on ? new Color(0.35f, 1f, 0.65f, 1f) : GoldTrim, 29);
            }

            if (_breakthroughRing != null) _breakthroughRing.MarkDirtyRepaint();
            if (_breakSubLbl != null)
            {
                _breakSubLbl.text = h.CanBreakthrough ? "ĐỘ KIẾP!" : "Độ Kiếp";
                _breakSubLbl.style.color = h.CanBreakthrough ? new Color(1f, 0.94f, 0.45f, 1f) : CuuThienPalette.AccentGold;
            }

            if (_world.HeroEntity is Component hc)
            {
                Vector2 cur = new(hc.transform.position.x, _is2DMode ? hc.transform.position.y : hc.transform.position.z);
                if (Vector2.SqrMagnitude(cur - _lastMiniMapPos) > 0.04f)
                {
                    _lastMiniMapPos = cur;
                    _miniMapCanvas?.MarkDirtyRepaint();
                }
            }
        }

        private static void UpdateCooldownOverlay(Label cdLbl, float cd)
        {
            if (cdLbl == null) return;
            bool onCd = cd > 0.05f;
            cdLbl.style.display = onCd ? DisplayStyle.Flex : DisplayStyle.None;
            if (onCd) cdLbl.text = $"{cd:0.0}";
        }

        private static string ShortSkill1Name(CombatRole r) => r switch
        {
            CombatRole.KiemTu => "Vạn Kiếm",
            CombatRole.DaoTu => "Huyết Trảm",
            CombatRole.PhapTu => "Hỏa Cầu",
            CombatRole.TheTu => "Băng Sơn",
            _ => "Linh Trói"
        };

        private void RefreshQuestTracker()
        {
            if (_questBodyLbl == null || _world == null) return;
            _questBodyLbl.text = _world.QuestStep switch
            {
                HuyetAnStep.TalkToVanNinh => "• Gặp Tô Vân Ninh tại quảng trường Thanh Vân Trấn [F].",
                HuyetAnStep.InvestigateClues => $"• Tìm 3 Huyết Ấn đỏ quanh trấn & cầu Suối Linh ({_world.CluesFound}/3).",
                HuyetAnStep.DefeatSectBoss => "• Vượt cầu qua Rừng Trúc, hạ Thủ Lĩnh trên Đàn Pháp [BOSS].",
                HuyetAnStep.MakeMoralChoice => "• Quay về gặp Tô Vân Ninh định đoạt chân tướng (3 kết cục).",
                _ => $"• Đã phá án Huyết Ấn Thanh Vân ({_world.FinalChoice})!\n• Tiếp tục tu luyện & Độ Kiếp [B]!"
            };
            _miniMapCanvas?.MarkDirtyRepaint();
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
            _toastTimer = 5.0f;
            AddChat("Hệ Thống", "", msg, col);
        }

        private VisualElement MakePortraitFrame(float size, bool circular)
        {
            var img = new VisualElement
            {
                style =
                {
                    width = size, height = size,
                    minWidth = size, minHeight = size,
                    backgroundColor = JadeSlotBg,
                    backgroundSize = new BackgroundSize(BackgroundSizeType.Cover)
                }
            };
            ApplyBorder(img, 2f, GoldTrim, circular ? size * 0.5f : 8f);
            return img;
        }

        private void SetPortrait(VisualElement target, string portraitId)
        {
            if (target == null || string.IsNullOrEmpty(portraitId)) return;
            if (!_portraitCache.TryGetValue(portraitId, out Texture2D tex))
            {
                tex = Resources.Load<Texture2D>("Portraits/" + portraitId);
                _portraitCache[portraitId] = tex;
            }
            if (tex != null)
                target.style.backgroundImage = new StyleBackground(tex);
        }

        private static string ShortOriginLabel(OriginType o) => o switch
        {
            OriginType.TanTu => "Tán Tu",
            OriginType.DeTuTheGia => "Thế Gia",
            OriginType.CoNhi => "Cô Nhi",
            OriginType.NguoiBiTruySat => "Truy Sát",
            OriginType.HauDueCoToc => "Cổ Tộc",
            _ => "Phàm Nhân"
        };

        private static void StyleSegment(Button btn, bool active)
        {
            btn.style.backgroundColor = active ? GoldGlowBg : JadeSlotBg;
            btn.style.color = active ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextMuted;
            ApplyBorder(btn, active ? 2f : 1.2f, active ? CuuThienPalette.AccentGold : GoldHairline, 6);
        }

        private static Button MakeSegmentBtn(string text, Action onClick)
        {
            var b = new Button(onClick) { text = text };
            b.style.flexGrow = 1;
            b.style.height = 32;
            b.style.fontSize = 11;
            b.style.unityFontStyleAndWeight = FontStyle.Bold;
            return b;
        }

        private static VisualElement MakeTuTienPanel(float w, float h, float pad)
        {
            var p = new VisualElement();
            if (w > 0) p.style.width = w;
            if (h > 0) p.style.height = h;
            p.style.backgroundColor = JadeObsidian;
            p.style.paddingLeft = p.style.paddingRight = pad;
            p.style.paddingTop = p.style.paddingBottom = pad;
            ApplyBorder(p, 1.8f, GoldTrim, 8);
            p.generateVisualContent += DrawTuTienFrame;
            return p;
        }

        private static VisualElement MakeScrollHeader(string title, string sub)
        {
            var hdr = new VisualElement { style = { alignItems = Align.Center, marginBottom = 6 } };
            hdr.Add(MakeLabel(title, 15, CuuThienPalette.AccentGold, FontStyle.Bold));
            if (!string.IsNullOrEmpty(sub))
                hdr.Add(MakeLabel(sub, 9, CuuThienPalette.UiTextMuted));
            hdr.Add(MakeGoldDivider());
            return hdr;
        }

        private static VisualElement MakeGoldDivider()
        {
            return new VisualElement
            {
                style =
                {
                    height = 1,
                    width = Length.Percent(92),
                    marginTop = 5,
                    backgroundColor = GoldHairline
                }
            };
        }

        private static void SetBar(VisualElement fill, Label txt, int cur, int max, string label)
        {
            float pct = max > 0 ? Mathf.Clamp01((float)cur / max) * 100f : 0f;
            if (fill != null) fill.style.width = Length.Percent(pct);
            if (txt != null) txt.text = $"{label}: {cur:N0} / {max:N0}";
        }

        private static VisualElement MakeTuTienBar(Color col, out VisualElement fill, out Label txt)
        {
            var track = new VisualElement();
            track.style.height = 17;
            track.style.marginTop = 3;
            track.style.justifyContent = Justify.Center;
            track.style.backgroundColor = new Color(0.03f, 0.04f, 0.07f, 0.96f);
            ApplyBorder(track, 1.2f, GoldHairline, 4);
            track.style.overflow = Overflow.Hidden;

            fill = new VisualElement();
            fill.style.position = Position.Absolute;
            fill.style.left = fill.style.top = 0;
            fill.style.height = Length.Percent(100);
            fill.style.width = Length.Percent(100);
            fill.style.backgroundColor = col;

            // Subtle upper specular highlight ribbon inside the essence bar
            var sheen = new VisualElement();
            sheen.style.height = 3;
            sheen.style.width = Length.Percent(100);
            sheen.style.backgroundColor = new Color(1f, 1f, 1f, 0.22f);
            fill.Add(sheen);

            track.Add(fill);

            txt = MakeLabel("", 10, CuuThienPalette.UiTextPrimary, FontStyle.Bold);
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

        private static Label MakeLabel(string text, int size, Color col, FontStyle style = FontStyle.Normal)
        {
            var l = new Label(text);
            l.style.fontSize = size;
            l.style.color = col;
            l.style.unityFontStyleAndWeight = style;
            return l;
        }

        private static Button MakeBtn(string text, Action onClick)
        {
            var b = new Button(onClick) { text = text };
            b.style.backgroundColor = JadeSlotBg;
            b.style.color = CuuThienPalette.UiTextPrimary;
            b.style.fontSize = 11;
            b.style.marginRight = 5;
            b.style.marginBottom = 3;
            b.style.paddingLeft = b.style.paddingRight = 8;
            b.style.paddingTop = b.style.paddingBottom = 5;
            ApplyBorder(b, 1.2f, GoldTrim, 6);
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
