using UnityEngine;
using CuuThien.Core;
using CuuThien.VFX;

namespace CuuThien.Player
{
    /// <summary>
    /// Plug-and-play Full-3D External Model Auto-Loader (.fbx / .glb / Prefab) for "Cửu Thiên Nghịch Mệnh".
    /// Drop exported 3D models from Meshy / Tripo3D / Blender into:
    ///   - Assets/Resources/Models3D/Heroes/Hero_<Role>_<Nam|Nu>.fbx (or .glb)
    ///   - Assets/Resources/Models3D/NPCs/NPC_ToVanNinh.fbx, NPC_LacVoTran.fbx, ...
    ///   - Assets/Resources/Models3D/Monsters/Mob_MaThuTrucLam.fbx, Boss_ThuLinhHuyenThien.fbx, ...
    /// Automatically normalizes scale to real-world meters, grounds feet at y=0, hooks Animator + VFX.
    /// </summary>
    public static class ExternalModelLoader3D
    {
        public static string GetHeroModelId(CombatRole role, bool isFemale)
        {
            string roleKey = role switch
            {
                CombatRole.KiemTu => "KiemTu",
                CombatRole.DaoTu  => "DaoTu",
                CombatRole.PhapTu => "PhapTu",
                CombatRole.TheTu  => "TheTu",
                _                 => "LinhTu"
            };
            return $"Hero_{roleKey}_{(isFemale ? "Nu" : "Nam")}";
        }

        public static bool TryBuildExternalHeroRig(Transform parent, bool isFemale, CombatRole role, out CultivatorRigRefs refs)
        {
            refs = default;
            string modelId = GetHeroModelId(role, isFemale);
            GameObject prefab = Resources.Load<GameObject>("Models3D/Heroes/" + modelId);
            if (prefab == null) return false;

            Transform existing = parent.Find("CultivatorRig");
            if (existing != null) Object.Destroy(existing.gameObject);

            refs.RigRoot = new GameObject("CultivatorRig").transform;
            refs.RigRoot.SetParent(parent, false);
            refs.IsExternalModel = true;

            GameObject instance = Object.Instantiate(prefab, refs.RigRoot);
            instance.name = modelId + "_3DMesh";
            NormalizeBoundsToHeight(instance.transform, isFemale ? 1.76f : 1.85f);

            refs.ExternalModelRoot = instance.transform;
            refs.ExternalAnimator = instance.GetComponentInChildren<Animator>();

            // Attach floating Role Back Ornament & Weapon Trail onto the imported 3D hero so all VFX shine!
            Color roleAccent = SkillVfxManager3D.GetRoleColor(role);
            var matGold = CuuThienPalette.GetLitMaterial("CharGold", CuuThienPalette.AccentGold, 0.70f, 0.65f, CuuThienPalette.AccentGold, 0.7f);
            var matGlow = CuuThienPalette.GetLitMaterial($"CharGlow_{role}", roleAccent, 0.85f, 0.45f, roleAccent, 2.2f);

            refs.BackOrnament = new GameObject("BackOrnament").transform;
            refs.BackOrnament.SetParent(refs.RigRoot, false);
            refs.BackOrnament.localPosition = new Vector3(0f, 1.55f, -0.68f);
            CharacterRig3DBuilder.BuildBackOrnamentPublic(role, refs.BackOrnament, matGold, matGlow);

            // Attach a weapon trail emitter to right hand bone if Humanoid rigged, else right-side anchor
            Transform handAnchor = null;
            if (refs.ExternalAnimator != null && refs.ExternalAnimator.isHuman)
                handAnchor = refs.ExternalAnimator.GetBoneTransform(HumanBodyBones.RightHand);

            refs.WeaponRoot = new GameObject("ExternalTrailAnchor").transform;
            refs.WeaponRoot.SetParent(handAnchor != null ? handAnchor : refs.RigRoot, false);
            refs.WeaponRoot.localPosition = handAnchor != null ? new Vector3(0f, 0f, 0.9f) : new Vector3(0.55f, 1.15f, 0.85f);
            refs.WeaponTrail = CharacterRig3DBuilder.AttachWeaponTrailPublic(refs.WeaponRoot, roleAccent);

            return true;
        }

        public static GameObject TrySpawnExternalUnit(Transform parent, string resourceSubPath, float targetHeight, out Renderer primaryRenderer)
        {
            primaryRenderer = null;
            GameObject prefab = Resources.Load<GameObject>("Models3D/" + resourceSubPath);
            if (prefab == null) return null;

            GameObject instance = Object.Instantiate(prefab, parent);
            instance.name = "ExternalMesh_" + resourceSubPath.Replace("/", "_");
            NormalizeBoundsToHeight(instance.transform, targetHeight);
            primaryRenderer = instance.GetComponentInChildren<Renderer>();
            return instance;
        }

        /// <summary>
        /// Auto-scales any imported Meshy / Tripo3D / Blender FBX/GLB mesh to targetHeight (meters)
        /// and grounds its lowest point cleanly at local y = 0.
        /// </summary>
        public static void NormalizeBoundsToHeight(Transform modelRoot, float targetHeight)
        {
            modelRoot.localPosition = Vector3.zero;
            modelRoot.localRotation = Quaternion.identity;
            modelRoot.localScale = Vector3.one;

            Renderer[] renderers = modelRoot.GetComponentsInChildren<Renderer>();
            if (renderers == null || renderers.Length == 0) return;

            Bounds b = renderers[0].bounds;
            for (int i = 1; i < renderers.Length; i++)
                b.Encapsulate(renderers[i].bounds);

            if (b.size.y > 0.001f)
            {
                float scale = targetHeight / b.size.y;
                modelRoot.localScale = Vector3.one * scale;
            }

            // Recompute bounds after scaling to place feet flush at y = 0 and centered in X/Z
            b = renderers[0].bounds;
            for (int i = 1; i < renderers.Length; i++)
                b.Encapsulate(renderers[i].bounds);

            Vector3 parentPos = modelRoot.parent != null ? modelRoot.parent.position : Vector3.zero;
            Vector3 worldOffset = new(parentPos.x - b.center.x, parentPos.y - b.min.y, parentPos.z - b.center.z);
            modelRoot.position += worldOffset;
        }
    }
}
