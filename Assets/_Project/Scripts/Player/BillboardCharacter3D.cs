using System.Collections.Generic;
using UnityEngine;
using CuuThien.Core;
using CuuThien.VFX;

namespace CuuThien.Player
{
    /// <summary>
    /// HD-2.5D "living illustration" character for Cửu Thiên Nghịch Mệnh.
    /// Puts the actual painted concept-art character into the 3D world as a camera-facing sprite:
    /// - Front / Back painting chosen from the owner's facing relative to the camera (with hysteresis)
    /// - Horizontal flip when the character turns left/right relative to the camera
    /// - Procedural walk bob, sway, lean, idle breathing, attack lunge / paper-spin, hit flash
    /// - Soft ground blob shadow
    /// Sprites live in Assets/Resources/CharacterSprites/{id}_front.png and optional {id}_back.png.
    /// </summary>
    public class BillboardCharacter3D : MonoBehaviour
    {
        public Transform owner;
        public SpriteRenderer body;
        public SpriteRenderer shadow;
        public Sprite frontSprite;
        public Sprite backSprite;
        public bool frontFacesRight;
        public Color baseTint = Color.white;

        // Driven every frame by the controller / AI
        public float moveBlend;
        public float attackT;      // 0 = idle, (0..1] = attack progress
        public int attackStyle;    // 1 horizontal, 2 diagonal, 3 spin

        private Transform _visual;
        private Camera _cam;
        private bool _showingBack;
        private bool _facingRight;
        private float _phase;
        private float _flashTimer;
        private Color _flashColor;
        private float _autoMoveBlend;
        private Vector3 _lastOwnerPos;
        public bool autoMeasureMovement;

        private static Sprite _shadowSprite;
        private static readonly Dictionary<string, Sprite> SpriteCache = new();

        public static bool HasSprites(string id) => LoadSprite(id + "_front", 1.8f) != null;

        public static Sprite LoadSprite(string name, float worldHeight)
        {
            string key = name + "@" + worldHeight.ToString("0.00");
            if (SpriteCache.TryGetValue(key, out Sprite cached)) return cached;

            var tex = Resources.Load<Texture2D>("CharacterSprites/" + name);
            Sprite spr = null;
            if (tex != null)
            {
                tex.wrapMode = TextureWrapMode.Clamp;
                float ppu = tex.height / Mathf.Max(0.1f, worldHeight);
                spr = Sprite.Create(tex, new Rect(0, 0, tex.width, tex.height), new Vector2(0.5f, 0f), ppu, 0, SpriteMeshType.FullRect);
                spr.name = name;
            }
            SpriteCache[key] = spr;
            return spr;
        }

        /// <summary>Creates a billboard character under parent. Returns null if no front sprite exists.</summary>
        public static BillboardCharacter3D Create(Transform parent, Transform owner, string id, float worldHeight, Color tint, bool frontFacesRight = false)
        {
            Sprite front = LoadSprite(id + "_front", worldHeight);
            if (front == null) return null;
            Sprite back = LoadSprite(id + "_back", worldHeight);

            var root = new GameObject("Billboard_" + id);
            root.transform.SetParent(parent, false);
            var bb = root.AddComponent<BillboardCharacter3D>();
            bb.owner = owner != null ? owner : parent;
            bb.frontSprite = front;
            bb.backSprite = back;
            bb.frontFacesRight = frontFacesRight;
            bb.baseTint = tint;

            Material mat = SkillVfxManager3D.SharedParticleBaseMat != null
                ? SkillVfxManager3D.SharedParticleBaseMat
                : new Material(Shader.Find("Sprites/Default"));

            bb._visual = new GameObject("Visual").transform;
            bb._visual.SetParent(root.transform, false);
            bb.body = bb._visual.gameObject.AddComponent<SpriteRenderer>();
            bb.body.sprite = front;
            bb.body.sharedMaterial = mat;
            // Subtle cool moonlit tone so painted characters sit naturally inside the night scene (never harsh sticker white)
            bb.baseTint = tint == Color.white ? new Color(0.86f, 0.90f, 0.97f, 1f) : tint * new Color(0.88f, 0.90f, 0.96f, 1f);
            bb.body.color = bb.baseTint;
            bb.body.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            bb.body.receiveShadows = false;

            // Soft blob ground shadow
            var shGo = new GameObject("BlobShadow");
            shGo.transform.SetParent(root.transform, false);
            shGo.transform.localPosition = new Vector3(0f, 0.04f, 0f);
            shGo.transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
            float spriteW = front.bounds.size.x;
            float shadowW = Mathf.Clamp(spriteW * 0.75f, 0.7f, worldHeight * 1.1f);
            shGo.transform.localScale = new Vector3(shadowW, shadowW * 0.45f, 1f);
            bb.shadow = shGo.AddComponent<SpriteRenderer>();
            bb.shadow.sprite = GetShadowSprite();
            bb.shadow.sharedMaterial = mat;
            bb.shadow.color = new Color(0f, 0f, 0f, 0.55f);

            bb._lastOwnerPos = bb.owner.position;
            return bb;
        }

        private static Sprite GetShadowSprite()
        {
            if (_shadowSprite != null) return _shadowSprite;
            const int n = 64;
            var tex = new Texture2D(n, n, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            var px = new Color32[n * n];
            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float dx = (x + 0.5f) / n * 2f - 1f, dy = (y + 0.5f) / n * 2f - 1f;
                float d = Mathf.Sqrt(dx * dx + dy * dy);
                float a = Mathf.Clamp01(1f - d);
                a = a * a * (3f - 2f * a);
                px[y * n + x] = new Color32(255, 255, 255, (byte)(a * 255));
            }
            tex.SetPixels32(px);
            tex.Apply();
            _shadowSprite = Sprite.Create(tex, new Rect(0, 0, n, n), new Vector2(0.5f, 0.5f), n);
            return _shadowSprite;
        }

        public void Flash(Color c, float duration = 0.14f)
        {
            _flashColor = c;
            _flashTimer = duration;
        }

        public void SetTint(Color tint)
        {
            baseTint = tint;
            if (body != null && _flashTimer <= 0f) body.color = tint;
        }

        private void LateUpdate()
        {
            if (body == null || _visual == null) return;
            if (_cam == null) _cam = Camera.main;
            if (_cam == null) return;
            float dt = Time.deltaTime;

            if (autoMeasureMovement && owner != null)
            {
                Vector3 delta = owner.position - _lastOwnerPos;
                delta.y = 0f;
                float spd = dt > 0f ? delta.magnitude / dt : 0f;
                _autoMoveBlend = Mathf.MoveTowards(_autoMoveBlend, Mathf.Clamp01(spd / 3.2f), dt * 5f);
                moveBlend = _autoMoveBlend;
                _lastOwnerPos = owner.position;
            }

            Vector3 camFwd = _cam.transform.forward;
            camFwd.y = 0f;
            if (camFwd.sqrMagnitude < 0.0001f) camFwd = Vector3.forward;
            camFwd.Normalize();
            Vector3 camRight = Vector3.Cross(Vector3.up, camFwd);

            Vector3 face = owner != null ? owner.forward : transform.forward;
            face.y = 0f;
            if (face.sqrMagnitude < 0.0001f) face = -camFwd;
            face.Normalize();

            // Front / Back selection (character facing away from camera => show back painting)
            float awayDot = Vector3.Dot(face, camFwd);
            if (backSprite != null)
            {
                if (!_showingBack && awayDot > 0.25f) _showingBack = true;
                else if (_showingBack && awayDot < -0.25f) _showingBack = false;
            }
            else _showingBack = false;

            // Left / Right flip with hysteresis
            float side = Vector3.Dot(face, camRight);
            if (!_facingRight && side > 0.35f) _facingRight = true;
            else if (_facingRight && side < -0.35f) _facingRight = false;

            body.sprite = _showingBack ? backSprite : frontSprite;
            bool flip = _facingRight != frontFacesRight;
            if (_showingBack) flip = !flip; // seen from behind, left/right reverses

            // Procedural motion
            float t = Time.time;
            _phase += dt * Mathf.Lerp(1.4f, 2.8f, moveBlend) * Mathf.PI * 2f * Mathf.Max(0.15f, moveBlend);
            float bob = Mathf.Abs(Mathf.Sin(_phase)) * 0.075f * moveBlend;
            float roll = Mathf.Sin(_phase) * 3.2f * moveBlend;
            roll += -side * 5.5f * moveBlend;
            float sx = 1f, sy = 1f + Mathf.Sin(t * 2.2f) * 0.012f * (1f - moveBlend);
            float lateral = 0f;

            if (attackT > 0f)
            {
                float punch = Mathf.Sin(Mathf.Clamp01(attackT) * Mathf.PI);
                float dirSign = _facingRight ? 1f : -1f;
                if (attackStyle == 3)
                {
                    // Paper-spin whirlwind: flips the painting through itself
                    float c = Mathf.Cos(attackT * Mathf.PI * 4f);
                    sx = Mathf.Sign(c) * Mathf.Max(0.12f, Mathf.Abs(c));
                    bob += punch * 0.18f;
                }
                else
                {
                    sx = 1f + 0.12f * punch;
                    sy *= 1f - 0.05f * punch;
                    roll += (attackStyle == 1 ? -14f : 16f) * punch * dirSign;
                    lateral = dirSign * 0.28f * punch;
                }
            }

            Vector3 basePos = transform.position;
            _visual.position = basePos + Vector3.up * bob + camRight * lateral;
            _visual.rotation = Quaternion.LookRotation(camFwd, Vector3.up) * Quaternion.Euler(0f, 0f, roll);
            Vector3 parentScale = transform.lossyScale;
            _visual.localScale = new Vector3(sx, sy, 1f);
            body.flipX = flip;

            // Flash + subtle warm amber atmosphere when near Thanh Vân Trấn lanterns / town square
            if (_flashTimer > 0f)
            {
                _flashTimer -= dt;
                body.color = _flashTimer > 0f ? Color.Lerp(baseTint, _flashColor, 0.75f) : baseTint;
            }
            else
            {
                float townWarmth = Mathf.Clamp01(1f - Mathf.Abs(basePos.z + 8f) / 18f) * 0.22f;
                Color envTint = Color.Lerp(baseTint, baseTint * new Color(1.06f, 0.96f, 0.86f, 1f), townWarmth);
                body.color = envTint;
            }

            if (shadow != null)
            {
                float shrink = 1f - bob * 1.5f;
                shadow.transform.position = new Vector3(basePos.x, basePos.y + 0.04f, basePos.z);
                shadow.color = new Color(0f, 0f, 0f, 0.55f * shrink);
            }
        }

        /// <summary>Builds a hero rig using the painted character (front + back). Returns false if sprites missing.</summary>
        public static bool TryBuildHeroRig(Transform parent, bool isFemale, CombatRole role, int preset, out CultivatorRigRefs refs)
        {
            refs = default;
            string id = ExternalModelLoader3D.GetHeroModelId(role, isFemale);
            if (!HasSprites(id)) return false;

            Transform existing = parent.Find("CultivatorRig");
            if (existing != null) Object.Destroy(existing.gameObject);

            refs.RigRoot = new GameObject("CultivatorRig").transform;
            refs.RigRoot.SetParent(parent, false);
            refs.IsExternalModel = true;

            Color tint = (Mathf.Abs(preset) % 4) switch
            {
                1 => new Color(0.80f, 0.86f, 1.00f, 1f),
                2 => new Color(1.00f, 0.80f, 0.80f, 1f),
                3 => new Color(1.00f, 0.95f, 0.78f, 1f),
                _ => Color.white
            };
            float h = isFemale ? 1.80f : 1.90f;
            refs.Billboard = Create(refs.RigRoot, parent, id, h, tint);
            refs.ExternalModelRoot = refs.Billboard.transform;

            Color roleAccent = SkillVfxManager3D.GetRoleColor(role);
            refs.WeaponRoot = new GameObject("BillboardTrailAnchor").transform;
            refs.WeaponRoot.SetParent(refs.RigRoot, false);
            refs.WeaponRoot.localPosition = new Vector3(0.55f, 1.15f, 0.75f);
            refs.WeaponTrail = CharacterRig3DBuilder.AttachWeaponTrailPublic(refs.WeaponRoot, roleAccent);
            return true;
        }
    }
}
