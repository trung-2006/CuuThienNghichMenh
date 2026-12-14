using System.Collections.Generic;
using UnityEngine;

namespace CuuThien.Core
{
    public enum ProceduralTexKind
    {
        None = 0,
        StoneCobble,
        ForestEarth,
        TimberWood,
        RoofTile,
        BambooBark,
        BambooFoliage,
        PedestalRune,
        SpiritWater,
        FabricWeave,
        BrushedMetal
    }

    public struct ProceduralTextureSet
    {
        public Texture2D Albedo;
        public Texture2D Normal;
    }

    /// <summary>
    /// Generates crisp, tileable, organic Dark Xianxia PBR Albedo + Normal textures at runtime
    /// so no surface in "Cửu Thiên Nghịch Mệnh" ever renders as untextured plastic.
    /// </summary>
    public static class ProceduralPbrTextures
    {
        private static readonly Dictionary<ProceduralTexKind, ProceduralTextureSet> Cache = new();

        public static void ClearCache() => Cache.Clear();

        public static ProceduralTextureSet Get(ProceduralTexKind kind)
        {
            if (kind == ProceduralTexKind.None) return default;
            if (Cache.TryGetValue(kind, out var set) && set.Albedo != null) return set;

            set = kind switch
            {
                ProceduralTexKind.StoneCobble   => BuildStoneCobble(),
                ProceduralTexKind.ForestEarth   => BuildForestEarth(),
                ProceduralTexKind.TimberWood    => BuildTimberWood(),
                ProceduralTexKind.RoofTile      => BuildRoofTile(),
                ProceduralTexKind.BambooBark    => BuildBambooBark(),
                ProceduralTexKind.BambooFoliage => BuildBambooFoliage(),
                ProceduralTexKind.PedestalRune  => BuildPedestalRune(),
                ProceduralTexKind.SpiritWater   => BuildSpiritWater(),
                ProceduralTexKind.FabricWeave   => BuildFabricWeave(),
                ProceduralTexKind.BrushedMetal  => BuildBrushedMetal(),
                _ => default
            };

            Cache[kind] = set;
            return set;
        }

        private static ProceduralTextureSet BuildStoneCobble()
        {
            const int n = 256;
            var h = new float[n * n];
            var albedo = new Color[n * n];

            // Interlocking staggered ashlar flagstones + multi-octave mineral grain & crevice moss
            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n;
                float v = y / (float)n;
                int row = Mathf.FloorToInt(v * 6f);
                float rowV = (v * 6f) - row;
                float shift = (row % 2 == 0) ? 0f : 0.5f;
                float colU = ((u * 4f + shift) % 1f);
                int col = Mathf.FloorToInt((u * 4f + shift) % 4f);

                // Subtle jittered mortar edges
                float edgeX = Mathf.Min(colU, 1f - colU);
                float edgeY = Mathf.Min(rowV, 1f - rowV);
                float jitter = (Fbm(u * 18f, v * 18f) - 0.5f) * 0.03f;
                float mortar = Mathf.SmoothStep(0.018f, 0.065f, Mathf.Min(edgeX, edgeY) + jitter);

                float perStone = Hash(col * 31 + row * 97);
                float grain = Fbm(u * 22f + perStone * 7f, v * 22f);
                float micro = Fbm(u * 64f, v * 64f);
                float crack = Mathf.Abs(Fbm(u * 10f + 3.1f, v * 10f + 1.7f) - 0.5f);
                float crackMask = Mathf.SmoothStep(0.015f, 0.045f, crack);

                float height = (0.35f + 0.45f * mortar) * (0.72f + 0.28f * grain) * (0.78f + 0.22f * crackMask) + micro * 0.12f;
                h[y * n + x] = height;

                float tone = Mathf.Lerp(0.45f, 1.12f, mortar) * Mathf.Lerp(0.84f, 1.10f, perStone) * Mathf.Lerp(0.78f, 1.12f, grain);
                Color baseC = new(tone, tone * 1.02f, tone * 1.06f, 1f);
                // Hint of damp dark moss inside mortar joints
                if (mortar < 0.45f)
                    baseC = Color.Lerp(new Color(0.24f, 0.34f, 0.28f, 1f), baseC, mortar / 0.45f);
                albedo[y * n + x] = baseC;
            }
            return FinalizeSet(n, albedo, h, 3.2f, true);
        }

        private static ProceduralTextureSet BuildForestEarth()
        {
            const int n = 256;
            var h = new float[n * n];
            var albedo = new Color[n * n];

            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n;
                float v = y / (float)n;
                float macro = Fbm(u * 8f, v * 8f);
                float mid = Fbm(u * 26f + 4.3f, v * 26f + 2.1f);
                float fine = Fbm(u * 70f, v * 70f);
                float height = macro * 0.5f + mid * 0.35f + fine * 0.15f;
                h[y * n + x] = height;

                Color moss = new(0.62f, 0.80f, 0.66f, 1f);
                Color soil = new(0.86f, 0.80f, 0.72f, 1f);
                Color c = Color.Lerp(soil, moss, Mathf.SmoothStep(0.42f, 0.72f, macro));
                float shade = Mathf.Lerp(0.65f, 1.15f, mid * 0.6f + fine * 0.4f);
                albedo[y * n + x] = new Color(c.r * shade, c.g * shade, c.b * shade, 1f);
            }
            return FinalizeSet(n, albedo, h, 2.8f, true);
        }

        private static ProceduralTextureSet BuildTimberWood()
        {
            const int n = 256;
            var h = new float[n * n];
            var albedo = new Color[n * n];

            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n;
                float v = y / (float)n;
                float warp = Fbm(u * 6f, v * 24f) * 0.25f;
                float ring = Mathf.Sin((u * 26f + warp * 8f) * Mathf.PI * 2f) * 0.5f + 0.5f;
                float fiber = Fbm(u * 48f, v * 6f);
                float plankSeam = Mathf.SmoothStep(0.0f, 0.05f, Mathf.Abs((u * 4f) % 1f - 0.5f) * 2f);
                float height = (ring * 0.45f + fiber * 0.55f) * Mathf.Lerp(0.4f, 1f, plankSeam);
                h[y * n + x] = height;

                float shade = Mathf.Lerp(0.58f, 1.14f, height);
                albedo[y * n + x] = new Color(shade, shade * 0.96f, shade * 0.90f, 1f);
            }
            return FinalizeSet(n, albedo, h, 2.5f, true);
        }

        private static ProceduralTextureSet BuildRoofTile()
        {
            const int n = 256;
            var h = new float[n * n];
            var albedo = new Color[n * n];

            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n;
                float v = y / (float)n;
                // Curved overlapping ceramic roof channels (ngói âm dương)
                float colCurve = Mathf.Abs(Mathf.Sin(u * 12f * Mathf.PI));
                float rowStep = 1f - ((v * 8f) % 1f);
                float lip = Mathf.SmoothStep(0.0f, 0.16f, rowStep);
                float grime = Fbm(u * 18f, v * 18f);
                float height = (0.35f + 0.50f * colCurve) * Mathf.Lerp(0.45f, 1f, lip) + grime * 0.15f;
                h[y * n + x] = height;

                float shade = Mathf.Lerp(0.55f, 1.15f, height);
                albedo[y * n + x] = new Color(shade * 0.96f, shade * 0.99f, shade * 1.05f, 1f);
            }
            return FinalizeSet(n, albedo, h, 3.6f, true);
        }

        private static ProceduralTextureSet BuildBambooBark()
        {
            const int n = 128;
            var h = new float[n * n];
            var albedo = new Color[n * n];

            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n;
                float v = y / (float)n;
                float fiber = Fbm(u * 36f, v * 4f);
                // Bamboo horizontal node rings
                float nodeDist = Mathf.Abs((v * 3f) % 1f - 0.5f);
                float nodeRidge = 1f - Mathf.SmoothStep(0.02f, 0.08f, nodeDist);
                float nodeDark = 1f - Mathf.SmoothStep(0.0f, 0.045f, nodeDist);
                float height = fiber * 0.65f + nodeRidge * 0.35f;
                h[y * n + x] = height;

                float shade = Mathf.Lerp(0.75f, 1.12f, fiber) * Mathf.Lerp(1f, 0.55f, nodeDark);
                albedo[y * n + x] = new Color(shade * 0.92f, shade * 1.04f, shade * 0.90f, 1f);
            }
            return FinalizeSet(n, albedo, h, 2.2f, true);
        }

        private static ProceduralTextureSet BuildBambooFoliage()
        {
            // Pointed feathery bamboo leaf fan on transparent alpha cutout background (eliminates green cubes!)
            const int n = 256;
            var albedo = new Color[n * n];
            var h = new float[n * n];

            for (int i = 0; i < n * n; i++)
            {
                albedo[i] = new Color(0.18f, 0.32f, 0.24f, 0f);
                h[i] = 0.2f;
            }

            // Paint 14 crisscrossing pointed Xianxia bamboo leaves
            var rng = new System.Random(4242);
            for (int k = 0; k < 16; k++)
            {
                Vector2 root = new(0.5f + (float)(rng.NextDouble() - 0.5) * 0.16f, 0.12f + (float)rng.NextDouble() * 0.35f);
                float angle = Mathf.Lerp(-68f, 68f, k / 15f) + (float)(rng.NextDouble() - 0.5) * 14f;
                float len = 0.40f + (float)rng.NextDouble() * 0.34f;
                float width = 0.048f + (float)rng.NextDouble() * 0.028f;
                float leafTone = 0.72f + (float)rng.NextDouble() * 0.45f;
                DrawLeaf(n, albedo, h, root, angle * Mathf.Deg2Rad, len, width, leafTone);
            }

            return FinalizeSet(n, albedo, h, 1.2f, false);
        }

        private static void DrawLeaf(int n, Color[] albedo, float[] h, Vector2 root, float angle, float len, float halfW, float tone)
        {
            Vector2 dir = new(Mathf.Sin(angle), Mathf.Cos(angle));
            Vector2 right = new(dir.y, -dir.x);

            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                Vector2 p = new(x / (float)n - root.x, y / (float)n - root.y);
                float along = Vector2.Dot(p, dir);
                if (along < 0f || along > len) continue;

                float t = along / len;
                // Bamboo leaf silhouette: slender base, bellied mid, sharp needle tip + natural droop
                float droop = t * t * 0.06f;
                float across = Mathf.Abs(Vector2.Dot(p, right) + droop);
                float maxW = halfW * Mathf.Sin(Mathf.Pow(t, 0.62f) * Mathf.PI);
                if (across <= maxW && maxW > 0.002f)
                {
                    float vein = 1f - Mathf.SmoothStep(0f, 0.25f, across / maxW);
                    float grad = Mathf.Lerp(0.75f, 1.15f, t) * tone;
                    Color c = new(0.16f * grad, 0.30f * grad + vein * 0.06f, 0.22f * grad, 1f);
                    albedo[y * n + x] = c;
                    h[y * n + x] = 0.55f + vein * 0.35f;
                }
            }
        }

        private static ProceduralTextureSet BuildPedestalRune()
        {
            const int n = 512;
            var h = new float[n * n];
            var albedo = new Color[n * n];

            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n * 2f - 1f;
                float v = y / (float)n * 2f - 1f;
                float r = Mathf.Sqrt(u * u + v * v);
                float ang = Mathf.Atan2(v, u);
                float stoneGrain = Fbm((u + 1f) * 14f, (v + 1f) * 14f);

                // Carved concentric Bagua / Xianxia formation rings & 8 radial channels
                float ring1 = Band(r, 0.88f, 0.026f);
                float ring2 = Band(r, 0.68f, 0.018f);
                float ring3 = Band(r, 0.34f, 0.016f);
                float oct = Band(Mathf.Abs(Mathf.Sin(ang * 4f)), 0f, 0.065f) * (r > 0.34f && r < 0.88f ? 1f : 0f);
                float runeTicks = Band(Mathf.Abs(Mathf.Sin(ang * 16f)), 0f, 0.14f) * Band(r, 0.78f, 0.055f);
                float carve = Mathf.Clamp01(ring1 + ring2 + ring3 + oct + runeTicks);

                h[y * n + x] = stoneGrain * 0.65f - carve * 0.45f;
                Color darkSlate = new Color(0.24f, 0.29f, 0.36f, 1f) * Mathf.Lerp(0.8f, 1.15f, stoneGrain);
                Color etchedRune = new(0.32f, 0.78f, 0.88f, 1f);
                albedo[y * n + x] = Color.Lerp(darkSlate, etchedRune, carve * 0.85f);
            }
            return FinalizeSet(n, albedo, h, 3.0f, false);
        }

        private static ProceduralTextureSet BuildSpiritWater()
        {
            const int n = 256;
            var h = new float[n * n];
            var albedo = new Color[n * n];

            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n;
                float v = y / (float)n;
                float w1 = Mathf.Sin((u * 6f + Fbm(u * 4f, v * 4f) * 1.4f) * Mathf.PI * 2f) * 0.5f + 0.5f;
                float w2 = Fbm(u * 14f, v * 14f);
                float foam = Mathf.SmoothStep(0.68f, 0.95f, w1 * 0.55f + w2 * 0.45f);
                h[y * n + x] = w1 * 0.6f + w2 * 0.4f;

                Color deep = new(0.45f, 0.72f, 0.82f, 0.88f);
                Color crest = new(0.88f, 1.0f, 1.0f, 0.94f);
                albedo[y * n + x] = Color.Lerp(deep, crest, foam);
            }
            return FinalizeSet(n, albedo, h, 2.6f, true);
        }

        private static ProceduralTextureSet BuildFabricWeave()
        {
            const int n = 128;
            var h = new float[n * n];
            var albedo = new Color[n * n];

            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n;
                float v = y / (float)n;
                float weave = (Mathf.Sin(u * 48f * Mathf.PI) * Mathf.Sin(v * 48f * Mathf.PI)) * 0.5f + 0.5f;
                float fold = Fbm(u * 6f, v * 14f);
                h[y * n + x] = weave * 0.45f + fold * 0.55f;
                float s = Mathf.Lerp(0.76f, 1.08f, h[y * n + x]);
                albedo[y * n + x] = new Color(s, s, s * 1.02f, 1f);
            }
            return FinalizeSet(n, albedo, h, 1.8f, true);
        }

        private static ProceduralTextureSet BuildBrushedMetal()
        {
            const int n = 128;
            var h = new float[n * n];
            var albedo = new Color[n * n];

            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n;
                float v = y / (float)n;
                float brush = Fbm(u * 4f, v * 52f);
                float patina = Fbm(u * 12f, v * 12f);
                h[y * n + x] = brush * 0.6f + patina * 0.4f;
                float s = Mathf.Lerp(0.72f, 1.12f, h[y * n + x]);
                albedo[y * n + x] = new Color(s, s * 0.98f, s * 0.94f, 1f);
            }
            return FinalizeSet(n, albedo, h, 2.0f, true);
        }

        private static ProceduralTextureSet FinalizeSet(int n, Color[] albedoPx, float[] height, float normalStrength, bool repeat)
        {
            var alb = new Texture2D(n, n, TextureFormat.RGBA32, true, false)
            {
                wrapMode = repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp,
                filterMode = FilterMode.Trilinear,
                anisoLevel = 8
            };
            alb.SetPixels(albedoPx);
            alb.Apply(true, false);

            // Convert heightmap to Tangent-Space Normal Map (standard RGBA DXTnm-compatible linear)
            var normPx = new Color[n * n];
            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                int xm = (x - 1 + n) % n;
                int xp = (x + 1) % n;
                int ym = (y - 1 + n) % n;
                int yp = (y + 1) % n;
                float dx = (height[y * n + xp] - height[y * n + xm]) * normalStrength;
                float dy = (height[yp * n + x] - height[ym * n + x]) * normalStrength;
                Vector3 nv = new Vector3(-dx, -dy, 1f).normalized;
                normPx[y * n + x] = new Color(nv.x * 0.5f + 0.5f, nv.y * 0.5f + 0.5f, nv.z * 0.5f + 0.5f, 1f);
            }

            var norm = new Texture2D(n, n, TextureFormat.RGBA32, true, true)
            {
                wrapMode = repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp,
                filterMode = FilterMode.Trilinear,
                anisoLevel = 8
            };
            norm.SetPixels(normPx);
            norm.Apply(true, false);

            return new ProceduralTextureSet { Albedo = alb, Normal = norm };
        }

        private static float Band(float val, float target, float halfWidth) =>
            1f - Mathf.SmoothStep(halfWidth * 0.45f, halfWidth, Mathf.Abs(val - target));

        private static float Fbm(float x, float y)
        {
            float v = 0f, amp = 0.5f;
            for (int i = 0; i < 3; i++)
            {
                v += amp * Mathf.PerlinNoise(x, y);
                x *= 2.07f;
                y *= 2.07f;
                amp *= 0.5f;
            }
            return v;
        }

        private static float Hash(int seed)
        {
            uint x = (uint)seed;
            x = (x ^ 61) ^ (x >> 16);
            x += x << 3;
            x ^= x >> 4;
            x *= 0x27d4eb2d;
            x ^= x >> 15;
            return (x & 0xFFFF) / 65535f;
        }
    }
}
