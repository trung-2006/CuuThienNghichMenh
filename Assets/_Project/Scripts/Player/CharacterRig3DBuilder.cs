using UnityEngine;
using CuuThien.Core;
using CuuThien.VFX;

namespace CuuThien.Player
{
    public struct CultivatorRigRefs
    {
        public Transform RigRoot;
        public Transform Torso;
        public Transform Head;
        public Transform ArmL;
        public Transform ArmR;
        public Transform LegL;
        public Transform LegR;
        public Transform Cape;
        public Transform BackOrnament; // Orbiting 3 Flying Swords / Dharma Halo / Spirit Orb
        public Transform WeaponRoot;
        public TrailRenderer WeaponTrail;
        public bool IsExternalModel;
        public Transform ExternalModelRoot;
        public Animator ExternalAnimator;
        public BillboardCharacter3D Billboard;
    }

    /// <summary>
    /// Builds an articulated, stylized 3D Dark Xianxia Cultivator silhouette for Male/Female
    /// and all 5 Combat Roles (Kiếm Tu, Đao Tu, Pháp Tu, Thể Tu, Linh Tu) with distinct 3D weapons,
    /// back ornaments (floating spirit swords / halo), flowing robe skirts, and weapon TrailRenderer.
    /// </summary>
    public static class CharacterRig3DBuilder
    {
        public static CultivatorRigRefs BuildRig(Transform parent, bool isFemale, CombatRole role, int appearancePreset = 0)
        {
            // 1. Prefer real imported .fbx / .glb 3D model if user dropped it into Assets/Resources/Models3D/Heroes/
            if (ExternalModelLoader3D.TryBuildExternalHeroRig(parent, isFemale, role, out CultivatorRigRefs extRefs))
                return extRefs;

            // 2. Painted concept-art character brought to life in 3D (HD-2.5D front/back billboard)
            if (BillboardCharacter3D.TryBuildHeroRig(parent, isFemale, role, appearancePreset, out CultivatorRigRefs bbRefs))
                return bbRefs;

            // 2. Fallback to stylized procedural 3D Cultivator Rig until external 3D mesh is imported
            Transform existing = parent.Find("CultivatorRig");
            if (existing != null) Object.Destroy(existing.gameObject);

            var refs = new CultivatorRigRefs();
            refs.RigRoot = new GameObject("CultivatorRig").transform;
            refs.RigRoot.SetParent(parent, false);

            int p = Mathf.Abs(appearancePreset) % 4;
            Color roleAccent = SkillVfxManager3D.GetRoleColor(role);
            Color robeMain = p switch
            {
                1 => CuuThienPalette.FloorPath,
                2 => CuuThienPalette.EnemyRobe,
                3 => CuuThienPalette.PropJade,
                _ => isFemale ? CuuThienPalette.NpcToVanNinh : CuuThienPalette.HeroPrimary
            };
            Color robeTrim = p switch
            {
                1 => CuuThienPalette.BossArmor,
                2 => CuuThienPalette.AccentCrimson * 0.72f,
                3 => CuuThienPalette.AccentGold * 0.75f,
                _ => role == CombatRole.DaoTu ? CuuThienPalette.EnemyRobe : CuuThienPalette.HeroSecondary
            };
            Color hairCol = p == 2 ? CuuThienPalette.HeroPrimary : CuuThienPalette.RoofTile;

            var matRobe = CuuThienPalette.GetLitMaterial($"CharRobe_{isFemale}_{role}_{p}", robeMain, 0.08f, 0.02f, null, 0f, ProceduralTexKind.FabricWeave, 2.5f, 1.1f);
            var matTrim = CuuThienPalette.GetLitMaterial($"CharTrim_{role}_{p}", robeTrim, 0.14f, 0.18f, null, 0f, ProceduralTexKind.BrushedMetal, 2f, 1.1f);
            var matSkin = CuuThienPalette.GetLitMaterial("CharSkin", CuuThienPalette.HeroSkin, 0.12f, 0.0f);
            var matHair = CuuThienPalette.GetLitMaterial($"CharHair_{p}", hairCol, 0.18f, 0.05f, null, 0f, ProceduralTexKind.TimberWood, 2f, 0.7f);
            var matGold = CuuThienPalette.GetLitMaterial("CharGold", CuuThienPalette.AccentGold * 0.88f, 0.48f, 0.78f, CuuThienPalette.AccentGold, 0.35f, ProceduralTexKind.BrushedMetal, 2f, 1.0f);
            var matGlow = CuuThienPalette.GetLitMaterial($"CharGlow_{role}", roleAccent, 0.45f, 0.35f, roleAccent, 1.7f, ProceduralTexKind.BrushedMetal, 1.5f, 0.8f);

            // 1. Torso + Layered Xianxia Robe Skirt (Female slightly slimmer waist & wider flowing hem)
            float torsoW = isFemale ? 0.40f : 0.48f;
            refs.Torso = Part("Torso", PrimitiveType.Capsule, refs.RigRoot, new Vector3(0f, 1.08f, 0f), new Vector3(torsoW, 0.42f, 0.30f), matRobe);
            Part("WaistSash", PrimitiveType.Cylinder, refs.Torso, new Vector3(0f, -0.30f, 0f), new Vector3(1.08f, 0.20f, 1.08f), matTrim);
            Part("WaistJade", PrimitiveType.Sphere, refs.Torso, new Vector3(0f, -0.30f, 0.50f), new Vector3(0.28f, 0.28f, 0.16f), matGlow);

            // Front & Rear Robe Skirt Panels (split martial hem)
            Part("SkirtFront", PrimitiveType.Cube, refs.Torso, new Vector3(0f, -0.92f, 0.28f), new Vector3(isFemale ? 0.92f : 0.72f, 1.05f, 0.10f), matRobe);
            Part("SkirtTrim", PrimitiveType.Cube, refs.Torso, new Vector3(0f, -1.42f, 0.30f), new Vector3(isFemale ? 0.96f : 0.76f, 0.12f, 0.11f), matGold);

            // Armored Shoulder Pauldrons
            float shScale = role == CombatRole.TheTu ? 0.62f : 0.46f;
            var pL = Part("PauldronL", PrimitiveType.Sphere, refs.Torso, new Vector3(-0.66f, 0.42f, 0f), new Vector3(shScale, 0.36f, shScale), matTrim);
            pL.localRotation = Quaternion.Euler(0f, 0f, 16f);
            var pR = Part("PauldronR", PrimitiveType.Sphere, refs.Torso, new Vector3(0.66f, 0.42f, 0f), new Vector3(shScale, 0.36f, shScale), matTrim);
            pR.localRotation = Quaternion.Euler(0f, 0f, -16f);

            // Flowing Rear Cape / Ribbon Sash (secondary motion)
            refs.Cape = new GameObject("CapePivot").transform;
            refs.Cape.SetParent(refs.Torso, false);
            refs.Cape.localPosition = new Vector3(0f, 0.42f, -0.44f);
            Part("CapeMain", PrimitiveType.Cube, refs.Cape, new Vector3(0f, -0.95f, -0.10f), new Vector3(isFemale ? 0.85f : 1.05f, 1.75f, 0.08f), matTrim);
            Part("CapeGoldHem", PrimitiveType.Cube, refs.Cape, new Vector3(0f, -1.80f, -0.10f), new Vector3(isFemale ? 0.88f : 1.08f, 0.12f, 0.09f), matGold);

            // 2. Head + Glowing Eyes + Forehead Band + Xianxia Hair Topknot / Twin Ribbons
            refs.Head = Part("Head", PrimitiveType.Sphere, refs.Torso, new Vector3(0f, 0.98f, 0.03f), new Vector3(0.66f, 0.68f, 0.72f), matSkin);
            Part("HairCap", PrimitiveType.Sphere, refs.Head, new Vector3(0f, 0.16f, -0.08f), new Vector3(1.08f, 0.98f, 1.08f), matHair);
            Part("EyeL", PrimitiveType.Sphere, refs.Head, new Vector3(-0.18f, 0.04f, 0.44f), new Vector3(0.11f, 0.08f, 0.06f), matGlow);
            Part("EyeR", PrimitiveType.Sphere, refs.Head, new Vector3(0.18f, 0.04f, 0.44f), new Vector3(0.11f, 0.08f, 0.06f), matGlow);
            Part("ForeheadBand", PrimitiveType.Cylinder, refs.Head, new Vector3(0f, 0.24f, 0f), new Vector3(1.06f, 0.09f, 1.06f), matGold);
            Part("HairBun", PrimitiveType.Sphere, refs.Head, new Vector3(0f, 0.62f, -0.12f), new Vector3(0.38f, 0.42f, 0.38f), matHair);
            var pin = Part("HairPin", PrimitiveType.Cylinder, refs.Head, new Vector3(0f, 0.62f, -0.12f), new Vector3(0.08f, 0.54f, 0.08f), matGold);
            pin.localRotation = Quaternion.Euler(0f, 0f, 90f);
            if (isFemale)
            {
                Part("LongHairBack", PrimitiveType.Cube, refs.Head, new Vector3(0f, -0.45f, -0.46f), new Vector3(0.75f, 1.15f, 0.16f), matHair);
            }

            // 3. Arms + Wide Xianxia Sleeves
            refs.ArmL = new GameObject("ArmL").transform;
            refs.ArmL.SetParent(refs.Torso, false);
            refs.ArmL.localPosition = new Vector3(-0.64f, 0.30f, 0f);
            Part("ArmLMesh", PrimitiveType.Capsule, refs.ArmL, new Vector3(0f, -0.46f, 0f), new Vector3(0.28f, 0.56f, 0.30f), matRobe);

            refs.ArmR = new GameObject("ArmR").transform;
            refs.ArmR.SetParent(refs.Torso, false);
            refs.ArmR.localPosition = new Vector3(0.64f, 0.30f, 0f);
            Part("ArmRMesh", PrimitiveType.Capsule, refs.ArmR, new Vector3(0f, -0.46f, 0f), new Vector3(0.28f, 0.56f, 0.30f), matRobe);

            // 4. Legs & Martial Boots
            refs.LegL = new GameObject("LegL").transform;
            refs.LegL.SetParent(refs.RigRoot, false);
            refs.LegL.localPosition = new Vector3(-0.15f, 0.72f, 0f);
            Part("LegLMesh", PrimitiveType.Capsule, refs.LegL, new Vector3(0f, -0.34f, 0f), new Vector3(0.17f, 0.36f, 0.18f), matTrim);

            refs.LegR = new GameObject("LegR").transform;
            refs.LegR.SetParent(refs.RigRoot, false);
            refs.LegR.localPosition = new Vector3(0.15f, 0.72f, 0f);
            Part("LegRMesh", PrimitiveType.Capsule, refs.LegR, new Vector3(0f, -0.34f, 0f), new Vector3(0.17f, 0.36f, 0.18f), matTrim);

            // 5. Role-Specific 3D Weapon + Weapon TrailRenderer
            refs.WeaponRoot = new GameObject("WeaponRoot").transform;
            refs.WeaponRoot.SetParent(refs.ArmR, false);
            refs.WeaponRoot.localPosition = new Vector3(0.05f, -0.88f, 0.22f);
            refs.WeaponRoot.localRotation = Quaternion.Euler(18f, 0f, 0f);

            Transform trailTip = BuildRoleWeapon(role, refs.WeaponRoot, refs.ArmL, matGold, matGlow, matTrim);
            refs.WeaponTrail = AttachWeaponTrail(trailTip, roleAccent);

            // 6. Role-Specific Floating Back Ornament (3 Flying Swords / Dharma Ring / Spirit Orb)
            refs.BackOrnament = new GameObject("BackOrnament").transform;
            refs.BackOrnament.SetParent(refs.RigRoot, false);
            refs.BackOrnament.localPosition = new Vector3(0f, 1.55f, -0.68f);
            BuildBackOrnament(role, refs.BackOrnament, matGold, matGlow);

            return refs;
        }

        private static Transform BuildRoleWeapon(CombatRole role, Transform weaponRoot, Transform armL, Material matGold, Material matGlow, Material matDark)
        {
            Transform tip = new GameObject("TrailTip").transform;
            tip.SetParent(weaponRoot, false);

            switch (role)
            {
                case CombatRole.KiemTu: // Thanh Vân Trường Kiếm
                    Part("Hilt", PrimitiveType.Cylinder, weaponRoot, new Vector3(0, 0, -0.12f), new Vector3(0.08f, 0.24f, 0.08f), matGold).localRotation = Quaternion.Euler(90, 0, 0);
                    Part("Guard", PrimitiveType.Cube, weaponRoot, new Vector3(0, 0, 0.14f), new Vector3(0.38f, 0.08f, 0.09f), matGold);
                    Part("Blade", PrimitiveType.Cube, weaponRoot, new Vector3(0, 0, 1.15f), new Vector3(0.11f, 0.03f, 1.95f), matGlow);
                    tip.localPosition = new Vector3(0, 0, 2.05f);
                    break;

                case CombatRole.DaoTu: // Huyết Sát Chiến Đao bản rộng
                    Part("Hilt", PrimitiveType.Cylinder, weaponRoot, new Vector3(0, 0, -0.15f), new Vector3(0.10f, 0.30f, 0.10f), matDark).localRotation = Quaternion.Euler(90, 0, 0);
                    Part("Spine", PrimitiveType.Cube, weaponRoot, new Vector3(0, 0.08f, 1.05f), new Vector3(0.08f, 0.12f, 1.90f), matDark);
                    Part("Edge", PrimitiveType.Cube, weaponRoot, new Vector3(0, -0.05f, 1.12f), new Vector3(0.05f, 0.24f, 1.95f), matGlow);
                    tip.localPosition = new Vector3(0, 0, 2.10f);
                    break;

                case CombatRole.PhapTu: // Cửu Thiên Pháp Trượng + Liên Hoa phát sáng
                    Part("Staff", PrimitiveType.Cylinder, weaponRoot, new Vector3(0, 0, 0.65f), new Vector3(0.07f, 1.35f, 0.07f), matGold).localRotation = Quaternion.Euler(90, 0, 0);
                    Part("LotusCore", PrimitiveType.Sphere, weaponRoot, new Vector3(0, 0, 2.05f), Vector3.one * 0.34f, matGlow);
                    Part("RingTop", PrimitiveType.Cube, weaponRoot, new Vector3(0, 0, 2.05f), new Vector3(0.50f, 0.50f, 0.06f), matGold).localRotation = Quaternion.Euler(0, 0, 45f);
                    tip.localPosition = new Vector3(0, 0, 2.15f);
                    break;

                case CombatRole.TheTu: // Đôi Quyền Giáp Kim Cương (cả 2 tay!)
                    Part("GauntletR", PrimitiveType.Cube, weaponRoot, new Vector3(0, 0, 0.10f), new Vector3(0.38f, 0.38f, 0.44f), matGlow);
                    Part("GauntletL", PrimitiveType.Cube, armL, new Vector3(0, -0.88f, 0.10f), new Vector3(0.38f, 0.38f, 0.44f), matGlow);
                    tip.localPosition = new Vector3(0, 0, 0.35f);
                    break;

                default: // Linh Tu — Linh Châu Phù Trận
                    Part("Wand", PrimitiveType.Cylinder, weaponRoot, new Vector3(0, 0, 0.50f), new Vector3(0.06f, 0.85f, 0.06f), matGold).localRotation = Quaternion.Euler(90, 0, 0);
                    Part("SpiritOrb", PrimitiveType.Sphere, weaponRoot, new Vector3(0, 0, 1.45f), Vector3.one * 0.38f, matGlow);
                    tip.localPosition = new Vector3(0, 0, 1.55f);
                    break;
            }
            return tip;
        }

        public static void BuildBackOrnamentPublic(CombatRole role, Transform parent, Material matGold, Material matGlow) =>
            BuildBackOrnament(role, parent, matGold, matGlow);

        public static TrailRenderer AttachWeaponTrailPublic(Transform tip, Color color) =>
            AttachWeaponTrail(tip, color);

        private static void BuildBackOrnament(CombatRole role, Transform parent, Material matGold, Material matGlow)
        {
            if (role == CombatRole.KiemTu)
            {
                // 3 Floating Mini Spirit Swords behind the back!
                for (int i = -1; i <= 1; i++)
                {
                    var sw = Part($"BackSword_{i}", PrimitiveType.Cube, parent, new Vector3(i * 0.48f, Mathf.Abs(i) * -0.14f, 0f), new Vector3(0.08f, 1.15f, 0.04f), matGlow);
                    sw.localRotation = Quaternion.Euler(0f, 0f, i * -22f);
                }
            }
            else if (role == CombatRole.PhapTu || role == CombatRole.LinhTu)
            {
                // Rotating Dharma Rune Halo (6 glowing nodes)
                for (int i = 0; i < 6; i++)
                {
                    float a = i * 60f * Mathf.Deg2Rad;
                    Part($"HaloNode_{i}", PrimitiveType.Cube, parent, new Vector3(Mathf.Cos(a) * 0.72f, Mathf.Sin(a) * 0.72f, 0f), Vector3.one * 0.15f, i % 2 == 0 ? matGold : matGlow)
                        .localRotation = Quaternion.Euler(0, 0, i * 60f + 45f);
                }
            }
            else if (role == CombatRole.DaoTu)
            {
                // Twin Crimson Aura Blades crossed behind back
                Part("CrimsonWingL", PrimitiveType.Cube, parent, new Vector3(-0.42f, 0.1f, 0f), new Vector3(0.10f, 1.0f, 0.05f), matGlow).localRotation = Quaternion.Euler(0, 0, 32f);
                Part("CrimsonWingR", PrimitiveType.Cube, parent, new Vector3(0.42f, 0.1f, 0f), new Vector3(0.10f, 1.0f, 0.05f), matGlow).localRotation = Quaternion.Euler(0, 0, -32f);
            }
            else
            {
                // Thể Tu: Golden Vajra Floating Shield Crest
                Part("VajraCrest", PrimitiveType.Cube, parent, Vector3.zero, new Vector3(0.65f, 0.65f, 0.08f), matGold).localRotation = Quaternion.Euler(0, 0, 45f);
            }
        }

        private static TrailRenderer AttachWeaponTrail(Transform tip, Color color)
        {
            var tr = tip.gameObject.AddComponent<TrailRenderer>();
            tr.time = 0.22f;
            tr.minVertexDistance = 0.06f;
            tr.startWidth = 0.42f;
            tr.endWidth = 0.02f;
            tr.emitting = false;

            tr.material = SkillVfxManager3D.SharedParticleBaseMat != null
                ? new Material(SkillVfxManager3D.SharedParticleBaseMat) { name = "Mat_WeaponTrail" }
                : new Material(Shader.Find("Sprites/Default")) { name = "Mat_WeaponTrail" };
            var grad = new Gradient();
            grad.SetKeys(
                new[] { new GradientColorKey(color * 1.6f, 0f), new GradientColorKey(color, 1f) },
                new[] { new GradientAlphaKey(0.95f, 0f), new GradientAlphaKey(0f, 1f) });
            tr.colorGradient = grad;
            return tr;
        }

        private static Transform Part(string name, PrimitiveType type, Transform parent, Vector3 localPos, Vector3 scale, Material mat)
        {
            var go = GameObject.CreatePrimitive(type);
            go.name = name;
            Object.Destroy(go.GetComponent<Collider>());
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go.transform;
        }
    }
}
