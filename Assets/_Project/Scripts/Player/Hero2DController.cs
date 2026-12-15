using System;
using System.Collections;
using UnityEngine;
using CuuThien.Core;
using CuuThien.VFX;

namespace CuuThien.Player
{
    /// <summary>
    /// Fluid 2D Action Cultivator Controller for Cửu Thiên Nghịch Mệnh (WebGL 2D):
    /// - Uses the actual painted front/back Concept Art sprites (all 5 Roles x Male/Female)
    /// - Smooth WASD / Arrow movement clamped cleanly inside painted stone courtyards, gate, arched bridge, bamboo road, and boss altar
    /// - Procedural walk bounce, tilt, directional flip, front/back switch, martial Space hop, Shift dash + sprite afterimages
    /// - 3-Hit Combo, Role-specific Skill [1], Dash Attack [2], Grand 8-Sword Ultimate [3], Triple Lôi Kiếp [B]
    /// </summary>
    public class Hero2DController : MonoBehaviour, ICuuThienHero
    {
        public string heroName = "Nghịch Mệnh Giả";
        public bool isFemale;
        public OriginType origin = OriginType.TanTu;
        public CombatRole combatRole = CombatRole.KiemTu;
        public int appearancePreset;
        public RealmMajor realmMajor = RealmMajor.LuyenThe;
        public RealmMinor realmMinor = RealmMinor.SoKy;

        public int maxHp = 420;
        public int currentHp = 420;
        public float maxMp = 150f;
        public float currentMp = 150f;
        public int currentQi;
        public int requiredQi = 100;
        public int baseAttack = 48;
        public int silverGold = 120;
        public int sectReputation;
        public bool inputBlockedByUi = true;

        public float moveSpeed = 5.8f;
        public float dashSpeed = 14.5f;

        // ICuuThienHero properties
        public string HeroName => heroName;
        public bool IsFemale => isFemale;
        public OriginType Origin => origin;
        public CombatRole CombatRole => combatRole;
        public int AppearancePreset { get => appearancePreset; set => appearancePreset = Mathf.Abs(value) % 4; }
        public RealmMajor RealmMajor => realmMajor;
        public RealmMinor RealmMinor => realmMinor;
        public int MaxHp => maxHp;
        public int CurrentHp => currentHp;
        public float MaxMp => maxMp;
        public float CurrentMp => currentMp;
        public int CurrentQi => currentQi;
        public int RequiredQi => requiredQi;
        public int SilverGold { get => silverGold; set => silverGold = value; }
        public int SectReputation { get => sectReputation; set => sectReputation = value; }
        public bool InputBlockedByUi { get => inputBlockedByUi; set => inputBlockedByUi = value; }
        public float[] SkillCooldowns { get; } = new float[3];
        public float[] SkillMaxCooldowns { get; } = { 3.0f, 4.5f, 8.0f };
        public bool IsAlive => currentHp > 0;
        public bool CanBreakthrough => currentQi >= requiredQi && !(realmMajor == RealmMajor.KimDan && realmMinor == RealmMinor.DinhPhong);

        // Showcase 2D camera / turnaround
        public bool isShowcaseMode = true;
        public bool AutoRotateShowcase { get; set; }
        public float ShowcaseYaw { get; set; }
        public float ShowcaseZoom { get; set; } = 3.15f;

        public Func<Vector2, Vector2> ClampWalkableFunc;

        public event Action<string, Color> OnNotice;
        public event Action OnStatsUpdated;

        private Camera _mainCam;
        private Transform _visual;
        private SpriteRenderer _bodySr;
        private SpriteDeformAnimator2D _anim;
        private Sprite _curSprite;
        private bool _curFlip;
        private float _lastWorldH;
        public bool AutoBattle { get; set; }
        private SpriteRenderer _shadowSr;
        private Sprite _frontSprite, _backSprite;
        private TrailRenderer _trail;

        private Vector2 _facing = Vector2.down;
        private float _dashTimer, _dashCd, _basicCd, _comboReset;
        private Vector2 _dashDir;
        private int _comboStep, _attackStyle;
        private float _attackTimer, _attackDur = 0.24f;
        private float _hopTimer, _hopDur = 0.34f;
        private float _gaitPhase, _gaitBlend, _footstepTimer, _flashTimer;
        private float _shakeTimer, _shakeAmp;
        private Vector3 _smoothedCamPos;

        private AudioSource _sfx;
        private AudioClip _clipSlash, _clipSkill, _clipDash, _clipThunder;

        private void Awake()
        {
            _mainCam = Camera.main;
            requiredQi = CuuThienLore.RequiredQiForStep(realmMajor, realmMinor);
            SetupAudio();
            BuildVisualHierarchy();
            RebuildCharacterVisuals();
        }

        private void Start()
        {
            _anim?.EnsureRenderable(SkillVfxManager2D.SharedParticleBaseMat);
        }

        private void SetupAudio()
        {
            _sfx = gameObject.AddComponent<AudioSource>();
            _sfx.playOnAwake = false;
            _clipSlash = MakeTone("slash", 440f, 130f, 0.09f, 0.14f, true);
            _clipSkill = MakeTone("skill", 280f, 70f, 0.28f, 0.20f, true);
            _clipDash = MakeTone("dash", 620f, 220f, 0.12f, 0.12f, false);
            _clipThunder = MakeTone("thunder", 185f, 40f, 0.52f, 0.24f, true);
        }

        private static AudioClip MakeTone(string name, float f0, float f1, float dur, float vol, bool saw)
        {
            const int sr = 22050;
            int n = Mathf.Max(256, Mathf.FloorToInt(sr * dur));
            float[] samples = new float[n];
            float p = 0f;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)n;
                p += (2f * Mathf.PI * Mathf.Lerp(f0, f1, t)) / sr;
                float w = saw ? (2f * ((p / (2f * Mathf.PI)) % 1f) - 1f) : Mathf.Sin(p);
                samples[i] = w * (1f - t) * (1f - t) * vol;
            }
            var clip = AudioClip.Create(name, n, 1, sr, false);
            clip.SetData(samples, 0);
            return clip;
        }

        private void BuildVisualHierarchy()
        {
            var shGo = new GameObject("GroundShadow2D");
            shGo.transform.SetParent(transform, false);
            shGo.transform.localScale = new Vector3(1.15f, 0.45f, 1f);
            _shadowSr = shGo.AddComponent<SpriteRenderer>();
            _shadowSr.sprite = SkillVfxManager2D.GetGlowCircleSprite();
            _shadowSr.color = new Color(0f, 0f, 0f, 0.62f);

            var visGo = new GameObject("HeroSprite2D");
            visGo.transform.SetParent(transform, false);
            _visual = visGo.transform;
            _bodySr = visGo.AddComponent<SpriteRenderer>();
            _bodySr.enabled = false;
            if (SkillVfxManager2D.SharedParticleBaseMat != null)
                _bodySr.sharedMaterial = SkillVfxManager2D.SharedParticleBaseMat;
            _anim = visGo.AddComponent<SpriteDeformAnimator2D>();
            _anim.Initialize(SkillVfxManager2D.SharedParticleBaseMat, 2.38f);

            var trailGo = new GameObject("WeaponTrail2D");
            trailGo.transform.SetParent(_visual, false);
            trailGo.transform.localPosition = new Vector3(0.45f, 0.9f, 0f);
            _trail = trailGo.AddComponent<TrailRenderer>();
            _trail.time = 0.20f;
            _trail.startWidth = 0.34f;
            _trail.endWidth = 0.02f;
            _trail.emitting = false;
            _trail.sortingOrder = 5200;
            _trail.material = SkillVfxManager2D.SharedParticleBaseMat != null
                ? new Material(SkillVfxManager2D.SharedParticleBaseMat)
                : new Material(Shader.Find("Sprites/Default"));
        }

        public void RebuildCharacterVisuals()
        {
            string id = ExternalModelLoader3D.GetHeroModelId(combatRole, isFemale);
            float h = isFemale ? 2.25f : 2.38f;
            _frontSprite = BillboardCharacter3D.LoadSprite(id + "_front", h);
            _backSprite = BillboardCharacter3D.LoadSprite(id + "_back", h);

            // Graceful fallback to same-role opposite-gender sprite if one variant is absent
            if (_frontSprite == null)
            {
                string altId = ExternalModelLoader3D.GetHeroModelId(combatRole, !isFemale);
                _frontSprite = BillboardCharacter3D.LoadSprite(altId + "_front", h);
                _backSprite = BillboardCharacter3D.LoadSprite(altId + "_back", h);
            }

            if (_bodySr != null)
            {
                _bodySr.sprite = _frontSprite;
                _bodySr.color = GetPresetTint();
            }

            if (_trail != null)
            {
                Color c = SkillVfxManager3D.GetRoleColor(combatRole);
                var grad = new Gradient();
                grad.SetKeys(
                    new[] { new GradientColorKey(c * 1.5f, 0f), new GradientColorKey(c, 1f) },
                    new[] { new GradientAlphaKey(0.9f, 0f), new GradientAlphaKey(0f, 1f) });
                _trail.colorGradient = grad;
            }
        }

        private Color GetPresetTint() => (Mathf.Abs(appearancePreset) % 4) switch
        {
            1 => new Color(0.78f, 0.85f, 1.00f, 1f),
            2 => new Color(1.00f, 0.80f, 0.82f, 1f),
            3 => new Color(1.00f, 0.94f, 0.78f, 1f),
            _ => new Color(0.95f, 0.97f, 1.00f, 1f)
        };

        public void PreviewCharacterConfig(bool female, OriginType chosenOrigin, CombatRole chosenRole, int preset, bool playBurstVfx = true)
        {
            isFemale = female;
            origin = chosenOrigin;
            combatRole = chosenRole;
            appearancePreset = Mathf.Abs(preset) % 4;
            ApplyRoleStats(chosenRole);
            RebuildCharacterVisuals();
            if (playBurstVfx)
            {
                Color col = SkillVfxManager3D.GetRoleColor(combatRole);
                SkillVfxManager2D.Instance?.SpawnShockwaveRing(transform.position + Vector3.up * 0.1f, col, 2.2f, 0.32f);
                SkillVfxManager2D.Instance?.EmitSparks(transform.position + Vector3.up * 0.9f, col, 16);
            }
            OnStatsUpdated?.Invoke();
        }

        public void TriggerShowcaseSkillPreview()
        {
            _attackStyle = 2;
            _attackDur = 0.30f;
            _attackTimer = _attackDur;
            PlaySfx(_clipSkill, 1.05f);
            Color col = SkillVfxManager3D.GetRoleColor(combatRole);
            SkillVfxManager2D.Instance?.SpawnSlashArc(transform.position + Vector3.up * 0.95f, Vector2.right, col, 1.85f, 70f, 0.25f);
            SkillVfxManager2D.Instance?.SpawnShockwaveRing(transform.position + Vector3.up * 0.08f, col, 2.8f, 0.36f);
            SkillVfxManager2D.Instance?.EmitSparks(transform.position + Vector3.up * 0.95f, col, 22);
        }

        public void SetShowcaseMode(bool enabled)
        {
            isShowcaseMode = enabled;
            if (enabled)
            {
                ShowcaseYaw = 0f;
                _facing = Vector2.down;
            }
        }

        public void ApplyCharacterConfig(string nameInput, bool female, OriginType chosenOrigin, CombatRole chosenRole, int preset = 0)
        {
            heroName = string.IsNullOrWhiteSpace(nameInput) ? "Nghịch Mệnh Giả" : nameInput.Trim();
            isFemale = female;
            origin = chosenOrigin;
            combatRole = chosenRole;
            appearancePreset = Mathf.Abs(preset) % 4;

            ApplyRoleStats(chosenRole);
            if (origin == OriginType.DeTuTheGia) silverGold += 250;
            if (origin == OriginType.HauDueCoToc) currentQi += 35;

            RebuildCharacterVisuals();
            SetShowcaseMode(false);
            OnStatsUpdated?.Invoke();
        }

        public void CycleCombatRole()
        {
            combatRole = (CombatRole)(((int)combatRole + 1) % 5);
            ApplyRoleStats(combatRole);
            RebuildCharacterVisuals();
            Color col = SkillVfxManager3D.GetRoleColor(combatRole);
            SkillVfxManager2D.Instance?.SpawnShockwaveRing(transform.position + Vector3.up * 0.1f, col, 2.4f, 0.34f);
            SkillVfxManager2D.Instance?.EmitSparks(transform.position + Vector3.up * 0.9f, col, 18);
            OnNotice?.Invoke($"Đổi vai trò chiến đấu: {CuuThienLore.RoleName(combatRole)} — {Hero3DController.GetSkill1Name(combatRole)}!", col);
            OnStatsUpdated?.Invoke();
        }

        private void ApplyRoleStats(CombatRole role)
        {
            switch (role)
            {
                case CombatRole.KiemTu: maxHp = 420; baseAttack = 48; moveSpeed = 6.0f; break;
                case CombatRole.DaoTu:  maxHp = 480; baseAttack = 54; moveSpeed = 5.5f; break;
                case CombatRole.PhapTu: maxHp = 370; baseAttack = 60; moveSpeed = 5.6f; break;
                case CombatRole.TheTu:  maxHp = 620; baseAttack = 44; moveSpeed = 5.4f; break;
                case CombatRole.LinhTu: maxHp = 420; baseAttack = 48; moveSpeed = 5.8f; break;
            }
            currentHp = Mathf.Min(maxHp, Mathf.Max(currentHp, maxHp));
            currentMp = maxMp;
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            TickCooldownsAndRegen(dt);

            if (isShowcaseMode)
            {
                if (AutoRotateShowcase) ShowcaseYaw += 85f * dt;
                float s = Input.GetAxis("Mouse ScrollWheel");
                if (Mathf.Abs(s) > 0.001f)
                    ShowcaseZoom = Mathf.Clamp(ShowcaseZoom - s * 1.8f, 2.2f, 4.8f);
                // Walk-in-place while auto-rotating so the creation screen shows a running cycle
                float showcasePose = AutoRotateShowcase ? 0.82f : 0f;
                _gaitBlend = Mathf.MoveTowards(_gaitBlend, showcasePose, dt * 2.4f);
            }
            else if (IsAlive && !inputBlockedByUi)
            {
                if (AutoBattle && (Mathf.Abs(Input.GetAxisRaw("Horizontal")) > 0.1f || Mathf.Abs(Input.GetAxisRaw("Vertical")) > 0.1f))
                {
                    AutoBattle = false;
                    OnNotice?.Invoke("Tắt Treo Máy (tự điều khiển).", CuuThienPalette.UiTextMuted);
                }
                if (AutoBattle) HandleAutoBattle(dt);
                else HandleMovement2D(dt);
                HandleCombatInputs();
            }

            _anim?.EnsureRenderable(SkillVfxManager2D.SharedParticleBaseMat);
            if (_anim != null && _anim.HasShader)
                AnimateMesh2D(dt);
            else
                AnimateSprite2D(dt);
        }

        private void HandleAutoBattle(float dt)
        {
            CuuThien.World.Enemy2DAI target = null;
            float best = 14f;
            foreach (var e in UnityEngine.Object.FindObjectsByType<CuuThien.World.Enemy2DAI>(FindObjectsSortMode.None))
            {
                if (e == null || !e.IsAlive) continue;
                float d = Vector2.Distance(transform.position, e.transform.position);
                if (d < best) { best = d; target = e; }
            }

            if (target == null)
            {
                _gaitBlend = Mathf.MoveTowards(_gaitBlend, 0f, dt * 7f);
                return;
            }

            Vector2 pos = transform.position;
            Vector2 to = (Vector2)target.transform.position - pos;
            float dist = to.magnitude;
            if (dist > 0.01f) _facing = to / dist;

            if (dist > 1.5f)
            {
                pos += _facing * (moveSpeed * dt);
                if (ClampWalkableFunc != null) pos = ClampWalkableFunc(pos);
                transform.position = new Vector3(pos.x, pos.y, 0f);
                _gaitBlend = Mathf.MoveTowards(_gaitBlend, 1f, dt * 6f);
            }
            else
            {
                _gaitBlend = Mathf.MoveTowards(_gaitBlend, 0f, dt * 7f);
                if (SkillCooldowns[2] <= 0f && currentMp >= 60f && target.isBoss) TryCastSkill(2);
                else if (SkillCooldowns[0] <= 0f && currentMp >= 40f) TryCastSkill(0);
                else TryBasicAttack();
            }
        }

        private void AnimateMesh2D(float dt)
        {
            if (_anim == null) return;
            _anim.SetRendererEnabled(true);
            if (_bodySr != null) _bodySr.enabled = false;

            float worldH = isFemale ? 2.25f : 2.38f;
            if (!Mathf.Approximately(worldH, _lastWorldH))
            {
                _lastWorldH = worldH;
                _anim.SetWorldHeight(worldH);
            }

            bool showBack;
            bool flipX = false;
            if (isShowcaseMode)
            {
                float yaw = Mathf.Repeat(ShowcaseYaw, 360f);
                showBack = _backSprite != null && yaw > 90f && yaw < 270f;
                flipX = yaw > 180f;
            }
            else
            {
                showBack = _backSprite != null && _facing.y > 0.35f;
                if (Mathf.Abs(_facing.x) > 0.15f) flipX = _facing.x > 0f;
                if (showBack) flipX = !flipX;
            }

            Sprite spr = showBack ? _backSprite : _frontSprite;
            _curSprite = spr;
            _curFlip = flipX;
            _anim.SetSprite(spr);
            _anim.SetFlipX(flipX);

            int order = Mathf.RoundToInt(-transform.position.y * 100f);
            _anim.SetSortingOrder(order);
            if (_shadowSr != null) _shadowSr.sortingOrder = order - 5;

            float attackProgress = _attackTimer > 0f ? 1f - (_attackTimer / Mathf.Max(0.01f, _attackDur)) : 0f;
            float hop = _hopTimer > 0f ? Mathf.Sin((1f - _hopTimer / _hopDur) * Mathf.PI) * 0.85f : 0f;
            _anim.TickAnimation(dt, _gaitBlend, _facing, attackProgress, _attackStyle, hop);

            Color baseC = GetPresetTint();
            _anim.SetColor(_flashTimer > 0f ? Color.Lerp(baseC, CuuThienPalette.AccentCrimson, 0.78f) : baseC);
            if (_shadowSr != null)
            {
                float squat = 1f - Mathf.Clamp01(hop) * 0.28f;
                _shadowSr.transform.localScale = new Vector3(1.15f * (1f + hop * 0.15f), 0.45f * squat, 1f);
            }
        }

        private void LateUpdate() => UpdateCamera2D(Time.deltaTime);

        private void TickCooldownsAndRegen(float dt)
        {
            if (_basicCd > 0f) _basicCd -= dt;
            if (_dashCd > 0f) _dashCd = Mathf.Max(0f, _dashCd - dt);
            if (_comboReset > 0f) { _comboReset -= dt; if (_comboReset <= 0f) _comboStep = 0; }
            if (_attackTimer > 0f) _attackTimer = Mathf.Max(0f, _attackTimer - dt);
            if (_hopTimer > 0f) _hopTimer = Mathf.Max(0f, _hopTimer - dt);
            if (_flashTimer > 0f) _flashTimer = Mathf.Max(0f, _flashTimer - dt);
            for (int i = 0; i < 3; i++)
                if (SkillCooldowns[i] > 0f) SkillCooldowns[i] = Mathf.Max(0f, SkillCooldowns[i] - dt);

            if (_trail != null)
                _trail.emitting = _attackTimer > 0.02f || _dashTimer > 0f;

            if (IsAlive)
            {
                currentMp = Mathf.Min(maxMp, currentMp + 12f * dt);
                if (currentHp < maxHp) currentHp = Mathf.Min(maxHp, currentHp + Mathf.RoundToInt(4f * dt));
            }
        }

        private void HandleMovement2D(float dt)
        {
            float h = Input.GetAxisRaw("Horizontal");
            float v = Input.GetAxisRaw("Vertical");
            Vector2 move = new Vector2(h, v).normalized;

            if (Input.GetKeyDown(KeyCode.LeftShift) && _dashCd <= 0f && _dashTimer <= 0f)
            {
                StartDash2D(move.sqrMagnitude > 0.01f ? move : _facing, 0.20f, true);
                _dashCd = 1.3f;
            }

            Vector2 pos = transform.position;
            if (_dashTimer > 0f)
            {
                _dashTimer -= dt;
                pos += _dashDir * (dashSpeed * dt);
                _gaitBlend = Mathf.MoveTowards(_gaitBlend, 1f, dt * 10f);
            }
            else if (move.sqrMagnitude > 0.01f)
            {
                pos += move * (moveSpeed * dt);
                _facing = move;
                _gaitBlend = Mathf.MoveTowards(_gaitBlend, 1f, dt * 6f);
                _footstepTimer -= dt;
                if (_footstepTimer <= 0f)
                {
                    _footstepTimer = 0.30f;
                    SkillVfxManager2D.Instance?.EmitFootstepDust(transform.position);
                }
            }
            else
            {
                _gaitBlend = Mathf.MoveTowards(_gaitBlend, 0f, dt * 7f);
            }

            if (Input.GetKeyDown(KeyCode.Space) && _hopTimer <= 0f)
            {
                _hopTimer = _hopDur;
                SkillVfxManager2D.Instance?.EmitFootstepDust(transform.position);
            }

            if (ClampWalkableFunc != null)
                pos = ClampWalkableFunc(pos);
            transform.position = new Vector3(pos.x, pos.y, 0f);
        }

        private void StartDash2D(Vector2 dir, float duration, bool spawnAfterimages)
        {
            _dashTimer = duration;
            _dashDir = dir.normalized;
            _facing = _dashDir;
            PlaySfx(_clipDash);
            Color col = SkillVfxManager3D.GetRoleColor(combatRole);
            SkillVfxManager2D.Instance?.SpawnShockwaveRing(transform.position, col, 1.8f, 0.22f);
            if (spawnAfterimages) StartCoroutine(SpawnDashAfterimagesRoutine(col));
        }

        private IEnumerator SpawnDashAfterimagesRoutine(Color col)
        {
            for (int i = 0; i < 3; i++)
            {
                if (_curSprite != null)
                    SkillVfxManager2D.Instance?.SpawnAfterimage(_curSprite, transform.position, 1.9f, _curFlip, col);
                yield return new WaitForSeconds(0.055f);
            }
        }

        private void HandleCombatInputs()
        {
            if (Input.GetMouseButtonDown(0)) TryBasicAttack();
            if (Input.GetKeyDown(KeyCode.Alpha1)) TryCastSkill(0);
            if (Input.GetKeyDown(KeyCode.Alpha2)) TryCastSkill(1);
            if (Input.GetKeyDown(KeyCode.Alpha3)) TryCastSkill(2);
            if (Input.GetKeyDown(KeyCode.B)) TryBreakthrough();
            if (Input.GetKeyDown(KeyCode.Tab)) CycleCombatRole();

            float s = Input.GetAxis("Mouse ScrollWheel");
            if (Mathf.Abs(s) > 0.001f)
                ShowcaseZoom = Mathf.Clamp(ShowcaseZoom - s * 2.5f, 4.4f, 8.8f);
        }

        public void TryBasicAttack()
        {
            if (!IsAlive || _basicCd > 0f) return;
            _basicCd = 0.28f;
            _comboStep = (_comboStep % 3) + 1;
            _comboReset = 0.95f;
            _attackStyle = _comboStep;
            _attackDur = _comboStep == 3 ? 0.30f : 0.20f;
            _attackTimer = _attackDur;

            // Slight snappy step forward inside walkable area
            Vector2 nextPos = (Vector2)transform.position + _facing * (_comboStep == 3 ? 0.42f : 0.22f);
            if (ClampWalkableFunc != null) nextPos = ClampWalkableFunc(nextPos);
            transform.position = new Vector3(nextPos.x, nextPos.y, 0f);

            float mult = _comboStep == 3 ? 1.55f : 1.0f;
            PlaySfx(_clipSlash, 0.90f + _comboStep * 0.09f);

            Color roleCol = SkillVfxManager3D.GetRoleColor(combatRole);
            Vector3 origin = transform.position + Vector3.up * 0.9f;
            if (_comboStep == 3)
            {
                SkillVfxManager2D.Instance?.SpawnSlashArc(origin, _facing, CuuThienPalette.AccentGold, 2.15f, 155f, 0.24f);
                SkillVfxManager2D.Instance?.SpawnShockwaveRing(transform.position, roleCol, 2.8f, 0.25f);
                ShakeCamera(0.14f, 0.16f);
            }
            else
            {
                SkillVfxManager2D.Instance?.SpawnSlashArc(origin, _facing, roleCol, 1.75f, 65f, 0.18f);
            }

            Vector2 hitCenter = (Vector2)transform.position + _facing * 1.35f;
            int hits = DealCircleDamage(hitCenter, _comboStep == 3 ? 2.6f : 2.1f, Mathf.RoundToInt(baseAttack * mult));
            if (hits > 0 && _comboStep == 3)
                SkillVfxManager2D.Instance?.TriggerHitStop(0.055f);
        }

        public void TryCastSkill(int idx)
        {
            if (!IsAlive || idx < 0 || idx > 2 || SkillCooldowns[idx] > 0f) return;
            float mpCost = idx == 0 ? 20f : idx == 1 ? 28f : 45f;
            if (currentMp < mpCost)
            {
                OnNotice?.Invoke("Linh lực không đủ!", CuuThienPalette.AccentCrimson);
                return;
            }
            currentMp -= mpCost;
            SkillCooldowns[idx] = SkillMaxCooldowns[idx];
            _attackStyle = idx == 2 ? 3 : 2;
            _attackDur = 0.30f;
            _attackTimer = _attackDur;

            PlaySfx(_clipSkill, idx == 2 ? 0.85f : 1.05f);

            if (idx == 0)
            {
                ShakeCamera(0.15f, 0.16f);
                SkillVfxManager2D.Instance?.SpawnRoleSkill1(combatRole, transform.position, _facing,
                    (hitPos, rad) => DealCircleDamage(hitPos, rad, Mathf.RoundToInt(baseAttack * 1.95f)));
            }
            else if (idx == 1)
            {
                StartDash2D(_facing, 0.24f, true);
                ShakeCamera(0.16f, 0.18f);
                SkillVfxManager2D.Instance?.SpawnSlashArc(transform.position + Vector3.up * 0.9f, _facing, CuuThienPalette.AccentCrimson, 2.3f, 82f, 0.25f);
                int hits = DealCircleDamage((Vector2)transform.position + _facing * 1.8f, 3.0f, Mathf.RoundToInt(baseAttack * 2.3f));
                if (hits > 0) SkillVfxManager2D.Instance?.TriggerHitStop(0.05f);
            }
            else
            {
                ShakeCamera(0.36f, 0.30f);
                Vector3 center = transform.position + (Vector3)(_facing * 1.8f);
                SkillVfxManager2D.Instance?.SpawnGrandUltimateArray(combatRole, center,
                    (impactCenter, rad) =>
                    {
                        ShakeCamera(0.28f, 0.26f);
                        DealCircleDamage(impactCenter, rad, Mathf.RoundToInt(baseAttack * 3.6f));
                    });
            }
        }

        public void TryBreakthrough()
        {
            if (!CanBreakthrough)
            {
                OnNotice?.Invoke($"Cần đủ {requiredQi} Linh Khí để Độ Kiếp Đột Phá (hiện có {currentQi}).", CuuThienPalette.AccentGold);
                return;
            }

            currentQi -= requiredQi;
            if (realmMinor < RealmMinor.DinhPhong) realmMinor++;
            else if (realmMajor < RealmMajor.KimDan) { realmMajor++; realmMinor = RealmMinor.SoKy; }

            requiredQi = CuuThienLore.RequiredQiForStep(realmMajor, realmMinor);
            maxHp += 150;
            maxMp += 30f;
            baseAttack += 20;
            currentHp = maxHp;
            currentMp = maxMp;

            PlaySfx(_clipThunder);
            ShakeCamera(0.55f, 0.38f);
            SkillVfxManager2D.Instance?.SpawnLoiKiepBreakthrough(transform.position);
            OnNotice?.Invoke($"LÔI KIẾP THÀNH CÔNG! Đột phá {CuuThienLore.FormatRealm(realmMajor, realmMinor)}!", CuuThienPalette.AccentGold);
            OnStatsUpdated?.Invoke();
        }

        public void AddCultivationRewards(int qi, int gold)
        {
            currentQi += qi;
            silverGold += gold;
            OnStatsUpdated?.Invoke();
        }

        public void TakeDamage(int amount)
        {
            if (!IsAlive || _dashTimer > 0f) return;
            currentHp = Mathf.Max(0, currentHp - amount);
            _flashTimer = 0.16f;
            ShakeCamera(0.14f, 0.15f);
            SkillVfxManager2D.Instance?.EmitSparks(transform.position + Vector3.up * 0.9f, CuuThienPalette.AccentCrimson, 10);
            if (!IsAlive)
                OnNotice?.Invoke("Bạn đã trọng thương! Bấm Hồi Sinh tại Thanh Vân Trấn.", CuuThienPalette.AccentCrimson);
            OnStatsUpdated?.Invoke();
        }

        public void RespawnAtTown(Vector3 spawnPos)
        {
            transform.position = new Vector3(spawnPos.x, spawnPos.y, 0f);
            currentHp = maxHp;
            currentMp = maxMp;
            OnStatsUpdated?.Invoke();
        }

        private int DealCircleDamage(Vector2 center, float radius, int damage)
        {
            int count = 0;
            var enemies = UnityEngine.Object.FindObjectsByType<CuuThien.World.Enemy2DAI>(FindObjectsSortMode.None);
            foreach (var enemy in enemies)
            {
                if (enemy == null || !enemy.IsAlive) continue;
                if (Vector2.Distance(center, enemy.transform.position) <= radius)
                {
                    enemy.TakeDamage(damage, this);
                    count++;
                }
            }
            return count;
        }

        private void AnimateSprite2D(float dt)
        {
            if (_bodySr == null || _visual == null) return;
            _bodySr.enabled = true;
            _anim?.SetRendererEnabled(false);
            if (SkillVfxManager2D.SharedParticleBaseMat != null)
                _bodySr.sharedMaterial = SkillVfxManager2D.SharedParticleBaseMat;

            bool showBack = false;
            bool flipX = false;
            if (isShowcaseMode)
            {
                float yaw = Mathf.Repeat(ShowcaseYaw, 360f);
                showBack = _backSprite != null && yaw > 90f && yaw < 270f;
                flipX = yaw > 180f;
            }
            else
            {
                showBack = _backSprite != null && _facing.y > 0.35f;
                if (Mathf.Abs(_facing.x) > 0.15f)
                    flipX = _facing.x > 0f;
                if (showBack) flipX = !flipX;
            }

            _bodySr.sprite = showBack ? _backSprite : _frontSprite;
            _bodySr.flipX = flipX;
            _bodySr.sortingOrder = Mathf.RoundToInt(-transform.position.y * 100f);
            if (_shadowSr != null) _shadowSr.sortingOrder = _bodySr.sortingOrder - 5;

            _phaseTick(dt, out float bob, out float roll, out float sx, out float sy, out float lateral);
            _visual.localPosition = new Vector3(lateral, bob, 0f);
            _visual.localRotation = Quaternion.Euler(0f, 0f, roll);
            _visual.localScale = new Vector3(sx, sy, 1f);

            Color baseC = GetPresetTint();
            _bodySr.color = _flashTimer > 0f ? Color.Lerp(baseC, CuuThienPalette.AccentCrimson, 0.78f) : baseC;
        }

        private void _phaseTick(float dt, out float bob, out float roll, out float sx, out float sy, out float lateral)
        {
            float idle = 1f - _gaitBlend;
            _gaitPhase += dt * Mathf.Lerp(1.6f, 3.4f, Mathf.Max(_gaitBlend, 0.35f)) * Mathf.PI * 2f;
            bob = Mathf.Abs(Mathf.Sin(_gaitPhase)) * 0.12f * _gaitBlend;
            bob += Mathf.Sin(Time.time * 2.2f) * 0.045f * idle;
            roll = Mathf.Sin(_gaitPhase) * 4.5f * _gaitBlend - _facing.x * 5.5f * _gaitBlend;
            roll += Mathf.Sin(Time.time * 1.35f) * 2.2f * idle;
            sx = 1f + Mathf.Sin(Time.time * 2.2f) * 0.02f * idle;
            sy = 1f + Mathf.Sin(Time.time * 2.2f) * 0.03f * idle;
            lateral = Mathf.Sin(Time.time * 1.35f) * 0.03f * idle;

            if (_hopTimer > 0f)
            {
                float hp = 1f - (_hopTimer / _hopDur);
                bob += Mathf.Sin(hp * Mathf.PI) * 0.85f;
                sy *= 1.06f;
            }

            if (_attackTimer > 0f)
            {
                float p = 1f - (_attackTimer / Mathf.Max(0.01f, _attackDur));
                float punch = Mathf.Sin(p * Mathf.PI);
                if (_attackStyle == 3)
                {
                    float spin = Mathf.Cos(p * Mathf.PI * 4f);
                    sx = Mathf.Sign(spin) * Mathf.Max(0.15f, Mathf.Abs(spin));
                    bob += punch * 0.16f;
                }
                else
                {
                    float dirSign = _facing.x >= 0f ? 1f : -1f;
                    sx = 1f + 0.12f * punch;
                    sy *= 1f - 0.05f * punch;
                    roll += (_attackStyle == 1 ? -14f : 16f) * punch * dirSign;
                    lateral = dirSign * 0.22f * punch;
                }
            }
        }

        private void UpdateCamera2D(float dt)
        {
            if (_mainCam == null) return;
            _mainCam.orthographic = true;

            float targetZoom = isShowcaseMode ? ShowcaseZoom : Mathf.Clamp(ShowcaseZoom > 4.2f ? ShowcaseZoom : 6.2f, 4.4f, 8.8f);
            if (!isShowcaseMode && ShowcaseZoom < 4.3f) ShowcaseZoom = 6.2f;
            _mainCam.orthographicSize = Mathf.Lerp(_mainCam.orthographicSize, targetZoom, dt * 8f);

            Vector3 target = transform.position + new Vector3(0f, isShowcaseMode ? 0.95f : 0.75f, -10f);
            if (_smoothedCamPos == Vector3.zero) _smoothedCamPos = target;
            _smoothedCamPos = Vector3.Lerp(_smoothedCamPos, target, Mathf.Clamp01(dt * 9f));

            Vector3 finalPos = _smoothedCamPos;
            if (_shakeTimer > 0f)
            {
                _shakeTimer -= dt;
                Vector2 jitter = UnityEngine.Random.insideUnitCircle * _shakeAmp;
                finalPos.x += jitter.x;
                finalPos.y += jitter.y;
            }
            // Clamp camera cleanly within the 24 x 42.66 painted map bounds
            float halfH = _mainCam.orthographicSize;
            float halfW = halfH * _mainCam.aspect;
            finalPos.x = Mathf.Clamp(finalPos.x, Mathf.Min(0f, -12f + halfW), Mathf.Max(0f, 12f - halfW));
            finalPos.y = Mathf.Clamp(finalPos.y, -21.3f + halfH, 21.3f - halfH);
            finalPos.z = -10f;
            _mainCam.transform.position = finalPos;
        }

        public void ShakeCamera(float dur, float amp)
        {
            _shakeTimer = Mathf.Max(_shakeTimer, dur);
            _shakeAmp = Mathf.Max(_shakeAmp, amp);
        }

        private void PlaySfx(AudioClip clip, float pitch = 1f)
        {
            if (_sfx == null || clip == null) return;
            _sfx.pitch = pitch;
            _sfx.PlayOneShot(clip);
        }
    }
}
