using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace CuuThien.Core
{
    /// <summary>
    /// Single source of truth for the Dark Xianxia 3D Art Bible palette & URP Lit materials
    /// of "Cửu Thiên Nghịch Mệnh" (Canon 1.0). No Default-Material or raw Color literals outside this class.
    /// </summary>
    public static class CuuThienPalette
    {
        public static readonly Color FloorStone      = Hex("#232933");
        public static readonly Color FloorPath       = Hex("#2F3744");
        public static readonly Color WallTimber      = Hex("#3A2D28");
        public static readonly Color RoofTile        = Hex("#1C222B");
        public static readonly Color HeroPrimary     = Hex("#D8CFC2");
        public static readonly Color HeroSecondary   = Hex("#243447");
        public static readonly Color HeroSkin        = Hex("#EED5C0");
        public static readonly Color PropJade        = Hex("#2E4A3E");
        public static readonly Color RiverSpirit     = Hex("#237E8A");
        public static readonly Color ShadowMist      = Hex("#101624");
        public static readonly Color MoonKeyLight    = Hex("#B8D0EC");
        public static readonly Color AmbientSky      = Hex("#1A2740");
        public static readonly Color AmbientEquator  = Hex("#242D3D");
        public static readonly Color AmbientGround   = Hex("#1D1816");
        public static readonly Color AccentGold      = Hex("#F2AE30");
        public static readonly Color AccentCrimson   = Hex("#D9323B");
        public static readonly Color AccentCyan      = Hex("#49D4E8");
        public static readonly Color NpcToVanNinh    = Hex("#88B8D8");
        public static readonly Color NpcLacVoTran    = Hex("#5B5368");
        public static readonly Color EnemyRobe       = Hex("#4A1E28");
        public static readonly Color BossArmor       = Hex("#1B1422");

        // UI Palette
        public static readonly Color UiPanelBg       = new(0.07f, 0.09f, 0.14f, 0.92f);
        public static readonly Color UiOverlayDim    = new(0.03f, 0.04f, 0.08f, 0.78f);
        public static readonly Color UiButtonBg      = new(0.13f, 0.16f, 0.24f, 0.96f);
        public static readonly Color UiTextPrimary   = Hex("#EFE7DA");
        public static readonly Color UiTextMuted     = Hex("#A6B4C8");
        public static readonly Color UiBarHp         = Hex("#C9343C");
        public static readonly Color UiBarMp         = Hex("#2D7CC9");
        public static readonly Color UiBarQi         = Hex("#E8A82A");

        private static readonly Dictionary<string, Material> MaterialCache = new();
        private static Material _baseLitMaterial;
        private static Material _baseAlphaLitMaterial;

        public static void SetBaseLitMaterial(Material mat) => _baseLitMaterial = mat;
        public static void SetBaseAlphaLitMaterial(Material mat) => _baseAlphaLitMaterial = mat;

        public static Color Hex(string hex)
        {
            ColorUtility.TryParseHtmlString(hex, out Color c);
            return c;
        }

        public static Material GetLitMaterial(
            string key,
            Color color,
            float smoothness = 0.14f,
            float metallic = 0.04f,
            Color? emission = null,
            float emissionIntensity = 1.6f,
            ProceduralTexKind texKind = ProceduralTexKind.None,
            float uvScale = 1f,
            float bumpScale = 1.0f,
            bool alphaCutout = false)
        {
            if (MaterialCache.TryGetValue(key, out Material cached) && cached != null)
                return cached;

            Material mat;
            Material srcBase = alphaCutout && _baseAlphaLitMaterial != null ? _baseAlphaLitMaterial : _baseLitMaterial;
            if (srcBase != null)
            {
                mat = new Material(srcBase) { name = "Mat_" + key };
            }
            else
            {
                Shader sh = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Sprites/Default");
                mat = new Material(sh) { name = "Mat_" + key };
            }

            mat.SetColor("_BaseColor", color);
            if (mat.HasProperty("_Color")) mat.SetColor("_Color", color);
            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", smoothness);
            if (mat.HasProperty("_Metallic")) mat.SetFloat("_Metallic", metallic);

            if (texKind != ProceduralTexKind.None)
            {
                var set = ProceduralPbrTextures.Get(texKind);
                if (set.Albedo != null && mat.HasProperty("_BaseMap"))
                {
                    mat.SetTexture("_BaseMap", set.Albedo);
                    mat.SetTextureScale("_BaseMap", new Vector2(uvScale, uvScale));
                }
                if (set.Normal != null && mat.HasProperty("_BumpMap"))
                {
                    mat.EnableKeyword("_NORMALMAP");
                    mat.SetTexture("_BumpMap", set.Normal);
                    mat.SetTextureScale("_BumpMap", new Vector2(uvScale, uvScale));
                    if (mat.HasProperty("_BumpScale")) mat.SetFloat("_BumpScale", bumpScale);
                }
            }

            if (alphaCutout && mat.HasProperty("_AlphaClip"))
            {
                mat.EnableKeyword("_ALPHATEST_ON");
                mat.SetFloat("_AlphaClip", 1f);
                if (mat.HasProperty("_Cutoff")) mat.SetFloat("_Cutoff", 0.36f);
                mat.SetInt("_Cull", 0);
            }

            if (emission.HasValue && mat.HasProperty("_EmissionColor"))
            {
                mat.EnableKeyword("_EMISSION");
                mat.SetColor("_EmissionColor", emission.Value * emissionIntensity);
            }

            MaterialCache[key] = mat;
            return mat;
        }

        public static Material GetLitMaterialTiled(
            string key,
            Color color,
            ProceduralTexKind texKind,
            Vector2 uvTiling,
            float smoothness = 0.10f,
            float metallic = 0.04f,
            float bumpScale = 1.15f,
            Color? emission = null,
            float emissionIntensity = 1.2f)
        {
            var mat = GetLitMaterial(key, color, smoothness, metallic, emission, emissionIntensity, texKind, 1f, bumpScale);
            if (mat.HasProperty("_BaseMap")) mat.SetTextureScale("_BaseMap", uvTiling);
            if (mat.HasProperty("_BumpMap")) mat.SetTextureScale("_BumpMap", uvTiling);
            return mat;
        }

        public static void ClearCache()
        {
            MaterialCache.Clear();
            ProceduralPbrTextures.ClearCache();
        }
    }
}
