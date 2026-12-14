using System.Collections;
using UnityEngine;
using CuuThien.Core;

namespace CuuThien.VFX
{
    /// <summary>
    /// Dark Xianxia 3D Skill VFX & Game Feel Manager (craft-game-floors: vfx.md + game-feel.md).
    /// - Uses pooled/reused ParticleSystems with Sprites/Default material (clean alpha in URP 3D)
    /// - Centralized unscaled Hit-Stop (Time.timeScale = 0.06f for 50-75ms)
    /// - 3D Curved Slash Arcs, 5-Sword Fan Projectiles, Crimson Crescent Wave, Fire Meteor,
    ///   Grand 8-Sword Sky Formation Ultimate, Zigzag 3D Lightning Lôi Kiếp, Dash Afterimages,
    ///   Footstep Puffs & Night Ambient Motes.
    /// </summary>
    public class SkillVfxManager3D : MonoBehaviour
    {
        public static SkillVfxManager3D Instance { get; private set; }
        public static Material SharedParticleBaseMat;

        private ParticleSystem _burstParticles;
        private ParticleSystem _dustParticles;
        private ParticleSystem _ambientMotes;
        private Material _particleMat;
        private Coroutine _hitStopRoutine;

        private void Awake()
        {
            Instance = this;
            _particleMat = SharedParticleBaseMat != null
                ? new Material(SharedParticleBaseMat) { name = "Mat_VfxParticle" }
                : new Material(Shader.Find("Sprites/Default")) { name = "Mat_VfxParticle" };

            _burstParticles = CreateBurstSystem("PooledBurstVFX", 250);
            _dustParticles = CreateBurstSystem("PooledDustVFX", 80);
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
            main.startLifetime = new ParticleSystem.MinMaxCurve(0.28f, 0.58f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(3.5f, 8.5f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.14f, 0.34f);

            var emission = ps.emission;
            emission.enabled = false;

            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Sphere;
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
            return ps;
        }

        private ParticleSystem CreateAmbientMotesSystem()
        {
            var go = new GameObject("NightSpiritMotes");
            go.transform.SetParent(transform, false);
            go.transform.position = new Vector3(0f, 4f, 12f);
            var ps = go.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.loop = true;
            main.maxParticles = 45;
            main.startLifetime = new ParticleSystem.MinMaxCurve(4f, 7f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(0.15f, 0.45f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.08f, 0.18f);
            main.startColor = new Color(CuuThienPalette.AccentCyan.r, CuuThienPalette.AccentCyan.g, CuuThienPalette.AccentCyan.b, 0.45f);

            var emission = ps.emission;
            emission.rateOverTime = 7f;

            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Box;
            shape.scale = new Vector3(45f, 8f, 70f);

            var rend = go.GetComponent<ParticleSystemRenderer>();
            rend.sharedMaterial = _particleMat;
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
            _burstParticles.transform.position = pos;
            var main = _burstParticles.main;
            main.startColor = color;
            _burstParticles.Emit(count);
        }

        public void EmitFootstepDust(Vector3 pos)
        {
            if (_dustParticles == null) return;
            _dustParticles.transform.position = pos + Vector3.up * 0.08f;
            var main = _dustParticles.main;
            main.startColor = new Color(CuuThienPalette.FloorPath.r * 1.6f, CuuThienPalette.FloorPath.g * 1.6f, CuuThienPalette.FloorPath.b * 1.6f, 0.65f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(0.8f, 1.8f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.12f, 0.24f);
            _dustParticles.Emit(4);
        }

        /// <summary>Spawns a sharp 3D crescent slash arc at the hero's swing angle.</summary>
        public void SpawnSlashArc(Vector3 origin, Quaternion facing, Color color, float radius, float tiltDegrees, float duration = 0.20f)
        {
            var go = new GameObject("SlashArc3D");
            go.transform.position = origin;
            go.transform.rotation = facing * Quaternion.Euler(tiltDegrees, 0f, 0f);

            var lr = go.AddComponent<LineRenderer>();
            lr.useWorldSpace = false;
            lr.material = _particleMat;
            lr.startColor = color * 1.8f;
            lr.endColor = new Color(color.r, color.g, color.b, 0f);
            lr.startWidth = 0.55f;
            lr.endWidth = 0.05f;
            lr.positionCount = 15;
            lr.numCapVertices = 3;

            for (int i = 0; i < 15; i++)
            {
                float t = i / 14f;
                float ang = Mathf.Lerp(-78f, 78f, t) * Mathf.Deg2Rad;
                lr.SetPosition(i, new Vector3(Mathf.Sin(ang) * radius, 0f, Mathf.Cos(ang) * radius));
            }

            EmitSparks(origin + facing * (Vector3.forward * radius * 0.8f), color, 10);
            StartCoroutine(AnimateLineFade(go, lr, 1f, 1.35f, duration));
        }

        /// <summary>Skill 1: Role-specific signature 3D attack VFX + projectile motion.</summary>
        public void SpawnRoleSkill1(CombatRole role, Vector3 origin, Vector3 forward, System.Action<Vector3, float> onHitArea)
        {
            Color col = GetRoleColor(role);
            if (role == CombatRole.KiemTu)
            {
                // Vạn Kiếm Quy Tông: 5 glowing 3D Spirit Swords fanning forward!
                for (int i = -2; i <= 2; i++)
                {
                    Vector3 dir = Quaternion.Euler(0f, i * 11f, 0f) * forward;
                    StartCoroutine(FlySwordProjectile(origin + Vector3.up * 1.15f, dir, col, onHitArea));
                }
            }
            else if (role == CombatRole.DaoTu)
            {
                // Huyết Nguyệt Trảm: Giant Crimson Crescent Wave gliding forward!
                StartCoroutine(FlyCrescentWave(origin + Vector3.up * 0.9f, forward, CuuThienPalette.AccentCrimson, onHitArea));
            }
            else if (role == CombatRole.PhapTu)
            {
                // Cửu Thiên Linh Hỏa Cầu: Blazing 3D meteor orb + explosive shockwave!
                StartCoroutine(FlyMeteorOrb(origin + Vector3.up * 1.35f, forward, CuuThienPalette.AccentGold, onHitArea));
            }
            else if (role == CombatRole.TheTu)
            {
                // Kim Cương Băng Sơn: Earth shockwave + rising golden stone spikes!
                SpawnShockwaveRing(origin + Vector3.up * 0.15f, CuuThienPalette.AccentGold, 4.6f, 0.40f);
                SpawnEarthSpikes(origin + forward * 2.2f, CuuThienPalette.AccentGold);
                EmitSparks(origin + forward * 2.2f + Vector3.up * 0.6f, CuuThienPalette.AccentGold, 28);
                onHitArea?.Invoke(origin + forward * 2.0f, 3.8f);
            }
            else
            {
                // Linh Tu — Thanh Linh Trói Hồn: Jade Spirit Bind pillars around target area!
                Vector3 target = origin + forward * 4.5f;
                SpawnShockwaveRing(target + Vector3.up * 0.15f, col, 4.4f, 0.55f);
                for (int i = 0; i < 4; i++)
                {
                    float a = i * 90f * Mathf.Deg2Rad;
                    SpawnVerticalBeam(target + new Vector3(Mathf.Cos(a) * 1.8f, 0f, Mathf.Sin(a) * 1.8f), col, 0.25f, 4.5f, 0.65f);
                }
                EmitSparks(target + Vector3.up, col, 26);
                onHitArea?.Invoke(target, 4.0f);
            }
        }

        /// <summary>Skill 2: Dash Afterimage ghost silhouettes left behind during Huyết Ảnh Thân Pháp.</summary>
        public void SpawnAfterimage(Vector3 pos, Quaternion rot, Color color)
        {
            var ghost = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            Destroy(ghost.GetComponent<Collider>());
            ghost.transform.position = pos + Vector3.up * 1.0f;
            ghost.transform.rotation = rot;
            ghost.transform.localScale = new Vector3(0.55f, 0.92f, 0.45f);
            ghost.GetComponent<Renderer>().sharedMaterial = CuuThienPalette.GetLitMaterial("Afterimage_" + color.GetHashCode(), color, 0.8f, 0f, color, 2.2f);
            EmitSparks(pos + Vector3.up * 0.9f, color, 8);
            StartCoroutine(ShrinkAndDestroy(ghost, 0.32f));
        }

        /// <summary>Skill 3 Ultimate: Grand 3D Formation Array + 8 Giant Sky Swords / Thunder Pillars crashing down!</summary>
        public void SpawnGrandUltimateArray(CombatRole role, Vector3 center, System.Action<Vector3, float> onImpactWave)
        {
            Color col = GetRoleColor(role);
            StartCoroutine(GrandUltimateRoutine(center, col, onImpactWave));
        }

        private IEnumerator GrandUltimateRoutine(Vector3 center, Color color, System.Action<Vector3, float> onImpactWave)
        {
            // 1. Expanding glowing Formation Rune Circle on the ground
            SpawnShockwaveRing(center + Vector3.up * 0.12f, color, 7.2f, 1.35f);
            SpawnShockwaveRing(center + Vector3.up * 0.18f, CuuThienPalette.AccentGold, 5.2f, 1.25f);
            EmitSparks(center + Vector3.up * 0.5f, color, 30);

            yield return new WaitForSeconds(0.18f);

            // 2. 8 Giant 3D Sky Swords / Pillars crash down around the formation ring!
            for (int i = 0; i < 8; i++)
            {
                float ang = (i * 45f) * Mathf.Deg2Rad;
                Vector3 strikePos = center + new Vector3(Mathf.Cos(ang) * 3.6f, 0f, Mathf.Sin(ang) * 3.6f);
                StartCoroutine(DropSkySword(strikePos, color));
                if (i % 2 == 0) yield return new WaitForSeconds(0.05f);
            }

            // 3. Final Central Giant Beam + Shockwave + Damage Wave
            yield return new WaitForSeconds(0.16f);
            SpawnVerticalBeam(center, CuuThienPalette.AccentGold, 1.35f, 13f, 0.55f);
            SpawnLightningBolt(center + Vector3.up * 15f, center, color);
            SpawnShockwaveRing(center + Vector3.up * 0.2f, color, 7.8f, 0.45f);
            EmitSparks(center + Vector3.up * 1.0f, CuuThienPalette.AccentGold, 45);
            TriggerHitStop(0.065f);
            onImpactWave?.Invoke(center, 6.8f);
        }

        /// <summary>Breakthrough Lôi Kiếp 3D: Triple zigzag sky lightning bolts + ascending golden aura.</summary>
        public void SpawnLoiKiepBreakthrough(Vector3 heroPos)
        {
            StartCoroutine(LoiKiepRoutine(heroPos));
        }

        private IEnumerator LoiKiepRoutine(Vector3 pos)
        {
            for (int i = 0; i < 3; i++)
            {
                Vector3 skyOrigin = pos + new Vector3(Random.Range(-1.5f, 1.5f), 16f, Random.Range(-1.5f, 1.5f));
                SpawnLightningBolt(skyOrigin, pos + Vector3.up * 0.8f, CuuThienPalette.AccentGold);
                SpawnShockwaveRing(pos + Vector3.up * 0.15f, CuuThienPalette.AccentGold, 4.5f + i * 1.4f, 0.45f);
                EmitSparks(pos + Vector3.up * 1.0f, CuuThienPalette.AccentGold, 25);
                yield return new WaitForSeconds(0.14f);
            }
            SpawnVerticalBeam(pos, CuuThienPalette.AccentGold, 1.25f, 14f, 0.65f);
            EmitSparks(pos + Vector3.up * 1.5f, CuuThienPalette.AccentCyan, 40);
        }

        public void SpawnLightningBolt(Vector3 start, Vector3 end, Color color)
        {
            var go = new GameObject("LightningBolt3D");
            var lr = go.AddComponent<LineRenderer>();
            lr.material = _particleMat;
            lr.startColor = Color.white;
            lr.endColor = color;
            lr.startWidth = 0.26f;
            lr.endWidth = 0.08f;
            int segs = 10;
            lr.positionCount = segs;
            for (int i = 0; i < segs; i++)
            {
                float t = i / (float)(segs - 1);
                Vector3 p = Vector3.Lerp(start, end, t);
                if (i > 0 && i < segs - 1)
                    p += new Vector3(Random.Range(-0.85f, 0.85f), 0f, Random.Range(-0.85f, 0.85f));
                lr.SetPosition(i, p);
            }
            StartCoroutine(AnimateLineFade(go, lr, 1f, 1f, 0.28f));
        }

        public void SpawnShockwaveRing(Vector3 pos, Color color, float targetRadius, float duration)
        {
            var go = new GameObject("ShockwaveRing3D");
            go.transform.position = pos;
            var lr = go.AddComponent<LineRenderer>();
            lr.useWorldSpace = false;
            lr.loop = true;
            lr.material = _particleMat;
            lr.startColor = lr.endColor = color * 1.7f;
            lr.startWidth = lr.endWidth = 0.22f;
            int pts = 28;
            lr.positionCount = pts;
            for (int i = 0; i < pts; i++)
            {
                float a = (i / (float)pts) * Mathf.PI * 2f;
                lr.SetPosition(i, new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)));
            }
            StartCoroutine(AnimateLineFade(go, lr, 0.4f, targetRadius, duration));
        }

        private void SpawnVerticalBeam(Vector3 pos, Color color, float radius, float height, float duration)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            Destroy(go.GetComponent<Collider>());
            go.transform.position = pos + Vector3.up * (height * 0.5f);
            go.transform.localScale = new Vector3(radius, height * 0.5f, radius);
            go.GetComponent<Renderer>().sharedMaterial = CuuThienPalette.GetLitMaterial("Beam_" + color.GetHashCode(), color, 0.9f, 0f, color, 3.4f);
            StartCoroutine(ShrinkXZAndDestroy(go, duration));
        }

        private void SpawnEarthSpikes(Vector3 center, Color color)
        {
            var mat = CuuThienPalette.GetLitMaterial("EarthSpike", CuuThienPalette.WallTimber, 0.3f, 0.2f, color, 0.9f);
            for (int i = 0; i < 6; i++)
            {
                float a = i * 60f * Mathf.Deg2Rad;
                var spike = GameObject.CreatePrimitive(PrimitiveType.Cube);
                Destroy(spike.GetComponent<Collider>());
                spike.transform.position = center + new Vector3(Mathf.Cos(a) * 1.8f, 0.7f, Mathf.Sin(a) * 1.8f);
                spike.transform.localScale = new Vector3(0.42f, 1.7f, 0.42f);
                spike.transform.rotation = Quaternion.Euler(Random.Range(-18f, 18f), i * 60f, Random.Range(-18f, 18f));
                spike.GetComponent<Renderer>().sharedMaterial = mat;
                StartCoroutine(ShrinkAndDestroy(spike, 0.55f));
            }
        }

        private IEnumerator DropSkySword(Vector3 strikePos, Color color)
        {
            var sw = GameObject.CreatePrimitive(PrimitiveType.Cube);
            Destroy(sw.GetComponent<Collider>());
            sw.transform.localScale = new Vector3(0.26f, 4.2f, 0.14f);
            sw.GetComponent<Renderer>().sharedMaterial = CuuThienPalette.GetLitMaterial("SkySword_" + color.GetHashCode(), color, 0.9f, 0.4f, color, 3.2f);

            Vector3 start = strikePos + Vector3.up * 12f;
            Vector3 end = strikePos + Vector3.up * 1.6f;
            float t = 0f;
            while (t < 0.16f && sw != null)
            {
                t += Time.deltaTime;
                sw.transform.position = Vector3.Lerp(start, end, t / 0.16f);
                yield return null;
            }
            EmitSparks(strikePos + Vector3.up * 0.3f, color, 10);
            yield return new WaitForSeconds(0.45f);
            if (sw != null) StartCoroutine(ShrinkAndDestroy(sw, 0.22f));
        }

        private IEnumerator FlySwordProjectile(Vector3 start, Vector3 dir, Color color, System.Action<Vector3, float> onHit)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            Destroy(go.GetComponent<Collider>());
            go.transform.position = start;
            go.transform.rotation = Quaternion.LookRotation(dir);
            go.transform.localScale = new Vector3(0.14f, 0.06f, 1.85f);
            go.GetComponent<Renderer>().sharedMaterial = CuuThienPalette.GetLitMaterial("ProjSword", color, 0.9f, 0.5f, color, 3.0f);

            float t = 0f;
            bool hitFired = false;
            while (t < 0.48f && go != null)
            {
                t += Time.deltaTime;
                go.transform.position += dir * (22f * Time.deltaTime);
                if (!hitFired && t > 0.16f)
                {
                    hitFired = true;
                    onHit?.Invoke(go.transform.position, 2.2f);
                }
                yield return null;
            }
            if (go != null)
            {
                EmitSparks(go.transform.position, color, 8);
                Destroy(go);
            }
        }

        private IEnumerator FlyCrescentWave(Vector3 start, Vector3 dir, Color color, System.Action<Vector3, float> onHit)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            Destroy(go.GetComponent<Collider>());
            go.transform.position = start;
            go.transform.rotation = Quaternion.LookRotation(dir);
            go.transform.localScale = new Vector3(3.4f, 0.18f, 0.75f);
            go.GetComponent<Renderer>().sharedMaterial = CuuThienPalette.GetLitMaterial("CrimsonWave", color, 0.85f, 0f, color, 3.2f);

            float t = 0f;
            while (t < 0.45f && go != null)
            {
                t += Time.deltaTime;
                go.transform.position += dir * (18f * Time.deltaTime);
                if (t > 0.14f && t < 0.18f) onHit?.Invoke(go.transform.position, 3.2f);
                yield return null;
            }
            if (go != null)
            {
                EmitSparks(go.transform.position, color, 18);
                Destroy(go);
            }
        }

        private IEnumerator FlyMeteorOrb(Vector3 start, Vector3 dir, Color color, System.Action<Vector3, float> onHit)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            Destroy(go.GetComponent<Collider>());
            go.transform.position = start;
            go.transform.localScale = Vector3.one * 0.85f;
            go.GetComponent<Renderer>().sharedMaterial = CuuThienPalette.GetLitMaterial("MeteorOrb", color, 0.9f, 0f, color, 3.4f);

            float t = 0f;
            while (t < 0.36f && go != null)
            {
                t += Time.deltaTime;
                go.transform.position += dir * (19f * Time.deltaTime);
                yield return null;
            }
            if (go != null)
            {
                Vector3 boom = go.transform.position;
                SpawnShockwaveRing(boom, CuuThienPalette.AccentCrimson, 4.6f, 0.38f);
                EmitSparks(boom, color, 32);
                onHit?.Invoke(boom, 4.2f);
                Destroy(go);
            }
        }

        private static IEnumerator AnimateLineFade(GameObject go, LineRenderer lr, float startScale, float endScale, float dur)
        {
            float t = 0f;
            float w0 = lr.startWidth;
            while (t < dur && go != null)
            {
                t += Time.deltaTime;
                float p = Mathf.Clamp01(t / dur);
                float ease = 1f - (1f - p) * (1f - p) * (1f - p); // OutCubic
                go.transform.localScale = Vector3.one * Mathf.Lerp(startScale, endScale, ease);
                lr.startWidth = w0 * (1f - p);
                lr.endWidth = w0 * 0.25f * (1f - p);
                yield return null;
            }
            if (go != null) Destroy(go);
        }

        private static IEnumerator ShrinkAndDestroy(GameObject go, float dur)
        {
            Vector3 s0 = go.transform.localScale;
            float t = 0f;
            while (t < dur && go != null)
            {
                t += Time.deltaTime;
                go.transform.localScale = Vector3.Lerp(s0, Vector3.zero, t / dur);
                yield return null;
            }
            if (go != null) Destroy(go);
        }

        private static IEnumerator ShrinkXZAndDestroy(GameObject go, float dur)
        {
            Vector3 s0 = go.transform.localScale;
            float t = 0f;
            while (t < dur && go != null)
            {
                t += Time.deltaTime;
                float k = 1f - Mathf.Clamp01(t / dur);
                go.transform.localScale = new Vector3(s0.x * k, s0.y, s0.z * k);
                yield return null;
            }
            if (go != null) Destroy(go);
        }

        public static Color GetRoleColor(CombatRole role) => role switch
        {
            CombatRole.KiemTu => CuuThienPalette.AccentCyan,
            CombatRole.DaoTu  => CuuThienPalette.AccentCrimson,
            CombatRole.PhapTu => CuuThienPalette.AccentGold,
            CombatRole.TheTu  => CuuThienPalette.AccentGold,
            _                 => new Color(0.28f, 0.90f, 0.62f)
        };
    }
}
