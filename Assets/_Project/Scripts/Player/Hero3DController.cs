using System;
using System.Collections;
using UnityEngine;
using CuuThien.Core;

namespace CuuThien.Player
{
    /// <summary>
    /// Full 3D Third-Person Action Cultivator Controller for "Cửu Thiên Nghịch Mệnh".
    /// Includes:
    /// - 360° Orbital Third-Person Camera (Right-Click drag / Q-E / Scroll Zoom, shoulder framing)
    /// - Procedural 3D character rig with gait bob, alternating limb swing, lean, jump squash/stretch,
    ///   secondary cape sway, and smooth idle breathing settle (craft-game-floors character-motion).
    /// - 3-Hit Combo, 3 Role Skills (1/2/3), Dash (Shift), Jump (Space), and Lôi Kiếp Breakthrough (B).
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class Hero3DController : MonoBehaviour
    {
        [Header("Character Identity & Progression")]
        public string heroName = "Nghịch Mệnh Giả";
        public bool isFemale;
        public OriginType origin = OriginType.TanTu;
        public CombatRole combatRole = CombatRole.KiemTu;
        public RealmMajor realmMajor = RealmMajor.LuyenThe;
        public RealmMinor realmMinor = RealmMinor.SoKy;

        [Header("Combat Resources")]
        public int maxHp = 420;
        public int currentHp = 420;
        public float maxMp = 150f;
        public float currentMp = 150f;
        public int currentQi = 0;
        public int requiredQi = 100;
        public int baseAttack = 42;
        public int silverGold = 120;
        public int sectReputation = 0;
        public bool inputBlockedByUi = true;

        [Header("Movement & 360° Camera")]
        public float moveSpeed = 6.8f;
        public float dashSpeed = 16.5f;
        public float jumpHeight = 2.3f;
        public float gravity = -22f;
        public float camDistance = 6.4f;
        public float camPitch = 22f;
        public float camYaw = 15f;

        public float[] SkillCooldowns { get; } = new float[3];
        public float[] SkillMaxCooldowns { get; } = { 3.5f, 5.5f, 9.0f };
        public float DashCooldown { get; private set; }
        public bool IsAlive => currentHp > 0;
        public bool CanBreakthrough => currentQi >= requiredQi && !(realmMajor == RealmMajor.KimDan && realmMinor == RealmMinor.DinhPhong);

        public event Action<string, Color> OnNotice;
        public event Action OnStatsUpdated;

        private CharacterController _cc;
        private Camera _mainCam;
        private Vector3 _velocity;
        private Vector3 _smoothedCamPos;
        private float _dashTimer;
        private Vector3 _dashDir;
        private float _basicCd;
        private int _comboStep;
        private float _comboReset;
        private float _attackAnimTimer;
        private float _shakeTimer, _shakeAmp;
        private float _gaitPhase, _gaitBlend;
        private float _squashTimer;
        private bool _wasGrounded = true;

        // Articulated 3D Procedural Rig Parts
        private Transform _rigRoot, _torso, _head, _armL, _armR, _legL, _legR, _cape, _weaponPivot;
        private Renderer _robeRenderer, _sashRenderer, _weaponBladeRenderer;
        private float _capeLagAngle;

        private AudioSource _sfx;
        private AudioClip _clipSlash, _clipSkill, _clipDash, _clipThunder;

        private void Awake()
        {
            _cc = GetComponent<CharacterController>();
            _cc.height = 1.85f;
            _cc.radius = 0.38f;
            _cc.center = new Vector3(0f, 0.925f, 0f);

            // Physics floor rule (character-motion.md): kinematic RB + trigger collider so pickups/clues always fire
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
            BuildProceduralCultivatorRig();
        }

        private void SetupAudio()
        {
            _sfx = gameObject.AddComponent<AudioSource>();
            _sfx.playOnAwake = false;
            _clipSlash = MakeTone("slash", 420f, 130f, 0.09f, 0.16f, true);
            _clipSkill = MakeTone("skill", 260f, 75f, 0.28f, 0.22f, true);
            _clipDash = MakeTone("dash", 580f, 220f, 0.12f, 0.14f, false);
            _clipThunder = MakeTone("thunder", 180f, 42f, 0.55f, 0.28f, true);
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

        private void BuildProceduralCultivatorRig()
        {
            _rigRoot = new GameObject("CultivatorRig").transform;
            _rigRoot.SetParent(transform, false);

            var matRobe = CuuThienPalette.GetLitMaterial("HeroRobe", CuuThienPalette.HeroPrimary, 0.22f);
            var matTrim = CuuThienPalette.GetLitMaterial("HeroTrim", CuuThienPalette.HeroSecondary, 0.35f, 0.15f);
            var matSkin = CuuThienPalette.GetLitMaterial("HeroSkin", CuuThienPalette.HeroSkin, 0.18f);
            var matHair = CuuThienPalette.GetLitMaterial("HeroHair", CuuThienPalette.RoofTile, 0.40f);
            var matGold = CuuThienPalette.GetLitMaterial("HeroGold", CuuThienPalette.AccentGold, 0.65f, 0.6f, CuuThienPalette.AccentGold, 0.6f);
            var matBlade = CuuThienPalette.GetLitMaterial("HeroBlade", CuuThienPalette.AccentCyan, 0.80f, 0.7f, CuuThienPalette.AccentCyan, 1.8f);

            // Torso (tapered martial robe)
            _torso = CreatePart("Torso", PrimitiveType.Capsule, _rigRoot, new Vector3(0f, 1.05f, 0f), new Vector3(0.46f, 0.44f, 0.32f), matRobe);
            _robeRenderer = _torso.GetComponent<Renderer>();

            // Armored shoulder pauldrons & waist sash
            CreatePart("Belt", PrimitiveType.Cylinder, _torso, new Vector3(0f, -0.35f, 0f), new Vector3(1.06f, 0.18f, 1.08f), matTrim);
            var pauldronL = CreatePart("PauldronL", PrimitiveType.Sphere, _torso, new Vector3(-0.62f, 0.42f, 0f), new Vector3(0.46f, 0.36f, 0.48f), matTrim);
            pauldronL.localRotation = Quaternion.Euler(0, 0, 14f);
            var pauldronR = CreatePart("PauldronR", PrimitiveType.Sphere, _torso, new Vector3(0.62f, 0.42f, 0f), new Vector3(0.46f, 0.36f, 0.48f), matTrim);
            pauldronR.localRotation = Quaternion.Euler(0, 0, -14f);

            // Flowing rear cloak/sash (secondary motion)
            _cape = new GameObject("CapePivot").transform;
            _cape.SetParent(_torso, false);
            _cape.localPosition = new Vector3(0f, 0.38f, -0.45f);
            var capeMesh = CreatePart("CapeCloth", PrimitiveType.Cube, _cape, new Vector3(0f, -0.82f, -0.10f), new Vector3(0.95f, 1.55f, 0.08f), matTrim);
            _sashRenderer = capeMesh.GetComponent<Renderer>();

            // Head + Hair Topknot + Golden Hairpin (Exaggerated Dark Xianxia silhouette)
            _head = CreatePart("Head", PrimitiveType.Sphere, _torso, new Vector3(0f, 0.96f, 0.03f), new Vector3(0.66f, 0.68f, 0.72f), matSkin);
            CreatePart("HairCap", PrimitiveType.Sphere, _head, new Vector3(0f, 0.16f, -0.06f), new Vector3(1.06f, 0.96f, 1.06f), matHair);
            CreatePart("Topknot", PrimitiveType.Sphere, _head, new Vector3(0f, 0.62f, -0.10f), new Vector3(0.36f, 0.42f, 0.36f), matHair);
            var pin = CreatePart("CrownPin", PrimitiveType.Cylinder, _head, new Vector3(0f, 0.62f, -0.10f), new Vector3(0.08f, 0.42f, 0.08f), matGold);
            pin.localRotation = Quaternion.Euler(0f, 0f, 90f);

            // Arms
            _armL = new GameObject("ArmL").transform;
            _armL.SetParent(_torso, false);
            _armL.localPosition = new Vector3(-0.62f, 0.30f, 0f);
            CreatePart("ArmLMesh", PrimitiveType.Capsule, _armL, new Vector3(0f, -0.45f, 0f), new Vector3(0.28f, 0.55f, 0.30f), matRobe);

            _armR = new GameObject("ArmR").transform;
            _armR.SetParent(_torso, false);
            _armR.localPosition = new Vector3(0.62f, 0.30f, 0f);
            CreatePart("ArmRMesh", PrimitiveType.Capsule, _armR, new Vector3(0f, -0.45f, 0f), new Vector3(0.28f, 0.55f, 0.30f), matRobe);

            // Glowing 3D Xianxia Spirit Sword attached to Right Arm
            _weaponPivot = new GameObject("WeaponPivot").transform;
            _weaponPivot.SetParent(_armR, false);
            _weaponPivot.localPosition = new Vector3(0.05f, -0.85f, 0.25f);
            _weaponPivot.localRotation = Quaternion.Euler(20f, 0f, 0f);
            CreatePart("Hilt", PrimitiveType.Cylinder, _weaponPivot, new Vector3(0f, 0f, -0.1f), new Vector3(0.09f, 0.22f, 0.09f), matGold).localRotation = Quaternion.Euler(90f, 0f, 0f);
            CreatePart("Guard", PrimitiveType.Cube, _weaponPivot, new Vector3(0f, 0f, 0.14f), new Vector3(0.34f, 0.07f, 0.08f), matGold);
            var blade = CreatePart("Blade", PrimitiveType.Cube, _weaponPivot, new Vector3(0f, 0f, 1.05f), new Vector3(0.11f, 0.03f, 1.75f), matBlade);
            _weaponBladeRenderer = blade.GetComponent<Renderer>();

            // Legs
            _legL = new GameObject("LegL").transform;
            _legL.SetParent(_rigRoot, false);
            _legL.localPosition = new Vector3(-0.15f, 0.72f, 0f);
            CreatePart("LegLMesh", PrimitiveType.Capsule, _legL, new Vector3(0f, -0.34f, 0f), new Vector3(0.17f, 0.36f, 0.18f), matTrim);

            _legR = new GameObject("LegR").transform;
            _legR.SetParent(_rigRoot, false);
            _legR.localPosition = new Vector3(0.15f, 0.72f, 0f);
            CreatePart("LegRMesh", PrimitiveType.Capsule, _legR, new Vector3(0f, -0.34f, 0f), new Vector3(0.17f, 0.36f, 0.18f), matTrim);
        }

        public void ApplyCharacterConfig(string nameInput, bool female, OriginType chosenOrigin, CombatRole chosenRole)
        {
            heroName = string.IsNullOrWhiteSpace(nameInput) ? "Nghịch Mệnh Giả" : nameInput.Trim();
            isFemale = female;
            origin = chosenOrigin;
            combatRole = chosenRole;

            // Role starting balance & visual weapon/aura tint
            switch (combatRole)
            {
                case CombatRole.KiemTu: maxHp = 420; baseAttack = 48; moveSpeed = 7.2f; break;
                case CombatRole.DaoTu:  maxHp = 480; baseAttack = 52; moveSpeed = 6.6f; break;
                case CombatRole.PhapTu: maxHp = 370; baseAttack = 58; moveSpeed = 6.7f; break;
                case CombatRole.TheTu:  maxHp = 600; baseAttack = 40; moveSpeed = 6.4f; break;
                case CombatRole.LinhTu: maxHp = 410; baseAttack = 45; moveSpeed = 6.9f; break;
            }
            if (origin == OriginType.DeTuTheGia) silverGold += 250;
            if (origin == OriginType.HauDueCoToc) currentQi += 35;

            currentHp = maxHp;
            currentMp = maxMp;

            Color primary = female ? CuuThienPalette.NpcToVanNinh : CuuThienPalette.HeroPrimary;
            Color bladeCol = combatRole switch
            {
                CombatRole.DaoTu => CuuThienPalette.AccentCrimson,
                CombatRole.PhapTu => CuuThienPalette.AccentGold,
                CombatRole.LinhTu => CuuThienPalette.PropJade * 2.2f,
                _ => CuuThienPalette.AccentCyan
            };
            if (_robeRenderer != null) _robeRenderer.sharedMaterial = CuuThienPalette.GetLitMaterial("HeroRobe_" + (female ? "F" : "M"), primary, 0.25f);
            if (_weaponBladeRenderer != null) _weaponBladeRenderer.sharedMaterial = CuuThienPalette.GetLitMaterial("HeroBlade_" + combatRole, bladeCol, 0.8f, 0.6f, bladeCol, 2.0f);

            OnStatsUpdated?.Invoke();
        }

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

        private void LateUpdate()
        {
            UpdateThirdPersonCamera(Time.deltaTime);
        }

        private void TickCooldownsAndRegen(float dt)
        {
            if (_basicCd > 0f) _basicCd -= dt;
            if (_comboReset > 0f) { _comboReset -= dt; if (_comboReset <= 0f) _comboStep = 0; }
            if (DashCooldown > 0f) DashCooldown = Mathf.Max(0f, DashCooldown - dt);
            if (_attackAnimTimer > 0f) _attackAnimTimer -= dt;
            for (int i = 0; i < 3; i++)
                if (SkillCooldowns[i] > 0f) SkillCooldowns[i] = Mathf.Max(0f, SkillCooldowns[i] - dt);

            if (IsAlive)
            {
                currentMp = Mathf.Min(maxMp, currentMp + 10f * dt);
                if (currentHp < maxHp) currentHp = Mathf.Min(maxHp, currentHp + Mathf.RoundToInt(4f * dt));
            }
        }

        private void HandleCameraOrbit(float dt)
        {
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
                camDistance = Mathf.Clamp(camDistance - scroll * 4.2f, 4.0f, 11.5f);
        }

        private void HandleMovement(float dt)
        {
            bool grounded = _cc.isGrounded;
            if (grounded && !_wasGrounded) _squashTimer = 0.14f;
            _wasGrounded = grounded;

            if (grounded && _velocity.y < 0f) _velocity.y = -2f;

            float h = Input.GetAxisRaw("Horizontal");
            float v = Input.GetAxisRaw("Vertical");
            Vector3 camFwd = Quaternion.Euler(0f, camYaw, 0f) * Vector3.forward;
            Vector3 camRight = Quaternion.Euler(0f, camYaw, 0f) * Vector3.right;
            Vector3 moveDir = (camFwd * v + camRight * h).normalized;

            if (Input.GetKeyDown(KeyCode.LeftShift) && DashCooldown <= 0f && _dashTimer <= 0f)
            {
                _dashTimer = 0.22f;
                DashCooldown = 1.6f;
                _dashDir = moveDir.sqrMagnitude > 0.01f ? moveDir : transform.forward;
                PlaySfx(_clipDash);
                SpawnSlashRing(transform.position + Vector3.up * 0.9f, CuuThienPalette.AccentCyan, 1.8f, 0.22f);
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
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(moveDir), 12f * dt);
            }

            if (Input.GetKeyDown(KeyCode.Space) && grounded)
            {
                _velocity.y = Mathf.Sqrt(jumpHeight * -2f * gravity);
                _squashTimer = -0.14f; // Rise stretch
            }

            _velocity.y += gravity * dt;
            _cc.Move(_velocity * dt);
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
        }

        public void TryBasicAttack()
        {
            if (!IsAlive || _basicCd > 0f) return;
            _basicCd = 0.34f;
            _comboStep = (_comboStep % 3) + 1;
            _comboReset = 0.9f;
            _attackAnimTimer = 0.22f;

            float mult = _comboStep == 3 ? 1.45f : 1.0f;
            PlaySfx(_clipSlash, 0.9f + _comboStep * 0.08f);
            Vector3 center = transform.position + transform.forward * 1.9f + Vector3.up * 0.9f;
            Color fxCol = _comboStep == 3 ? CuuThienPalette.AccentGold : CuuThienPalette.AccentCyan;
            SpawnSlashRing(center, fxCol, _comboStep == 3 ? 3.2f : 2.1f, 0.20f);
            DealSphereDamage(center, 2.5f, Mathf.RoundToInt(baseAttack * mult));
        }

        public void TryCastSkill(int idx)
        {
            if (!IsAlive || idx < 0 || idx > 2 || SkillCooldowns[idx] > 0f) return;
            float mpCost = idx == 0 ? 22f : idx == 1 ? 35f : 50f;
            if (currentMp < mpCost)
            {
                OnNotice?.Invoke("Linh lực không đủ!", CuuThienPalette.AccentCrimson);
                return;
            }
            currentMp -= mpCost;
            SkillCooldowns[idx] = SkillMaxCooldowns[idx];
            _attackAnimTimer = 0.30f;

            PlaySfx(_clipSkill);
            ShakeCamera(idx == 2 ? 0.32f : 0.16f, idx == 2 ? 0.35f : 0.18f);

            float radius = idx == 0 ? 3.6f : idx == 1 ? 4.4f : 5.8f;
            float dmgMult = idx == 0 ? 1.85f : idx == 1 ? 2.35f : 3.4f;
            Color col = idx == 0 ? CuuThienPalette.AccentCyan : idx == 1 ? CuuThienPalette.AccentCrimson : CuuThienPalette.AccentGold;

            Vector3 center = transform.position + transform.forward * (idx == 0 ? 2.4f : 1.2f) + Vector3.up * 0.8f;
            SpawnSlashRing(center, col, radius * 1.45f, 0.38f);
            DealSphereDamage(center, radius, Mathf.RoundToInt(baseAttack * dmgMult));
        }

        public void TryBreakthrough()
        {
            if (!CanBreakthrough)
            {
                OnNotice?.Invoke($"Cần đủ {requiredQi} Linh Khí để Độ Kiếp Đột Phá (hiện có {currentQi}).", CuuThienPalette.AccentGold);
                return;
            }

            currentQi -= requiredQi;
            if (realmMinor < RealmMinor.DinhPhong)
            {
                realmMinor++;
            }
            else if (realmMajor < RealmMajor.KimDan)
            {
                realmMajor++;
                realmMinor = RealmMinor.SoKy;
            }

            requiredQi = CuuThienLore.RequiredQiForStep(realmMajor, realmMinor);
            maxHp += 140;
            maxMp += 30f;
            baseAttack += 18;
            currentHp = maxHp;
            currentMp = maxMp;

            PlaySfx(_clipThunder);
            ShakeCamera(0.55f, 0.45f);
            SpawnLightningPillar(transform.position);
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
            if (!IsAlive || _dashTimer > 0f) return; // Dash i-frame!
            currentHp = Mathf.Max(0, currentHp - amount);
            ShakeCamera(0.14f, 0.16f);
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

        private void DealSphereDamage(Vector3 center, float radius, int damage)
        {
            Collider[] hits = Physics.OverlapSphere(center, radius);
            foreach (var col in hits)
            {
                if (col.gameObject == gameObject) continue;
                var enemy = col.GetComponentInParent<CuuThien.World.Enemy3DAI>();
                if (enemy != null && enemy.IsAlive)
                {
                    enemy.TakeDamage(damage, this);
                }
            }
        }

        private void AnimateProceduralMotion(float dt)
        {
            float horizSpeed = new Vector3(_cc.velocity.x, 0f, _cc.velocity.z).magnitude;
            float speedN = Mathf.Clamp01(horizSpeed / Mathf.Max(0.1f, moveSpeed));
            _gaitBlend = Mathf.MoveTowards(_gaitBlend, speedN, dt * 4.5f);
            _gaitPhase += dt * Mathf.Lerp(1.2f, 2.6f, _gaitBlend) * Mathf.PI * 2f;

            // Idle breathe + running gait bob & lean
            float breathe = Mathf.Sin(Time.time * 2.2f) * 0.025f * (1f - _gaitBlend);
            float gaitBob = Mathf.Abs(Mathf.Sin(_gaitPhase)) * 0.09f * _gaitBlend;
            _torso.localPosition = new Vector3(0f, 1.05f + breathe + gaitBob, 0f);
            _torso.localRotation = Quaternion.Euler(9f * _gaitBlend, 0f, Mathf.Sin(_gaitPhase * 0.5f) * 3f * _gaitBlend);

            // Alternating limb swing
            float swing = Mathf.Sin(_gaitPhase) * 38f * _gaitBlend;
            _legL.localRotation = Quaternion.Euler(swing, 0f, 0f);
            _legR.localRotation = Quaternion.Euler(-swing, 0f, 0f);
            _armL.localRotation = Quaternion.Euler(-swing * 0.75f, 0f, 8f);

            if (_attackAnimTimer > 0f)
            {
                float p = 1f - (_attackAnimTimer / 0.25f);
                _armR.localRotation = Quaternion.Euler(Mathf.Lerp(-75f, 55f, p), Mathf.Lerp(-35f, 45f, p), -12f);
            }
            else
            {
                _armR.localRotation = Quaternion.Euler(swing * 0.65f - 10f, 0f, -8f);
            }

            // Secondary delayed cape sway
            float targetCapePitch = 8f + _gaitBlend * 32f + Mathf.Sin(Time.time * 2.8f) * 5f;
            _capeLagAngle = Mathf.Lerp(_capeLagAngle, targetCapePitch, dt * 6f);
            _cape.localRotation = Quaternion.Euler(_capeLagAngle, 0f, 0f);

            // Jump/Land squash & stretch
            if (Mathf.Abs(_squashTimer) > 0.001f)
            {
                bool isRise = _squashTimer < 0f;
                _squashTimer = Mathf.MoveTowards(_squashTimer, 0f, dt);
                float t = Mathf.Abs(_squashTimer) / 0.14f;
                float sy = isRise ? Mathf.Lerp(1f, 1.12f, t) : Mathf.Lerp(1f, 0.86f, t);
                float sxz = isRise ? Mathf.Lerp(1f, 0.92f, t) : Mathf.Lerp(1f, 1.10f, t);
                _rigRoot.localScale = new Vector3(sxz, sy, sxz);
            }
            else _rigRoot.localScale = Vector3.one;
        }

        private void UpdateThirdPersonCamera(float dt)
        {
            if (_mainCam == null) return;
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

        private void PlaySfx(AudioClip clip, float pitch = 1f)
        {
            if (_sfx == null || clip == null) return;
            _sfx.pitch = pitch;
            _sfx.PlayOneShot(clip);
        }

        private void SpawnSlashRing(Vector3 pos, Color color, float maxScale, float dur)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            Destroy(go.GetComponent<Collider>());
            go.transform.position = pos;
            go.transform.localScale = new Vector3(0.5f, 0.04f, 0.5f);
            go.GetComponent<Renderer>().sharedMaterial = CuuThienPalette.GetLitMaterial("Vfx_" + color.GetHashCode(), color, 0.8f, 0f, color, 2.4f);
            StartCoroutine(ExpandAndDestroy(go, maxScale, 0.04f, dur));
        }

        private void SpawnLightningPillar(Vector3 pos)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            Destroy(go.GetComponent<Collider>());
            go.transform.position = pos + Vector3.up * 8f;
            go.transform.localScale = new Vector3(1.1f, 8f, 1.1f);
            go.GetComponent<Renderer>().sharedMaterial = CuuThienPalette.GetLitMaterial("VfxLightning", CuuThienPalette.AccentGold, 0.9f, 0f, CuuThienPalette.AccentGold, 4.0f);
            StartCoroutine(ExpandAndDestroy(go, 2.8f, 8f, 0.55f));
        }

        private static IEnumerator ExpandAndDestroy(GameObject go, float targetXZ, float heightY, float dur)
        {
            float t = 0f;
            while (t < dur && go != null)
            {
                t += Time.deltaTime;
                float p = Mathf.Clamp01(t / dur);
                float xz = Mathf.Lerp(0.4f, targetXZ, p);
                go.transform.localScale = new Vector3(xz, heightY * (1f - p * 0.5f), xz);
                yield return null;
            }
            if (go != null) Destroy(go);
        }

        private static Transform CreatePart(string name, PrimitiveType type, Transform parent, Vector3 localPos, Vector3 scale, Material mat)
        {
            var go = GameObject.CreatePrimitive(type);
            go.name = name;
            Destroy(go.GetComponent<Collider>());
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go.transform;
        }
    }
}
