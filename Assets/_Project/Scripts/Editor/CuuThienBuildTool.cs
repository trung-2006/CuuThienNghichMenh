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
        private const string PanelSettingsPath = "Assets/_Project/Settings/CuuThienPanelSettings.asset";
        private const string DefaultThemePath = "Assets/UI Toolkit/UnityThemes/UnityDefaultRuntimeTheme.tss";
        private const string VolumeProfilePath = "Assets/_Project/Settings/DarkXianxiaVolume.asset";
        private const string BaseLitMatPath = "Assets/_Project/Settings/CuuThienBaseLit.mat";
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

            // 2. Dark Xianxia URP Global Volume Profile (craft-game-floors scene-lighting.md)
            VolumeProfile vp = AssetDatabase.LoadAssetAtPath<VolumeProfile>(VolumeProfilePath);
            if (vp == null)
            {
                vp = ScriptableObject.CreateInstance<VolumeProfile>();
                AssetDatabase.CreateAsset(vp, VolumeProfilePath);

                var tone = vp.Add<Tonemapping>(true);
                tone.mode.overrideState = true;
                tone.mode.value = TonemappingMode.ACES;

                var bloom = vp.Add<Bloom>(true);
                bloom.threshold.overrideState = true;
                bloom.threshold.value = 1.05f;
                bloom.intensity.overrideState = true;
                bloom.intensity.value = 0.42f;

                var vig = vp.Add<Vignette>(true);
                vig.intensity.overrideState = true;
                vig.intensity.value = 0.24f;

                var ca = vp.Add<ColorAdjustments>(true);
                ca.saturation.overrideState = true;
                ca.saturation.value = 8f;
                ca.contrast.overrideState = true;
                ca.contrast.value = 6f;

                EditorUtility.SetDirty(vp);
            }

            // 2b. Create serialized URP Lit base material so Unity never strips URP/Lit shader in builds
            Material baseLit = AssetDatabase.LoadAssetAtPath<Material>(BaseLitMatPath);
            if (baseLit == null)
            {
                Shader litShader = Shader.Find("Universal Render Pipeline/Lit");
                baseLit = new Material(litShader);
                baseLit.SetColor("_BaseColor", CuuThienPalette.FloorStone);
                AssetDatabase.CreateAsset(baseLit, BaseLitMatPath);
            }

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
            baseParticle = AssetDatabase.LoadAssetAtPath<Material>(BaseParticleMatPath);
            if (ps == null) throw new Exception("Failed to reload PanelSettings after NewScene.");

            // Dark Xianxia Atmosphere: Gradient Ambient + Palette-tinted Night Fog (no default skybox gray!)
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = CuuThienPalette.AmbientSky;
            RenderSettings.ambientEquatorColor = CuuThienPalette.AmbientEquator;
            RenderSettings.ambientGroundColor = CuuThienPalette.AmbientGround;
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = CuuThienPalette.ShadowMist;
            RenderSettings.fogDensity = 0.014f;
            RenderSettings.skybox = null;

            // Cool Moonlight Key Light (42° elevation angled across play axis, soft shadows)
            var sunGo = new GameObject("Moonlight Key Light");
            sunGo.transform.rotation = Quaternion.Euler(42f, -35f, 0f);
            var sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = CuuThienPalette.MoonKeyLight;
            sun.intensity = 1.25f;
            sun.shadows = LightShadows.Soft;

            // Main Camera (3D Perspective FOV 55, Post-Processing enabled, solid night sky clear)
            var camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            camGo.transform.position = new Vector3(0f, 3.2f, -20f);
            var cam = camGo.AddComponent<Camera>();
            cam.fieldOfView = 55f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = CuuThienPalette.ShadowMist;
            camGo.AddComponent<AudioListener>();
            var uac = camGo.AddComponent<UniversalAdditionalCameraData>();
            uac.renderPostProcessing = true;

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
