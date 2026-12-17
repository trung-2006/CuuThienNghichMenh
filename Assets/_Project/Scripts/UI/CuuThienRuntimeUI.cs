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
    /// Commercial Vietnamese Tu Tiên / Tiên Hiệp MMORPG UI Toolkit Interface for "Cửu Thiên Nghịch Mệnh":
    /// - Open, airy viewport (80%+ unobstructed world) with floating MMORPG nameplates over Hero, NPCs, Clues & Boss
    /// - Top-Left compact Avatar + Chiến Lực + slim essence bars + VIP/Online Timer + floating blue Thần Kiếm Relic ("Tặng 3 ngày")
    /// - Mid-Left translucent clickable Quest Strip (auto-navigates cleanly across gate & bridge!)
    /// - Top-Right 2-row glossy painted PNG icon cluster (Shop, Phúc Lợi, Nhận Thưởng, Bản Đồ [M], Đạo Quả [C], Nhân Quả [N], Đổi Phái)
    /// - Bottom-Center translucent Chat Box with working channel tabs, working input field, shortcut pills (Túi / Treo / Bạc / Phái / Bản Đồ),
    ///   floating claim-reminder speech bubble, and glowing Mạnh Lên medallion
    /// - Bottom-Right curved quarter-circle painted glowing Skill Orb Arc (ĐÁNH + [1][2][3] + Độ Kiếp [B] + Treo Máy)
    /// - 100% Functional Modals: Túi Đồ & Trang Bị [I], Tiên Bảo Các (Shop), Sảnh Phúc Lợi, Mạnh Lên (Kinh Mạch), Đạo Quả [C], Nhân Quả [N]
    /// </summary>
    [RequireComponent(typeof(UIDocument))]
    public class CuuThienRuntimeUI : MonoBehaviour
    {
        [SerializeField] private PanelSettings fallbackPanelSettings;
        [SerializeField] private Font vietnameseFont;

        private UIDocument _doc;
        private ICuuThienWorld _world;
        private bool _is2DMode;
        private bool _uiBuilt;

        // World click catch & floating nameplates
        private VisualElement _worldClickLayer;
        private VisualElement _nameplateLayer;
        private readonly List<WorldNameplateInfo> _nameplateScratch = new();
        private readonly List<NameplateWidget> _nameplatePool = new();

        private sealed class NameplateWidget
        {
            public VisualElement Root;
            public Label TitleLbl;
            public Label NameLbl;
            public VisualElement HpTrack;
            public VisualElement HpFill;
        }

        // Gameplay HUD containers
        private VisualElement _hudRoot;
        private VisualElement _hudTopLeft, _hudQuestStrip, _hudTopRight, _hudMiniMapWrap, _hudBottomCenter, _hudCombatCluster;
        private VisualElement _hpFill, _mpFill, _qiFill;
        private Label _heroLbl, _roleSealLbl, _combatPowerLbl, _realmBadgeLbl, _hpTxt, _mpTxt, _qiTxt;
        private Label _questTitleLbl, _questBodyLbl, _autoNavBanner, _interactPromptLbl, _toastLbl;
        private Label _onlineTimerLbl, _spiritSwordTagLbl, _reminderBubbleLbl, _bagCurrencyPillLbl;
        private VisualElement _spiritSwordBtn, _reminderBubble, _dotOnline, _dotPhucLoi, _dotNhanThuong, _dotManhLen;
        private VisualElement _miniMapCanvas, _baguaRing;
        private Vector2 _lastMiniMapPos = new(-999f, -999f);
        private bool _miniMapOpen;

        // Skill Orbs & Cooldowns
        private Button _basicBtn, _skill1Btn, _skill2Btn, _skill3Btn, _breakthroughBtn, _autoOrbBtn, _autoPillBtn, _manhLenBtn;
        private Label _skill1NameLbl, _skill1CdLbl, _skill2CdLbl, _skill3CdLbl, _breakSubLbl, _autoOrbLbl;
        private CombatRole _lastHudRole = (CombatRole)(-1);

        // Chat system (real channel filtering + live input)
        private ScrollView _chatScroll;
        private TextField _chatInput;
        private string _activeChatFilter = "Tất Cả";
        private readonly Dictionary<string, Button> _chatTabBtns = new();
        private readonly List<ChatEntry> _chatHistory = new();
        private float _chatTimer = 6f;

        private struct ChatEntry
        {
            public string Channel;
            public string Who;
            public string Msg;
            public Color Color;
        }

        // Modals
        private VisualElement _showcaseOverlay, _leftCreatePanel, _rightProfilePanel, _bottomShowcaseBar;
        private VisualElement _dialogueOverlay, _relationOverlay, _respawnOverlay, _moralChoicesRow;
        private VisualElement _bagOverlay, _shopOverlay, _welfareOverlay, _powerUpOverlay;
        private Button _dlgCloseBtn;
        private Label _dlgSpeakerLbl, _dlgBodyLbl, _relationBodyLbl;

        // Dynamic modal content containers
        private VisualElement _bagGridContainer, _bagHeroPortrait;
        private Label _bagStatsLbl, _bagSilverLbl, _shopSilverLbl, _powerUpStatsLbl, _powerUpCostLbl;
        private VisualElement _welfareListContainer;
        private Button _powerUpMeridianBtn, _powerUpBreakBtn;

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
        private readonly Dictionary<string, Texture2D> _texCache = new();

        // Inventory & Rewards progression state
        private readonly Dictionary<string, int> _bagItems = new()
        {
            { "tukhi", 2 },
            { "hoihuyet", 3 },
            { "hoilinh", 2 },
            { "kiemy", 0 },
            { "hothe", 0 }
        };
        private bool _claimedStarterGift;
        private bool _claimedClueReward;
        private bool _claimedBossReward;
        private float _nextOnlineRewardAt = 12f;

        // Creation & UI State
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
        private static readonly Color JadeObsidian = new(0.042f, 0.062f, 0.095f, 0.92f);
        private static readonly Color HudGlass = new(0.035f, 0.052f, 0.082f, 0.72f);
        private static readonly Color JadeCardDark = new(0.030f, 0.045f, 0.070f, 0.88f);
        private static readonly Color GoldTrim = new(0.88f, 0.70f, 0.32f, 0.95f);
        private static readonly Color GoldHairline = new(0.82f, 0.64f, 0.28f, 0.48f);
        private static readonly Color GoldGlowBg = new(0.32f, 0.22f, 0.08f, 0.94f);
        private static readonly Color JadeSlotBg = new(0.062f, 0.092f, 0.132f, 0.94f);
        private static readonly Color SealCrimson = new(0.62f, 0.14f, 0.16f, 0.95f);
        private static readonly Color BadgeRed = new(0.95f, 0.18f, 0.18f, 1f);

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
            if (_showcaseOverlay != null && _showcaseOverlay.style.display == DisplayStyle.Flex) RefreshShowcasePanel();
            if (_bagOverlay != null && _bagOverlay.style.display == DisplayStyle.Flex) RefreshBagModal();
            if (_shopOverlay != null && _shopOverlay.style.display == DisplayStyle.Flex) RefreshShopModal();
            if (_welfareOverlay != null && _welfareOverlay.style.display == DisplayStyle.Flex) RefreshWelfareModal();
            if (_powerUpOverlay != null && _powerUpOverlay.style.display == DisplayStyle.Flex) RefreshPowerUpModal();
        }

        private bool IsAnyPopupModalOpen()
        {
            return IsVisible(_dialogueOverlay) || IsVisible(_relationOverlay) || IsVisible(_bagOverlay)
                || IsVisible(_shopOverlay) || IsVisible(_welfareOverlay) || IsVisible(_powerUpOverlay);
        }

        private bool IsTypingInChat()
        {
            if (_chatInput == null || _doc == null || _doc.rootVisualElement?.panel == null) return false;
            var focused = _doc.rootVisualElement.panel.focusController?.focusedElement;
            return focused == _chatInput || (focused is VisualElement ve && _chatInput.Contains(ve));
        }

        private static bool IsVisible(VisualElement el) => el != null && el.style.display == DisplayStyle.Flex;

        private void CloseAllPopups()
        {
            if (_isProfileOpen) CloseShowcaseToGameplay();
            if (IsVisible(_dialogueOverlay) && _moralChoicesRow.style.display != DisplayStyle.Flex) _dialogueOverlay.style.display = DisplayStyle.None;
            if (_relationOverlay != null) _relationOverlay.style.display = DisplayStyle.None;
            if (_bagOverlay != null) _bagOverlay.style.display = DisplayStyle.None;
            if (_shopOverlay != null) _shopOverlay.style.display = DisplayStyle.None;
            if (_welfareOverlay != null) _welfareOverlay.style.display = DisplayStyle.None;
            if (_powerUpOverlay != null) _powerUpOverlay.style.display = DisplayStyle.None;
        }

        private void OpenExclusiveModal(VisualElement target, Action refreshAction = null)
        {
            bool wasOpen = IsVisible(target);
            CloseAllPopups();
            if (!wasOpen && target != null)
            {
                target.style.display = DisplayStyle.Flex;
                refreshAction?.Invoke();
            }
        }

        private void Update()
        {
            if (!_uiBuilt)
            {
                TryBuildUi();
                if (!_uiBuilt) return;
            }
            if (_world == null || _world.HeroEntity == null || _showcaseOverlay == null) return;

            bool showcaseOpen = IsVisible(_showcaseOverlay);
            bool typingChat = !showcaseOpen && IsTypingInChat();

            if (!_isCreationFlow && !typingChat)
            {
                bool dlgOpen = IsVisible(_dialogueOverlay);
                if (Input.GetKeyDown(KeyCode.C) && !dlgOpen)
                {
                    if (_isProfileOpen) CloseShowcaseToGameplay();
                    else { CloseAllPopups(); OpenShowcase(creationMode: false); }
                    showcaseOpen = IsVisible(_showcaseOverlay);
                }
                if (Input.GetKeyDown(KeyCode.I) && !dlgOpen && !showcaseOpen) OpenExclusiveModal(_bagOverlay, RefreshBagModal);
                if (Input.GetKeyDown(KeyCode.M) && !dlgOpen && !showcaseOpen) ToggleMiniMap();
                if (Input.GetKeyDown(KeyCode.T) && !dlgOpen && !showcaseOpen) ToggleAutoBattle();
                if (Input.GetKeyDown(KeyCode.N) && !dlgOpen && !showcaseOpen) OpenExclusiveModal(_relationOverlay, RefreshRelationModal);
                if (Input.GetKeyDown(KeyCode.J) && !dlgOpen && !showcaseOpen && !IsAnyPopupModalOpen()) _world.HeroEntity.TryBasicAttack();
                if (Input.GetKeyDown(KeyCode.Escape)) CloseAllPopups();
            }
            else if (typingChat && Input.GetKeyDown(KeyCode.Escape))
            {
                _chatInput?.Blur();
            }

            bool popupOpen = IsAnyPopupModalOpen();
            _world.HeroEntity.InputBlockedByUi = showcaseOpen || popupOpen || typingChat || !_world.HeroEntity.IsAlive;
            _respawnOverlay.style.display = !showcaseOpen && !_world.HeroEntity.IsAlive ? DisplayStyle.Flex : DisplayStyle.None;

            DisplayStyle hudVis = showcaseOpen ? DisplayStyle.None : DisplayStyle.Flex;
            if (_hudRoot != null) _hudRoot.style.display = hudVis;
            if (_worldClickLayer != null) _worldClickLayer.style.display = (!showcaseOpen && !popupOpen) ? DisplayStyle.Flex : DisplayStyle.None;
            if (_nameplateLayer != null) _nameplateLayer.style.display = showcaseOpen ? DisplayStyle.None : DisplayStyle.Flex;

            string interactLabel = _world.NearestInteractLabel;
            if (!showcaseOpen && !popupOpen && !string.IsNullOrEmpty(interactLabel))
            {
                _interactPromptLbl.text = interactLabel;
                _interactPromptLbl.style.display = DisplayStyle.Flex;
            }
            else _interactPromptLbl.style.display = DisplayStyle.None;

            RefreshHud();
            TickLiveUiMotion();
            if (!showcaseOpen) UpdateWorldNameplates();

            _chatTimer -= Time.deltaTime;
            if (_chatTimer <= 0f && !_isCreationFlow)
            {
                _chatTimer = UnityEngine.Random.Range(10f, 18f);
                string[] who = { "Nghiêm Dũng", "HuynhVũ", "Đông Hải Long Nữ", "Mạc Tuyết", "Thanh Phong", "Lâm Kiếm" };
                string[] msg =
                {
                    "Ai lập tổ đội đánh Thủ Lĩnh Huyền Thiên trên Đàn Pháp không?",
                    "Bấm thẳng vào dòng Chính Tuyến bên trái là tự chạy qua Cầu Suối Linh luôn!",
                    "Nhớ nhận Thần Kiếm 3 Ngày bên góc trái + Quà Phúc Lợi để tăng lực chiến nhé!",
                    "Treo máy [T] đánh Yêu Thú Trúc Lâm gom Bạc cường hóa Kinh Mạch nhanh lắm.",
                    "Đã mở khóa 3 Huyết Ấn rồi, chân tướng Thanh Vân Trấn thật bất ngờ..."
                };
                AddChat("Thế Giới", who[UnityEngine.Random.Range(0, who.Length)], msg[UnityEngine.Random.Range(0, msg.Length)], new Color(0.45f, 0.88f, 1f));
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

            // Layer 0a: Full-screen world click catch (behind HUD, so clicking HUD buttons never triggers sword swing!)
            _worldClickLayer = new VisualElement();
            _worldClickLayer.style.position = Position.Absolute;
            _worldClickLayer.style.left = _worldClickLayer.style.right = _worldClickLayer.style.top = _worldClickLayer.style.bottom = 0;
            _worldClickLayer.RegisterCallback<PointerDownEvent>(e =>
            {
                if (e.button == 0)
                {
                    _chatInput?.Blur();
                    if (_world?.HeroEntity != null && !_world.HeroEntity.InputBlockedByUi)
                        _world.HeroEntity.TryBasicAttack();
                }
            });
            root.Add(_worldClickLayer);

            // Layer 0b: Floating MMORPG World Nameplates
            _nameplateLayer = new VisualElement();
            _nameplateLayer.style.position = Position.Absolute;
            _nameplateLayer.style.left = _nameplateLayer.style.right = _nameplateLayer.style.top = _nameplateLayer.style.bottom = 0;
            _nameplateLayer.pickingMode = PickingMode.Ignore;
            root.Add(_nameplateLayer);

            // Layer 1: Gameplay HUD Root (airy, matching commercial Tu Tiên MMORPG layout)
            _hudRoot = new VisualElement();
            _hudRoot.style.position = Position.Absolute;
            _hudRoot.style.left = _hudRoot.style.right = _hudRoot.style.top = _hudRoot.style.bottom = 0;
            _hudRoot.pickingMode = PickingMode.Ignore;
            root.Add(_hudRoot);

            BuildTopLeftHud(_hudRoot);
            BuildLeftQuestStrip(_hudRoot);
            BuildTopRightIconCluster(_hudRoot);
            BuildToastAndInteractPrompt(_hudRoot);
            BuildBottomCenterChatAndPills(_hudRoot);
            BuildBottomRightSkillArc(_hudRoot);

            // Layer 2: Functional Modals
            BuildBagModal(root);
            BuildShopModal(root);
            BuildWelfareModal(root);
            BuildPowerUpModal(root);
            BuildDialogueModal(root);
            BuildRelationModal(root);
            BuildRespawnModal(root);
            BuildThreeColumnShowcaseUI(root);
        }

        // =========================================================================
        // FLOATING WORLD NAMEPLATES (Sharp Vietnamese UI Toolkit Projection)
        // =========================================================================

        private NameplateWidget GetOrCreateNameplate(int idx)
        {
            while (_nameplatePool.Count <= idx)
            {
                var box = new VisualElement();
                box.style.position = Position.Absolute;
                box.style.alignItems = Align.Center;
                box.style.translate = new Translate(Length.Percent(-50), Length.Percent(-100));
                box.pickingMode = PickingMode.Ignore;

                var titleLbl = MakeLabel("", 9, CuuThienPalette.AccentGold, FontStyle.Bold);
                titleLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
                titleLbl.style.textShadow = new TextShadow { offset = new Vector2(1f, 1f), blurRadius = 2f, color = Color.black };
                titleLbl.pickingMode = PickingMode.Ignore;

                var nameLbl = MakeLabel("", 11, Color.white, FontStyle.Bold);
                nameLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
                nameLbl.style.textShadow = new TextShadow { offset = new Vector2(1f, 1f), blurRadius = 2.5f, color = Color.black };
                nameLbl.pickingMode = PickingMode.Ignore;

                var hpTrack = new VisualElement
                {
                    style =
                    {
                        width = 64, height = 6, marginTop = 2,
                        backgroundColor = new Color(0.05f, 0.05f, 0.08f, 0.85f),
                        overflow = Overflow.Hidden
                    }
                };
                ApplyBorder(hpTrack, 1f, new Color(0.85f, 0.68f, 0.30f, 0.75f), 2);
                hpTrack.pickingMode = PickingMode.Ignore;
                var hpFill = new VisualElement { style = { height = Length.Percent(100), width = Length.Percent(100), backgroundColor = CuuThienPalette.AccentCrimson } };
                hpFill.pickingMode = PickingMode.Ignore;
                hpTrack.Add(hpFill);

                box.Add(titleLbl);
                box.Add(nameLbl);
                box.Add(hpTrack);
                box.style.display = DisplayStyle.None;
                _nameplateLayer.Add(box);

                _nameplatePool.Add(new NameplateWidget
                {
                    Root = box,
                    TitleLbl = titleLbl,
                    NameLbl = nameLbl,
                    HpTrack = hpTrack,
                    HpFill = hpFill
                });
            }
            return _nameplatePool[idx];
        }

        private void UpdateWorldNameplates()
        {
            if (_world == null || _nameplateLayer == null || _nameplateLayer.panel == null) return;
            Camera cam = Camera.main;
            if (cam == null) return;

            _world.CollectNameplates(_nameplateScratch);
            for (int i = 0; i < _nameplateScratch.Count; i++)
            {
                var info = _nameplateScratch[i];
                var w = GetOrCreateNameplate(i);
                if (info.Target == null)
                {
                    w.Root.style.display = DisplayStyle.None;
                    continue;
                }

                Vector3 worldPt = info.Target.position + new Vector3(0f, info.HeightOffset, 0f);
                Vector3 vp = cam.WorldToViewportPoint(worldPt);
                if (vp.z <= 0f || vp.x < -0.05f || vp.x > 1.05f || vp.y < -0.05f || vp.y > 1.05f)
                {
                    w.Root.style.display = DisplayStyle.None;
                    continue;
                }

                Vector2 panelPos = RuntimePanelUtils.CameraTransformWorldToPanel(_nameplateLayer.panel, worldPt, cam);
                w.Root.style.left = panelPos.x;
                w.Root.style.top = panelPos.y;
                w.Root.style.display = DisplayStyle.Flex;

                bool hasTitle = !string.IsNullOrEmpty(info.Title);
                w.TitleLbl.style.display = hasTitle ? DisplayStyle.Flex : DisplayStyle.None;
                if (hasTitle)
                {
                    w.TitleLbl.text = info.Title;
                    w.TitleLbl.style.color = info.TitleColor;
                }

                w.NameLbl.text = info.Name;
                w.NameLbl.style.color = info.NameColor;
                w.NameLbl.style.fontSize = info.IsBoss ? 12 : 11;

                w.HpTrack.style.display = info.ShowHpBar ? DisplayStyle.Flex : DisplayStyle.None;
                if (info.ShowHpBar)
                {
                    w.HpTrack.style.width = info.IsBoss ? 104 : 62;
                    w.HpTrack.style.height = info.IsBoss ? 7 : 5;
                    w.HpFill.style.width = Length.Percent(Mathf.Clamp01(info.HpRatio) * 100f);
                    w.HpFill.style.backgroundColor = info.IsBoss ? CuuThienPalette.AccentCrimson : new Color(0.95f, 0.45f, 0.18f, 1f);
                }
            }

            for (int i = _nameplateScratch.Count; i < _nameplatePool.Count; i++)
                _nameplatePool[i].Root.style.display = DisplayStyle.None;
        }

        // =========================================================================
        // TOP-LEFT: SLEEK COMPACT AVATAR + VIP/BONUS + FLOATING THẦN KIẾM RELIC
        // =========================================================================

        private void BuildTopLeftHud(VisualElement root)
        {
            _hudTopLeft = new VisualElement();
            _hudTopLeft.style.position = Position.Absolute;
            _hudTopLeft.style.left = 10;
            _hudTopLeft.style.top = 8;
            _hudTopLeft.style.flexDirection = FlexDirection.Row;
            _hudTopLeft.style.alignItems = Align.FlexStart;
            _hudTopLeft.pickingMode = PickingMode.Ignore;

            // Sleek translucent Avatar + Status Strip (compact 266px!)
            var card = new VisualElement
            {
                style =
                {
                    width = 266,
                    flexDirection = FlexDirection.Row,
                    alignItems = Align.Center,
                    backgroundColor = HudGlass,
                    paddingLeft = 6, paddingRight = 10, paddingTop = 5, paddingBottom = 5
                }
            };
            ApplyBorder(card, 1.4f, GoldTrim, 12);

            // Clickable Circular Bagua Portrait -> opens [C] Đạo Quả
            var portraitBtn = new Button(() => { CloseAllPopups(); OpenShowcase(creationMode: false); });
            portraitBtn.style.backgroundColor = Color.clear;
            portraitBtn.style.borderTopWidth = portraitBtn.style.borderBottomWidth = portraitBtn.style.borderLeftWidth = portraitBtn.style.borderRightWidth = 0;
            portraitBtn.style.paddingLeft = portraitBtn.style.paddingRight = portraitBtn.style.paddingTop = portraitBtn.style.paddingBottom = 0;
            portraitBtn.style.alignItems = Align.Center;
            portraitBtn.style.marginRight = 8;

            _baguaRing = new VisualElement { style = { width = 58, height = 58, alignItems = Align.Center, justifyContent = Justify.Center } };
            _baguaRing.pickingMode = PickingMode.Ignore;
            _baguaRing.generateVisualContent += DrawBaguaPortraitRing;
            _hudPortraitImg = MakePortraitFrame(48, circular: true);
            _hudPortraitImg.pickingMode = PickingMode.Ignore;
            _baguaRing.Add(_hudPortraitImg);
            portraitBtn.Add(_baguaRing);

            _realmBadgeLbl = MakeLabel("Luyện Thể", 8, new Color(0.08f, 0.05f, 0.02f, 1f), FontStyle.Bold);
            _realmBadgeLbl.style.backgroundColor = CuuThienPalette.AccentGold;
            _realmBadgeLbl.style.paddingLeft = _realmBadgeLbl.style.paddingRight = 6;
            _realmBadgeLbl.style.paddingTop = _realmBadgeLbl.style.paddingBottom = 1;
            _realmBadgeLbl.style.marginTop = -8;
            ApplyBorder(_realmBadgeLbl, 1f, new Color(1f, 0.94f, 0.70f, 1f), 6);
            _realmBadgeLbl.pickingMode = PickingMode.Ignore;
            portraitBtn.Add(_realmBadgeLbl);
            card.Add(portraitBtn);

            // Compact Name, Role Seal, Chiến Lực & Slim Bars
            var statsCol = new VisualElement { style = { flexGrow = 1 } };
            var topLine = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center } };
            _heroLbl = MakeLabel("Lâm Nghịch Thiên", 12, Color.white, FontStyle.Bold);
            _roleSealLbl = MakeLabel("Kiếm Tu", 9, new Color(1f, 0.92f, 0.72f, 1f), FontStyle.Bold);
            _roleSealLbl.style.backgroundColor = SealCrimson;
            _roleSealLbl.style.paddingLeft = _roleSealLbl.style.paddingRight = 5;
            _roleSealLbl.style.paddingTop = _roleSealLbl.style.paddingBottom = 1;
            ApplyBorder(_roleSealLbl, 1f, GoldTrim, 4);
            topLine.Add(_heroLbl);
            topLine.Add(_roleSealLbl);
            statsCol.Add(topLine);

            _combatPowerLbl = MakeLabel("★ Lực Chiến: 1,450", 10, new Color(1f, 0.85f, 0.36f, 1f), FontStyle.Bold);
            _combatPowerLbl.style.marginTop = 1;
            _combatPowerLbl.style.marginBottom = 2;
            statsCol.Add(_combatPowerLbl);

            statsCol.Add(MakeSlimBar(CuuThienPalette.UiBarHp, 11, out _hpFill, out _hpTxt));
            statsCol.Add(MakeSlimBar(CuuThienPalette.UiBarMp, 9, out _mpFill, out _mpTxt));
            statsCol.Add(MakeSlimBar(CuuThienPalette.UiBarQi, 9, out _qiFill, out _qiTxt));

            card.Add(statsCol);
            _hudTopLeft.Add(card);

            // Floating VIP / Online Bonus Timer icon right beside avatar (matching reference top-left!)
            var vipRow = new VisualElement { style = { flexDirection = FlexDirection.Row, marginLeft = 8, marginTop = 2 } };
            var onlineBtn = MakeGlossyIconBtn("UI/icon_nhanthuong", "Tặng miễn phí", 46, ClaimOnlineReward, out _dotOnline, out _onlineTimerLbl);
            _onlineTimerLbl.text = "00:12";
            _onlineTimerLbl.style.color = new Color(0.55f, 1f, 0.65f, 1f);
            vipRow.Add(onlineBtn);
            _hudTopLeft.Add(vipRow);

            root.Add(_hudTopLeft);

            // Floating Glowing Ice-Blue Spirit Sword Relic ("Tặng 3 ngày") on upper-left!
            var swordBtn = new Button(OnClickSpiritSwordRelic);
            swordBtn.style.position = Position.Absolute;
            swordBtn.style.left = 16;
            swordBtn.style.top = 92;
            swordBtn.style.width = 76;
            swordBtn.style.height = 96;
            swordBtn.style.backgroundColor = Color.clear;
            swordBtn.style.borderTopWidth = swordBtn.style.borderBottomWidth = swordBtn.style.borderLeftWidth = swordBtn.style.borderRightWidth = 0;
            swordBtn.style.alignItems = Align.Center;
            swordBtn.style.justifyContent = Justify.Center;
            swordBtn.style.paddingLeft = swordBtn.style.paddingRight = swordBtn.style.paddingTop = swordBtn.style.paddingBottom = 0;

            var swordImg = new VisualElement { style = { width = 62, height = 84, backgroundSize = new BackgroundSize(BackgroundSizeType.Contain) } };
            swordImg.pickingMode = PickingMode.Ignore;
            SetUiTexture(swordImg, "UI/icon_thankiem");
            swordBtn.Add(swordImg);

            _spiritSwordTagLbl = MakeLabel("Tặng\n3 ngày", 9, new Color(1f, 0.94f, 0.72f, 1f), FontStyle.Bold);
            _spiritSwordTagLbl.style.position = Position.Absolute;
            _spiritSwordTagLbl.style.left = -2;
            _spiritSwordTagLbl.style.top = 20;
            _spiritSwordTagLbl.style.backgroundColor = SealCrimson;
            _spiritSwordTagLbl.style.paddingLeft = _spiritSwordTagLbl.style.paddingRight = 4;
            _spiritSwordTagLbl.style.paddingTop = _spiritSwordTagLbl.style.paddingBottom = 2;
            _spiritSwordTagLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
            ApplyBorder(_spiritSwordTagLbl, 1f, GoldTrim, 4);
            _spiritSwordTagLbl.pickingMode = PickingMode.Ignore;
            swordBtn.Add(_spiritSwordTagLbl);

            _spiritSwordBtn = swordBtn;
            root.Add(swordBtn);
        }

        // =========================================================================
        // MID-LEFT: TRANSLUCENT CLICKABLE QUEST STRIP (Auto-Navigate on Click!)
        // =========================================================================

        private void BuildLeftQuestStrip(VisualElement root)
        {
            var questBtn = new Button(OnClickQuestAutoNav);
            questBtn.style.position = Position.Absolute;
            questBtn.style.left = 10;
            questBtn.style.top = 198;
            questBtn.style.width = 218;
            questBtn.style.backgroundColor = new Color(0.03f, 0.045f, 0.075f, 0.70f);
            questBtn.style.paddingLeft = 10;
            questBtn.style.paddingRight = 8;
            questBtn.style.paddingTop = 6;
            questBtn.style.paddingBottom = 7;
            questBtn.style.alignItems = Align.Stretch;
            questBtn.style.borderTopWidth = questBtn.style.borderBottomWidth = questBtn.style.borderRightWidth = 1f;
            questBtn.style.borderLeftWidth = 3f;
            questBtn.style.borderLeftColor = CuuThienPalette.AccentGold;
            questBtn.style.borderTopColor = questBtn.style.borderBottomColor = questBtn.style.borderRightColor = GoldHairline;
            questBtn.style.borderTopRightRadius = questBtn.style.borderBottomRightRadius = 8;

            var hdrRow = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center, marginBottom = 3 } };
            hdrRow.pickingMode = PickingMode.Ignore;
            _questTitleLbl = MakeLabel("[Chính Tuyến] Huyết Ấn", 10, new Color(1f, 0.86f, 0.44f, 1f), FontStyle.Bold);
            _questTitleLbl.pickingMode = PickingMode.Ignore;
            var goTag = MakeLabel("Tự chạy ►", 9, CuuThienPalette.AccentCyan, FontStyle.Bold);
            goTag.pickingMode = PickingMode.Ignore;
            hdrRow.Add(_questTitleLbl);
            hdrRow.Add(goTag);
            questBtn.Add(hdrRow);

            _questBodyLbl = MakeLabel("", 10, new Color(0.94f, 0.95f, 0.98f, 1f));
            _questBodyLbl.style.whiteSpace = WhiteSpace.Normal;
            _questBodyLbl.style.unityTextAlign = TextAnchor.UpperLeft;
            _questBodyLbl.pickingMode = PickingMode.Ignore;
            questBtn.Add(_questBodyLbl);

            _hudQuestStrip = questBtn;
            root.Add(questBtn);

            // Auto-nav status pill below quest strip
            _autoNavBanner = MakeLabel("◆ Đang tự tìm đường...", 10, CuuThienPalette.AccentCyan, FontStyle.Bold);
            _autoNavBanner.style.position = Position.Absolute;
            _autoNavBanner.style.left = 10;
            _autoNavBanner.style.top = 278;
            _autoNavBanner.style.backgroundColor = new Color(0.03f, 0.08f, 0.12f, 0.85f);
            _autoNavBanner.style.paddingLeft = _autoNavBanner.style.paddingRight = 10;
            _autoNavBanner.style.paddingTop = _autoNavBanner.style.paddingBottom = 4;
            ApplyBorder(_autoNavBanner, 1.2f, CuuThienPalette.AccentCyan, 10);
            _autoNavBanner.style.display = DisplayStyle.None;
            _autoNavBanner.pickingMode = PickingMode.Ignore;
            root.Add(_autoNavBanner);
        }

        // =========================================================================
        // TOP-RIGHT: 2-ROW GLOSSY PAINTED MMORPG ICON CLUSTER + TOGGLEABLE MINI-MAP
        // =========================================================================

        private void BuildTopRightIconCluster(VisualElement root)
        {
            _hudTopRight = new VisualElement();
            _hudTopRight.style.position = Position.Absolute;
            _hudTopRight.style.right = 12;
            _hudTopRight.style.top = 8;
            _hudTopRight.style.alignItems = Align.FlexEnd;
            _hudTopRight.pickingMode = PickingMode.Ignore;

            // Row 1: Shop | Phúc Lợi | Nhận Thưởng | Bản Đồ
            var row1 = new VisualElement { style = { flexDirection = FlexDirection.Row, marginBottom = 6 } };
            row1.Add(MakeGlossyIconBtn("UI/icon_shop", "Shop", 48, () => OpenExclusiveModal(_shopOverlay, RefreshShopModal), out _, out _));
            row1.Add(MakeGlossyIconBtn("UI/icon_phucloi", "Phúc Lợi", 48, () => OpenExclusiveModal(_welfareOverlay, RefreshWelfareModal), out _dotPhucLoi, out _));
            row1.Add(MakeGlossyIconBtn("UI/icon_nhanthuong", "Nhận Thưởng", 48, ClaimOnlineReward, out _dotNhanThuong, out _));
            row1.Add(MakeSealChipBtn("M", "Bản Đồ", CuuThienPalette.AccentCyan, ToggleMiniMap));
            _hudTopRight.Add(row1);

            // Row 2: Đạo Quả [C] | Nhân Quả [N] | Đổi Phái [Tab]
            var row2 = new VisualElement { style = { flexDirection = FlexDirection.Row } };
            row2.Add(MakeSealChipBtn("C", "Đạo Quả", CuuThienPalette.AccentGold, () => { CloseAllPopups(); OpenShowcase(creationMode: false); }));
            row2.Add(MakeSealChipBtn("N", "Nhân Quả", new Color(0.35f, 0.94f, 0.68f, 1f), () => OpenExclusiveModal(_relationOverlay, RefreshRelationModal)));
            row2.Add(MakeSealChipBtn("Tab", "Đổi Phái", new Color(0.75f, 0.65f, 1f, 1f), () => _world.HeroEntity.CycleCombatRole()));
            _hudTopRight.Add(row2);

            root.Add(_hudTopRight);

            // Toggleable Compact Mini-Map Drawer (hidden by default for open viewport, toggle via [M] or Bản Đồ)
            _hudMiniMapWrap = MakeTuTienPanel(130, -1, 8);
            _hudMiniMapWrap.style.position = Position.Absolute;
            _hudMiniMapWrap.style.right = 12;
            _hudMiniMapWrap.style.top = 142;
            _hudMiniMapWrap.style.alignItems = Align.Center;
            _hudMiniMapWrap.style.display = DisplayStyle.None;

            var mHdr = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, width = Length.Percent(100), marginBottom = 4 } };
            mHdr.Add(MakeLabel("THANH VÂN TRẤN", 9, CuuThienPalette.AccentGold, FontStyle.Bold));
            var closeMap = new Button(ToggleMiniMap) { text = "×" };
            closeMap.style.width = 16; closeMap.style.height = 16; closeMap.style.fontSize = 10;
            closeMap.style.paddingLeft = closeMap.style.paddingRight = closeMap.style.paddingTop = closeMap.style.paddingBottom = 0;
            closeMap.style.backgroundColor = SealCrimson; closeMap.style.color = Color.white;
            ApplyBorder(closeMap, 1f, GoldTrim, 4);
            mHdr.Add(closeMap);
            _hudMiniMapWrap.Add(mHdr);

            _miniMapCanvas = new VisualElement
            {
                style = { width = 108, height = 148, backgroundColor = new Color(0.03f, 0.05f, 0.08f, 0.98f) }
            };
            ApplyBorder(_miniMapCanvas, 1.4f, GoldTrim, 6);
            _miniMapCanvas.generateVisualContent += DrawMiniMap;
            _hudMiniMapWrap.Add(_miniMapCanvas);
            root.Add(_hudMiniMapWrap);
        }

        private void ToggleMiniMap()
        {
            _miniMapOpen = !_miniMapOpen;
            if (_hudMiniMapWrap != null)
            {
                _hudMiniMapWrap.style.display = _miniMapOpen ? DisplayStyle.Flex : DisplayStyle.None;
                if (_miniMapOpen) _miniMapCanvas?.MarkDirtyRepaint();
            }
        }

        // =========================================================================
        // BOTTOM-CENTER: TRANSLUCENT CHAT + PILL SHORTCUTS + REMINDER + MẠNH LÊN
        // =========================================================================

        private void BuildBottomCenterChatAndPills(VisualElement root)
        {
            _hudBottomCenter = new VisualElement();
            _hudBottomCenter.style.position = Position.Absolute;
            _hudBottomCenter.style.bottom = 8;
            _hudBottomCenter.style.left = Length.Percent(45);
            _hudBottomCenter.style.translate = new Translate(Length.Percent(-50), 0);
            _hudBottomCenter.style.width = 408;
            _hudBottomCenter.style.alignItems = Align.FlexStart;
            _hudBottomCenter.pickingMode = PickingMode.Ignore;

            // Floating Reward Notification Bubble (matches "Có kim cương chưa nhận..." in reference!)
            var bubbleBtn = new Button(() => OpenExclusiveModal(_welfareOverlay, RefreshWelfareModal));
            bubbleBtn.style.backgroundColor = new Color(0.08f, 0.07f, 0.11f, 0.86f);
            bubbleBtn.style.paddingLeft = bubbleBtn.style.paddingRight = 12;
            bubbleBtn.style.paddingTop = bubbleBtn.style.paddingBottom = 4;
            bubbleBtn.style.marginBottom = 5;
            bubbleBtn.style.alignSelf = Align.Center;
            ApplyBorder(bubbleBtn, 1.2f, GoldTrim, 12);
            _reminderBubbleLbl = MakeLabel("★ Có quà Phúc Lợi chưa nhận, ấn nhận ngay!", 10, new Color(1f, 0.92f, 0.62f, 1f), FontStyle.Bold);
            _reminderBubbleLbl.pickingMode = PickingMode.Ignore;
            bubbleBtn.Add(_reminderBubbleLbl);
            _reminderBubble = bubbleBtn;
            _hudBottomCenter.Add(bubbleBtn);

            // Shortcut Pill Row directly above Chat (Túi | Treo | Bạc | Phái | Bản Đồ)
            var pillRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center, marginBottom = 4 } };
            pillRow.Add(MakeShortcutPill("Túi [I]", new Color(0.18f, 0.14f, 0.09f, 0.92f), GoldTrim, () => OpenExclusiveModal(_bagOverlay, RefreshBagModal)));
            _autoPillBtn = MakeShortcutPill("Treo", new Color(0.68f, 0.22f, 0.22f, 0.92f), new Color(1f, 0.56f, 0.52f, 0.95f), ToggleAutoBattle);
            pillRow.Add(_autoPillBtn);
            var silverPill = MakeShortcutPill("Bạc: 120", new Color(0.14f, 0.12f, 0.07f, 0.92f), CuuThienPalette.AccentGold, () => OpenExclusiveModal(_shopOverlay, RefreshShopModal));
            _bagCurrencyPillLbl = silverPill.Q<Label>();
            pillRow.Add(silverPill);
            pillRow.Add(MakeShortcutPill("Shop", new Color(0.10f, 0.16f, 0.22f, 0.90f), CuuThienPalette.AccentCyan, () => OpenExclusiveModal(_shopOverlay, RefreshShopModal)));
            pillRow.Add(MakeShortcutPill("Bản Đồ", new Color(0.10f, 0.13f, 0.18f, 0.90f), GoldHairline, ToggleMiniMap));
            _hudBottomCenter.Add(pillRow);

            // Sleek Translucent Chat Panel
            var chatBox = new VisualElement
            {
                style =
                {
                    width = 408, height = 108,
                    backgroundColor = new Color(0.025f, 0.035f, 0.055f, 0.72f),
                    paddingLeft = 8, paddingRight = 8, paddingTop = 4, paddingBottom = 5
                }
            };
            ApplyBorder(chatBox, 1.2f, GoldHairline, 8);

            // Clickable Channel Filter Tabs
            var tabsRow = new VisualElement { style = { flexDirection = FlexDirection.Row, flexShrink = 0, marginBottom = 3 } };
            string[] channels = { "Tất Cả", "Thế Giới", "Hệ Thống", "Bang" };
            _chatTabBtns.Clear();
            foreach (var ch in channels)
            {
                string cap = ch;
                var tb = new Button(() => SetChatFilter(cap)) { text = cap };
                tb.style.fontSize = 9;
                tb.style.height = 17;
                tb.style.marginRight = 5;
                tb.style.paddingLeft = tb.style.paddingRight = 6;
                tb.style.paddingTop = tb.style.paddingBottom = 0;
                tb.style.unityFontStyleAndWeight = FontStyle.Bold;
                ApplyBorder(tb, 1f, GoldHairline, 4);
                _chatTabBtns[cap] = tb;
                tabsRow.Add(tb);
            }
            chatBox.Add(tabsRow);

            // Scrollable Feed
            _chatScroll = new ScrollView(ScrollViewMode.Vertical);
            _chatScroll.style.flexGrow = 1;
            _chatScroll.style.flexShrink = 1;
            _chatScroll.style.minHeight = 0;
            _chatScroll.style.overflow = Overflow.Hidden;
            chatBox.Add(_chatScroll);

            // Live Input Bar + Send
            var inputRow = new VisualElement { style = { flexDirection = FlexDirection.Row, flexShrink = 0, marginTop = 3, alignItems = Align.Center } };
            _chatInput = new TextField { value = "" };
            _chatInput.style.flexGrow = 1;
            _chatInput.style.height = 22;
            _chatInput.style.fontSize = 10;
            _chatInput.style.backgroundColor = new Color(0.05f, 0.07f, 0.11f, 0.88f);
            _chatInput.style.color = Color.white;
            _chatInput.RegisterCallback<KeyDownEvent>(e =>
            {
                if (e.keyCode == KeyCode.Return || e.keyCode == KeyCode.KeypadEnter)
                {
                    SendPlayerChat();
                    e.StopPropagation();
                }
            });
            var sendBtn = new Button(SendPlayerChat) { text = "Gửi" };
            sendBtn.style.height = 22;
            sendBtn.style.width = 44;
            sendBtn.style.marginLeft = 5;
            sendBtn.style.fontSize = 10;
            sendBtn.style.unityFontStyleAndWeight = FontStyle.Bold;
            sendBtn.style.backgroundColor = GoldGlowBg;
            sendBtn.style.color = CuuThienPalette.AccentGold;
            ApplyBorder(sendBtn, 1f, GoldTrim, 5);
            inputRow.Add(_chatInput);
            inputRow.Add(sendBtn);
            chatBox.Add(inputRow);

            _hudBottomCenter.Add(chatBox);
            root.Add(_hudBottomCenter);

            SetChatFilter("Tất Cả");
            AddChat("Hệ Thống", "", "Chào mừng đến Cửu Thiên Nghịch Mệnh! Bấm dòng Chính Tuyến bên trái để tự chạy nhiệm vụ.", CuuThienPalette.AccentGold);
            AddChat("Thế Giới", "Nghiêm Dũng", "Chào đạo hữu mới! Nhớ nhận Thần Kiếm 3 Ngày bên góc trái nhé!", new Color(0.45f, 0.88f, 1f));
        }

        private void SendPlayerChat()
        {
            if (_chatInput == null) return;
            string txt = _chatInput.value?.Trim();
            _chatInput.value = "";
            _chatInput.Blur();
            if (string.IsNullOrEmpty(txt)) return;
            string who = _world?.HeroEntity != null ? _world.HeroEntity.HeroName : "Đạo Hữu";
            string ch = _activeChatFilter == "Bang" ? "Bang" : "Thế Giới";
            Color col = ch == "Bang" ? new Color(0.42f, 0.96f, 0.58f) : new Color(0.45f, 0.88f, 1f);
            AddChat(ch, who, txt, col);
        }

        private void SetChatFilter(string filter)
        {
            _activeChatFilter = filter;
            foreach (var kv in _chatTabBtns)
            {
                bool active = kv.Key == filter;
                kv.Value.style.backgroundColor = active ? GoldGlowBg : new Color(0.06f, 0.08f, 0.12f, 0.78f);
                kv.Value.style.color = active ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextMuted;
                ApplyBorder(kv.Value, 1f, active ? GoldTrim : GoldHairline, 4);
            }
            RebuildChatScroll();
        }

        private void AddChat(string channel, string who, string msg, Color chanColor)
        {
            _chatHistory.Add(new ChatEntry { Channel = channel, Who = who, Msg = msg, Color = chanColor });
            if (_chatHistory.Count > 45) _chatHistory.RemoveAt(0);
            if (_activeChatFilter == "Tất Cả" || _activeChatFilter == channel)
                AppendChatLabel(_chatHistory[_chatHistory.Count - 1]);
        }

        private void RebuildChatScroll()
        {
            if (_chatScroll == null) return;
            _chatScroll.Clear();
            foreach (var entry in _chatHistory)
                if (_activeChatFilter == "Tất Cả" || _activeChatFilter == entry.Channel)
                    AppendChatLabel(entry);
        }

        private void AppendChatLabel(ChatEntry entry)
        {
            if (_chatScroll == null) return;
            string hex = ColorUtility.ToHtmlStringRGB(entry.Color);
            string line = string.IsNullOrEmpty(entry.Who)
                ? $"<color=#{hex}>[{entry.Channel}]</color> {entry.Msg}"
                : $"<color=#{hex}>[{entry.Channel}]</color> <color=#F2C45A>{entry.Who}</color>: {entry.Msg}";
            var lbl = MakeLabel(line, 10, new Color(0.94f, 0.95f, 0.98f, 1f));
            lbl.enableRichText = true;
            lbl.style.whiteSpace = WhiteSpace.Normal;
            lbl.style.marginBottom = 1;
            _chatScroll.Add(lbl);
            _chatScroll.schedule.Execute(() => _chatScroll.scrollOffset = new Vector2(0f, 99999f)).ExecuteLater(25);
        }

        // =========================================================================
        // BOTTOM-RIGHT: CURVED PAINTED SKILL ORB ARC + MẠNH LÊN + TREO + ĐỘ KIẾP
        // =========================================================================

        private void BuildBottomRightSkillArc(VisualElement root)
        {
            _hudCombatCluster = new VisualElement();
            _hudCombatCluster.style.position = Position.Absolute;
            _hudCombatCluster.style.right = 12;
            _hudCombatCluster.style.bottom = 10;
            _hudCombatCluster.style.width = 300;
            _hudCombatCluster.style.height = 246;
            _hudCombatCluster.pickingMode = PickingMode.Ignore;

            // Main Glowing Attack Orb (Bottom-Right Corner)
            _basicBtn = MakePaintedOrbButton("UI/icon_attack", "", "ĐÁNH", 82, () => _world.HeroEntity.TryBasicAttack(), out _, out _);
            PlaceAbs(_basicBtn, 0, 0);
            _hudCombatCluster.Add(_basicBtn);

            // Quarter-Circle Skill Arc around Attack Orb
            _skill1Btn = MakePaintedOrbButton("UI/icon_skill1", "1", "Vạn Kiếm", 60, () => _world.HeroEntity.TryCastSkill(0), out _skill1NameLbl, out _skill1CdLbl);
            _skill2Btn = MakePaintedOrbButton("UI/icon_skill2", "2", "Thân Pháp", 60, () => _world.HeroEntity.TryCastSkill(1), out _, out _skill2CdLbl);
            _skill3Btn = MakePaintedOrbButton("UI/icon_skill3", "3", "Đại Trận", 60, () => _world.HeroEntity.TryCastSkill(2), out _, out _skill3CdLbl);
            PlaceAbs(_skill1Btn, 94, 4);
            PlaceAbs(_skill2Btn, 78, 78);
            PlaceAbs(_skill3Btn, 6, 98);
            _hudCombatCluster.Add(_skill1Btn);
            _hudCombatCluster.Add(_skill2Btn);
            _hudCombatCluster.Add(_skill3Btn);

            // Breakthrough Golden Lotus Orb (Độ Kiếp [B])
            _breakthroughBtn = MakePaintedOrbButton("UI/icon_dokiep", "B", "Độ Kiếp", 54, () => _world.HeroEntity.TryBreakthrough(), out _breakSubLbl, out _);
            PlaceAbs(_breakthroughBtn, 166, 6);
            _hudCombatCluster.Add(_breakthroughBtn);

            // Glowing Mạnh Lên Medallion (just left of skill arc, matching reference!)
            _manhLenBtn = MakeGlossyIconBtn("UI/icon_manhlen", "Mạnh Lên", 54, () => OpenExclusiveModal(_powerUpOverlay, RefreshPowerUpModal), out _dotManhLen, out _);
            PlaceAbs(_manhLenBtn, 166, 82);
            _hudCombatCluster.Add(_manhLenBtn);

            // Floating Treo Máy Crossed Swords Orb on right edge above skill arc (matching reference!)
            _autoOrbBtn = MakePaintedOrbButton("UI/icon_treomay", "T", "Treo", 52, ToggleAutoBattle, out _autoOrbLbl, out _);
            PlaceAbs(_autoOrbBtn, 12, 178);
            _hudCombatCluster.Add(_autoOrbBtn);

            root.Add(_hudCombatCluster);
        }

        private void BuildToastAndInteractPrompt(VisualElement root)
        {
            _toastLbl = MakeLabel("", 11, CuuThienPalette.AccentGold, FontStyle.Bold);
            _toastLbl.style.position = Position.Absolute;
            _toastLbl.style.top = 78;
            _toastLbl.style.left = Length.Percent(50);
            _toastLbl.style.translate = new Translate(Length.Percent(-50), 0);
            _toastLbl.style.maxWidth = 440;
            _toastLbl.style.whiteSpace = WhiteSpace.Normal;
            _toastLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
            _toastLbl.style.backgroundColor = new Color(0.04f, 0.06f, 0.10f, 0.90f);
            ApplyBorder(_toastLbl, 1.4f, GoldTrim, 12);
            _toastLbl.style.paddingLeft = _toastLbl.style.paddingRight = 14;
            _toastLbl.style.paddingTop = _toastLbl.style.paddingBottom = 6;
            _toastLbl.style.display = DisplayStyle.None;
            _toastLbl.pickingMode = PickingMode.Ignore;
            root.Add(_toastLbl);

            _interactPromptLbl = MakeLabel("[F] Tương tác", 12, CuuThienPalette.AccentGold, FontStyle.Bold);
            _interactPromptLbl.style.position = Position.Absolute;
            _interactPromptLbl.style.bottom = 176;
            _interactPromptLbl.style.left = Length.Percent(50);
            _interactPromptLbl.style.translate = new Translate(Length.Percent(-50), 0);
            _interactPromptLbl.style.backgroundColor = JadeObsidian;
            ApplyBorder(_interactPromptLbl, 1.8f, CuuThienPalette.AccentCyan, 12);
            _interactPromptLbl.style.paddingLeft = _interactPromptLbl.style.paddingRight = 16;
            _interactPromptLbl.style.paddingTop = _interactPromptLbl.style.paddingBottom = 6;
            _interactPromptLbl.style.display = DisplayStyle.None;
            _interactPromptLbl.RegisterCallback<PointerDownEvent>(_ => _world?.TriggerNearestInteraction());
            root.Add(_interactPromptLbl);
        }

        // =========================================================================
        // 100% FUNCTIONAL MODALS: TÚI ĐỒ [I], SHOP, PHÚC LỢI, MẠNH LÊN
        // =========================================================================

        private void BuildBagModal(VisualElement root)
        {
            _bagOverlay = MakeDimOverlay();
            var container = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Stretch } };

            // Left Panel: Equipment & Live Stats (inspired by user's dual-panel Bag reference!)
            var left = MakeTuTienPanel(310, 460, 14);
            left.style.marginRight = 10;
            left.style.justifyContent = Justify.SpaceBetween;
            left.Add(MakeScrollHeader("◆ TRANG BỊ & THÔNG SỐ ◆", "CÀN KHÔN NANG"));

            var heroRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.Center, marginBottom = 8 } };
            _bagHeroPortrait = MakePortraitFrame(68, circular: true);
            _bagHeroPortrait.style.marginRight = 12;
            _bagStatsLbl = MakeLabel("", 11, CuuThienPalette.UiTextPrimary);
            _bagStatsLbl.style.whiteSpace = WhiteSpace.Normal;
            _bagStatsLbl.style.flexGrow = 1;
            heroRow.Add(_bagHeroPortrait);
            heroRow.Add(_bagStatsLbl);
            left.Add(heroRow);

            var eqBox = new VisualElement { style = { flexGrow = 1, justifyContent = Justify.Center } };
            string[] eqSlots = { "Bản Mệnh Pháp Khí", "Tiên Y Hộ Giáp", "Thanh Vân Ngọc Bội", "Trấn Tông Pháp Bảo", "Kiếm Tâm Linh Châu" };
            foreach (var s in eqSlots)
            {
                var r = new VisualElement
                {
                    style =
                    {
                        flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center,
                        backgroundColor = JadeSlotBg, paddingLeft = 10, paddingRight = 10, paddingTop = 6, paddingBottom = 6, marginBottom = 6
                    }
                };
                ApplyBorder(r, 1.2f, GoldHairline, 6);
                r.Add(MakeLabel("★ " + s, 11, CuuThienPalette.AccentGold, FontStyle.Bold));
                r.Add(MakeLabel("+3 Đã Trang Bị", 10, new Color(0.45f, 0.95f, 0.68f, 1f)));
                eqBox.Add(r);
            }
            left.Add(eqBox);

            var openPowerBtn = MakeBtn("★ Cường Hóa Kinh Mạch (Mạnh Lên)", () => OpenExclusiveModal(_powerUpOverlay, RefreshPowerUpModal));
            openPowerBtn.style.backgroundColor = GoldGlowBg;
            openPowerBtn.style.color = CuuThienPalette.AccentGold;
            left.Add(openPowerBtn);
            container.Add(left);

            // Right Panel: Clickable Inventory Grid
            var right = MakeTuTienPanel(410, 460, 14);
            right.style.justifyContent = Justify.SpaceBetween;
            var rHdr = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center, marginBottom = 8 } };
            rHdr.Add(MakeLabel("◆ TÚI ĐỒ ĐAN DƯỢC & PHÁP PHÙ ◆", 13, CuuThienPalette.AccentGold, FontStyle.Bold));
            rHdr.Add(MakeBtn("Đóng [X]", () => _bagOverlay.style.display = DisplayStyle.None));
            right.Add(rHdr);

            _bagGridContainer = new VisualElement { style = { flexDirection = FlexDirection.Row, flexWrap = Wrap.Wrap, flexGrow = 1, alignContent = Align.FlexStart } };
            right.Add(_bagGridContainer);

            var footer = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center, marginTop = 8 } };
            _bagSilverLbl = MakeLabel("◆ Bạc hiện có: 120", 12, CuuThienPalette.AccentGold, FontStyle.Bold);
            var goShopBtn = MakeBtn("Tới Tiên Bảo Các (Shop) ►", () => OpenExclusiveModal(_shopOverlay, RefreshShopModal));
            footer.Add(_bagSilverLbl);
            footer.Add(goShopBtn);
            right.Add(footer);

            container.Add(right);
            _bagOverlay.Add(container);
            _bagOverlay.style.display = DisplayStyle.None;
            root.Add(_bagOverlay);
        }

        private void RefreshBagModal()
        {
            if (_world?.HeroEntity == null || _bagGridContainer == null) return;
            var h = _world.HeroEntity;
            SetPortrait(_bagHeroPortrait, ExternalModelLoader3D.GetHeroModelId(h.CombatRole, h.IsFemale));
            _bagStatsLbl.text =
                $"{h.HeroName} ({CuuThienLore.RoleName(h.CombatRole)})\n" +
                $"Cảnh Giới: {CuuThienLore.FormatRealm(h.RealmMajor, h.RealmMinor)}\n" +
                $"Huyết Khí: {h.CurrentHp}/{h.MaxHp}  |  Công: {h.BaseAttack}\n" +
                $"Kinh Mạch: Tầng {h.MeridianLevel}  |  Thần Kiếm: {(h.HasSpiritSwordBuff ? "Đã Kích Hoạt" : "Chưa Nhận")}";
            _bagSilverLbl.text = $"◆ Bạc hiện có: {h.SilverGold:N0}   |   Huyết Ấn: {_world.CluesFound}/3";

            _bagGridContainer.Clear();
            AddBagSlotCard("tukhi", "Tụ Khí Đan", "+90 Linh Khí", new Color(0.95f, 0.78f, 0.28f), () => UseBagItem("tukhi"));
            AddBagSlotCard("hoihuyet", "Hồi Huyết Đan", "Hồi 260 HP", new Color(0.95f, 0.34f, 0.36f), () => UseBagItem("hoihuyet"));
            AddBagSlotCard("hoilinh", "Hồi Linh Đan", "Hồi đầy MP", new Color(0.35f, 0.80f, 1f), () => UseBagItem("hoilinh"));
            AddBagSlotCard("kiemy", "Kiếm Ý Phù", "+12 Công vĩnh viễn", new Color(0.82f, 0.52f, 1f), () => UseBagItem("kiemy"));
            AddBagSlotCard("hothe", "Hộ Thể Phù", "+80 Max HP vĩnh viễn", new Color(0.38f, 0.94f, 0.65f), () => UseBagItem("hothe"));
        }

        private void AddBagSlotCard(string id, string title, string effect, Color accent, Action onUse)
        {
            int count = _bagItems.TryGetValue(id, out int c) ? c : 0;
            var card = new VisualElement
            {
                style =
                {
                    width = 180, marginRight = 10, marginBottom = 10,
                    backgroundColor = JadeSlotBg, paddingLeft = 10, paddingRight = 10, paddingTop = 8, paddingBottom = 8
                }
            };
            ApplyBorder(card, 1.4f, count > 0 ? accent : GoldHairline, 8);

            var top = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween } };
            top.Add(MakeLabel(title, 11, accent, FontStyle.Bold));
            top.Add(MakeLabel($"x{count}", 11, count > 0 ? Color.white : CuuThienPalette.UiTextMuted, FontStyle.Bold));
            card.Add(top);

            var desc = MakeLabel(effect, 10, CuuThienPalette.UiTextMuted);
            desc.style.marginTop = 3;
            desc.style.marginBottom = 6;
            card.Add(desc);

            var useBtn = MakeBtn(count > 0 ? "Sử Dụng" : "Hết (Mua ở Shop)", count > 0 ? onUse : () => OpenExclusiveModal(_shopOverlay, RefreshShopModal));
            useBtn.style.marginRight = 0;
            useBtn.style.backgroundColor = count > 0 ? GoldGlowBg : JadeCardDark;
            useBtn.style.color = count > 0 ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextMuted;
            card.Add(useBtn);
            _bagGridContainer.Add(card);
        }

        private void UseBagItem(string id)
        {
            if (_world?.HeroEntity == null || !_bagItems.TryGetValue(id, out int count) || count <= 0) return;
            _bagItems[id] = count - 1;
            var h = _world.HeroEntity;
            switch (id)
            {
                case "tukhi":
                    h.ApplyItemOrUpgrade(0, 0, 0, 0f, 90);
                    ShowToast("Dùng Tụ Khí Đan: +90 Linh Khí!", CuuThienPalette.AccentGold);
                    break;
                case "hoihuyet":
                    h.ApplyItemOrUpgrade(0, 0, 260, 0f, 0);
                    ShowToast("Dùng Hồi Huyết Đan: Hồi +260 Huyết Khí!", new Color(0.45f, 1f, 0.65f));
                    break;
                case "hoilinh":
                    h.ApplyItemOrUpgrade(0, 0, 0, 999f, 0);
                    ShowToast("Dùng Hồi Linh Đan: Hồi đầy Chân Nguyên!", CuuThienPalette.AccentCyan);
                    break;
                case "kiemy":
                    h.ApplyItemOrUpgrade(0, 12, 0, 0f, 0);
                    ShowToast("Hấp thu Kiếm Ý Phù: +12 Công Kích vĩnh viễn!", new Color(0.86f, 0.60f, 1f));
                    break;
                case "hothe":
                    h.ApplyItemOrUpgrade(80, 0, 80, 0f, 0);
                    ShowToast("Hấp thu Hộ Thể Phù: +80 Huyết Khí tối đa vĩnh viễn!", new Color(0.38f, 0.96f, 0.68f));
                    break;
            }
            RefreshBagModal();
        }

        private void BuildShopModal(VisualElement root)
        {
            _shopOverlay = MakeDimOverlay();
            var panel = MakeTuTienPanel(540, -1, 16);
            var hdr = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center } };
            hdr.Add(MakeLabel("◆ TIÊN BẢO CÁC — KỲ TRÂN DỊ BẢO ◆", 15, CuuThienPalette.AccentGold, FontStyle.Bold));
            hdr.Add(MakeBtn("Đóng [X]", () => _shopOverlay.style.display = DisplayStyle.None));
            panel.Add(hdr);

            _shopSilverLbl = MakeLabel("◆ Bạc hiện có: 120", 12, CuuThienPalette.AccentCyan, FontStyle.Bold);
            _shopSilverLbl.style.marginTop = 6;
            _shopSilverLbl.style.marginBottom = 8;
            panel.Add(_shopSilverLbl);
            panel.Add(MakeGoldDivider());

            var list = new VisualElement { style = { marginTop = 10 } };
            AddShopRow(list, "Tụ Khí Đan", "Hấp thu +90 Linh Khí ngay để mau Độ Kiếp", 80, () => BuyItem("tukhi", "Tụ Khí Đan", 80));
            AddShopRow(list, "Hồi Huyết Đan", "Hồi phục +260 Huyết Khí khi giao chiến Boss", 50, () => BuyItem("hoihuyet", "Hồi Huyết Đan", 50));
            AddShopRow(list, "Hồi Linh Đan", "Hồi đầy 100% Chân Nguyên (MP)", 50, () => BuyItem("hoilinh", "Hồi Linh Đan", 50));
            AddShopRow(list, "Kiếm Ý Phù (Vĩnh Viễn)", "Tăng vĩnh viễn +12 Công Kích toàn chiêu thức", 180, () => BuyItem("kiemy", "Kiếm Ý Phù", 180));
            AddShopRow(list, "Hộ Thể Phù (Vĩnh Viễn)", "Tăng vĩnh viễn +80 Huyết Khí tối đa", 160, () => BuyItem("hothe", "Hộ Thể Phù", 160));
            panel.Add(list);

            _shopOverlay.Add(panel);
            _shopOverlay.style.display = DisplayStyle.None;
            root.Add(_shopOverlay);
        }

        private void AddShopRow(VisualElement parent, string name, string desc, int cost, Action onBuy)
        {
            var row = new VisualElement
            {
                style =
                {
                    flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center,
                    backgroundColor = JadeSlotBg, paddingLeft = 12, paddingRight = 10, paddingTop = 8, paddingBottom = 8, marginBottom = 7
                }
            };
            ApplyBorder(row, 1.2f, GoldHairline, 8);
            var txtCol = new VisualElement { style = { flexGrow = 1, marginRight = 10 } };
            txtCol.Add(MakeLabel(name, 12, CuuThienPalette.AccentGold, FontStyle.Bold));
            txtCol.Add(MakeLabel(desc, 10, CuuThienPalette.UiTextMuted));
            var buyBtn = MakeBtn($"Mua • {cost} Bạc", onBuy);
            buyBtn.style.backgroundColor = GoldGlowBg;
            buyBtn.style.color = new Color(1f, 0.92f, 0.65f, 1f);
            buyBtn.style.marginRight = 0;
            row.Add(txtCol);
            row.Add(buyBtn);
            parent.Add(row);
        }

        private void BuyItem(string id, string name, int cost)
        {
            if (_world?.HeroEntity == null) return;
            var h = _world.HeroEntity;
            if (h.SilverGold < cost)
            {
                ShowToast($"Không đủ Bạc! Cần {cost} Bạc (hiện có {h.SilverGold}). Hãy nhận Quà Phúc Lợi hoặc diệt quái!", CuuThienPalette.AccentCrimson);
                return;
            }
            h.SilverGold -= cost;
            _bagItems[id] = (_bagItems.TryGetValue(id, out int cur) ? cur : 0) + 1;
            ShowToast($"Đã mua {name} vào Túi Đồ [I]! (-{cost} Bạc)", CuuThienPalette.AccentGold);
            RefreshShopModal();
            RefreshHud();
        }

        private void RefreshShopModal()
        {
            if (_shopSilverLbl != null && _world?.HeroEntity != null)
                _shopSilverLbl.text = $"◆ Bạc hiện có: {_world.HeroEntity.SilverGold:N0}   (Vật phẩm mua sẽ lưu trong Túi [I])";
        }

        private void BuildWelfareModal(VisualElement root)
        {
            _welfareOverlay = MakeDimOverlay();
            var panel = MakeTuTienPanel(560, -1, 16);
            var hdr = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center } };
            hdr.Add(MakeLabel("◆ SẢNH PHÚC LỢI & NHẬN THƯỞNG ◆", 15, CuuThienPalette.AccentGold, FontStyle.Bold));
            hdr.Add(MakeBtn("Đóng [X]", () => _welfareOverlay.style.display = DisplayStyle.None));
            panel.Add(hdr);
            panel.Add(MakeGoldDivider());

            _welfareListContainer = new VisualElement { style = { marginTop = 10 } };
            panel.Add(_welfareListContainer);

            _welfareOverlay.Add(panel);
            _welfareOverlay.style.display = DisplayStyle.None;
            root.Add(_welfareOverlay);
        }

        private void RefreshWelfareModal()
        {
            if (_welfareListContainer == null || _world?.HeroEntity == null) return;
            _welfareListContainer.Clear();
            var h = _world.HeroEntity;

            // 1. Starter Gift
            AddWelfareRow("Quà Tân Thủ Đạo Hữu", "+300 Bạc, +2 Tụ Khí Đan, +2 Hồi Huyết Đan", !_claimedStarterGift, _claimedStarterGift ? "Đã Nhận" : "Nhận Ngay", () =>
            {
                _claimedStarterGift = true;
                h.AddCultivationRewards(40, 300);
                _bagItems["tukhi"] += 2;
                _bagItems["hoihuyet"] += 2;
                ShowToast("Nhận Quà Tân Thủ thành công: +300 Bạc, +40 Linh Khí, +4 Đan Dược!", CuuThienPalette.AccentGold);
                RefreshWelfareModal();
            });

            // 2. 3-Day Spirit Sword
            AddWelfareRow("Thần Kiếm Hộ Thể (Tặng 3 Ngày)", "+15 Công Kích vĩnh viễn + Kiếm Linh Băng Hộ Vệ", !h.HasSpiritSwordBuff, h.HasSpiritSwordBuff ? "Đã Kích Hoạt" : "Nhận Thần Kiếm", () =>
            {
                h.ActivateSpiritSwordBuff();
                RefreshWelfareModal();
            });

            // 3. Repeatable Online Timer Reward
            bool onlineReady = Time.time >= _nextOnlineRewardAt;
            int waitSec = Mathf.Max(0, Mathf.CeilToInt(_nextOnlineRewardAt - Time.time));
            AddWelfareRow("Quà Online Mỗi Phút", "+60 Linh Khí & +150 Bạc (Lặp lại mỗi 60 giây)", onlineReady, onlineReady ? "Nhận Thưởng" : $"Chờ {waitSec}s", () =>
            {
                ClaimOnlineReward();
                RefreshWelfareModal();
            });

            // 4. Clue Investigation Milestone
            bool clueReady = _world.CluesFound >= 1 && !_claimedClueReward;
            string clueBtn = _claimedClueReward ? "Đã Nhận" : (_world.CluesFound >= 1 ? "Nhận Thưởng" : $"Chưa Đạt ({_world.CluesFound}/1)");
            AddWelfareRow("Thành Tựu: Điều Tra Huyết Ấn", "Tìm ít nhất 1 Huyết Ấn ➔ +250 Bạc & +1 Kiếm Ý Phù", clueReady, clueBtn, () =>
            {
                _claimedClueReward = true;
                h.AddCultivationRewards(50, 250);
                _bagItems["kiemy"] += 1;
                ShowToast("Nhận thành tựu Huyết Ấn: +250 Bạc & +1 Kiếm Ý Phù!", CuuThienPalette.AccentCyan);
                RefreshWelfareModal();
            });

            // 5. Boss Kill Milestone
            bool bossReady = _world.BossDefeated && !_claimedBossReward;
            string bossBtn = _claimedBossReward ? "Đã Nhận" : (_world.BossDefeated ? "Nhận Thưởng" : "Chưa Hạ Boss");
            AddWelfareRow("Thành Tựu: Phá Đàn Pháp Linh Mạch", "Hạ Thủ Lĩnh Huyền Thiên ➔ +600 Bạc & +200 Linh Khí", bossReady, bossBtn, () =>
            {
                _claimedBossReward = true;
                h.AddCultivationRewards(200, 600);
                ShowToast("Nhận thưởng Trảm Boss: +600 Bạc & +200 Linh Khí!", CuuThienPalette.AccentGold);
                RefreshWelfareModal();
            });
        }

        private void AddWelfareRow(string title, string desc, bool canClaim, string btnText, Action onClaim)
        {
            var row = new VisualElement
            {
                style =
                {
                    flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center,
                    backgroundColor = JadeSlotBg, paddingLeft = 12, paddingRight = 10, paddingTop = 8, paddingBottom = 8, marginBottom = 7
                }
            };
            ApplyBorder(row, 1.2f, canClaim ? CuuThienPalette.AccentGold : GoldHairline, 8);
            var col = new VisualElement { style = { flexGrow = 1, marginRight = 10 } };
            col.Add(MakeLabel(title, 12, canClaim ? CuuThienPalette.AccentGold : CuuThienPalette.UiTextPrimary, FontStyle.Bold));
            col.Add(MakeLabel(desc, 10, CuuThienPalette.UiTextMuted));

            var btn = MakeBtn(btnText, () => { if (canClaim) onClaim?.Invoke(); });
            btn.style.marginRight = 0;
            btn.style.minWidth = 110;
            btn.style.backgroundColor = canClaim ? SealCrimson : JadeCardDark;
            btn.style.color = canClaim ? new Color(1f, 0.94f, 0.72f, 1f) : CuuThienPalette.UiTextMuted;
            ApplyBorder(btn, 1.2f, canClaim ? CuuThienPalette.AccentGold : GoldHairline, 6);
            row.Add(col);
            row.Add(btn);
            _welfareListContainer.Add(row);
        }

        private void BuildPowerUpModal(VisualElement root)
        {
            _powerUpOverlay = MakeDimOverlay();
            var panel = MakeTuTienPanel(490, -1, 16);
            var hdr = new VisualElement { style = { flexDirection = FlexDirection.Row, justifyContent = Justify.SpaceBetween, alignItems = Align.Center } };
            hdr.Add(MakeLabel("◆ MẠNH LÊN — RÈN KINH MẠCH & ĐỘ KIẾP ◆", 14, CuuThienPalette.AccentGold, FontStyle.Bold));
            hdr.Add(MakeBtn("Đóng [X]", () => _powerUpOverlay.style.display = DisplayStyle.None));
            panel.Add(hdr);
            panel.Add(MakeGoldDivider());

            _powerUpStatsLbl = MakeLabel("", 12, CuuThienPalette.UiTextPrimary);
            _powerUpStatsLbl.style.whiteSpace = WhiteSpace.Normal;
            _powerUpStatsLbl.style.marginTop = 10;
            _powerUpStatsLbl.style.marginBottom = 10;
            panel.Add(_powerUpStatsLbl);

            // Card 1: Meridian Upgrade
            var mCard = new VisualElement { style = { backgroundColor = JadeSlotBg, paddingLeft = 12, paddingRight = 12, paddingTop = 10, paddingBottom = 10, marginBottom = 10 } };
            ApplyBorder(mCard, 1.4f, GoldTrim, 8);
            mCard.Add(MakeLabel("★ ĐẢ THÔNG KINH MẠCH", 12, CuuThienPalette.AccentGold, FontStyle.Bold));
            _powerUpCostLbl = MakeLabel("Mỗi tầng tăng vĩnh viễn +45 Huyết Khí & +7 Công Kích", 10, CuuThienPalette.UiTextMuted);
            _powerUpCostLbl.style.marginTop = 3;
            _powerUpCostLbl.style.marginBottom = 8;
            mCard.Add(_powerUpCostLbl);
            _powerUpMeridianBtn = MakeBtn("Cường Hóa Kinh Mạch (100 Bạc)", OnUpgradeMeridian);
            _powerUpMeridianBtn.style.backgroundColor = GoldGlowBg;
            _powerUpMeridianBtn.style.color = CuuThienPalette.AccentGold;
            mCard.Add(_powerUpMeridianBtn);
            panel.Add(mCard);

            // Card 2: Direct Lôi Kiếp Breakthrough
            var bCard = new VisualElement { style = { backgroundColor = JadeSlotBg, paddingLeft = 12, paddingRight = 12, paddingTop = 10, paddingBottom = 10 } };
            ApplyBorder(bCard, 1.4f, CuuThienPalette.AccentCyan, 8);
            bCard.Add(MakeLabel("◆ ĐỘ KIẾP ĐỘT PHÁ CẢNH GIỚI [B]", 12, CuuThienPalette.AccentCyan, FontStyle.Bold));
            var bDesc = MakeLabel("Khi Linh Khí viên mãn, dẫn Lôi Kiếp đột phá tăng mạnh +150 HP, +20 Công & Cảnh Giới!", 10, CuuThienPalette.UiTextMuted);
            bDesc.style.whiteSpace = WhiteSpace.Normal;
            bDesc.style.marginTop = 3;
            bDesc.style.marginBottom = 8;
            bCard.Add(bDesc);
            _powerUpBreakBtn = MakeBtn("Dẫn Lôi Kiếp Đột Phá Ngay [B]", () => { _world?.HeroEntity?.TryBreakthrough(); RefreshPowerUpModal(); });
            bCard.Add(_powerUpBreakBtn);
            panel.Add(bCard);

            _powerUpOverlay.Add(panel);
            _powerUpOverlay.style.display = DisplayStyle.None;
            root.Add(_powerUpOverlay);
        }

        private int CurrentMeridianCost() => 100 + (_world?.HeroEntity != null ? _world.HeroEntity.MeridianLevel * 60 : 0);

        private void OnUpgradeMeridian()
        {
            if (_world?.HeroEntity == null) return;
            var h = _world.HeroEntity;
            int cost = CurrentMeridianCost();
            if (h.SilverGold < cost)
            {
                ShowToast($"Cần {cost} Bạc để đả thông Kinh Mạch (hiện có {h.SilverGold}). Hãy nhận Quà Phúc Lợi!", CuuThienPalette.AccentCrimson);
                return;
            }
            h.SilverGold -= cost;
            h.ApplyItemOrUpgrade(45, 7, 45, 0f, 0, incrementMeridian: true);
            ShowToast($"Đả thông Kinh Mạch Tầng {h.MeridianLevel}! (+45 Max HP, +7 Công Kích)", CuuThienPalette.AccentGold);
            RefreshPowerUpModal();
        }

        private void RefreshPowerUpModal()
        {
            if (_world?.HeroEntity == null || _powerUpStatsLbl == null) return;
            var h = _world.HeroEntity;
            int cost = CurrentMeridianCost();
            _powerUpStatsLbl.text =
                $"Cảnh Giới: {CuuThienLore.FormatRealm(h.RealmMajor, h.RealmMinor)}   |   Kinh Mạch: Tầng {h.MeridianLevel}\n" +
                $"Huyết Khí: {h.MaxHp}   |   Công Kích: {h.BaseAttack}   |   Bạc: {h.SilverGold:N0}   |   Linh Khí: {h.CurrentQi}/{h.RequiredQi}";
            _powerUpMeridianBtn.text = $"★ Cường Hóa Kinh Mạch Tầng {h.MeridianLevel + 1} ({cost} Bạc)";
            _powerUpBreakBtn.text = h.CanBreakthrough
                ? "◆ LINH KHÍ VIÊN MÃN — ĐỘ KIẾP NGAY! ◆"
                : $"Cần đủ {h.RequiredQi} Linh Khí để Độ Kiếp ({h.CurrentQi}/{h.RequiredQi})";
            _powerUpBreakBtn.style.backgroundColor = h.CanBreakthrough ? SealCrimson : JadeCardDark;
            _powerUpBreakBtn.style.color = h.CanBreakthrough ? new Color(1f, 0.94f, 0.65f, 1f) : CuuThienPalette.UiTextMuted;
        }

        // =========================================================================
        // INTERACTIONS: AUTO-NAV, AUTO-BATTLE, REWARDS, SPIRIT SWORD
        // =========================================================================

        private void OnClickQuestAutoNav()
        {
            if (_world == null || _world.HeroEntity == null) return;
            if (_world.TryGetActiveQuestTarget(out Vector2 pos, out string label, out bool interact))
                _world.HeroEntity.StartAutoNavigate(pos, label, interact);
        }

        private void OnClickSpiritSwordRelic()
        {
            if (_world?.HeroEntity == null) return;
            if (_world.HeroEntity.HasSpiritSwordBuff)
            {
                ShowToast("Thần Kiếm Hộ Thể đang hộ vệ xung quanh bạn (+15 Công Kích)!", CuuThienPalette.AccentCyan);
                return;
            }
            _world.HeroEntity.ActivateSpiritSwordBuff();
        }

        private void ToggleAutoBattle()
        {
            if (_world?.HeroEntity == null) return;
            var h = _world.HeroEntity;
            h.StopAutoNavigate();
            h.AutoBattle = !h.AutoBattle;
            ShowToast(h.AutoBattle ? "Bật Treo Máy: tự tìm quái qua cầu & thi triển toàn bộ kỹ năng!" : "Đã tắt Treo Máy.", CuuThienPalette.AccentCyan);
        }

        private void ClaimOnlineReward()
        {
            if (_world?.HeroEntity == null) return;
            if (Time.time < _nextOnlineRewardAt)
            {
                OpenExclusiveModal(_welfareOverlay, RefreshWelfareModal);
                return;
            }
            _nextOnlineRewardAt = Time.time + 60f;
            _world.HeroEntity.AddCultivationRewards(60, 150);
            ShowToast("Nhận Quà Online thành công: +60 Linh Khí, +150 Bạc!", CuuThienPalette.AccentGold);
        }

        private bool HasAnyClaimableWelfare()
        {
            if (_world?.HeroEntity == null) return false;
            return !_claimedStarterGift
                || !_world.HeroEntity.HasSpiritSwordBuff
                || Time.time >= _nextOnlineRewardAt
                || (_world.CluesFound >= 1 && !_claimedClueReward)
                || (_world.BossDefeated && !_claimedBossReward);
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
            _showcaseOverlay.style.paddingTop = _showcaseOverlay.style.paddingBottom = 14;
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
            panel.Add(MakeScrollHeader("◆  TẠO ĐẠO HỮU  ◆", "CHỌN HƯỚNG TU & XUẤT THÂN"));

            var body = new VisualElement { style = { flexDirection = FlexDirection.Row, flexGrow = 1 } };

            var roleRail = new VisualElement { style = { width = 92, marginRight = 10, justifyContent = Justify.SpaceBetween } };
            _roleBtns.Clear();
            foreach (CombatRole r in Enum.GetValues(typeof(CombatRole)))
            {
                CombatRole cap = r;
                var rb = new Button(() => { _pickRole = cap; ApplyLivePreview(playBurst: true); });
                rb.style.height = 64;
                rb.style.marginBottom = 5;
                rb.style.paddingLeft = rb.style.paddingRight = rb.style.paddingTop = rb.style.paddingBottom = 4;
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

            var genderRow = new VisualElement { style = { flexDirection = FlexDirection.Row, marginBottom = 6 } };
            _maleBtn = MakeSegmentBtn("♂ NAM", () => { _pickFemale = false; ApplyLivePreview(playBurst: true); });
            _maleBtn.style.flexBasis = 0; _maleBtn.style.marginRight = 6;
            _femaleBtn = MakeSegmentBtn("♀ NỮ", () => { _pickFemale = true; ApplyLivePreview(playBurst: true); });
            _femaleBtn.style.flexBasis = 0; _femaleBtn.style.marginRight = 0;
            genderRow.Add(_maleBtn);
            genderRow.Add(_femaleBtn);
            rightCol.Add(genderRow);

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
                var ob = new Button(() => { _pickOrigin = cap; ApplyLivePreview(playBurst: false); });
                ob.style.width = 68; ob.style.height = 54; ob.style.marginBottom = 5;
                ob.style.backgroundColor = JadeSlotBg; ob.style.color = CuuThienPalette.UiTextPrimary;
                ob.style.fontSize = 10; ob.style.whiteSpace = WhiteSpace.Normal; ob.style.unityTextAlign = TextAnchor.MiddleCenter;
                ob.text = $"{CuuThienLore.OriginShortSymbol(cap)}\n{ShortOriginLabel(cap)}";
                ApplyBorder(ob, 1.5f, GoldTrim, 22);
                _originBtns[cap] = ob;
                originGrid.Add(ob);
            }
            rightCol.Add(originGrid);

            var infoCard = new VisualElement
            {
                style = { backgroundColor = JadeCardDark, paddingLeft = 8, paddingRight = 8, paddingTop = 8, paddingBottom = 8, marginBottom = 6 }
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
            _roleTagLbl.style.marginTop = 2; _roleTagLbl.style.whiteSpace = WhiteSpace.Normal;
            _model3dStatusLbl = MakeLabel("Tiên Ảnh 2D: Sẵn sàng", 9, CuuThienPalette.UiTextMuted);
            _model3dStatusLbl.style.marginTop = 2;

            specCol.Add(_classNameLbl); specCol.Add(_difficultyLbl); specCol.Add(_roleTagLbl); specCol.Add(_model3dStatusLbl);
            topInfoRow.Add(_createPortraitImg); topInfoRow.Add(specCol);

            _originDetailLbl = MakeLabel("", 10, CuuThienPalette.UiTextMuted);
            _originDetailLbl.style.marginTop = 5; _originDetailLbl.style.whiteSpace = WhiteSpace.Normal;
            infoCard.Add(topInfoRow); infoCard.Add(_originDetailLbl);
            rightCol.Add(infoCard);

            var nameBox = new VisualElement();
            var nameLbl = MakeLabel("ĐẠO HIỆU TU SĨ:", 10, CuuThienPalette.AccentGold, FontStyle.Bold);
            nameLbl.style.marginBottom = 3;
            _nameInput = new TextField { value = "Lâm Nghịch Thiên" };
            _nameInput.style.height = 28; _nameInput.style.fontSize = 12;
            _nameInput.style.backgroundColor = JadeSlotBg; _nameInput.style.color = CuuThienPalette.UiTextPrimary;
            nameBox.Add(nameLbl); nameBox.Add(_nameInput);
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
            bar.Add(MakeBtn("Thu −", () => { if (_world?.HeroEntity != null) _world.HeroEntity.ShowcaseZoom = Mathf.Clamp(_world.HeroEntity.ShowcaseZoom + 0.45f, 2.2f, 5.4f); }));
            bar.Add(MakeBtn("Phóng +", () => { if (_world?.HeroEntity != null) _world.HeroEntity.ShowcaseZoom = Mathf.Clamp(_world.HeroEntity.ShowcaseZoom - 0.45f, 2.2f, 5.4f); }));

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
            ApplyBorder(skillTestBtn, 1.4f, CuuThienPalette.AccentCyan, 6);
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
            realmBox.Add(_lotusRealmLbl); realmBox.Add(_lotusSubLbl);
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
                valLbl.style.width = 24; valLbl.style.unityTextAlign = TextAnchor.MiddleRight;
                row.Add(lbl); row.Add(track); row.Add(valLbl);
                barsBox.Add(row);
                _statBarFills[i] = fill; _statBarValLbls[i] = valLbl;
            }
            statsCol.Add(barsBox);

            body.Add(statsCol);
            panel.Add(body);
            outer.Add(panel);

            _enterOrCloseBtn = new Button(OnPrimaryShowcaseAction) { text = "◆  NHẬP THẾ TU TIÊN  ◆" };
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
                ShowToast("Chào mừng Đạo Hữu đến Thanh Vân Trấn! Bấm dòng Chính Tuyến bên trái để tự chạy nhiệm vụ.", CuuThienPalette.AccentCyan);
            }
            else CloseShowcaseToGameplay();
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
            _world?.HeroEntity?.PreviewCharacterConfig(_pickFemale, _pickOrigin, _pickRole, _pickPreset, playBurst);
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
                bool has2D = BillboardCharacter3D.HasSprites(modelId);
                _model3dStatusLbl.text = has2D ? $"Tiên Ảnh 2D: {modelId}" : "Tiên Ảnh 2D: Chuẩn đồng phái";
                _model3dStatusLbl.style.color = new Color(0.32f, 0.90f, 0.62f, 1f);
            }
            _classNameLbl.text = $"PHÁI: {CuuThienLore.RoleName(role).ToUpper()} ({(female ? "NỮ" : "NAM")})";
            _difficultyLbl.text = $"ĐỘ KHÓ: {CuuThienLore.RoleDifficultyStars(role)}";
            _roleTagLbl.text = CuuThienLore.RoleCombatTag(role);
            _originDetailLbl.text = $"• Xuất thân {CuuThienLore.OriginName(origin)}: {CuuThienLore.OriginDesc(origin)}\n• Thiên phú: {CuuThienLore.OriginBonusTag(origin)}";
            if (_presetBtn != null) _presetBtn.text = $"Tiên Y: {CuuThienLore.AppearancePresetName(preset)}";

            _eqWeaponLbl.text = CuuThienLore.RoleWeaponName(role);
            _eqArmorLbl.text = CuuThienLore.AppearancePresetName(preset);
            _eqPendantLbl.text = origin == OriginType.DeTuTheGia ? "Thế Gia Ngọc Bội" : "Thanh Vân Ngọc Bội";
            _eqRelicLbl.text = CuuThienLore.RoleRelicName(role);
            _eqHeartLbl.text = "Mảnh Hồn Nguyên";
            if (_eqWeaponTile != null) ApplyBorder(_eqWeaponTile, 2f, roleCol, 8);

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
        // DIALOGUE, RELATIONSHIP & RESPAWN MODALS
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

            dlgTextCol.Add(_dlgSpeakerLbl); dlgTextCol.Add(_dlgBodyLbl);
            dlgHead.Add(_dlgPortraitImg); dlgHead.Add(dlgTextCol);

            _moralChoicesRow = new VisualElement { style = { marginTop = 14, display = DisplayStyle.None } };
            var c1 = MakeBtn("1. Công khai chân tướng (Giải oan Thanh Vân Trấn • +Thiện cảm Tô Vân Ninh)", () => ChooseMoral(MoralChoiceType.ExposeTruth));
            var c2 = MakeBtn("2. Bắt tay với Tông môn (Nhận +800 Bạc & Linh Khí • +Oán hận Tô Vân Ninh)", () => ChooseMoral(MoralChoiceType.AllyWithSect));
            var c3 = MakeBtn("3. Âm thầm giải quyết (Cứu người sống sót, che giấu sự thật • +Tin tưởng)", () => ChooseMoral(MoralChoiceType.ResolveQuietly));
            c1.style.marginBottom = c2.style.marginBottom = 6;
            _moralChoicesRow.Add(c1); _moralChoicesRow.Add(c2); _moralChoicesRow.Add(c3);

            _dlgCloseBtn = MakeBtn("◆ Tiếp Tục ◆", () => _dialogueOverlay.style.display = DisplayStyle.None);
            _dlgCloseBtn.style.marginTop = 14; _dlgCloseBtn.style.alignSelf = Align.FlexEnd;

            panel.Add(dlgHead); panel.Add(_moralChoicesRow); panel.Add(_dlgCloseBtn);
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
            top.Add(MakeBtn("Đóng [X]", () => _relationOverlay.style.display = DisplayStyle.None));
            panel.Add(top);
            panel.Add(MakeGoldDivider());

            var relBodyRow = new VisualElement { style = { flexDirection = FlexDirection.Row, alignItems = Align.FlexStart, marginTop = 12 } };
            _relPortraitImg = MakePortraitFrame(82, circular: true);
            _relPortraitImg.style.marginRight = 14;
            SetPortrait(_relPortraitImg, "NPC_ToVanNinh");
            _relationBodyLbl = MakeLabel("", 13, CuuThienPalette.UiTextPrimary);
            _relationBodyLbl.style.whiteSpace = WhiteSpace.Normal; _relationBodyLbl.style.flexGrow = 1;
            relBodyRow.Add(_relPortraitImg); relBodyRow.Add(_relationBodyLbl);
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
            CloseAllPopups();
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

        // =========================================================================
        // LIVE HUD REFRESH & MOTION
        // =========================================================================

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
            int realmTier = (int)h.RealmMajor * 4 + (int)h.RealmMinor;
            int cp = 950 + h.MaxHp + h.BaseAttack * 12 + realmTier * 420 + h.MeridianLevel * 180 + (h.HasSpiritSwordBuff ? 360 : 0) + h.CurrentQi * 2;
            _combatPowerLbl.text = $"★ Lực Chiến: {cp:N0}";

            SetBar(_hpFill, _hpTxt, h.CurrentHp, h.MaxHp, "HP");
            SetBar(_mpFill, _mpTxt, Mathf.FloorToInt(h.CurrentMp), Mathf.FloorToInt(h.MaxMp), "MP");
            SetBar(_qiFill, _qiTxt, h.CurrentQi, h.RequiredQi, h.CanBreakthrough ? "ĐỘ KIẾP [B]!" : "Tu Vi");

            if (_bagCurrencyPillLbl != null) _bagCurrencyPillLbl.text = $"Bạc: {h.SilverGold:N0}";

            // Online bonus countdown & red notification dots
            bool onlineReady = Time.time >= _nextOnlineRewardAt;
            if (_onlineTimerLbl != null)
            {
                if (onlineReady)
                {
                    _onlineTimerLbl.text = "NHẬN!";
                    _onlineTimerLbl.style.color = new Color(1f, 0.92f, 0.42f, 1f);
                }
                else
                {
                    int rem = Mathf.Max(0, Mathf.CeilToInt(_nextOnlineRewardAt - Time.time));
                    _onlineTimerLbl.text = $"00:{rem:00}";
                    _onlineTimerLbl.style.color = new Color(0.55f, 1f, 0.68f, 1f);
                }
            }
            if (_dotOnline != null) _dotOnline.style.display = onlineReady ? DisplayStyle.Flex : DisplayStyle.None;
            if (_dotNhanThuong != null) _dotNhanThuong.style.display = onlineReady ? DisplayStyle.Flex : DisplayStyle.None;

            bool hasWelfare = HasAnyClaimableWelfare();
            if (_dotPhucLoi != null) _dotPhucLoi.style.display = hasWelfare ? DisplayStyle.Flex : DisplayStyle.None;
            if (_reminderBubble != null) _reminderBubble.style.display = hasWelfare ? DisplayStyle.Flex : DisplayStyle.None;

            bool canPowerUp = h.CanBreakthrough || h.SilverGold >= CurrentMeridianCost();
            if (_dotManhLen != null) _dotManhLen.style.display = canPowerUp ? DisplayStyle.Flex : DisplayStyle.None;

            if (_spiritSwordTagLbl != null)
            {
                _spiritSwordTagLbl.text = h.HasSpiritSwordBuff ? "Kiếm\nLinh ★" : "Tặng\n3 ngày";
                _spiritSwordTagLbl.style.backgroundColor = h.HasSpiritSwordBuff ? new Color(0.10f, 0.42f, 0.56f, 0.94f) : SealCrimson;
            }

            if (_autoNavBanner != null)
            {
                _autoNavBanner.style.display = h.IsAutoNavigating ? DisplayStyle.Flex : DisplayStyle.None;
                if (h.IsAutoNavigating) _autoNavBanner.text = $"◆ Đang tự chạy: {h.AutoNavLabel}";
            }

            if (_lastHudRole != h.CombatRole)
            {
                _lastHudRole = h.CombatRole;
                if (_skill1NameLbl != null) _skill1NameLbl.text = ShortSkill1Name(h.CombatRole);
            }

            UpdateCooldownOverlay(_skill1CdLbl, h.SkillCooldowns[0]);
            UpdateCooldownOverlay(_skill2CdLbl, h.SkillCooldowns[1]);
            UpdateCooldownOverlay(_skill3CdLbl, h.SkillCooldowns[2]);

            bool autoOn = h.AutoBattle;
            if (_autoOrbLbl != null)
            {
                _autoOrbLbl.text = autoOn ? "ĐANG TREO" : "Treo";
                _autoOrbLbl.style.color = autoOn ? new Color(0.45f, 1f, 0.72f, 1f) : Color.white;
            }
            if (_autoPillBtn != null)
            {
                _autoPillBtn.style.backgroundColor = autoOn ? new Color(0.14f, 0.58f, 0.36f, 0.94f) : new Color(0.68f, 0.22f, 0.22f, 0.92f);
                var pl = _autoPillBtn.Q<Label>();
                if (pl != null) pl.text = autoOn ? "Treo: BẬT" : "Treo";
            }

            if (_breakSubLbl != null)
            {
                _breakSubLbl.text = h.CanBreakthrough ? "ĐỘ KIẾP!" : "Độ Kiếp";
                _breakSubLbl.style.color = h.CanBreakthrough ? new Color(1f, 0.94f, 0.42f, 1f) : new Color(1f, 0.85f, 0.48f, 1f);
            }

            if (_miniMapOpen && _world.HeroEntity is Component hc)
            {
                Vector2 cur = new(hc.transform.position.x, _is2DMode ? hc.transform.position.y : hc.transform.position.z);
                if (Vector2.SqrMagnitude(cur - _lastMiniMapPos) > 0.04f)
                {
                    _lastMiniMapPos = cur;
                    _miniMapCanvas?.MarkDirtyRepaint();
                }
            }
        }

        private void TickLiveUiMotion()
        {
            _baguaRing?.MarkDirtyRepaint();
            float t = Time.time;

            if (_isCreationFlow && _enterOrCloseBtn != null)
            {
                float s = 1f + Mathf.Sin(t * 3.1f) * 0.028f;
                _enterOrCloseBtn.style.scale = new Scale(new Vector3(s, s, 1f));
            }
            else if (_enterOrCloseBtn != null)
                _enterOrCloseBtn.style.scale = new Scale(Vector3.one);

            // Gentle hover animation on the floating Spirit Sword Relic ("Tặng 3 ngày")
            if (_spiritSwordBtn != null)
            {
                float bob = Mathf.Sin(t * 2.6f) * 4.5f;
                _spiritSwordBtn.style.translate = new Translate(0f, bob);
            }

            // Pulse Breakthrough orb when Linh Khí is full
            if (_breakthroughBtn != null && _world?.HeroEntity != null)
            {
                bool ready = _world.HeroEntity.CanBreakthrough;
                float s = ready ? 1f + Mathf.Sin(t * 5.2f) * 0.075f : 1f;
                _breakthroughBtn.style.scale = new Scale(new Vector3(s, s, 1f));
            }

            // Subtle pulse on Mạnh Lên when upgradeable
            if (_manhLenBtn != null && _dotManhLen != null && _dotManhLen.style.display == DisplayStyle.Flex)
            {
                float s = 1f + Mathf.Sin(t * 3.6f) * 0.04f;
                _manhLenBtn.style.scale = new Scale(new Vector3(s, s, 1f));
            }
            else if (_manhLenBtn != null)
                _manhLenBtn.style.scale = new Scale(Vector3.one);
        }

        private void RefreshQuestTracker()
        {
            if (_questBodyLbl == null || _world == null) return;
            _questBodyLbl.text = _world.QuestStep switch
            {
                HuyetAnStep.TalkToVanNinh => "Gặp Tô Vân Ninh tại quảng trường Thanh Vân Trấn [F].",
                HuyetAnStep.InvestigateClues => $"Điều tra 3 Huyết Ấn đỏ quanh trấn & cầu Suối Linh ({_world.CluesFound}/3).",
                HuyetAnStep.DefeatSectBoss => "Vượt cầu qua Rừng Trúc, hạ Thủ Lĩnh Huyền Thiên [BOSS].",
                HuyetAnStep.MakeMoralChoice => "Quay về gặp Tô Vân Ninh định đoạt chân tướng (3 kết cục).",
                _ => $"Hoàn thành Huyết Ấn ({_world.FinalChoice})! Tu luyện & Độ Kiếp [B]."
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
            _toastTimer = 4.5f;
            AddChat("Hệ Thống", "", msg, col);
        }

        // =========================================================================
        // GLOSSY PAINTED ICON WIDGET BUILDERS
        // =========================================================================

        private Button MakePaintedOrbButton(string texResPath, string hotkey, string labelText, float orbSize, Action onClick, out Label subLbl, out Label cdLbl)
        {
            var container = new Button(onClick);
            container.style.width = orbSize + 8;
            container.style.height = orbSize + 18;
            container.style.backgroundColor = Color.clear;
            container.style.borderTopWidth = container.style.borderBottomWidth = container.style.borderLeftWidth = container.style.borderRightWidth = 0;
            container.style.paddingLeft = container.style.paddingRight = container.style.paddingTop = container.style.paddingBottom = 0;
            container.style.alignItems = Align.Center;
            container.style.justifyContent = Justify.FlexStart;

            var orb = new VisualElement
            {
                style =
                {
                    width = orbSize, height = orbSize,
                    backgroundSize = new BackgroundSize(BackgroundSizeType.Contain),
                    alignItems = Align.Center, justifyContent = Justify.Center
                }
            };
            orb.pickingMode = PickingMode.Ignore;
            SetUiTexture(orb, texResPath);

            cdLbl = MakeLabel("", 14, Color.white, FontStyle.Bold);
            cdLbl.style.position = Position.Absolute;
            cdLbl.style.left = cdLbl.style.right = cdLbl.style.top = cdLbl.style.bottom = 4;
            cdLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
            cdLbl.style.backgroundColor = new Color(0.02f, 0.03f, 0.06f, 0.76f);
            ApplyBorder(cdLbl, 0f, Color.clear, orbSize * 0.5f);
            cdLbl.style.display = DisplayStyle.None;
            cdLbl.pickingMode = PickingMode.Ignore;
            orb.Add(cdLbl);

            if (!string.IsNullOrEmpty(hotkey))
            {
                var kTag = MakeLabel(hotkey, 9, new Color(1f, 0.94f, 0.68f, 1f), FontStyle.Bold);
                kTag.style.position = Position.Absolute;
                kTag.style.top = -1; kTag.style.left = -1;
                kTag.style.backgroundColor = new Color(0.06f, 0.08f, 0.12f, 0.92f);
                kTag.style.paddingLeft = kTag.style.paddingRight = 4;
                ApplyBorder(kTag, 1f, GoldTrim, 6);
                kTag.pickingMode = PickingMode.Ignore;
                orb.Add(kTag);
            }

            subLbl = MakeLabel(labelText, orbSize >= 76 ? 11 : 9, Color.white, FontStyle.Bold);
            subLbl.style.marginTop = orbSize >= 76 ? -16 : -3;
            subLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
            subLbl.style.textShadow = new TextShadow { offset = new Vector2(1f, 1f), blurRadius = 2.5f, color = Color.black };
            subLbl.pickingMode = PickingMode.Ignore;

            container.Add(orb);
            container.Add(subLbl);
            return container;
        }

        private Button MakeGlossyIconBtn(string texResPath, string labelText, float iconSize, Action onClick, out VisualElement redDot, out Label subLbl)
        {
            var btn = new Button(onClick);
            btn.style.width = iconSize + 14;
            btn.style.height = iconSize + 20;
            btn.style.marginLeft = 4;
            btn.style.backgroundColor = Color.clear;
            btn.style.borderTopWidth = btn.style.borderBottomWidth = btn.style.borderLeftWidth = btn.style.borderRightWidth = 0;
            btn.style.paddingLeft = btn.style.paddingRight = btn.style.paddingTop = btn.style.paddingBottom = 0;
            btn.style.alignItems = Align.Center;
            btn.style.justifyContent = Justify.FlexStart;

            var img = new VisualElement
            {
                style = { width = iconSize, height = iconSize, backgroundSize = new BackgroundSize(BackgroundSizeType.Contain) }
            };
            img.pickingMode = PickingMode.Ignore;
            SetUiTexture(img, texResPath);

            redDot = new VisualElement
            {
                style =
                {
                    position = Position.Absolute, top = 0, right = 1,
                    width = 11, height = 11, backgroundColor = BadgeRed,
                    display = DisplayStyle.None
                }
            };
            ApplyBorder(redDot, 1.2f, Color.white, 6);
            redDot.pickingMode = PickingMode.Ignore;
            img.Add(redDot);

            subLbl = MakeLabel(labelText, 9, new Color(1f, 0.96f, 0.88f, 1f), FontStyle.Bold);
            subLbl.style.marginTop = -2;
            subLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
            subLbl.style.textShadow = new TextShadow { offset = new Vector2(1f, 1f), blurRadius = 2.5f, color = Color.black };
            subLbl.pickingMode = PickingMode.Ignore;

            btn.Add(img);
            btn.Add(subLbl);
            return btn;
        }

        private Button MakeSealChipBtn(string key, string label, Color accent, Action onClick)
        {
            var btn = new Button(onClick);
            btn.style.width = 58;
            btn.style.height = 56;
            btn.style.marginLeft = 4;
            btn.style.backgroundColor = Color.clear;
            btn.style.borderTopWidth = btn.style.borderBottomWidth = btn.style.borderLeftWidth = btn.style.borderRightWidth = 0;
            btn.style.paddingLeft = btn.style.paddingRight = btn.style.paddingTop = btn.style.paddingBottom = 0;
            btn.style.alignItems = Align.Center;
            btn.style.justifyContent = Justify.FlexStart;

            var disc = new VisualElement
            {
                style =
                {
                    width = 38, height = 38,
                    backgroundColor = new Color(0.05f, 0.08f, 0.13f, 0.88f),
                    alignItems = Align.Center, justifyContent = Justify.Center
                }
            };
            ApplyBorder(disc, 1.8f, accent, 19);
            disc.pickingMode = PickingMode.Ignore;
            var kLbl = MakeLabel(key, 11, accent, FontStyle.Bold);
            kLbl.pickingMode = PickingMode.Ignore;
            disc.Add(kLbl);

            var lbl = MakeLabel(label, 9, Color.white, FontStyle.Bold);
            lbl.style.marginTop = 2;
            lbl.style.textShadow = new TextShadow { offset = new Vector2(1f, 1f), blurRadius = 2f, color = Color.black };
            lbl.pickingMode = PickingMode.Ignore;

            btn.Add(disc);
            btn.Add(lbl);
            return btn;
        }

        private static Button MakeShortcutPill(string text, Color bg, Color border, Action onClick)
        {
            var b = new Button(onClick);
            b.style.height = 24;
            b.style.marginRight = 5;
            b.style.paddingLeft = b.style.paddingRight = 9;
            b.style.paddingTop = b.style.paddingBottom = 0;
            b.style.backgroundColor = bg;
            b.style.alignItems = Align.Center;
            b.style.justifyContent = Justify.Center;
            ApplyBorder(b, 1.2f, border, 12);
            var l = MakeLabel(text, 10, Color.white, FontStyle.Bold);
            l.pickingMode = PickingMode.Ignore;
            b.Add(l);
            return b;
        }

        private static VisualElement MakeSlimBar(Color col, float height, out VisualElement fill, out Label txt)
        {
            var track = new VisualElement();
            track.style.height = height;
            track.style.marginTop = 2;
            track.style.justifyContent = Justify.Center;
            track.style.backgroundColor = new Color(0.02f, 0.03f, 0.06f, 0.90f);
            ApplyBorder(track, 1f, GoldHairline, 4);
            track.style.overflow = Overflow.Hidden;

            fill = new VisualElement();
            fill.style.position = Position.Absolute;
            fill.style.left = fill.style.top = 0;
            fill.style.height = Length.Percent(100);
            fill.style.width = Length.Percent(100);
            fill.style.backgroundColor = col;

            var sheen = new VisualElement { style = { height = 2, width = Length.Percent(100), backgroundColor = new Color(1f, 1f, 1f, 0.25f) } };
            fill.Add(sheen);
            track.Add(fill);

            txt = MakeLabel("", 8, Color.white, FontStyle.Bold);
            txt.style.marginLeft = 6;
            txt.style.unityTextAlign = TextAnchor.MiddleLeft;
            track.Add(txt);
            return track;
        }

        // =========================================================================
        // PAINTER2D: TU TIÊN ORNAMENTS, BAGUA RING, MINI-MAP, LOTUS & RADAR
        // =========================================================================

        private static void DrawTuTienFrame(MeshGenerationContext ctx)
        {
            var el = ctx.visualElement;
            float w = el.resolvedStyle.width, h = el.resolvedStyle.height;
            if (w < 20f || h < 20f) return;
            var p = ctx.painter2D;

            p.strokeColor = GoldHairline;
            p.lineWidth = 1.0f;
            p.BeginPath();
            p.MoveTo(new Vector2(6f, 6f)); p.LineTo(new Vector2(w - 6f, 6f));
            p.LineTo(new Vector2(w - 6f, h - 6f)); p.LineTo(new Vector2(6f, h - 6f));
            p.ClosePath(); p.Stroke();

            float len = Mathf.Min(16f, Mathf.Min(w, h) * 0.22f);
            float inset = 3f;
            p.strokeColor = new Color(1f, 0.87f, 0.50f, 0.95f);
            p.lineWidth = 1.8f;

            void Corner(Vector2 c, float sx, float sy)
            {
                p.BeginPath();
                p.MoveTo(c + new Vector2(sx * len, 0f)); p.LineTo(c); p.LineTo(c + new Vector2(0f, sy * len));
                p.Stroke();
            }
            Corner(new Vector2(inset, inset), 1f, 1f);
            Corner(new Vector2(w - inset, inset), -1f, 1f);
            Corner(new Vector2(inset, h - inset), 1f, -1f);
            Corner(new Vector2(w - inset, h - inset), -1f, -1f);
        }

        private void DrawBaguaPortraitRing(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D;
            Vector2 c = new(29f, 29f);
            p.strokeColor = GoldTrim;
            p.lineWidth = 2.0f;
            p.BeginPath(); p.Arc(c, 27f, 0f, 360f); p.Stroke();

            float spin = Time.time * 30f;
            p.fillColor = new Color(1f, 0.88f, 0.50f, 0.95f);
            for (int i = 0; i < 8; i++)
            {
                float a = (i * 45f + spin) * Mathf.Deg2Rad;
                Vector2 dot = c + new Vector2(Mathf.Cos(a) * 27f, Mathf.Sin(a) * 27f);
                p.BeginPath(); p.Arc(dot, 1.8f, 0f, 360f); p.Fill();
            }
        }

        private void DrawMiniMap(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D;
            float w = 108f, h = 148f;

            p.fillColor = new Color(0.11f, 0.14f, 0.19f, 1f);
            p.BeginPath();
            p.MoveTo(new Vector2(22f, 100f)); p.LineTo(new Vector2(86f, 100f)); p.LineTo(new Vector2(86f, 140f)); p.LineTo(new Vector2(22f, 140f)); p.ClosePath();
            p.Fill();

            p.fillColor = new Color(0.16f, 0.13f, 0.19f, 1f);
            p.BeginPath(); p.Arc(new Vector2(54f, 24f), 19f, 0f, 360f); p.Fill();

            p.fillColor = new Color(0.13f, 0.48f, 0.58f, 0.78f);
            p.BeginPath();
            p.MoveTo(new Vector2(4f, 68f)); p.LineTo(new Vector2(104f, 68f)); p.LineTo(new Vector2(104f, 82f)); p.LineTo(new Vector2(4f, 82f)); p.ClosePath();
            p.Fill();

            p.fillColor = new Color(0.24f, 0.28f, 0.34f, 1f);
            p.BeginPath();
            p.MoveTo(new Vector2(47f, 36f)); p.LineTo(new Vector2(61f, 36f)); p.LineTo(new Vector2(61f, 104f)); p.LineTo(new Vector2(47f, 104f)); p.ClosePath();
            p.Fill();

            Vector2 WorldToMini(Vector3 wp)
            {
                float wy = _is2DMode ? wp.y : wp.z;
                float nx = Mathf.InverseLerp(-11f, 11f, wp.x);
                float ny = _is2DMode ? Mathf.InverseLerp(17f, -18f, wy) : Mathf.InverseLerp(50f, -18f, wy);
                return new Vector2(Mathf.Clamp(nx * w, 6f, w - 6f), Mathf.Clamp(ny * h, 6f, h - 6f));
            }

            p.fillColor = CuuThienPalette.AccentCyan;
            p.BeginPath(); p.Arc(WorldToMini(new Vector3(-2.2f, -10.9f, -8.5f)), 3.2f, 0f, 360f); p.Fill();
            p.fillColor = CuuThienPalette.AccentGold;
            p.BeginPath(); p.Arc(WorldToMini(new Vector3(2.7f, -11.3f, -7.8f)), 3.0f, 0f, 360f); p.Fill();

            if (_world != null && !_world.BossDefeated)
            {
                p.fillColor = CuuThienPalette.AccentCrimson;
                p.BeginPath(); p.Arc(WorldToMini(new Vector3(0f, 14.3f, 48f)), 4.6f, 0f, 360f); p.Fill();
            }

            if (_world?.HeroEntity is Component hc)
            {
                Vector2 hp = WorldToMini(hc.transform.position);
                p.strokeColor = Color.white; p.lineWidth = 1.5f;
                p.fillColor = new Color(0.28f, 0.96f, 0.65f, 1f);
                p.BeginPath(); p.Arc(hp, 4.4f, 0f, 360f); p.Fill(); p.Stroke();
            }
        }

        private void DrawGoldenLotusGauge(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D;
            Vector2 c = new(55f, 55f);
            p.strokeColor = new Color(0.32f, 0.25f, 0.14f, 0.65f); p.lineWidth = 6f;
            p.BeginPath(); p.Arc(c, 45f, 0f, 360f); p.Stroke();
            p.strokeColor = CuuThienPalette.AccentGold; p.lineWidth = 5.5f;
            p.BeginPath(); p.Arc(c, 45f, -90f, -90f + 360f * Mathf.Clamp(_lotusProgress, 0.12f, 1f)); p.Stroke();

            DrawLotusPetal(p, c + new Vector2(0f, 16f), 0f, 33f, 15f, new Color(0.96f, 0.78f, 0.32f, 0.95f));
            DrawLotusPetal(p, c + new Vector2(-5f, 17f), -32f, 29f, 13f, new Color(0.88f, 0.65f, 0.22f, 0.88f));
            DrawLotusPetal(p, c + new Vector2(5f, 17f), 32f, 29f, 13f, new Color(0.88f, 0.65f, 0.22f, 0.88f));
            DrawLotusPetal(p, c + new Vector2(-10f, 18f), -60f, 24f, 11f, new Color(0.75f, 0.52f, 0.18f, 0.82f));
            DrawLotusPetal(p, c + new Vector2(10f, 18f), 60f, 24f, 11f, new Color(0.75f, 0.52f, 0.18f, 0.82f));
            p.fillColor = new Color(1f, 0.94f, 0.72f, 0.95f);
            p.BeginPath(); p.Arc(c + new Vector2(0f, 4f), 4.5f, 0f, 360f); p.Fill();
        }

        private static void DrawLotusPetal(Painter2D p, Vector2 basePt, float angleDeg, float len, float halfW, Color col)
        {
            float rad = angleDeg * Mathf.Deg2Rad;
            Vector2 up = new(Mathf.Sin(rad), -Mathf.Cos(rad));
            Vector2 right = new(Mathf.Cos(rad), Mathf.Sin(rad));
            Vector2 tip = basePt + up * len;
            Vector2 leftMid = basePt + up * (len * 0.48f) - right * halfW;
            Vector2 rightMid = basePt + up * (len * 0.48f) + right * halfW;
            p.fillColor = col; p.strokeColor = new Color(1f, 0.92f, 0.65f, 0.85f); p.lineWidth = 1.1f;
            p.BeginPath(); p.MoveTo(basePt); p.QuadraticCurveTo(leftMid, tip); p.QuadraticCurveTo(rightMid, basePt); p.ClosePath();
            p.Fill(); p.Stroke();
        }

        private void DrawHexStatRadar(MeshGenerationContext ctx)
        {
            var p = ctx.painter2D;
            Vector2 c = new(83f, 66f);
            float maxR = 46f;
            foreach (float rf in new[] { 0.35f, 0.68f, 1.0f })
            {
                p.strokeColor = new Color(0.72f, 0.58f, 0.30f, rf >= 0.99f ? 0.55f : 0.28f);
                p.lineWidth = rf >= 0.99f ? 1.4f : 1.0f;
                p.BeginPath();
                for (int i = 0; i < 6; i++) { Vector2 pt = HexPoint(c, maxR * rf, i); if (i == 0) p.MoveTo(pt); else p.LineTo(pt); }
                p.ClosePath(); p.Stroke();
            }
            p.fillColor = new Color(0.95f, 0.68f, 0.19f, 0.36f);
            p.strokeColor = CuuThienPalette.AccentGold; p.lineWidth = 2.0f;
            p.BeginPath();
            for (int i = 0; i < 6; i++)
            {
                float val = _currentRadarValues != null && i < _currentRadarValues.Length ? _currentRadarValues[i] : 0.5f;
                Vector2 pt = HexPoint(c, maxR * val, i);
                if (i == 0) p.MoveTo(pt); else p.LineTo(pt);
            }
            p.ClosePath(); p.Fill(); p.Stroke();
        }

        private static Vector2 HexPoint(Vector2 center, float radius, int index)
        {
            float ang = (-90f + index * 60f) * Mathf.Deg2Rad;
            return new Vector2(center.x + Mathf.Cos(ang) * radius, center.y + Mathf.Sin(ang) * radius);
        }

        private static void AddRadarAxisTag(VisualElement parent, string text, float left, float top)
        {
            var l = MakeLabel(text, 9, CuuThienPalette.UiTextPrimary, FontStyle.Bold);
            l.style.position = Position.Absolute; l.style.left = left; l.style.top = top;
            l.pickingMode = PickingMode.Ignore;
            parent.Add(l);
        }

        private VisualElement MakeEquipSlot(string slotType, int iconKind, out Label itemNameLbl, out VisualElement tile)
        {
            var wrap = new VisualElement { style = { alignItems = Align.Center, marginBottom = 3 } };
            tile = new VisualElement
            {
                style = { width = 48, height = 48, backgroundColor = JadeSlotBg, alignItems = Align.Center, justifyContent = Justify.Center }
            };
            ApplyBorder(tile, 1.5f, GoldTrim, 8);
            string[] iconPaths = { "UI/icon_attack", "UI/icon_tuido", "UI/icon_nhanthuong", "UI/icon_dokiep", "UI/icon_skill3" };
            var icon = new VisualElement { style = { width = 40, height = 40, backgroundSize = new BackgroundSize(BackgroundSizeType.Contain) } };
            SetUiTexture(icon, iconPaths[Mathf.Clamp(iconKind, 0, iconPaths.Length - 1)]);
            tile.Add(icon);

            var typeLbl = MakeLabel(slotType, 9, CuuThienPalette.UiTextMuted, FontStyle.Bold);
            typeLbl.style.marginTop = 2;
            itemNameLbl = MakeLabel("", 9, CuuThienPalette.UiTextPrimary);
            itemNameLbl.style.unityTextAlign = TextAnchor.MiddleCenter;
            itemNameLbl.style.whiteSpace = WhiteSpace.Normal;

            wrap.Add(tile); wrap.Add(typeLbl); wrap.Add(itemNameLbl);
            return wrap;
        }

        // =========================================================================
        // UTILITIES
        // =========================================================================

        private static void PlaceAbs(VisualElement el, float right, float bottom)
        {
            el.style.position = Position.Absolute;
            el.style.right = right;
            el.style.bottom = bottom;
            el.style.marginRight = 0;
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

        private VisualElement MakePortraitFrame(float size, bool circular)
        {
            var img = new VisualElement
            {
                style =
                {
                    width = size, height = size, minWidth = size, minHeight = size,
                    backgroundColor = JadeSlotBg, backgroundSize = new BackgroundSize(BackgroundSizeType.Cover)
                }
            };
            ApplyBorder(img, 2f, GoldTrim, circular ? size * 0.5f : 8f);
            return img;
        }

        private void SetPortrait(VisualElement target, string portraitId)
        {
            if (target == null || string.IsNullOrEmpty(portraitId)) return;
            SetUiTexture(target, "Portraits/" + portraitId);
        }

        private void SetUiTexture(VisualElement target, string resourcePath)
        {
            if (target == null || string.IsNullOrEmpty(resourcePath)) return;
            if (!_texCache.TryGetValue(resourcePath, out Texture2D tex))
            {
                tex = Resources.Load<Texture2D>(resourcePath);
                _texCache[resourcePath] = tex;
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
            b.style.flexGrow = 1; b.style.height = 32; b.style.fontSize = 11;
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
            if (!string.IsNullOrEmpty(sub)) hdr.Add(MakeLabel(sub, 9, CuuThienPalette.UiTextMuted));
            hdr.Add(MakeGoldDivider());
            return hdr;
        }

        private static VisualElement MakeGoldDivider() => new VisualElement
        {
            style = { height = 1, width = Length.Percent(92), marginTop = 5, backgroundColor = GoldHairline }
        };

        private static void SetBar(VisualElement fill, Label txt, int cur, int max, string label)
        {
            float pct = max > 0 ? Mathf.Clamp01((float)cur / max) * 100f : 0f;
            if (fill != null) fill.style.width = Length.Percent(pct);
            if (txt != null) txt.text = $"{label} {cur:N0}/{max:N0}";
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
            l.style.fontSize = size; l.style.color = col; l.style.unityFontStyleAndWeight = style;
            return l;
        }

        private static Button MakeBtn(string text, Action onClick)
        {
            var b = new Button(onClick) { text = text };
            b.style.backgroundColor = JadeSlotBg;
            b.style.color = CuuThienPalette.UiTextPrimary;
            b.style.fontSize = 11;
            b.style.marginRight = 5; b.style.marginBottom = 3;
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
