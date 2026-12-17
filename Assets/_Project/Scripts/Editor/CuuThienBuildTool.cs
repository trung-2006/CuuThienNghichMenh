using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.SceneManagement;
using UnityEngine.UIElements;
using CuuThien.Core;
using CuuThien.World;
using CuuThien.UI;

namespace CuuThien.Editor
{
    /// <summary>
    /// Batchmode Scene & WebGL/PC Builder for "Cửu Thiên Nghịch Mệnh" (Unity 6.7 URP 3D).
    /// Applies Dark Xianxia 3D Scene Lighting (craft-game-floors: cool moonlight key, gradient ambient,
    /// palette fog, ACES/Bloom/Vignette/ColorAdjustments Global Volume, camera HDR + Post-Processing)
    /// and wires PanelSettings + Vietnamese font cleanly after NewScene().
    /// </summary>
    public static class CuuThienBuildTool
    {
        private const string ScenePath = "Assets/_Project/Scenes/ThanhVanTran.unity";
        private const string Scene2DPath = "Assets/_Project/Scenes/ThanhVanTran2D.unity";
        private const string Map2DPath = "Assets/_Project/Art/Maps/Map_ThanhVanTran_2D.jpg";
        private const string PanelSettingsPath = "Assets/_Project/Settings/CuuThienPanelSettings.asset";
        private const string DefaultThemePath = "Assets/UI Toolkit/UnityThemes/UnityDefaultRuntimeTheme.tss";
        private const string VolumeProfilePath = "Assets/_Project/Settings/DarkXianxiaVolume.asset";
        private const string BaseLitMatPath = "Assets/_Project/Settings/CuuThienBaseLit.mat";
        private const string BaseAlphaLitMatPath = "Assets/_Project/Settings/CuuThienAlphaLit.mat";
        private const string BaseParticleMatPath = "Assets/_Project/Settings/CuuThienBaseParticle.mat";
        private const string VnFontPath = "Assets/_Project/Art/UI/Fonts/CuuThienVN.ttf";
        private const string PcOutputExe = "Builds/PC/CuuThienNghichMenh.exe";
        private const string WebGlOutputDir = "Builds/WebGL";

        public static void SetupThanhVanTranScene()
        {
            EnsureInputBothEnabled();

            Directory.CreateDirectory("Assets/_Project/Settings");
            Directory.CreateDirectory("Assets/_Project/Scenes");

            // 1. PanelSettings with UnityDefaultRuntimeTheme.tss
            PanelSettings ps = AssetDatabase.LoadAssetAtPath<PanelSettings>(PanelSettingsPath);
            if (ps == null)
            {
                ps = ScriptableObject.CreateInstance<PanelSettings>();
                AssetDatabase.CreateAsset(ps, PanelSettingsPath);
            }
            ps.scaleMode = PanelScaleMode.ScaleWithScreenSize;
            ps.referenceResolution = new Vector2Int(1280, 720);
            ps.screenMatchMode = PanelScreenMatchMode.MatchWidthOrHeight;
            ps.match = 0.5f;

            // Locate default runtime theme if present
            string[] themeGuids = AssetDatabase.FindAssets("UnityDefaultRuntimeTheme t:ThemeStyleSheet");
            if (themeGuids.Length > 0)
                ps.themeStyleSheet = AssetDatabase.LoadAssetAtPath<ThemeStyleSheet>(AssetDatabase.GUIDToAssetPath(themeGuids[0]));
            EditorUtility.SetDirty(ps);

            // 2. Dark Xianxia URP Global Volume Profile (re-authored cleanly for cinematic tone & zero plastic glare)
            VolumeProfile vp = AssetDatabase.LoadAssetAtPath<VolumeProfile>(VolumeProfilePath);
            if (vp == null)
            {
                vp = ScriptableObject.CreateInstance<VolumeProfile>();
                AssetDatabase.CreateAsset(vp, VolumeProfilePath);
            }
            vp.components.Clear();
            var tone = vp.Add<Tonemapping>(true);
            tone.mode.overrideState = true;
            tone.mode.value = TonemappingMode.ACES;

            var bloom = vp.Add<Bloom>(true);
            bloom.threshold.overrideState = true;
            bloom.threshold.value = 1.18f;
            bloom.intensity.overrideState = true;
            bloom.intensity.value = 0.28f;
            bloom.scatter.overrideState = true;
            bloom.scatter.value = 0.65f;

            var vig = vp.Add<Vignette>(true);
            vig.intensity.overrideState = true;
            vig.intensity.value = 0.28f;
            vig.smoothness.overrideState = true;
            vig.smoothness.value = 0.45f;

            var ca = vp.Add<ColorAdjustments>(true);
            ca.postExposure.overrideState = true;
            ca.postExposure.value = 0.08f;
            ca.saturation.overrideState = true;
            ca.saturation.value = 6f;
            ca.contrast.overrideState = true;
            ca.contrast.value = 12f;
            EditorUtility.SetDirty(vp);

            // 2b. Create serialized URP Lit base materials (Opaque + AlphaCutout) so URP preserves _NORMALMAP + _ALPHATEST_ON + _EMISSION
            Material baseLit = AssetDatabase.LoadAssetAtPath<Material>(BaseLitMatPath);
            if (baseLit == null)
            {
                Shader litShader = Shader.Find("Universal Render Pipeline/Lit");
                baseLit = new Material(litShader);
                AssetDatabase.CreateAsset(baseLit, BaseLitMatPath);
            }
            baseLit.SetColor("_BaseColor", CuuThienPalette.FloorStone);
            baseLit.SetFloat("_Smoothness", 0.14f);
            baseLit.EnableKeyword("_NORMALMAP");
            baseLit.EnableKeyword("_EMISSION");
            baseLit.DisableKeyword("_ALPHATEST_ON");
            EditorUtility.SetDirty(baseLit);

            Material baseAlphaLit = AssetDatabase.LoadAssetAtPath<Material>(BaseAlphaLitMatPath);
            if (baseAlphaLit == null)
            {
                Shader litShader = Shader.Find("Universal Render Pipeline/Lit");
                baseAlphaLit = new Material(litShader);
                AssetDatabase.CreateAsset(baseAlphaLit, BaseAlphaLitMatPath);
            }
            baseAlphaLit.SetColor("_BaseColor", CuuThienPalette.PropJade);
            baseAlphaLit.SetFloat("_Smoothness", 0.08f);
            baseAlphaLit.SetFloat("_AlphaClip", 1f);
            baseAlphaLit.SetFloat("_Cutoff", 0.36f);
            baseAlphaLit.EnableKeyword("_NORMALMAP");
            baseAlphaLit.EnableKeyword("_ALPHATEST_ON");
            EditorUtility.SetDirty(baseAlphaLit);

            Material baseParticle = AssetDatabase.LoadAssetAtPath<Material>(BaseParticleMatPath);
            if (baseParticle == null)
            {
                baseParticle = new Material(Shader.Find("Sprites/Default"));
                AssetDatabase.CreateAsset(baseParticle, BaseParticleMatPath);
            }

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            // 3. Create fresh URP 3D Scene FIRST, then reload assets (prevents NewScene unloading!)
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            ps = AssetDatabase.LoadAssetAtPath<PanelSettings>(PanelSettingsPath);
            vp = AssetDatabase.LoadAssetAtPath<VolumeProfile>(VolumeProfilePath);
            baseLit = AssetDatabase.LoadAssetAtPath<Material>(BaseLitMatPath);
            baseAlphaLit = AssetDatabase.LoadAssetAtPath<Material>(BaseAlphaLitMatPath);
            baseParticle = AssetDatabase.LoadAssetAtPath<Material>(BaseParticleMatPath);
            if (ps == null) throw new Exception("Failed to reload PanelSettings after NewScene.");

            // Deep Atmospheric Dark Xianxia Night Sky & Fog (cinematic depth, zero grey plastic washout)
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.10f, 0.14f, 0.24f, 1f);
            RenderSettings.ambientEquatorColor = new Color(0.11f, 0.14f, 0.20f, 1f);
            RenderSettings.ambientGroundColor = new Color(0.06f, 0.05f, 0.05f, 1f);
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = new Color(0.055f, 0.078f, 0.125f, 1f);
            RenderSettings.fogDensity = 0.0115f;
            RenderSettings.skybox = null;

            // Cool Silver Moonlight Key Light (40° elevation angled across courtyard for crisp architectural depth)
            var sunGo = new GameObject("Moonlight Key Light");
            sunGo.transform.rotation = Quaternion.Euler(40f, -38f, 0f);
            var sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(0.68f, 0.78f, 0.94f, 1f);
            sun.intensity = 1.10f;
            sun.shadows = LightShadows.Soft;

            // Main Camera (3D Perspective FOV 55, Post-Processing enabled, MSAA enabled, solid night sky clear)
            var camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            camGo.transform.position = new Vector3(0f, 3.2f, -20f);
            var cam = camGo.AddComponent<Camera>();
            cam.fieldOfView = 55f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.045f, 0.065f, 0.11f, 1f);
            cam.allowMSAA = true;
            camGo.AddComponent<AudioListener>();
            var uac = camGo.AddComponent<UniversalAdditionalCameraData>();
            uac.renderPostProcessing = true;
            uac.antialiasing = AntialiasingMode.SubpixelMorphologicalAntiAliasing;
            uac.antialiasingQuality = AntialiasingQuality.High;

            // Global Volume
            var volGo = new GameObject("Global Volume");
            var vol = volGo.AddComponent<Volume>();
            vol.isGlobal = true;
            vol.sharedProfile = vp;

            // Vertical Slice World Bootstrap ("Thanh Vân Trấn – Huyết Ấn Thanh Vân")
            var worldGo = new GameObject("ThanhVanTranWorld");
            var worldComp = worldGo.AddComponent<ThanhVanTranWorld>();
            var wSo = new SerializedObject(worldComp);
            wSo.FindProperty("baseLitMaterial").objectReferenceValue = baseLit;
            wSo.FindProperty("baseAlphaLitMaterial").objectReferenceValue = baseAlphaLit;
            wSo.FindProperty("baseParticleMaterial").objectReferenceValue = baseParticle;
            wSo.ApplyModifiedPropertiesWithoutUndo();

            // UI Toolkit HUD + Vietnamese Font
            var uiGo = new GameObject("CuuThienHUD");
            var uiDoc = uiGo.AddComponent<UIDocument>();
            var uiDocSo = new SerializedObject(uiDoc);
            uiDocSo.FindProperty("m_PanelSettings").objectReferenceValue = ps;
            uiDocSo.ApplyModifiedPropertiesWithoutUndo();

            var runtimeUi = uiGo.AddComponent<CuuThienRuntimeUI>();
            var vnFont = AssetDatabase.LoadAssetAtPath<Font>(VnFontPath);
            var uSo = new SerializedObject(runtimeUi);
            uSo.FindProperty("fallbackPanelSettings").objectReferenceValue = ps;
            if (vnFont != null) uSo.FindProperty("vietnameseFont").objectReferenceValue = vnFont;
            uSo.ApplyModifiedPropertiesWithoutUndo();

            EditorSceneManager.SaveScene(scene, ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
            AssetDatabase.SaveAssets();

            Debug.Log($"[CuuThienBuildTool] Saved 3D Vertical Slice scene: {ScenePath}");
        }

        [MenuItem("CuuThien/2D WebGL/Setup Thanh Van Tran 2D Scene")]
        public static void SetupThanhVanTran2DScene()
        {
            EnsureInputBothEnabled();
            Directory.CreateDirectory("Assets/_Project/Settings");
            Directory.CreateDirectory("Assets/_Project/Scenes");

            // 1. Configure Painted 2D Map Sprite (exact 24 world units wide)
            var mapImporter = AssetImporter.GetAtPath(Map2DPath) as TextureImporter;
            if (mapImporter != null)
            {
                var texTmp = AssetDatabase.LoadAssetAtPath<Texture2D>(Map2DPath);
                float ppu = texTmp != null ? Mathf.Max(1f, texTmp.width / 24f) : 42.6667f;
                mapImporter.textureType = TextureImporterType.Sprite;
                mapImporter.spriteImportMode = SpriteImportMode.Single;
                mapImporter.spritePixelsPerUnit = ppu;
                mapImporter.maxTextureSize = 2048;
                mapImporter.alphaIsTransparency = false;
                mapImporter.mipmapEnabled = false;
                mapImporter.filterMode = FilterMode.Bilinear;
                mapImporter.SaveAndReimport();
            }

            // 1b. Ensure all crisp painted UI icons & 2D sprites import with clean RGBA transparency & zero mip blur
            AssetDatabase.Refresh();
            foreach (string folder in new[] { "Assets/Resources/UI", "Assets/Resources/CharacterSprites" })
            {
                if (!Directory.Exists(folder)) continue;
                foreach (string file in Directory.GetFiles(folder, "*.png"))
                {
                    string assetPath = file.Replace('\\', '/');
                    var ti = AssetImporter.GetAtPath(assetPath) as TextureImporter;
                    if (ti == null) continue;
                    bool changed = false;
                    if (ti.textureType != TextureImporterType.Default) { ti.textureType = TextureImporterType.Default; changed = true; }
                    if (!ti.alphaIsTransparency) { ti.alphaIsTransparency = true; changed = true; }
                    if (ti.mipmapEnabled) { ti.mipmapEnabled = false; changed = true; }
                    if (ti.wrapMode != TextureWrapMode.Clamp) { ti.wrapMode = TextureWrapMode.Clamp; changed = true; }
                    if (ti.filterMode != FilterMode.Bilinear) { ti.filterMode = FilterMode.Bilinear; changed = true; }
                    if (changed) ti.SaveAndReimport();
                }
            }

            // 2. PanelSettings with UnityDefaultRuntimeTheme.tss
            PanelSettings ps = AssetDatabase.LoadAssetAtPath<PanelSettings>(PanelSettingsPath);
            if (ps == null)
            {
                ps = ScriptableObject.CreateInstance<PanelSettings>();
                AssetDatabase.CreateAsset(ps, PanelSettingsPath);
            }
            ps.scaleMode = PanelScaleMode.ScaleWithScreenSize;
            ps.referenceResolution = new Vector2Int(1280, 720);
            ps.screenMatchMode = PanelScreenMatchMode.MatchWidthOrHeight;
            ps.match = 0.5f;
            string[] themeGuids = AssetDatabase.FindAssets("UnityDefaultRuntimeTheme t:ThemeStyleSheet");
            if (themeGuids.Length > 0)
                ps.themeStyleSheet = AssetDatabase.LoadAssetAtPath<ThemeStyleSheet>(AssetDatabase.GUIDToAssetPath(themeGuids[0]));
            EditorUtility.SetDirty(ps);

            // 3. VolumeProfile + Sprite base material
            VolumeProfile vp = AssetDatabase.LoadAssetAtPath<VolumeProfile>(VolumeProfilePath);
            if (vp == null)
            {
                vp = ScriptableObject.CreateInstance<VolumeProfile>();
                AssetDatabase.CreateAsset(vp, VolumeProfilePath);
            }
            vp.components.Clear();
            var tone = vp.Add<Tonemapping>(true); tone.mode.overrideState = true; tone.mode.value = TonemappingMode.ACES;
            var bloom = vp.Add<Bloom>(true); bloom.threshold.overrideState = true; bloom.threshold.value = 1.05f; bloom.intensity.overrideState = true; bloom.intensity.value = 0.35f;
            var vig = vp.Add<Vignette>(true); vig.intensity.overrideState = true; vig.intensity.value = 0.20f;
            EditorUtility.SetDirty(vp);

            Material baseParticle = AssetDatabase.LoadAssetAtPath<Material>(BaseParticleMatPath);
            if (baseParticle == null)
            {
                baseParticle = new Material(Shader.Find("Sprites/Default"));
                AssetDatabase.CreateAsset(baseParticle, BaseParticleMatPath);
            }

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            // 4. Create fresh 2D Scene FIRST, then reload serialized assets
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            ps = AssetDatabase.LoadAssetAtPath<PanelSettings>(PanelSettingsPath);
            vp = AssetDatabase.LoadAssetAtPath<VolumeProfile>(VolumeProfilePath);
            baseParticle = AssetDatabase.LoadAssetAtPath<Material>(BaseParticleMatPath);
            Sprite mapSpr = AssetDatabase.LoadAssetAtPath<Sprite>(Map2DPath);

            RenderSettings.ambientMode = AmbientMode.Flat;
            RenderSettings.ambientLight = Color.white;
            RenderSettings.fog = false;
            RenderSettings.skybox = null;

            var camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            camGo.transform.position = new Vector3(0f, -14.6f, -10f);
            var cam = camGo.AddComponent<Camera>();
            cam.orthographic = true;
            cam.orthographicSize = 3.15f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.03f, 0.045f, 0.08f, 1f);
            camGo.AddComponent<AudioListener>();
            var uac = camGo.AddComponent<UniversalAdditionalCameraData>();
            uac.renderPostProcessing = true;

            var volGo = new GameObject("Global Volume");
            var vol = volGo.AddComponent<Volume>();
            vol.isGlobal = true;
            vol.sharedProfile = vp;

            var worldGo = new GameObject("ThanhVanTran2DWorld");
            var world2D = worldGo.AddComponent<ThanhVanTran2DWorld>();
            var wSo = new SerializedObject(world2D);
            if (mapSpr != null) wSo.FindProperty("mapSprite").objectReferenceValue = mapSpr;
            wSo.FindProperty("baseSpriteMaterial").objectReferenceValue = baseParticle;
            wSo.ApplyModifiedPropertiesWithoutUndo();

            var uiGo = new GameObject("CuuThienHUD");
            var uiDoc = uiGo.AddComponent<UIDocument>();
            var uiDocSo = new SerializedObject(uiDoc);
            uiDocSo.FindProperty("m_PanelSettings").objectReferenceValue = ps;
            uiDocSo.ApplyModifiedPropertiesWithoutUndo();

            var runtimeUi = uiGo.AddComponent<CuuThienRuntimeUI>();
            var vnFont = AssetDatabase.LoadAssetAtPath<Font>(VnFontPath);
            var uSo = new SerializedObject(runtimeUi);
            uSo.FindProperty("fallbackPanelSettings").objectReferenceValue = ps;
            if (vnFont != null) uSo.FindProperty("vietnameseFont").objectReferenceValue = vnFont;
            uSo.ApplyModifiedPropertiesWithoutUndo();

            EditorSceneManager.SaveScene(scene, Scene2DPath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(Scene2DPath, true) };
            AssetDatabase.SaveAssets();

            Debug.Log($"[CuuThienBuildTool] Saved 2D Painted World Scene: {Scene2DPath} (map={mapSpr != null})");
        }

        [MenuItem("CuuThien/2D WebGL/Setup 2D Scene & Build WebGL")]
        public static void Setup2DAndBuildWebGL()
        {
            SetupThanhVanTran2DScene();
            BuildWebGL2D();
        }

        public static void BuildWebGL2D()
        {
            PlayerSettings.productName = "Cuu Thien Nghich Menh 2D";
            PlayerSettings.companyName = "CuuThienStudio";
            PlayerSettings.runInBackground = true;
            PlayerSettings.stripEngineCode = true;
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip;
            PlayerSettings.WebGL.decompressionFallback = false;
            PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.ExplicitlyThrownExceptionsOnly;
            PlayerSettings.WebGL.nameFilesAsHashes = false;

            if (!EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.WebGL, BuildTarget.WebGL))
                throw new Exception("Failed to switch build target to WebGL.");

            Directory.CreateDirectory(WebGlOutputDir);
            var options = new BuildPlayerOptions
            {
                scenes = new[] { Scene2DPath },
                locationPathName = WebGlOutputDir,
                target = BuildTarget.WebGL,
                options = BuildOptions.None
            };

            BuildReport report = BuildPipeline.BuildPlayer(options);
            BuildSummary summary = report.summary;
            Debug.Log($"[CuuThienBuildTool] 2D WebGL Build: {summary.result} | Size: {summary.totalSize / (1024f * 1024f):0.00} MB | Errors: {summary.totalErrors}");
            if (summary.result != BuildResult.Succeeded)
                throw new Exception($"2D WebGL Build failed with {summary.totalErrors} errors.");
        }

        public static void SetupAndBuildWindowsPC()
        {
            SetupThanhVanTranScene();
            BuildWindowsPC();
        }

        public static void BuildWindowsPC()
        {
            PlayerSettings.productName = "Cuu Thien Nghich Menh";
            PlayerSettings.companyName = "CuuThienStudio";
            PlayerSettings.runInBackground = true;
            PlayerSettings.fullScreenMode = FullScreenMode.Windowed;
            PlayerSettings.defaultScreenWidth = 1280;
            PlayerSettings.defaultScreenHeight = 720;

            Directory.CreateDirectory("Builds/PC");
            var options = new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = PcOutputExe,
                target = BuildTarget.StandaloneWindows64,
                options = BuildOptions.None
            };

            BuildReport report = BuildPipeline.BuildPlayer(options);
            BuildSummary summary = report.summary;
            Debug.Log($"[CuuThienBuildTool] PC 64-bit Build: {summary.result} | Size: {summary.totalSize / (1024f * 1024f):0.2f} MB | Errors: {summary.totalErrors}");
            if (summary.result != BuildResult.Succeeded)
                throw new Exception($"PC Build failed with {summary.totalErrors} errors.");
        }

        public static void BuildWebGL()
        {
            PlayerSettings.productName = "Cuu Thien Nghich Menh";
            PlayerSettings.companyName = "CuuThienStudio";
            PlayerSettings.runInBackground = true;
            PlayerSettings.stripEngineCode = true;
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip;
            PlayerSettings.WebGL.decompressionFallback = false;
            PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.ExplicitlyThrownExceptionsOnly;
            PlayerSettings.WebGL.nameFilesAsHashes = false;

            if (!EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.WebGL, BuildTarget.WebGL))
                throw new Exception("Failed to switch build target to WebGL.");

            Directory.CreateDirectory(WebGlOutputDir);
            var options = new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = WebGlOutputDir,
                target = BuildTarget.WebGL,
                options = BuildOptions.None
            };

            BuildReport report = BuildPipeline.BuildPlayer(options);
            BuildSummary summary = report.summary;
            Debug.Log($"[CuuThienBuildTool] 3D WebGL Build: {summary.result} | Size: {summary.totalSize / (1024f * 1024f):0.2f} MB | Errors: {summary.totalErrors}");
            if (summary.result != BuildResult.Succeeded)
                throw new Exception($"WebGL Build failed with {summary.totalErrors} errors.");
        }

        private static void EnsureInputBothEnabled()
        {
            UnityEngine.Object[] assets = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset");
            if (assets == null || assets.Length == 0) return;
            var so = new SerializedObject(assets[0]);
            var prop = so.FindProperty("activeInputHandler");
            if (prop != null && prop.intValue != 2)
            {
                prop.intValue = 2; // Both Input System & Legacy Input Manager
                so.ApplyModifiedPropertiesWithoutUndo();
            }
        }
    }
}
