using System;
using System.Collections;
using UnityEngine;
using CuuThien.Core;
using CuuThien.VFX;

namespace CuuThien.Player
{
    /// <summary>
    /// Upgraded 3D Third-Person Action Cultivator Controller for "Cửu Thiên Nghịch Mệnh":
    /// - 5 distinct Role 3D Character Rigs & Weapons via CharacterRig3DBuilder (live switchable via [Tab])
    /// - Weapon TrailRenderer + 3-Hit animated combo with 3D Slash Arcs & Hit-Stop
    /// - Role-specific Skill [1], Afterimage Dash Skill [2], Grand 8-Sword Sky Formation [3], and 3D Lôi Kiếp [B]
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class Hero3DController : MonoBehaviour, ICuuThienHero
    {
        [Header("Character Identity & Progression")]
        public string heroName = "Nghịch Mệnh Giả";
        public bool isFemale;
        public OriginType origin = OriginType.TanTu;
        public CombatRole combatRole = CombatRole.KiemTu;
        public int appearancePreset = 0;
        public RealmMajor realmMajor = RealmMajor.LuyenThe;
        public RealmMinor realmMinor = RealmMinor.SoKy;

        [Header("Character Creation / Profile 3D Showcase Camera")]
        public bool isShowcaseMode = true;
        public bool autoRotateShowcase = false;
        public float showcaseYaw = 0f;
        public float showcaseDistance = 3.85f;
        public float showcaseHeightOffset = 1.15f;

        [Header("Combat Resources")]
        public int maxHp = 420;
        public int currentHp = 420;
        public float maxMp = 150f;
        public float currentMp = 150f;
        public int currentQi = 0;
        public int requiredQi = 100;
        public int baseAttack = 48;
        public int silverGold = 120;
        public int sectReputation = 0;
        public bool inputBlockedByUi = true;

        [Header("Movement & 360° Camera")]
        public float moveSpeed = 7.0f;
        public float dashSpeed = 17.5f;
        public float jumpHeight = 2.4f;
        public float gravity = -22f;
        public float camDistance = 6.2f;
        public float camPitch = 20f;
        public float camYaw = 15f;

        // ICuuThienHero adapter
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
        public int BaseAttack => baseAttack;
        public int MeridianLevel { get; private set; }
        public bool HasSpiritSwordBuff { get; private set; }
        public bool IsAutoNavigating => false;
        public string AutoNavLabel => string.Empty;
        public int SilverGold { get => silverGold; set => silverGold = value; }
        public int SectReputation { get => sectReputation; set => sectReputation = value; }
        public bool InputBlockedByUi { get => inputBlockedByUi; set => inputBlockedByUi = value; }
        public bool AutoRotateShowcase { get => autoRotateShowcase; set => autoRotateShowcase = value; }
        public bool AutoBattle { get; set; }
        public float ShowcaseYaw { get => showcaseYaw; set => showcaseYaw = value; }
        public float ShowcaseZoom { get => showcaseDistance; set => showcaseDistance = Mathf.Clamp(value, 2.75f, 5.4f); }

        public float[] SkillCooldowns { get; } = new float[3];
        public float[] SkillMaxCooldowns { get; } = { 3.0f, 4.5f, 8.0f };
        public float DashCooldown { get; private set; }
        public bool IsAlive => currentHp > 0;
        public bool CanBreakthrough => currentQi >= requiredQi && !(realmMajor == RealmMajor.KimDan && realmMinor == RealmMinor.DinhPhong);

        public event Action<string, Color> OnNotice;
        public event Action OnStatsUpdated;

        private CharacterController _cc;
        private Camera _mainCam;
        private CultivatorRigRefs _rig;
        private Vector3 _velocity;
        private Vector3 _smoothedCamPos;
        private float _dashTimer;
        private Vector3 _dashDir;
        private float _basicCd;
        private int _comboStep;
        private float _comboReset;
        private float _attackAnimTimer, _attackAnimDuration = 0.24f;
        private int _activeAttackStyle; // 1=horizontal, 2=diagonal, 3=spin360
        private float _shakeTimer, _shakeAmp;
        private float _gaitPhase, _gaitBlend, _footstepTimer;
        private float _squashTimer;
        private float _capeLagAngle;
        private bool _wasGrounded = true;

        private AudioSource _sfx;
        private AudioClip _clipSlash, _clipSkill, _clipDash, _clipThunder;

        private void Awake()
        {
            _cc = GetComponent<CharacterController>();
            _cc.height = 1.85f;
            _cc.radius = 0.38f;
            _cc.center = new Vector3(0f, 0.925f, 0f);

            var rb = gameObject.AddComponent<Rigidbody>();
            rb.isKinematic = true;
            rb.useGravity = false;
            var trig = gameObject.AddComponent<SphereCollider>();
            trig.isTrigger = true;
            trig.radius = 1.15f;
            trig.center = new Vector3(0f, 0.9f, 0f);

            _mainCam = Camera.main;
            requiredQi = CuuThienLore.RequiredQiForStep(realmMajor, realmMinor);

            SetupAudio();
            RebuildCharacterVisuals();
        }

        private void SetupAudio()
        {
            _sfx = gameObject.AddComponent<AudioSource>();
            _sfx.playOnAwake = false;
            _clipSlash = MakeTone("slash", 440f, 130f, 0.09f, 0.16f, true);
            _clipSkill = MakeTone("skill", 280f, 70f, 0.30f, 0.22f, true);
            _clipDash = MakeTone("dash", 620f, 220f, 0.12f, 0.14f, false);
            _clipThunder = MakeTone("thunder", 185f, 40f, 0.58f, 0.28f, true);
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

        public void RebuildCharacterVisuals()
        {
            _rig = CharacterRig3DBuilder.BuildRig(transform, isFemale, combatRole, appearancePreset);
        }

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
                SkillVfxManager3D.Instance?.SpawnShockwaveRing(transform.position + Vector3.up * 0.12f, col, 2.8f, 0.35f);
                SkillVfxManager3D.Instance?.EmitSparks(transform.position + Vector3.up * 1.15f, col, 18);
            }
            OnStatsUpdated?.Invoke();
        }

        public void TriggerShowcaseSkillPreview()
        {
            _activeAttackStyle = 2;
            _attackAnimDuration = 0.34f;
            _attackAnimTimer = _attackAnimDuration;
            PlaySfx(_clipSkill, 1.05f);
            Color col = SkillVfxManager3D.GetRoleColor(combatRole);
            SkillVfxManager3D.Instance?.SpawnSlashArc(transform.position + Vector3.up * 1.15f, transform.rotation, col, 2.4f, 12f, 0.25f);
            SkillVfxManager3D.Instance?.SpawnShockwaveRing(transform.position + Vector3.up * 0.14f, col, 3.4f, 0.38f);
            SkillVfxManager3D.Instance?.EmitSparks(transform.position + Vector3.up * 1.2f, col, 24);
        }

        public void SetShowcaseMode(bool enabled)
        {
            isShowcaseMode = enabled;
            if (enabled)
            {
                showcaseYaw = 0f;
                transform.rotation = Quaternion.Euler(0f, 180f, 0f);
            }
            else
            {
                transform.rotation = Quaternion.identity;
                camYaw = 0f;
                camPitch = 20f;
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
            SkillVfxManager3D.Instance?.SpawnShockwaveRing(transform.position + Vector3.up * 0.2f, SkillVfxManager3D.GetRoleColor(combatRole), 3.0f, 0.35f);
            SkillVfxManager3D.Instance?.EmitSparks(transform.position + Vector3.up * 1.1f, SkillVfxManager3D.GetRoleColor(combatRole), 20);
            OnNotice?.Invoke($"Đổi vai trò chiến đấu: {CuuThienLore.RoleName(combatRole)} — {GetSkill1Name(combatRole)}!", SkillVfxManager3D.GetRoleColor(combatRole));
            OnStatsUpdated?.Invoke();
        }

        private void ApplyRoleStats(CombatRole role)
        {
            switch (role)
            {
                case CombatRole.KiemTu: maxHp = 420; baseAttack = 48; moveSpeed = 7.3f; break;
                case CombatRole.DaoTu:  maxHp = 480; baseAttack = 54; moveSpeed = 6.7f; break;
                case CombatRole.PhapTu: maxHp = 370; baseAttack = 60; moveSpeed = 6.8f; break;
                case CombatRole.TheTu:  maxHp = 620; baseAttack = 44; moveSpeed = 6.5f; break;
                case CombatRole.LinhTu: maxHp = 420; baseAttack = 48; moveSpeed = 7.0f; break;
            }
            currentHp = Mathf.Min(maxHp, Mathf.Max(currentHp, maxHp));
            currentMp = maxMp;
        }

        public static string GetSkill1Name(CombatRole role) => role switch
        {
            CombatRole.KiemTu => "Vạn Kiếm Quy Tông",
            CombatRole.DaoTu  => "Huyết Nguyệt Trảm",
            CombatRole.PhapTu => "Cửu Thiên Hỏa Cầu",
            CombatRole.TheTu  => "Băng Sơn Quyền",
            _                 => "Thanh Linh Trói Hồn"
        };

        private void Update()
        {
            float dt = Time.deltaTime;
            TickCooldownsAndRegen(dt);
            HandleCameraOrbit(dt);

            if (!IsAlive) return;
            if (!inputBlockedByUi)
            {
                HandleMovement(dt);
                HandleCombatInputs();
            }
            else
            {
                ApplyGravityOnly(dt);
            }

            AnimateProceduralMotion(dt);
        }

        private void LateUpdate() => UpdateThirdPersonCamera(Time.deltaTime);

        private void TickCooldownsAndRegen(float dt)
        {
            if (_basicCd > 0f) _basicCd -= dt;
            if (_comboReset > 0f) { _comboReset -= dt; if (_comboReset <= 0f) _comboStep = 0; }
            if (DashCooldown > 0f) DashCooldown = Mathf.Max(0f, DashCooldown - dt);
            if (_attackAnimTimer > 0f) _attackAnimTimer -= dt;
            for (int i = 0; i < 3; i++)
                if (SkillCooldowns[i] > 0f) SkillCooldowns[i] = Mathf.Max(0f, SkillCooldowns[i] - dt);

            if (_rig.WeaponTrail != null)
                _rig.WeaponTrail.emitting = _attackAnimTimer > 0.03f || _dashTimer > 0f;

            if (IsAlive)
            {
                currentMp = Mathf.Min(maxMp, currentMp + 12f * dt);
                if (currentHp < maxHp) currentHp = Mathf.Min(maxHp, currentHp + Mathf.RoundToInt(4f * dt));
            }
        }

        private void HandleCameraOrbit(float dt)
        {
            if (isShowcaseMode)
            {
                if (autoRotateShowcase) showcaseYaw += 32f * dt;
                if (Input.GetMouseButton(1))
                    showcaseYaw += Input.GetAxis("Mouse X") * 5.2f;
                float sScroll = Input.GetAxis("Mouse ScrollWheel");
                if (Mathf.Abs(sScroll) > 0.001f)
                    showcaseDistance = Mathf.Clamp(showcaseDistance - sScroll * 2.2f, 2.75f, 5.4f);

                transform.rotation = Quaternion.Euler(0f, 180f + showcaseYaw, 0f);
                return;
            }

            if (inputBlockedByUi) return;

            if (Input.GetMouseButton(1))
            {
                camYaw += Input.GetAxis("Mouse X") * 4.5f;
                camPitch = Mathf.Clamp(camPitch - Input.GetAxis("Mouse Y") * 3.2f, 8f, 62f);
            }
            if (Input.GetKey(KeyCode.Q)) camYaw -= 95f * dt;
            if (Input.GetKey(KeyCode.E)) camYaw += 95f * dt;

            float scroll = Input.GetAxis("Mouse ScrollWheel");
            if (Mathf.Abs(scroll) > 0.001f)
                camDistance = Mathf.Clamp(camDistance - scroll * 4.2f, 3.8f, 11.5f);
        }

        private void HandleMovement(float dt)
        {
            bool grounded = _cc.isGrounded;
            if (grounded && !_wasGrounded)
            {
                _squashTimer = 0.14f;
                SkillVfxManager3D.Instance?.EmitFootstepDust(transform.position);
            }
            _wasGrounded = grounded;

            if (grounded && _velocity.y < 0f) _velocity.y = -2f;

            float h = Input.GetAxisRaw("Horizontal");
            float v = Input.GetAxisRaw("Vertical");
            Vector3 camFwd = Quaternion.Euler(0f, camYaw, 0f) * Vector3.forward;
            Vector3 camRight = Quaternion.Euler(0f, camYaw, 0f) * Vector3.right;
            Vector3 moveDir = (camFwd * v + camRight * h).normalized;

            if (Input.GetKeyDown(KeyCode.LeftShift) && DashCooldown <= 0f && _dashTimer <= 0f)
            {
                StartDash(moveDir.sqrMagnitude > 0.01f ? moveDir : transform.forward, 0.22f, spawnAfterimages: true);
                DashCooldown = 1.4f;
            }

            if (_dashTimer > 0f)
            {
                _dashTimer -= dt;
                _cc.Move(_dashDir * (dashSpeed * dt));
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(_dashDir), 18f * dt);
            }
            else if (moveDir.sqrMagnitude > 0.01f)
            {
                _cc.Move(moveDir * (moveSpeed * dt));
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(moveDir), 13f * dt);

                _footstepTimer -= dt;
                if (grounded && _footstepTimer <= 0f)
                {
                    _footstepTimer = 0.34f;
                    SkillVfxManager3D.Instance?.EmitFootstepDust(transform.position);
                }
            }

            if (Input.GetKeyDown(KeyCode.Space) && grounded)
            {
                _velocity.y = Mathf.Sqrt(jumpHeight * -2f * gravity);
                _squashTimer = -0.14f;
                SkillVfxManager3D.Instance?.EmitFootstepDust(transform.position);
            }

            _velocity.y += gravity * dt;
            _cc.Move(_velocity * dt);
        }

        private void StartDash(Vector3 dir, float duration, bool spawnAfterimages)
        {
            _dashTimer = duration;
            _dashDir = dir.normalized;
            PlaySfx(_clipDash);
            Color col = SkillVfxManager3D.GetRoleColor(combatRole);
            SkillVfxManager3D.Instance?.SpawnShockwaveRing(transform.position + Vector3.up * 0.9f, col, 2.2f, 0.22f);
            if (spawnAfterimages) StartCoroutine(SpawnDashAfterimagesRoutine(col));
        }

        private IEnumerator SpawnDashAfterimagesRoutine(Color col)
        {
            for (int i = 0; i < 3; i++)
            {
                SkillVfxManager3D.Instance?.SpawnAfterimage(transform.position, transform.rotation, col);
                yield return new WaitForSeconds(0.06f);
            }
        }

        private void ApplyGravityOnly(float dt)
        {
            if (_cc.isGrounded && _velocity.y < 0f) _velocity.y = -2f;
            _velocity.y += gravity * dt;
            _cc.Move(_velocity * dt);
        }

        private void HandleCombatInputs()
        {
            if (Input.GetMouseButtonDown(0)) TryBasicAttack();
            if (Input.GetKeyDown(KeyCode.Alpha1)) TryCastSkill(0);
            if (Input.GetKeyDown(KeyCode.Alpha2)) TryCastSkill(1);
            if (Input.GetKeyDown(KeyCode.Alpha3)) TryCastSkill(2);
            if (Input.GetKeyDown(KeyCode.B)) TryBreakthrough();
            if (Input.GetKeyDown(KeyCode.Tab)) CycleCombatRole();
        }

        public void TryBasicAttack()
        {
            if (!IsAlive || _basicCd > 0f) return;
            _basicCd = 0.30f;
            _comboStep = (_comboStep % 3) + 1;
            _comboReset = 0.95f;
            _activeAttackStyle = _comboStep;
            _attackAnimDuration = _comboStep == 3 ? 0.32f : 0.22f;
            _attackAnimTimer = _attackAnimDuration;

            // Step forward slightly for snappy action feel
            _cc.Move(transform.forward * (_comboStep == 3 ? 0.65f : 0.35f));

            float mult = _comboStep == 3 ? 1.55f : 1.0f;
            PlaySfx(_clipSlash, 0.90f + _comboStep * 0.09f);

            Color roleCol = SkillVfxManager3D.GetRoleColor(combatRole);
            Vector3 origin = transform.position + Vector3.up * 1.15f;
            if (_comboStep == 3)
            {
                SkillVfxManager3D.Instance?.SpawnSlashArc(origin, transform.rotation, CuuThienPalette.AccentGold, 2.8f, 0f, 0.26f);
                SkillVfxManager3D.Instance?.SpawnShockwaveRing(transform.position + Vector3.up * 0.15f, roleCol, 3.6f, 0.28f);
                ShakeCamera(0.14f, 0.18f);
            }
            else
            {
                float tilt = _comboStep == 1 ? 14f : -22f;
                SkillVfxManager3D.Instance?.SpawnSlashArc(origin, transform.rotation, roleCol, 2.2f, tilt, 0.20f);
            }

            Vector3 hitCenter = transform.position + transform.forward * 1.85f + Vector3.up * 0.9f;
            int hits = DealSphereDamage(hitCenter, _comboStep == 3 ? 3.2f : 2.5f, Mathf.RoundToInt(baseAttack * mult));
            if (hits > 0 && _comboStep == 3)
                SkillVfxManager3D.Instance?.TriggerHitStop(0.055f);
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
            _activeAttackStyle = idx == 2 ? 3 : 2;
            _attackAnimDuration = 0.32f;
            _attackAnimTimer = _attackAnimDuration;

            PlaySfx(_clipSkill, idx == 2 ? 0.85f : 1.05f);
            Color col = SkillVfxManager3D.GetRoleColor(combatRole);

            if (idx == 0)
            {
                // Skill 1: Unique 3D Role Signature Skill!
                ShakeCamera(0.15f, 0.18f);
                SkillVfxManager3D.Instance?.SpawnRoleSkill1(combatRole, transform.position, transform.forward,
                    (hitPos, rad) => DealSphereDamage(hitPos, rad, Mathf.RoundToInt(baseAttack * 1.95f)));
            }
            else if (idx == 1)
            {
                // Skill 2: Huyết Ảnh Xung Kích — Dash through enemies with 3 Afterimages + Crimson Slash!
                StartDash(transform.forward, 0.28f, spawnAfterimages: true);
                ShakeCamera(0.16f, 0.20f);
                SkillVfxManager3D.Instance?.SpawnSlashArc(transform.position + Vector3.up * 1.1f, transform.rotation, CuuThienPalette.AccentCrimson, 3.0f, -12f, 0.28f);
                int hits = DealSphereDamage(transform.position + transform.forward * 2.5f + Vector3.up, 3.8f, Mathf.RoundToInt(baseAttack * 2.3f));
                if (hits > 0) SkillVfxManager3D.Instance?.TriggerHitStop(0.05f);
            }
            else
            {
                // Skill 3: Grand Ultimate — 8 Giant Sky Swords / Thunder Pillars + Formation Circle!
                ShakeCamera(0.38f, 0.36f);
                Vector3 center = transform.position + transform.forward * 2.6f;
                SkillVfxManager3D.Instance?.SpawnGrandUltimateArray(combatRole, center,
                    (impactCenter, rad) =>
                    {
                        ShakeCamera(0.30f, 0.32f);
                        DealSphereDamage(impactCenter + Vector3.up, rad, Mathf.RoundToInt(baseAttack * 3.6f));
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
            ShakeCamera(0.60f, 0.48f);
            SkillVfxManager3D.Instance?.SpawnLoiKiepBreakthrough(transform.position);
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
            ShakeCamera(0.14f, 0.16f);
            _rig.Billboard?.Flash(CuuThienPalette.AccentCrimson);
            SkillVfxManager3D.Instance?.EmitSparks(transform.position + Vector3.up * 1.1f, CuuThienPalette.AccentCrimson, 10);
            if (!IsAlive)
                OnNotice?.Invoke("Bạn đã trọng thương! Bấm Hồi Sinh tại Thanh Vân Trấn.", CuuThienPalette.AccentCrimson);
            OnStatsUpdated?.Invoke();
        }

        public void RespawnAtTown(Vector3 spawnPos)
        {
            _cc.enabled = false;
            transform.position = spawnPos;
            _cc.enabled = true;
            currentHp = maxHp;
            currentMp = maxMp;
            OnStatsUpdated?.Invoke();
        }

        private int DealSphereDamage(Vector3 center, float radius, int damage)
        {
            int count = 0;
            Collider[] hits = Physics.OverlapSphere(center, radius);
            foreach (var col in hits)
            {
                if (col.gameObject == gameObject) continue;
                var enemy = col.GetComponentInParent<CuuThien.World.Enemy3DAI>();
                if (enemy != null && enemy.IsAlive)
                {
                    enemy.TakeDamage(damage, this);
                    count++;
                }
            }
            return count;
        }

        private void AnimateProceduralMotion(float dt)
        {
            if (_rig.RigRoot == null) return;

            float horizSpeed = new Vector3(_cc.velocity.x, 0f, _cc.velocity.z).magnitude;
            float speedN = Mathf.Clamp01(horizSpeed / Mathf.Max(0.1f, moveSpeed));
            _gaitBlend = Mathf.MoveTowards(_gaitBlend, speedN, dt * 4.8f);
            _gaitPhase += dt * Mathf.Lerp(1.2f, 2.7f, _gaitBlend) * Mathf.PI * 2f;

            if (_rig.Billboard != null)
            {
                _rig.Billboard.moveBlend = _gaitBlend;
                _rig.Billboard.attackStyle = _activeAttackStyle;
                _rig.Billboard.attackT = _attackAnimTimer > 0f
                    ? 1f - (_attackAnimTimer / Mathf.Max(0.01f, _attackAnimDuration))
                    : 0f;
            }
            else if (_rig.IsExternalModel)
            {
                if (_rig.ExternalAnimator != null && _rig.ExternalAnimator.runtimeAnimatorController != null)
                {
                    _rig.ExternalAnimator.SetFloat("Speed", _gaitBlend);
                }
                else if (_rig.ExternalModelRoot != null)
                {
                    // Clean procedural motion for freshly dropped unrigged .fbx/.glb models
                    float spinYaw = 0f;
                    if (_attackAnimTimer > 0f && _activeAttackStyle == 3)
                    {
                        float p = 1f - (_attackAnimTimer / Mathf.Max(0.01f, _attackAnimDuration));
                        spinYaw = p * 360f;
                    }
                    float pitchTilt = _attackAnimTimer > 0f ? 14f : 7f * _gaitBlend;
                    _rig.RigRoot.localRotation = Quaternion.Euler(pitchTilt, spinYaw, Mathf.Sin(_gaitPhase * 0.5f) * 2.5f * _gaitBlend);
                }
            }
            else if (_rig.Torso != null)
            {
                float breathe = Mathf.Sin(Time.time * 2.2f) * 0.025f * (1f - _gaitBlend);
                float gaitBob = Mathf.Abs(Mathf.Sin(_gaitPhase)) * 0.09f * _gaitBlend;
                _rig.Torso.localPosition = new Vector3(0f, 1.08f + breathe + gaitBob, 0f);

                float spinYaw = 0f;
                if (_attackAnimTimer > 0f && _activeAttackStyle == 3)
                {
                    float p = 1f - (_attackAnimTimer / Mathf.Max(0.01f, _attackAnimDuration));
                    spinYaw = p * 360f;
                }
                _rig.Torso.localRotation = Quaternion.Euler(10f * _gaitBlend, spinYaw, Mathf.Sin(_gaitPhase * 0.5f) * 3f * _gaitBlend);

                float swing = Mathf.Sin(_gaitPhase) * 40f * _gaitBlend;
                _rig.LegL.localRotation = Quaternion.Euler(swing, 0f, 0f);
                _rig.LegR.localRotation = Quaternion.Euler(-swing, 0f, 0f);
                _rig.ArmL.localRotation = Quaternion.Euler(-swing * 0.75f, 0f, 10f);

                if (_attackAnimTimer > 0f)
                {
                    float p = 1f - (_attackAnimTimer / Mathf.Max(0.01f, _attackAnimDuration));
                    float armX = _activeAttackStyle == 1 ? Mathf.Lerp(-65f, 65f, p) : Mathf.Lerp(55f, -75f, p);
                    float armY = _activeAttackStyle == 1 ? Mathf.Lerp(-55f, 65f, p) : Mathf.Lerp(60f, -55f, p);
                    _rig.ArmR.localRotation = Quaternion.Euler(armX, armY, -16f);
                }
                else
                {
                    _rig.ArmR.localRotation = Quaternion.Euler(swing * 0.65f - 12f, 0f, -10f);
                }

                // Secondary cape sway
                float targetCape = 8f + _gaitBlend * 34f + Mathf.Sin(Time.time * 2.9f) * 5f;
                _capeLagAngle = Mathf.Lerp(_capeLagAngle, targetCape, dt * 6f);
                _rig.Cape.localRotation = Quaternion.Euler(_capeLagAngle, 0f, 0f);
            }

            // Animate Floating Back Ornament (Orbiting Flying Swords / Dharma Halo!)
            if (_rig.BackOrnament != null)
            {
                float hover = Mathf.Sin(Time.time * 3.0f) * 0.12f;
                _rig.BackOrnament.localPosition = new Vector3(0f, 1.55f + hover, -0.68f);
                if (combatRole == CombatRole.PhapTu || combatRole == CombatRole.LinhTu)
                    _rig.BackOrnament.Rotate(0f, 0f, 55f * dt);
                else
                    _rig.BackOrnament.localRotation = Quaternion.Euler(0f, Mathf.Sin(Time.time * 1.8f) * 10f, 0f);
            }

            // Jump/Land squash & stretch
            if (Mathf.Abs(_squashTimer) > 0.001f)
            {
                bool isRise = _squashTimer < 0f;
                _squashTimer = Mathf.MoveTowards(_squashTimer, 0f, dt);
                float t = Mathf.Abs(_squashTimer) / 0.14f;
                float sy = isRise ? Mathf.Lerp(1f, 1.12f, t) : Mathf.Lerp(1f, 0.86f, t);
                float sxz = isRise ? Mathf.Lerp(1f, 0.92f, t) : Mathf.Lerp(1f, 1.10f, t);
                _rig.RigRoot.localScale = new Vector3(sxz, sy, sxz);
            }
            else _rig.RigRoot.localScale = Vector3.one;
        }

        private void UpdateThirdPersonCamera(float dt)
        {
            if (_mainCam == null) return;

            if (isShowcaseMode)
            {
                // Hero stands on the Thanh Vân Trấn stone pedestal facing South (-Z) toward the camera,
                // so behind the hero you see the pagoda archway, lanterns, bamboo wilds, and night moon!
                Vector3 focus = transform.position + Vector3.up * showcaseHeightOffset;
                Vector3 desiredShowcase = transform.position + new Vector3(0f, 1.38f, -showcaseDistance);
                if (_smoothedCamPos == Vector3.zero) _smoothedCamPos = desiredShowcase;
                _smoothedCamPos = Vector3.Lerp(_smoothedCamPos, desiredShowcase, Mathf.Clamp01(dt * 9f));
                _mainCam.transform.position = _smoothedCamPos;
                _mainCam.transform.LookAt(focus);
                return;
            }

            Quaternion rot = Quaternion.Euler(camPitch, camYaw, 0f);
            Vector3 pivot = transform.position + Vector3.up * 1.45f + (rot * Vector3.right) * 0.55f;
            Vector3 desired = pivot - (rot * Vector3.forward) * camDistance;
            desired.y = Mathf.Max(0.8f, desired.y);

            if (_smoothedCamPos == Vector3.zero) _smoothedCamPos = desired;
            _smoothedCamPos = Vector3.Lerp(_smoothedCamPos, desired, Mathf.Clamp01(dt * 11f));

            Vector3 finalPos = _smoothedCamPos;
            if (_shakeTimer > 0f)
            {
                _shakeTimer -= dt;
                finalPos += UnityEngine.Random.insideUnitSphere * _shakeAmp;
            }
            _mainCam.transform.position = finalPos;
            _mainCam.transform.LookAt(pivot + (rot * Vector3.forward) * 2.0f);
        }

        public void ShakeCamera(float dur, float amp)
        {
            _shakeTimer = Mathf.Max(_shakeTimer, dur);
            _shakeAmp = Mathf.Max(_shakeAmp, amp);
        }

        public void ApplyItemOrUpgrade(int addMaxHp, int addAtk, int healHp, float healMp, int addQi, bool incrementMeridian = false)
        {
            if (addMaxHp > 0) { maxHp += addMaxHp; currentHp = Mathf.Min(maxHp, currentHp + addMaxHp); }
            if (addAtk > 0) baseAttack += addAtk;
            if (healHp > 0) currentHp = Mathf.Min(maxHp, currentHp + healHp);
            if (healMp > 0f) currentMp = Mathf.Min(maxMp, currentMp + healMp);
            if (addQi > 0) currentQi += addQi;
            if (incrementMeridian) MeridianLevel++;
            OnStatsUpdated?.Invoke();
        }

        public void ActivateSpiritSwordBuff()
        {
            if (HasSpiritSwordBuff) return;
            HasSpiritSwordBuff = true;
            baseAttack += 15;
            OnStatsUpdated?.Invoke();
        }

        public void StartAutoNavigate(Vector2 targetPos, string label, bool autoInteractOnArrive = true) { }
        public void StopAutoNavigate() { }

        private void PlaySfx(AudioClip clip, float pitch = 1f)
        {
            if (_sfx == null || clip == null) return;
            _sfx.pitch = pitch;
            _sfx.PlayOneShot(clip);
        }
    }
}
