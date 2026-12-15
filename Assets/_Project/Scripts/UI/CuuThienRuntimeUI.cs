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
    /// AAA 3-Column Dark Xianxia UI Toolkit Interface for "Cửu Thiên Nghịch Mệnh" (Canon 1.0):
    /// - Slide-3 Character Creation & Live 3D Showcase Pedestal (Left: 5 Roles + Male/Female + 6 Origin Crests;
    ///   Center: transparent live 3D draggable showcase + bottom rotate/zoom/preset/skill-test toolbar;
    ///   Right: 5 Equipment Slots + Vector Golden Lotus Realm Gauge + 6-Axis Hexagonal Stat Radar + Enter World)
    /// - In-game [C] Live 3D Character Profile inspector
    /// - Action HUD, Quest Tracker, Branching Moral Choice Dialogue, and [N] 6-Axis NPC Relationship Profile
    /// </summary>
    [RequireComponent(typeof(UIDocument))]
    public class CuuThienRuntimeUI : MonoBehaviour
    {
        [SerializeField] private PanelSettings fallbackPanelSettings;
        [SerializeField] private Font vietnameseFont;

        private UIDocument _doc;
        private ICuuThienWorld _world;
        private bool _is2DMode;

        // Gameplay HUD containers (hidden during Creation / Profile showcase)
        private VisualElement _hudTopLeft, _hudTopRight, _hudBottomBar;
        private VisualElement _hpFill, _mpFill, _qiFill;
        private Label _heroLbl, _realmLbl, _currencyLbl, _hpTxt, _mpTxt, _qiTxt;
        private Label _questTitleLbl, _questBodyLbl, _interactPromptLbl, _toastLbl;
        private Button _skill1Btn, _skill2Btn, _skill3Btn, _breakthroughBtn, _dlgCloseBtn;

        // Modals
        private VisualElement _showcaseOverlay, _leftCreatePanel, _rightProfilePanel, _bottomShowcaseBar;
        private VisualElement _dialogueOverlay, _relationOverlay, _respawnOverlay, _moralChoicesRow;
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

        private static readonly Color GoldBorder = new(0.84f, 0.66f, 0.30f, 0.88f);
        private static readonly Color GoldGlowBg = new(0.32f, 0.22f, 0.08f, 0.92f);
        private static readonly Color ObsidianCard = new(0.055f, 0.075f, 0.115f, 0.91f);
        private static readonly Color SlotBg = new(0.08f, 0.105f, 0.16f, 0.95f);

        private void Start()
        {
            _doc = GetComponent<UIDocument>();
            _world = (ICuuThienWorld)ThanhVanTran2DWorld.Instance ?? ThanhVanTranWorld.Instance;
            _is2DMode = ThanhVanTran2DWorld.Instance != null;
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
            _world.HeroEntity.OnStatsUpdated += OnHeroStatsChanged;

            // Start right on the live 3D Character Creation Showcase Pedestal
            OpenShowcase(creationMode: true);
            RefreshQuestTracker();
            RefreshHud();
        }

        private void OnHeroStatsChanged()
        {
            RefreshHud();
            if (_showcaseOverlay != null && _showcaseOverlay.style.display == DisplayStyle.Flex)
                RefreshShowcasePanel();
        }

        private void Update()
        {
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

            // Show/hide gameplay HUD cleanly so the Creation/Profile stage stays unobstructed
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
        // 3-COLUMN DARK XIANXIA CHARACTER CREATION & PROFILE UI (SLIDE 3 LAYOUT)
        // =========================================================================

        private void BuildThreeColumnShowcaseUI(VisualElement root)
        {
            _showcaseOverlay = new VisualElement();
            _showcaseOverlay.style.position = Position.Absolute;
            _showcaseOverlay.style.left = _showcaseOverlay.style.right = _showcaseOverlay.style.top = _showcaseOverlay.style.bottom = 0;
            _showcaseOverlay.style.flexDirection = FlexDirection.Row;
            _showcaseOverlay.style.justifyContent = Justify.SpaceBetween;
            _showcaseOverlay.style.paddingLeft = _showcaseOverlay.style.paddingRight = 22;
            _showcaseOverlay.style.paddingTop = 20;
            _showcaseOverlay.style.paddingBottom = 18;
            _showcaseOverlay.style.backgroundColor = Color.clear; // Fully transparent center to reveal live 3D Thanh Vân Trấn!

            // 1. LEFT FLOATING PANEL — TẠO NHÂN VẬT
            _leftCreatePanel = BuildLeftCreationPanel();
            _showcaseOverlay.Add(_leftCreatePanel);

            // 2. CENTER TRANSPARENT LIVE 3D STAGE (Click & Drag to rotate hero 360° + Bottom Showcase Toolbar)
            var centerStage = new VisualElement();
            centerStage.style.flexGrow = 1;
            centerStage.style.justifyContent = Justify.SpaceBetween;
            centerStage.style.alignItems = Align.Center;
            centerStage.style.paddingLeft = centerStage.style.paddingRight = 14;

            // Top title crest floating gently above the moonlit pagoda
            var titleBanner = new VisualElement { style = { alignItems = Align.Center, marginTop = 2 } };
            titleBanner.pickingMode = PickingMode.Ignore;
            var mainTitle = MakeLabel("CỬU THIÊN NGHỊCH MỆNH", 20, CuuThienPalette.AccentGold, FontStyle.Bold);
            mainTitle.style.letterSpacing = 3;
            var subTitle = MakeLabel(_is2DMode
                ? "Thanh Vân Trấn 2D • Kéo chuột hoặc bấm Xoay để xem Mặt Trước / Mặt Sau"
                : "Thanh Vân Trấn • Kéo chuột giữa màn hình để xoay 360°", 11, CuuThienPalette.UiTextMuted);
            subTitle.style.marginTop = 2;
            titleBanner.Add(mainTitle);
            titleBanner.Add(subTitle);
            centerStage.Add(titleBanner);

            // Invisible central drag area directly over the 3D Hero Pedestal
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

            // Bottom center toolbar (Rotate / Zoom / Appearance Preset / Test 3D Skill)
            _bottomShowcaseBar = BuildBottomShowcaseToolbar();
            centerStage.Add(_bottomShowcaseBar);
            _showcaseOverlay.Add(centerStage);

            // 3. RIGHT FLOATING PANEL — HỒ SƠ NHÂN VẬT (5 Equipment + Golden Lotus + 6-Axis Radar + Enter World)
            _rightProfilePanel = BuildRightProfilePanel();
            _showcaseOverlay.Add(_rightProfilePanel);

            root.Add(_showcaseOverlay);
        }

        private VisualElement BuildLeftCreationPanel()
        {
            var panel = MakeOrnatePanel(356, -1);
            panel.style.justifyContent = Justify.SpaceBetween;

            // Header
            var hdr = new VisualElement { style = { alignItems = Align.Center, marginBottom = 8 } };
            hdr.Add(MakeLabel("◆  TẠO NHÂN VẬT  ◆", 16, CuuThienPalette.AccentGold, FontStyle.Bold));
            hdr.Add(MakeGoldDivider());
            panel.Add(hdr);

            // Two-column body: Left Role Rail | Right Gender + Origin Crests + Info
            var body = new VisualElement { style = { flexDirection = FlexDirection.Row, flexGrow = 1 } };

            // Left vertical rail: 5 Combat Roles
            var roleRail = new VisualElement { style = { width = 94, marginRight = 10, justifyContent = Justify.SpaceBetween } };
            _roleBtns.Clear();
            foreach (CombatRole r in Enum.GetValues(typeof(CombatRole)))
            {
                CombatRole cap = r;
                var rb = new Button(() =>
                {
                    _pickRole = cap;
                    ApplyLivePreview(playBurst: true);
                });
                rb.style.height = 66;
                rb.style.marginBottom = 6;
                rb.style.paddingLeft = rb.style.paddingRight = 4;
                rb.style.paddingTop = rb.style.paddingBottom = 4;
                rb.style.backgroundColor = SlotBg;
                rb.style.color = CuuThienPalette.UiTextPrimary;
                rb.style.whiteSpace = WhiteSpace.Normal;
                rb.style.unityTextAlign = TextAnchor.MiddleCenter;
                rb.style.fontSize = 11;
                rb.style.unityFontStyleAndWeight = FontStyle.Bold;
                rb.text = $"{CuuThienLore.RoleSymbol(cap)}\n{CuuThienLore.RoleName(cap)}";
                ApplyBorder(rb, 1.5f, GoldBorder, 7);
                _roleBtns[cap] = rb;
                roleRail.Add(rb);
            }
            body.Add(roleRail);

            // Right sub-column inside Left Panel
            var rightCol = new VisualElement { style = { flexGrow = 1, justifyContent = Justify.SpaceBetween } };

            // Gender Switcher (♂ Nam | ♀ Nữ)
            var genderRow = new VisualElement { style = { flexDirection = FlexDirection.Row, marginBottom = 8 } };
            _maleBtn = MakeSegmentBtn("♂  NAM", () => { _pickFemale = false; ApplyLivePreview(playBurst: true); });
            _maleBtn.style.marginRight = 6;
            _femaleBtn = MakeSegmentBtn("♀  NỮ", () => { _pickFemale = true; ApplyLivePreview(playBurst: true); });
            genderRow.Add(_maleBtn);
            genderRow.Add(_femaleBtn);
            rightCol.Add(genderRow);

            // 6 Origin Crests (3x2 circular emblems)
            var originTitle = MakeLabel("HUY HIỆU XUẤT THÂN (6 TUYẾN)", 10, CuuThienPalette.UiTextMuted, FontStyle.Bold);
            originTitle.style.unityTextAlign = TextAnchor.MiddleCenter;
            originTitle.style.marginBottom = 6;
            rightCol.Add(originTitle);

            var originGrid = new VisualElement
            {
                style = { flexDirection = FlexDirection.Row, flexWrap = Wrap.Wrap, justifyContent = Justify.SpaceBetween, marginBottom = 8 }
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
                ob.style.height = 56;
                ob.style.marginBottom = 6;
                ob.style.backgroundColor = SlotBg;
                ob.style.color = CuuThienPalette.UiTextPrimary;
                ob.style.fontSize = 10;
                ob.style.whiteSpace = WhiteSpace.Normal;
                ob.style.unityTextAlign = TextAnchor.MiddleCenter;
                ob.text = $"{CuuThienLore.OriginShortSymbol(cap)}\n{ShortOriginLabel(cap)}";
                ApplyBorder(ob, 1.5f, GoldBorder, 14);
                _originBtns[cap] = ob;
                originGrid.Add(ob);
            }
            rightCol.Add(originGrid);

            // Role Specs & Origin Description Card (with real Concept Art Portrait!)
            var infoCard = new VisualElement
            {
                style =
                {
                    backgroundColor = new Color(0.035f, 0.05f, 0.08f, 0.88f),
                    paddingLeft = 8, paddingRight = 8, paddingTop = 8, paddingBottom = 8,
                    marginBottom = 8
                }
            };
            ApplyBorder(infoCard, 1f, new Color(0.75f, 0.58f, 0.25f, 0.45f), 6);

            var topInfoRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center } };
            _createPortraitImg = MakePortraitFrame(68);
            _createPortraitImg.style.marginRight = 8;
            var specCol = new VisualElement { style = { flexGrow = 1 } };

            _classNameLbl = MakeLabel("PHÁI: KIẾM TU", 12, CuuThienPalette.AccentGold, FontStyle.Bold);
            _difficultyLbl = MakeLabel("ĐỘ KHÓ: ★★★★☆", 11, CuuThienPalette.AccentGold);
            _difficultyLbl.style.marginTop = 2;
            _roleTagLbl = MakeLabel("VAI TRÒ: CẬN CHIẾN DPS", 9, CuuThienPalette.AccentCyan, FontStyle.Bold);
            _roleTagLbl.style.marginTop = 2;
            _roleTagLbl.style.whiteSpace = WhiteSpace.Normal;
            _model3dStatusLbl = MakeLabel("3D: Khung chờ .fbx/.glb", 9, CuuThienPalette.UiTextMuted);
            _model3dStatusLbl.style.marginTop = 3;

            specCol.Add(_classNameLbl);
            specCol.Add(_difficultyLbl);
            specCol.Add(_roleTagLbl);
            specCol.Add(_model3dStatusLbl);
            topInfoRow.Add(_createPortraitImg);
            topInfoRow.Add(specCol);

            _originDetailLbl = MakeLabel("", 10, CuuThienPalette.UiTextMuted);
            _originDetailLbl.style.marginTop = 6;
            _originDetailLbl.style.whiteSpace = WhiteSpace.Normal;

            infoCard.Add(topInfoRow);
            infoCard.Add(_originDetailLbl);
            rightCol.Add(infoCard);

            // Character Name Input
            var nameBox = new VisualElement();
            var nameLbl = MakeLabel("DANH XƯNG TU SĨ:", 10, CuuThienPalette.AccentGold, FontStyle.Bold);
            nameLbl.style.marginBottom = 3;
            _nameInput = new TextField { value = "Lâm Nghịch Thiên" };
            _nameInput.style.height = 28;
            _nameInput.style.fontSize = 12;
            nameBox.Add(nameLbl);
            nameBox.Add(_nameInput);
            rightCol.Add(nameBox);

            body.Add(rightCol);
            panel.Add(body);
            return panel;
        }

        private VisualElement BuildBottomShowcaseToolbar()
        {
            var bar = new VisualElement
            {
                style =
                {
                    flexDirection = FlexDirection.Row,
                    alignItems = Align.Center,
                    backgroundColor = ObsidianCard,
                    paddingLeft = 10, paddingRight = 10, paddingTop = 6, paddingBottom = 6
                }
            };
            // Keep Character Creation bottom toolbar cleanly centered between Left (356px) and Right (376px) panels with zero overlap
            bar.style.flexWrap = Wrap.Wrap;
            bar.style.justifyContent = Justify.Center;
            bar.style.maxWidth = 460;
            ApplyBorder(bar, 1.5f, GoldBorder, 8);

            bar.Add(MakeBtn("◄ Xoay Trái", () => { if (_world?.HeroEntity != null) _world.HeroEntity.ShowcaseYaw -= 45f; }));
            _autoRotateBtn = MakeBtn("Tự Xoay: Tắt", () =>
            {
                if (_world?.HeroEntity == null) return;
                _world.HeroEntity.AutoRotateShowcase = !_world.HeroEntity.AutoRotateShowcase;
                _autoRotateBtn.text = _world.HeroEntity.AutoRotateShowcase ? "Tự Xoay: Bật" : "Tự Xoay: Tắt";
            });
            bar.Add(_autoRotateBtn);
            bar.Add(MakeBtn("Xoay Phải ►", () => { if (_world?.HeroEntity != null) _world.HeroEntity.ShowcaseYaw += 45f; }));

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

            _presetBtn = MakeBtn("Tùy Biến: Thanh Vân Bạch Y", () =>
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
            var outer = new VisualElement { style = { width = 376, justifyContent = Justify.SpaceBetween } };

            var panel = MakeOrnatePanel(376, -1);
            panel.style.flexGrow = 1;

            // Header
            var hdr = new VisualElement { style = { alignItems = Align.Center, marginBottom = 6 } };
            hdr.Add(MakeLabel("HỒ SƠ NHÂN VẬT", 16, CuuThienPalette.AccentGold, FontStyle.Bold));
            hdr.Add(MakeLabel("◆  TRANG BỊ & THUỘC TÍNH  ◆", 10, CuuThienPalette.UiTextMuted));
            hdr.Add(MakeGoldDivider());
            panel.Add(hdr);

            // Body split: Left 5 Equipment Slots | Right Golden Lotus + 6-Axis Radar + Bars
            var body = new VisualElement { style = { flexDirection = FlexDirection.Row, flexGrow = 1 } };

            // Left column: 5 Equipment Slots with custom vector gold emblems
            var equipCol = new VisualElement { style = { width = 108, marginRight = 10, justifyContent = Justify.SpaceBetween } };
            var eqHeader = MakeLabel("TRANG BỊ", 10, CuuThienPalette.AccentGold, FontStyle.Bold);
            eqHeader.style.unityTextAlign = TextAnchor.MiddleCenter;
            eqHeader.style.marginBottom = 4;
            equipCol.Add(eqHeader);

            equipCol.Add(MakeEquipSlot("VŨ KHÍ", 0, out _eqWeaponLbl, out _eqWeaponTile));
            equipCol.Add(MakeEquipSlot("CHIẾN BÀO", 1, out _eqArmorLbl, out _));
            equipCol.Add(MakeEquipSlot("NGỌC BỘI", 2, out _eqPendantLbl, out _));
            equipCol.Add(MakeEquipSlot("PHÁP BẢO", 3, out _eqRelicLbl, out _));
            equipCol.Add(MakeEquipSlot("KIẾM TÂM", 4, out _eqHeartLbl, out _));
            body.Add(equipCol);

            // Right column: Cultivation Realm Golden Lotus + Hexagonal Radar + Horizontal Bars
            var statsCol = new VisualElement { style = { flexGrow = 1, justifyContent = Justify.SpaceBetween } };

            // 1. Cultivation Realm Lotus Gauge
            var realmBox = new VisualElement { style = { alignItems = Align.Center } };
            realmBox.Add(MakeLabel("CẢNH GIỚI TU LUYỆN", 10, CuuThienPalette.AccentGold, FontStyle.Bold));

            _lotusCanvas = new VisualElement { style = { width = 112, height = 112, marginTop = 2, marginBottom = 2 } };
            _lotusCanvas.generateVisualContent += DrawGoldenLotusGauge;
            realmBox.Add(_lotusCanvas);

            _lotusRealmLbl = MakeLabel("Luyện Thể • Sơ Kỳ", 12, CuuThienPalette.AccentGold, FontStyle.Bold);
            _lotusSubLbl = MakeLabel("Linh Khí: 0 / 100", 10, CuuThienPalette.UiTextMuted);
            realmBox.Add(_lotusRealmLbl);
            realmBox.Add(_lotusSubLbl);
            statsCol.Add(realmBox);

            // 2. Attributes Hexagonal Radar Chart
            var radarBox = new VisualElement { style = { alignItems = Align.Center, marginTop = 4 } };
            radarBox.Add(MakeLabel("BIỂU ĐỒ THUỘC TÍNH", 10, CuuThienPalette.AccentGold, FontStyle.Bold));

            _radarCanvas = new VisualElement { style = { width = 166, height = 136, marginTop = 2 } };
            _radarCanvas.generateVisualContent += DrawHexStatRadar;
            // Radar axis labels positioned neatly around the hexagon
            AddRadarAxisTag(_radarCanvas, "CÔNG", 64, 0);
            AddRadarAxisTag(_radarCanvas, "THỦ", 132, 32);
            AddRadarAxisTag(_radarCanvas, "THÂN", 128, 92);
            AddRadarAxisTag(_radarCanvas, "LINH", 66, 120);
            AddRadarAxisTag(_radarCanvas, "BẠO", 4, 92);
            AddRadarAxisTag(_radarCanvas, "KHỐNG", 0, 32);
            radarBox.Add(_radarCanvas);
            statsCol.Add(radarBox);

            // 3. Five compact golden horizontal stat bars (matching Slide 3 bottom-right!)
            var barsBox = new VisualElement { style = { marginTop = 4 } };
            string[] barNames = { "CÔNG", "THỦ", "THÂN", "BẠO", "KHỐNG" };
            for (int i = 0; i < 5; i++)
            {
                var row = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center, marginBottom = 4 } };
                var lbl = MakeLabel(barNames[i], 9, CuuThienPalette.UiTextMuted, FontStyle.Bold);
                lbl.style.width = 40;
                var track = new VisualElement { style = { flexGrow = 1, height = 7, backgroundColor = new Color(0.11f, 0.14f, 0.20f, 0.95f) } };
                ApplyBorder(track, 1f, new Color(0.55f, 0.42f, 0.18f, 0.6f), 3);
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

            // Prominent Golden ENTER WORLD / CLOSE PROFILE Button right below the Right Panel (exact Slide 3 placement!)
            _enterOrCloseBtn = new Button(OnPrimaryShowcaseAction)
            {
                text = "◆  BƯỚC VÀO THẾ GIỚI  ◆"
            };
            _enterOrCloseBtn.style.height = 44;
            _enterOrCloseBtn.style.marginTop = 10;
            _enterOrCloseBtn.style.backgroundColor = CuuThienPalette.AccentGold;
            _enterOrCloseBtn.style.color = new Color(0.08f, 0.06f, 0.04f, 1f);
            _enterOrCloseBtn.style.fontSize = 15;
            _enterOrCloseBtn.style.unityFontStyleAndWeight = FontStyle.Bold;
            _enterOrCloseBtn.style.letterSpacing = 1.5f;
            ApplyBorder(_enterOrCloseBtn, 2f, new Color(1f, 0.91f, 0.62f, 1f), 8);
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
                ShowToast("Chào mừng đến Thanh Vân Trấn! Gặp Tô Vân Ninh phía trước bấm [F] • Bấm [C] mở Hồ Sơ bất cứ lúc nào.", CuuThienPalette.AccentCyan);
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
            _enterOrCloseBtn.text = creationMode ? "◆  BƯỚC VÀO THẾ GIỚI  ◆" : "◆  QUAY LẠI CHIẾN ĐẤU [C]  ◆";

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

            // Highlight active Role rail button
            foreach (var kv in _roleBtns)
            {
                bool active = kv.Key == role;
                kv.Value.style.backgroundColor = active ? GoldGlowBg : SlotBg;
                kv.Value.style.color = active ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextPrimary;
                ApplyBorder(kv.Value, active ? 2.2f : 1.2f, active ? roleCol : new Color(0.55f, 0.45f, 0.24f, 0.55f), 7);
            }

            // Highlight Gender buttons
            StyleSegment(_maleBtn, !female);
            StyleSegment(_femaleBtn, female);

            // Highlight active Origin Crest
            foreach (var kv in _originBtns)
            {
                bool active = kv.Key == origin;
                kv.Value.style.backgroundColor = active ? GoldGlowBg : SlotBg;
                kv.Value.style.color = active ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextPrimary;
                ApplyBorder(kv.Value, active ? 2.2f : 1.2f, active ? CuuThienPalette.AccentGold : new Color(0.55f, 0.45f, 0.24f, 0.55f), 14);
            }

            // Role & Origin Spec Text + Live Concept Art Portrait
            string modelId = ExternalModelLoader3D.GetHeroModelId(role, female);
            SetPortrait(_createPortraitImg, modelId);
            if (_model3dStatusLbl != null)
            {
                if (_is2DMode)
                {
                    bool has2D = BillboardCharacter3D.HasSprites(modelId);
                    _model3dStatusLbl.text = has2D ? $"Sprite 2D: {modelId}" : "Sprite 2D: Dùng mẫu cùng phái";
                    _model3dStatusLbl.style.color = new Color(0.32f, 0.90f, 0.62f, 1f);
                }
                else
                {
                    bool hasExternal3D = Resources.Load<GameObject>("Models3D/Heroes/" + modelId) != null;
                    _model3dStatusLbl.text = hasExternal3D ? $"3D: Đã nạp {modelId}" : $"3D: Chờ {modelId}.fbx/.glb";
                    _model3dStatusLbl.style.color = hasExternal3D ? new Color(0.32f, 0.90f, 0.62f, 1f) : CuuThienPalette.UiTextMuted;
                }
            }
            _classNameLbl.text = $"PHÁI: {CuuThienLore.RoleName(role).ToUpper()} ({(female ? "NỮ" : "NAM")})";
            _difficultyLbl.text = $"ĐỘ KHÓ: {CuuThienLore.RoleDifficultyStars(role)}";
            _roleTagLbl.text = $"VAI TRÒ: {CuuThienLore.RoleCombatTag(role)}";
            _originDetailLbl.text = $"• Xuất thân {CuuThienLore.OriginName(origin)}: {CuuThienLore.OriginDesc(origin)}\n• Thiên phú: {CuuThienLore.OriginBonusTag(origin)}";

            // Preset toolbar button label
            if (_presetBtn != null)
                _presetBtn.text = $"Tùy Biến: {CuuThienLore.AppearancePresetName(preset)}";

            // 5 Equipment Slots
            _eqWeaponLbl.text = CuuThienLore.RoleWeaponName(role);
            _eqArmorLbl.text = CuuThienLore.AppearancePresetName(preset);
            _eqPendantLbl.text = origin == OriginType.DeTuTheGia ? "Thế Gia Ngọc Bội" : "Thanh Vân Ngọc Bội";
            _eqRelicLbl.text = CuuThienLore.RoleRelicName(role);
            _eqHeartLbl.text = "Mảnh Hồn Nguyên";
            if (_eqWeaponTile != null)
                ApplyBorder(_eqWeaponTile, 2f, roleCol, 6);

            // Golden Lotus Cultivation Gauge
            _lotusRealmLbl.text = CuuThienLore.FormatRealm(h.RealmMajor, h.RealmMinor);
            int stepIdx = (int)h.RealmMajor * 4 + (int)h.RealmMinor;
            float qiFrac = h.RequiredQi > 0 ? Mathf.Clamp01((float)h.CurrentQi / h.RequiredQi) : 0f;
            _lotusProgress = _isCreationFlow ? 0.35f + (int)role * 0.10f : Mathf.Clamp01((stepIdx + qiFrac) / 16f + 0.12f);
            _lotusSubLbl.text = _isCreationFlow
                ? $"Khởi đầu Mùa 1 • Sinh Lực {h.MaxHp}"
                : $"Linh Khí: {h.CurrentQi}/{h.RequiredQi} • Bạc: {h.SilverGold:N0}";
            _lotusCanvas?.MarkDirtyRepaint();

            // 6-Axis Radar & 5 Horizontal Bars
            _currentRadarValues = CuuThienLore.GetRoleRadarStats(role, origin, h.RealmMajor, h.RealmMinor);
            _radarCanvas?.MarkDirtyRepaint();

            int[] barMap = { 0, 1, 2, 4, 5 }; // CÔNG, THỦ, THÂN, BẠO, KHỐNG
            for (int i = 0; i < 5; i++)
            {
                float v = _currentRadarValues[barMap[i]];
                _statBarFills[i].style.width = Length.Percent(v * 100f);
                _statBarValLbls[i].text = Mathf.RoundToInt(v * 100f).ToString();
            }
        }

        // =========================================================================
        // VECTOR PAINTER2D: GOLDEN LOTUS REALM GAUGE & 6-AXIS HEX STAT RADAR
        // =========================================================================

        private void DrawGoldenLotusGauge(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D;
            Vector2 c = new(56f, 56f);

            // Outer dark halo track
            p.strokeColor = new Color(0.32f, 0.25f, 0.14f, 0.65f);
            p.lineWidth = 6f;
            p.BeginPath();
            p.Arc(c, 46f, 0f, 360f);
            p.Stroke();

            // Glowing Gold Progress Arc
            p.strokeColor = CuuThienPalette.AccentGold;
            p.lineWidth = 5.5f;
            p.BeginPath();
            p.Arc(c, 46f, -90f, -90f + 360f * Mathf.Clamp(_lotusProgress, 0.12f, 1f));
            p.Stroke();

            // Inner delicate ornate ring
            p.strokeColor = new Color(0.95f, 0.78f, 0.36f, 0.45f);
            p.lineWidth = 1.5f;
            p.BeginPath();
            p.Arc(c, 36f, 0f, 360f);
            p.Stroke();

            // Golden Lotus Petals (5 sculpted layered petals)
            DrawLotusPetal(p, c + new Vector2(0f, 16f), 0f, 34f, 15f, new Color(0.96f, 0.78f, 0.32f, 0.95f));
            DrawLotusPetal(p, c + new Vector2(-5f, 17f), -32f, 30f, 13f, new Color(0.88f, 0.65f, 0.22f, 0.88f));
            DrawLotusPetal(p, c + new Vector2(5f, 17f), 32f, 30f, 13f, new Color(0.88f, 0.65f, 0.22f, 0.88f));
            DrawLotusPetal(p, c + new Vector2(-10f, 18f), -60f, 25f, 11f, new Color(0.75f, 0.52f, 0.18f, 0.82f));
            DrawLotusPetal(p, c + new Vector2(10f, 18f), 60f, 25f, 11f, new Color(0.75f, 0.52f, 0.18f, 0.82f));

            // Glowing spirit pearl core inside the lotus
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
            Vector2 c = new(83f, 68f);
            float maxR = 48f;

            // 3 Concentric dark-gold hexagonal spiderweb grids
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

            // 6 Radial axes
            p.strokeColor = new Color(0.72f, 0.58f, 0.30f, 0.28f);
            p.lineWidth = 1.0f;
            for (int i = 0; i < 6; i++)
            {
                p.BeginPath();
                p.MoveTo(c);
                p.LineTo(HexPoint(c, maxR, i));
                p.Stroke();
            }

            // Filled translucent golden stat polygon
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

            // Glowing vertex dots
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
            var wrap = new VisualElement { style = { alignItems = Align.Center, marginBottom = 4 } };
            tile = new VisualElement
            {
                style =
                {
                    width = 50, height = 50,
                    backgroundColor = SlotBg,
                    alignItems = Align.Center,
                    justifyContent = Justify.Center
                }
            };
            ApplyBorder(tile, 1.5f, GoldBorder, 6);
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
            Vector2 c = new(25f, 25f);
            p.strokeColor = CuuThienPalette.AccentGold;
            p.lineWidth = 2.0f;

            switch (kind)
            {
                case 0: // Sword / Weapon diagonal blade
                    p.strokeColor = CuuThienPalette.AccentCyan;
                    p.lineWidth = 3.0f;
                    p.BeginPath();
                    p.MoveTo(new Vector2(12f, 38f));
                    p.LineTo(new Vector2(38f, 12f));
                    p.Stroke();
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.lineWidth = 2.4f;
                    p.BeginPath();
                    p.MoveTo(new Vector2(14f, 26f));
                    p.LineTo(new Vector2(24f, 36f));
                    p.Stroke();
                    break;

                case 1: // Armor / Robe silhouette
                    p.fillColor = new Color(0.85f, 0.80f, 0.72f, 0.85f);
                    p.BeginPath();
                    p.MoveTo(new Vector2(17f, 12f));
                    p.LineTo(new Vector2(33f, 12f));
                    p.LineTo(new Vector2(40f, 22f));
                    p.LineTo(new Vector2(34f, 25f));
                    p.LineTo(new Vector2(32f, 39f));
                    p.LineTo(new Vector2(18f, 39f));
                    p.LineTo(new Vector2(16f, 25f));
                    p.LineTo(new Vector2(10f, 22f));
                    p.ClosePath();
                    p.Fill();
                    p.Stroke();
                    break;

                case 2: // Jade Pendant ring
                    p.strokeColor = new Color(0.28f, 0.86f, 0.62f, 0.95f);
                    p.lineWidth = 5.0f;
                    p.BeginPath();
                    p.Arc(c, 11f, 0f, 360f);
                    p.Stroke();
                    p.strokeColor = CuuThienPalette.AccentGold;
                    p.lineWidth = 1.6f;
                    p.BeginPath();
                    p.MoveTo(new Vector2(25f, 6f));
                    p.LineTo(new Vector2(25f, 14f));
                    p.Stroke();
                    break;

                case 3: // Spirit Relic / Talisman Scroll
                    p.fillColor = new Color(0.18f, 0.25f, 0.36f, 0.95f);
                    p.BeginPath();
                    p.MoveTo(new Vector2(15f, 11f));
                    p.LineTo(new Vector2(35f, 11f));
                    p.LineTo(new Vector2(35f, 39f));
                    p.LineTo(new Vector2(15f, 39f));
                    p.ClosePath();
                    p.Fill();
                    p.Stroke();
                    p.strokeColor = CuuThienPalette.AccentCyan;
                    p.lineWidth = 1.8f;
                    p.BeginPath();
                    p.Arc(c, 5.5f, 0f, 360f);
                    p.Stroke();
                    break;

                default: // Sword Heart / Primordial Soul Shard crystal
                    p.fillColor = new Color(0.29f, 0.83f, 0.91f, 0.88f);
                    p.strokeColor = new Color(0.85f, 0.97f, 1f, 0.95f);
                    p.lineWidth = 1.8f;
                    p.BeginPath();
                    p.MoveTo(new Vector2(25f, 9f));
                    p.LineTo(new Vector2(36f, 24f));
                    p.LineTo(new Vector2(25f, 41f));
                    p.LineTo(new Vector2(14f, 24f));
                    p.ClosePath();
                    p.Fill();
                    p.Stroke();
                    break;
            }
        }

        // =========================================================================
        // GAMEPLAY HUD, QUEST TRACKER, DIALOGUE & NPC RELATIONSHIP MODALS
        // =========================================================================

        private void BuildTopLeftHud(VisualElement root)
        {
            _hudTopLeft = MakePanel(386, -1);
            _hudTopLeft.style.position = Position.Absolute;
            _hudTopLeft.style.left = 14;
            _hudTopLeft.style.top = 14;
            _hudTopLeft.style.paddingLeft = _hudTopLeft.style.paddingRight = 12;
            _hudTopLeft.style.paddingTop = _hudTopLeft.style.paddingBottom = 10;

            var topRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center, marginBottom = 4 } };
            _hudPortraitImg = MakePortraitFrame(56);
            _hudPortraitImg.style.marginRight = 10;
            var idCol = new VisualElement { style = { flexGrow = 1 } };

            _heroLbl = MakeLabel("Nghịch Mệnh Giả (Kiếm Tu)", 14, CuuThienPalette.AccentGold, FontStyle.Bold);
            _realmLbl = MakeLabel("Luyện Thể • Sơ Kỳ", 12, CuuThienPalette.AccentCyan);
            _currencyLbl = MakeLabel("Bạc: 120  |  Danh vọng Chính Đạo: 0", 11, CuuThienPalette.UiTextMuted);

            idCol.Add(_heroLbl);
            idCol.Add(_realmLbl);
            idCol.Add(_currencyLbl);
            topRow.Add(_hudPortraitImg);
            topRow.Add(idCol);

            _hudTopLeft.Add(topRow);
            _hudTopLeft.Add(MakeBar(CuuThienPalette.UiBarHp, out _hpFill, out _hpTxt));
            _hudTopLeft.Add(MakeBar(CuuThienPalette.UiBarMp, out _mpFill, out _mpTxt));
            _hudTopLeft.Add(MakeBar(CuuThienPalette.UiBarQi, out _qiFill, out _qiTxt));
            root.Add(_hudTopLeft);
        }

        private void BuildTopRightQuestTracker(VisualElement root)
        {
            _hudTopRight = MakePanel(334, -1);
            _hudTopRight.style.position = Position.Absolute;
            _hudTopRight.style.right = 14;
            _hudTopRight.style.top = 14;
            _hudTopRight.style.paddingLeft = _hudTopRight.style.paddingRight = 12;
            _hudTopRight.style.paddingTop = _hudTopRight.style.paddingBottom = 10;

            _questTitleLbl = MakeLabel("CHÍNH TUYẾN: HUYẾT ẤN THANH VÂN", 13, CuuThienPalette.AccentCrimson, FontStyle.Bold);
            _questBodyLbl = MakeLabel("", 12, CuuThienPalette.UiTextPrimary);
            _questBodyLbl.style.whiteSpace = WhiteSpace.Normal;
            _questBodyLbl.style.marginTop = 5;

            var camTip = MakeLabel(_is2DMode
                ? "WASD / Mũi tên đi • Chuột trái đánh • [1][2][3] Kỹ năng • [Space] Nhảy • [Shift] Lướt • [C] Hồ Sơ • [Tab] Đổi Phái"
                : "WASD đi • Chuột phải/Q-E xoay 360° • [C] Hồ Sơ 3D • [Tab] Đổi Phái", 10, CuuThienPalette.UiTextMuted);
            camTip.style.marginTop = 8;
            camTip.style.whiteSpace = WhiteSpace.Normal;

            _hudTopRight.Add(_questTitleLbl);
            _hudTopRight.Add(_questBodyLbl);
            _hudTopRight.Add(camTip);
            root.Add(_hudTopRight);
        }

        private void BuildToastAndInteractPrompt(VisualElement root)
        {
            _toastLbl = MakeLabel("", 13, CuuThienPalette.AccentGold, FontStyle.Bold);
            _toastLbl.style.position = Position.Absolute;
            _toastLbl.style.top = 182;
            _toastLbl.style.right = 14;
            _toastLbl.style.maxWidth = 350;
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
            _hudBottomBar = MakePanel(-1, -1);
            _hudBottomBar.style.position = Position.Absolute;
            _hudBottomBar.style.bottom = 14;
            _hudBottomBar.style.alignSelf = Align.Center;
            _hudBottomBar.style.flexDirection = FlexDirection.Row;
            _hudBottomBar.style.paddingLeft = _hudBottomBar.style.paddingRight = 10;
            _hudBottomBar.style.paddingTop = _hudBottomBar.style.paddingBottom = 7;

            _hudBottomBar.Add(MakeBtn("[LMB] Combo 3 Nhịp", () => _world.HeroEntity.TryBasicAttack()));
            _skill1Btn = MakeBtn("[1] Vạn Kiếm", () => _world.HeroEntity.TryCastSkill(0));
            _skill2Btn = MakeBtn("[2] Huyết Ảnh Bộ", () => _world.HeroEntity.TryCastSkill(1));
            _skill3Btn = MakeBtn("[3] Cửu Thiên Trận", () => _world.HeroEntity.TryCastSkill(2));
            _hudBottomBar.Add(_skill1Btn);
            _hudBottomBar.Add(_skill2Btn);
            _hudBottomBar.Add(_skill3Btn);
            _hudBottomBar.Add(MakeBtn("[Tab] Đổi Phái", () => _world.HeroEntity.CycleCombatRole()));
            _breakthroughBtn = MakeBtn("[B] Độ Kiếp", () => _world.HeroEntity.TryBreakthrough());
            _hudBottomBar.Add(_breakthroughBtn);
            _hudBottomBar.Add(MakeBtn(_is2DMode ? "[C] Hồ Sơ 2D" : "[C] Hồ Sơ 3D", () => OpenShowcase(creationMode: false)));
            var relBtn = MakeBtn("[N] Quan Hệ NPC", () =>
            {
                _relationOverlay.style.display = DisplayStyle.Flex;
                RefreshRelationModal();
            });
            relBtn.style.marginRight = 0;
            _hudBottomBar.Add(relBtn);

            root.Add(_hudBottomBar);
        }

        private void BuildDialogueModal(VisualElement root)
        {
            _dialogueOverlay = MakeDimOverlay();
            var panel = MakePanel(580, -1);
            panel.style.paddingLeft = panel.style.paddingRight = 20;
            panel.style.paddingTop = panel.style.paddingBottom = 16;

            var dlgHead = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center } };
            _dlgPortraitImg = MakePortraitFrame(72);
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

            _dlgCloseBtn = MakeBtn("Tiếp tục", () => _dialogueOverlay.style.display = DisplayStyle.None);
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
            var panel = MakePanel(500, -1);
            panel.style.paddingLeft = panel.style.paddingRight = 20;
            panel.style.paddingTop = panel.style.paddingBottom = 16;

            var top = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween } };
            top.Add(MakeLabel("HỒ SƠ QUAN HỆ NPC (6 TRỤC NHÂN QUẢ)", 15, CuuThienPalette.AccentGold, FontStyle.Bold));
            top.Add(MakeBtn("[X] Đóng", () => _relationOverlay.style.display = DisplayStyle.None));
            panel.Add(top);

            var relBodyRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.FlexStart, marginTop = 10 } };
            _relPortraitImg = MakePortraitFrame(78);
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
            _heroLbl.text = $"{h.HeroName} ({CuuThienLore.RoleName(h.CombatRole)} • {CuuThienLore.OriginName(h.Origin)})";
            _realmLbl.text = $"Cảnh Giới: {CuuThienLore.FormatRealm(h.RealmMajor, h.RealmMinor)}";
            _currencyLbl.text = $"Bạc: {h.SilverGold:N0}  |  Danh vọng Chính Đạo: {h.SectReputation}";

            SetBar(_hpFill, _hpTxt, h.CurrentHp, h.MaxHp, "Sinh Lực");
            SetBar(_mpFill, _mpTxt, Mathf.FloorToInt(h.CurrentMp), Mathf.FloorToInt(h.MaxMp), "Linh Lực");
            SetBar(_qiFill, _qiTxt, h.CurrentQi, h.RequiredQi, h.CanBreakthrough ? "SẴN SÀNG ĐỘ KIẾP [B]" : "Linh Khí");

            if (_skill1Btn != null)
            {
                string s1 = Hero3DController.GetSkill1Name(h.CombatRole);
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
            _toastTimer = 5.0f;
        }

        private VisualElement MakePortraitFrame(float size)
        {
            var img = new VisualElement
            {
                style =
                {
                    width = size, height = size,
                    minWidth = size, minHeight = size,
                    backgroundColor = SlotBg,
                    backgroundSize = new BackgroundSize(BackgroundSizeType.Cover)
                }
            };
            ApplyBorder(img, 2f, CuuThienPalette.AccentGold, 8);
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
            btn.style.backgroundColor = active ? GoldGlowBg : SlotBg;
            btn.style.color = active ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextMuted;
            ApplyBorder(btn, active ? 2f : 1.2f, active ? CuuThienPalette.AccentGold : new Color(0.55f, 0.45f, 0.24f, 0.5f), 6);
        }

        private static Button MakeSegmentBtn(string text, Action onClick)
        {
            var b = new Button(onClick) { text = text };
            b.style.flexGrow = 1;
            b.style.height = 34;
            b.style.fontSize = 12;
            b.style.unityFontStyleAndWeight = FontStyle.Bold;
            return b;
        }

        private static VisualElement MakeOrnatePanel(float w, float h)
        {
            var p = new VisualElement();
            if (w > 0) p.style.width = w;
            if (h > 0) p.style.height = h;
            p.style.backgroundColor = ObsidianCard;
            p.style.paddingLeft = p.style.paddingRight = 14;
            p.style.paddingTop = p.style.paddingBottom = 14;
            ApplyBorder(p, 2f, GoldBorder, 10);
            return p;
        }

        private static VisualElement MakeGoldDivider()
        {
            var d = new VisualElement
            {
                style =
                {
                    height = 1,
                    width = Length.Percent(92),
                    marginTop = 6,
                    backgroundColor = new Color(0.84f, 0.66f, 0.30f, 0.55f)
                }
            };
            return d;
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

        private static Button MakeBtn(string text, Action onClick)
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
