using System.Collections;
using UnityEngine;
using CuuThien.Core;

namespace CuuThien.VFX
{
    /// <summary>
    /// Crisp 2D Dark Xianxia Skill VFX & Game Feel Manager for Cửu Thiên Nghịch Mệnh (WebGL 2D):
    /// - Unscaled Hit-Stop (Time.timeScale = 0.06f for 50-65ms)
    /// - 2D Crescent Slash Arcs, 5-Sword Fan Projectiles, Crimson Crescent Wave, Fire Meteor,
    ///   Earth Spikes, Spirit Bind Pillars, Grand 8-Sword Sky Formation Ultimate, and Triple Lôi Kiếp Lightning!
    /// - All FX sorted cleanly above map & characters in XY 2D space.
    /// </summary>
    public class SkillVfxManager2D : MonoBehaviour
    {
        public static SkillVfxManager2D Instance { get; private set; }
        public static Material SharedParticleBaseMat;

        private ParticleSystem _burstParticles;
        private ParticleSystem _dustParticles;
        private ParticleSystem _ambientMotes;
        private Material _particleMat;
        private Coroutine _hitStopRoutine;
        private static Sprite _glowCircleSprite;
        private static Sprite _bladeSprite;

        private void Awake()
        {
            Instance = this;
            _particleMat = SharedParticleBaseMat != null
                ? new Material(SharedParticleBaseMat) { name = "Mat_Vfx2D" }
                : new Material(Shader.Find("Sprites/Default")) { name = "Mat_Vfx2D" };
            _particleMat.mainTexture = GetGlowCircleSprite().texture;

            _burstParticles = CreateBurstSystem("BurstVFX_2D", 220);
            _dustParticles = CreateBurstSystem("DustVFX_2D", 70);
            _ambientMotes = CreateAmbientMotesSystem();
        }

        private ParticleSystem CreateBurstSystem(string objName, int maxParticles)
        {
            var go = new GameObject(objName);
            go.transform.SetParent(transform, false);
            var ps = go.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.playOnAwake = false;
            main.loop = false;
            main.maxParticles = maxParticles;
            main.simulationSpace = ParticleSystemSimulationSpace.World;
            main.startLifetime = new ParticleSystem.MinMaxCurve(0.24f, 0.52f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(2.5f, 7.2f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.10f, 0.28f);

            var emission = ps.emission;
            emission.enabled = false;
            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Circle;
            shape.radius = 0.25f;

            var sol = ps.sizeOverLifetime;
            sol.enabled = true;
            sol.size = new ParticleSystem.MinMaxCurve(1f, AnimationCurve.Linear(0f, 1f, 1f, 0f));

            var col = ps.colorOverLifetime;
            col.enabled = true;
            var grad = new Gradient();
            grad.SetKeys(
                new[] { new GradientColorKey(Color.white, 0f), new GradientColorKey(Color.white, 1f) },
                new[] { new GradientAlphaKey(1f, 0f), new GradientAlphaKey(0f, 1f) });
            col.color = grad;

            var rend = go.GetComponent<ParticleSystemRenderer>();
            rend.sharedMaterial = _particleMat;
            rend.sortingOrder = 5200;
            return ps;
        }

        private ParticleSystem CreateAmbientMotesSystem()
        {
            var go = new GameObject("NightSpiritMotes_2D");
            go.transform.SetParent(transform, false);
            go.transform.position = new Vector3(0f, 0f, 0f);
            var ps = go.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.loop = true;
            main.maxParticles = 42;
            main.startLifetime = new ParticleSystem.MinMaxCurve(4f, 7f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(0.15f, 0.45f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.08f, 0.18f);
            main.startColor = new Color(CuuThienPalette.AccentCyan.r, CuuThienPalette.AccentCyan.g, CuuThienPalette.AccentCyan.b, 0.45f);

            var emission = ps.emission;
            emission.rateOverTime = 6f;
            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Box;
            shape.scale = new Vector3(20f, 36f, 0.1f);

            var rend = go.GetComponent<ParticleSystemRenderer>();
            rend.sharedMaterial = _particleMat;
            rend.sortingOrder = 5100;
            return ps;
        }

        public void TriggerHitStop(float unscaledDuration = 0.055f)
        {
            if (_hitStopRoutine != null) StopCoroutine(_hitStopRoutine);
            _hitStopRoutine = StartCoroutine(HitStopRoutine(unscaledDuration));
        }

        private IEnumerator HitStopRoutine(float duration)
        {
            Time.timeScale = 0.06f;
            yield return new WaitForSecondsRealtime(duration);
            Time.timeScale = 1f;
            _hitStopRoutine = null;
        }

        public void EmitSparks(Vector3 pos, Color color, int count = 14)
        {
            if (_burstParticles == null) return;
            _burstParticles.transform.position = new Vector3(pos.x, pos.y, 0f);
            var main = _burstParticles.main;
            main.startColor = color;
            _burstParticles.Emit(count);
        }

        public void EmitFootstepDust(Vector3 pos)
        {
            if (_dustParticles == null) return;
            _dustParticles.transform.position = new Vector3(pos.x, pos.y + 0.05f, 0f);
            var main = _dustParticles.main;
            main.startColor = new Color(0.55f, 0.60f, 0.68f, 0.45f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(0.6f, 1.4f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.10f, 0.20f);
            _dustParticles.Emit(4);
        }

        public void SpawnSlashArc(Vector3 origin, Vector2 dir, Color color, float radius, float arcSpanDeg, float duration = 0.20f)
        {
            var go = new GameObject("SlashArc2D");
            go.transform.position = origin + (Vector3)(dir.normalized * 0.25f);
            float baseAng = Mathf.Atan2(dir.y, dir.x) * Mathf.Rad2Deg;

            var lr = go.AddComponent<LineRenderer>();
            lr.useWorldSpace = false;
            lr.material = _particleMat;
            lr.sortingOrder = 5300;
            lr.startColor = color * 1.6f;
            lr.endColor = new Color(color.r, color.g, color.b, 0f);
            lr.startWidth = 0.42f;
            lr.endWidth = 0.04f;
            lr.positionCount = 15;
            lr.numCapVertices = 3;

            for (int i = 0; i < 15; i++)
            {
                float t = i / 14f;
                float a = (baseAng + Mathf.Lerp(-arcSpanDeg, arcSpanDeg, t)) * Mathf.Deg2Rad;
                lr.SetPosition(i, new Vector3(Mathf.Cos(a) * radius, Mathf.Sin(a) * radius, 0f));
            }

            EmitSparks(origin + (Vector3)(dir.normalized * (radius * 0.7f)), color, 10);
            StartCoroutine(AnimateLineFade(go, lr, 0.92f, 1.30f, duration));
        }

        public void SpawnRoleSkill1(CombatRole role, Vector3 origin, Vector2 dir, System.Action<Vector3, float> onHitArea)
        {
            Color col = SkillVfxManager3D.GetRoleColor(role);
            Vector2 nDir = dir.sqrMagnitude > 0.01f ? dir.normalized : Vector2.down;

            if (role == CombatRole.KiemTu)
            {
                for (int i = -2; i <= 2; i++)
                {
                    Vector2 fan = Quaternion.Euler(0f, 0f, i * 11f) * nDir;
                    StartCoroutine(FlySword2D(origin + Vector3.up * 0.85f, fan, col, onHitArea));
                }
            }
            else if (role == CombatRole.DaoTu)
            {
                StartCoroutine(FlyWave2D(origin + Vector3.up * 0.75f, nDir, CuuThienPalette.AccentCrimson, onHitArea));
            }
            else if (role == CombatRole.PhapTu)
            {
                StartCoroutine(FlyOrb2D(origin + Vector3.up * 0.9f, nDir, CuuThienPalette.AccentGold, onHitArea));
            }
            else if (role == CombatRole.TheTu)
            {
                Vector3 target = origin + (Vector3)(nDir * 1.7f);
                SpawnShockwaveRing(target, CuuThienPalette.AccentGold, 3.6f, 0.36f);
                for (int i = 0; i < 6; i++)
                {
                    float a = i * 60f * Mathf.Deg2Rad;
                    SpawnSpike2D(target + new Vector3(Mathf.Cos(a) * 1.4f, Mathf.Sin(a) * 1.0f, 0f), CuuThienPalette.AccentGold);
                }
                EmitSparks(target, CuuThienPalette.AccentGold, 28);
                onHitArea?.Invoke(target, 3.2f);
            }
            else
            {
                Vector3 target = origin + (Vector3)(nDir * 3.4f);
                SpawnShockwaveRing(target, col, 3.6f, 0.50f);
                for (int i = 0; i < 4; i++)
                {
                    float a = i * 90f * Mathf.Deg2Rad;
                    SpawnBeam2D(target + new Vector3(Mathf.Cos(a) * 1.3f, Mathf.Sin(a) * 0.9f, 0f), col, 0.22f, 3.8f, 0.55f);
                }
                EmitSparks(target + Vector3.up * 0.5f, col, 24);
                onHitArea?.Invoke(target, 3.4f);
            }
        }

        public void SpawnAfterimage(Sprite sprite, Vector3 pos, float worldHeight, bool flipX, Color color)
        {
            if (sprite == null) return;
            var go = new GameObject("Afterimage2D");
            go.transform.position = pos;
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = sprite;
            sr.flipX = flipX;
            sr.sharedMaterial = _particleMat;
            sr.sortingOrder = Mathf.RoundToInt(-pos.y * 100f) - 10;
            sr.color = new Color(color.r, color.g, color.b, 0.65f);
            StartCoroutine(FadeSpriteDestroy(go, sr, 0.28f));
        }

        public void SpawnGrandUltimateArray(CombatRole role, Vector3 center, System.Action<Vector3, float> onImpactWave)
        {
            StartCoroutine(GrandUltimateRoutine(center, SkillVfxManager3D.GetRoleColor(role), onImpactWave));
        }

        private IEnumerator GrandUltimateRoutine(Vector3 center, Color color, System.Action<Vector3, float> onImpactWave)
        {
            SpawnShockwaveRing(center, color, 5.6f, 1.15f);
            SpawnShockwaveRing(center, CuuThienPalette.AccentGold, 4.1f, 1.05f);
            EmitSparks(center, color, 28);

            yield return new WaitForSeconds(0.16f);

            for (int i = 0; i < 8; i++)
            {
                float a = i * 45f * Mathf.Deg2Rad;
                Vector3 strike = center + new Vector3(Mathf.Cos(a) * 2.8f, Mathf.Sin(a) * 2.0f, 0f);
                StartCoroutine(DropSkySword2D(strike, color));
                if (i % 2 == 0) yield return new WaitForSeconds(0.05f);
            }

            yield return new WaitForSeconds(0.15f);
            SpawnBeam2D(center, CuuThienPalette.AccentGold, 0.95f, 9f, 0.50f);
            SpawnLightningBolt(center + Vector3.up * 11f, center, color);
            SpawnShockwaveRing(center, color, 6.2f, 0.42f);
            EmitSparks(center, CuuThienPalette.AccentGold, 42);
            TriggerHitStop(0.065f);
            onImpactWave?.Invoke(center, 5.4f);
        }

        public void SpawnLoiKiepBreakthrough(Vector3 heroPos)
        {
            StartCoroutine(LoiKiepRoutine(heroPos));
        }

        private IEnumerator LoiKiepRoutine(Vector3 pos)
        {
            for (int i = 0; i < 3; i++)
            {
                Vector3 sky = pos + new Vector3(Random.Range(-1.4f, 1.4f), 11f, 0f);
                SpawnLightningBolt(sky, pos + Vector3.up * 0.4f, CuuThienPalette.AccentGold);
                SpawnShockwaveRing(pos, CuuThienPalette.AccentGold, 3.8f + i * 1.1f, 0.40f);
                EmitSparks(pos + Vector3.up * 0.6f, CuuThienPalette.AccentGold, 22);
                yield return new WaitForSeconds(0.13f);
            }
            SpawnBeam2D(pos, CuuThienPalette.AccentGold, 0.85f, 10f, 0.60f);
            EmitSparks(pos + Vector3.up * 1f, CuuThienPalette.AccentCyan, 36);
        }

        public void SpawnLightningBolt(Vector3 start, Vector3 end, Color color)
        {
            var go = new GameObject("LightningBolt2D");
            var lr = go.AddComponent<LineRenderer>();
            lr.material = _particleMat;
            lr.sortingOrder = 5500;
            lr.startColor = Color.white;
            lr.endColor = color;
            lr.startWidth = 0.24f;
            lr.endWidth = 0.08f;
            int segs = 10;
            lr.positionCount = segs;
            for (int i = 0; i < segs; i++)
            {
                float t = i / (float)(segs - 1);
                Vector3 p = Vector3.Lerp(start, end, t);
                if (i > 0 && i < segs - 1) p.x += Random.Range(-0.75f, 0.75f);
                lr.SetPosition(i, p);
            }
            StartCoroutine(AnimateLineFade(go, lr, 1f, 1f, 0.26f));
        }

        public void SpawnShockwaveRing(Vector3 pos, Color color, float targetRadius, float duration)
        {
            var go = new GameObject("ShockwaveRing2D");
            go.transform.position = pos;
            var lr = go.AddComponent<LineRenderer>();
            lr.useWorldSpace = false;
            lr.loop = true;
            lr.material = _particleMat;
            lr.sortingOrder = 5250;
            lr.startColor = lr.endColor = color * 1.6f;
            lr.startWidth = lr.endWidth = 0.18f;
            int pts = 28;
            lr.positionCount = pts;
            for (int i = 0; i < pts; i++)
            {
                float a = (i / (float)pts) * Mathf.PI * 2f;
                lr.SetPosition(i, new Vector3(Mathf.Cos(a), Mathf.Sin(a) * 0.68f, 0f)); // isometric squash!
            }
            StartCoroutine(AnimateLineFade(go, lr, 0.35f, targetRadius, duration));
        }

        private void SpawnBeam2D(Vector3 pos, Color color, float width, float height, float duration)
        {
            var go = new GameObject("Beam2D");
            go.transform.position = pos + Vector3.up * (height * 0.5f);
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = GetBladeSprite();
            sr.sharedMaterial = _particleMat;
            sr.sortingOrder = 5350;
            sr.color = color * 1.3f;
            go.transform.localScale = new Vector3(width * 2.2f, height * 0.9f, 1f);
            StartCoroutine(FadeSpriteDestroy(go, sr, duration));
        }

        private void SpawnSpike2D(Vector3 pos, Color color)
        {
            var go = new GameObject("EarthSpike2D");
            go.transform.position = pos + Vector3.up * 0.45f;
            go.transform.rotation = Quaternion.Euler(0f, 0f, Random.Range(-22f, 22f));
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = GetBladeSprite();
            sr.sharedMaterial = _particleMat;
            sr.sortingOrder = 5280;
            sr.color = color;
            go.transform.localScale = new Vector3(0.45f, 1.25f, 1f);
            StartCoroutine(FadeSpriteDestroy(go, sr, 0.42f));
        }

        private IEnumerator DropSkySword2D(Vector3 strikePos, Color color)
        {
            var go = new GameObject("SkySword2D");
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = GetBladeSprite();
            sr.sharedMaterial = _particleMat;
            sr.sortingOrder = 5400;
            sr.color = color * 1.3f;
            go.transform.localScale = new Vector3(0.55f, 2.6f, 1f);
            go.transform.rotation = Quaternion.Euler(0f, 0f, 180f);

            Vector3 start = strikePos + Vector3.up * 9.5f;
            Vector3 end = strikePos + Vector3.up * 1.1f;
            float t = 0f;
            while (t < 0.14f && go != null)
            {
                t += Time.deltaTime;
                go.transform.position = Vector3.Lerp(start, end, t / 0.14f);
                yield return null;
            }
            EmitSparks(strikePos, color, 10);
            yield return new WaitForSeconds(0.35f);
            if (go != null) StartCoroutine(FadeSpriteDestroy(go, sr, 0.22f));
        }

        private IEnumerator FlySword2D(Vector3 start, Vector2 dir, Color color, System.Action<Vector3, float> onHit)
        {
            var go = new GameObject("ProjSword2D");
            go.transform.position = start;
            go.transform.rotation = Quaternion.Euler(0f, 0f, Mathf.Atan2(dir.y, dir.x) * Mathf.Rad2Deg - 90f);
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = GetBladeSprite();
            sr.sharedMaterial = _particleMat;
            sr.sortingOrder = 5320;
            sr.color = color * 1.3f;
            go.transform.localScale = new Vector3(0.32f, 1.25f, 1f);

            float t = 0f;
            bool hitFired = false;
            while (t < 0.42f && go != null)
            {
                t += Time.deltaTime;
                go.transform.position += (Vector3)(dir * (16f * Time.deltaTime));
                if (!hitFired && t > 0.14f)
                {
                    hitFired = true;
                    onHit?.Invoke(go.transform.position, 2.0f);
                }
                yield return null;
            }
            if (go != null)
            {
                EmitSparks(go.transform.position, color, 8);
                Destroy(go);
            }
        }

        private IEnumerator FlyWave2D(Vector3 start, Vector2 dir, Color color, System.Action<Vector3, float> onHit)
        {
            float t = 0f;
            Vector3 pos = start;
            bool hitFired = false;
            while (t < 0.36f)
            {
                t += Time.deltaTime;
                pos += (Vector3)(dir * (14f * Time.deltaTime));
                if (Mathf.FloorToInt(t * 25f) != Mathf.FloorToInt((t - Time.deltaTime) * 25f))
                    SpawnSlashArc(pos, dir, color, 1.6f, 52f, 0.14f);
                if (!hitFired && t > 0.12f)
                {
                    hitFired = true;
                    onHit?.Invoke(pos, 2.8f);
                }
                yield return null;
            }
        }

        private IEnumerator FlyOrb2D(Vector3 start, Vector2 dir, Color color, System.Action<Vector3, float> onHit)
        {
            var go = new GameObject("MeteorOrb2D");
            go.transform.position = start;
            var sr = go.AddComponent<SpriteRenderer>();
            sr.sprite = GetGlowCircleSprite();
            sr.sharedMaterial = _particleMat;
            sr.sortingOrder = 5350;
            sr.color = color * 1.4f;
            go.transform.localScale = Vector3.one * 1.15f;

            float t = 0f;
            while (t < 0.34f && go != null)
            {
                t += Time.deltaTime;
                go.transform.position += (Vector3)(dir * (15f * Time.deltaTime));
                yield return null;
            }
            if (go != null)
            {
                Vector3 boom = go.transform.position;
                SpawnShockwaveRing(boom, CuuThienPalette.AccentCrimson, 3.8f, 0.35f);
                EmitSparks(boom, color, 30);
                onHit?.Invoke(boom, 3.6f);
                Destroy(go);
            }
        }

        private static IEnumerator AnimateLineFade(GameObject go, LineRenderer lr, float s0, float s1, float dur)
        {
            float t = 0f;
            float w0 = lr.startWidth;
            while (t < dur && go != null)
            {
                t += Time.deltaTime;
                float p = Mathf.Clamp01(t / dur);
                float ease = 1f - (1f - p) * (1f - p) * (1f - p);
                go.transform.localScale = Vector3.one * Mathf.Lerp(s0, s1, ease);
                lr.startWidth = w0 * (1f - p);
                lr.endWidth = w0 * 0.2f * (1f - p);
                yield return null;
            }
            if (go != null) Destroy(go);
        }

        private static IEnumerator FadeSpriteDestroy(GameObject go, SpriteRenderer sr, float dur)
        {
            Color c0 = sr.color;
            float t = 0f;
            while (t < dur && go != null)
            {
                t += Time.deltaTime;
                float a = Mathf.Lerp(c0.a, 0f, t / dur);
                sr.color = new Color(c0.r, c0.g, c0.b, a);
                yield return null;
            }
            if (go != null) Destroy(go);
        }

        public static Sprite GetGlowCircleSprite()
        {
            if (_glowCircleSprite != null) return _glowCircleSprite;
            const int n = 64;
            var tex = new Texture2D(n, n, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            var px = new Color32[n * n];
            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float dx = (x + 0.5f) / n * 2f - 1f, dy = (y + 0.5f) / n * 2f - 1f;
                float d = Mathf.Sqrt(dx * dx + dy * dy);
                float a = Mathf.Clamp01(1f - d);
                a = a * a;
                px[y * n + x] = new Color32(255, 255, 255, (byte)(a * 255));
            }
            tex.SetPixels32(px);
            tex.Apply();
            _glowCircleSprite = Sprite.Create(tex, new Rect(0, 0, n, n), new Vector2(0.5f, 0.5f), n);
            return _glowCircleSprite;
        }

        private static Sprite GetBladeSprite()
        {
            if (_bladeSprite != null) return _bladeSprite;
            const int w = 32, h = 64;
            var tex = new Texture2D(w, h, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            var px = new Color32[w * h];
            for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                float nx = Mathf.Abs((x + 0.5f) / w * 2f - 1f);
                float ny = (y + 0.5f) / h;
                float halfW = ny > 0.72f ? (1f - ny) / 0.28f : 1f - ny * 0.15f;
                float a = nx <= halfW ? Mathf.Clamp01(1f - (nx / Mathf.Max(0.05f, halfW)) * 0.75f) : 0f;
                px[y * w + x] = new Color32(255, 255, 255, (byte)(a * 255));
            }
            tex.SetPixels32(px);
            tex.Apply();
            _bladeSprite = Sprite.Create(tex, new Rect(0, 0, w, h), new Vector2(0.5f, 0.5f), 32);
            return _bladeSprite;
        }
    }
}
