using System.IO;
using UnityEditor;
using UnityEngine;

namespace CuuThien.Editor
{
    /// <summary>
    /// Automatically configures imported .fbx / .obj character models placed in Assets/Resources/Models3D/
    /// (Humanoid rig when skeletal, readable mesh, URP material extraction) and provides a 1-click audit menu.
    /// </summary>
    public class CuuThienModelImporter : AssetPostprocessor
    {
        private void OnPreprocessTexture()
        {
            string p = assetPath.Replace("\\", "/");
            if (!p.Contains("Assets/Resources/CharacterSprites/")) return;
            var ti = (TextureImporter)assetImporter;
            ti.textureType = TextureImporterType.Default;
            ti.alphaSource = TextureImporterAlphaSource.FromInput;
            ti.alphaIsTransparency = true;
            ti.mipmapEnabled = true;
            ti.wrapMode = TextureWrapMode.Clamp;
            ti.filterMode = FilterMode.Trilinear;
            ti.npotScale = TextureImporterNPOTScale.None;
            ti.maxTextureSize = 2048;
            ti.textureCompression = TextureImporterCompression.CompressedHQ;
        }

        private void OnPreprocessModel()
        {
            if (!assetPath.Replace("\\", "/").Contains("Assets/Resources/Models3D/")) return;

            var importer = (ModelImporter)assetImporter;
            importer.globalScale = 1f;
            importer.useFileScale = true;
            importer.importBlendShapes = true;
            importer.isReadable = true;
            importer.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;

            // Heroes & NPCs default to Humanoid if they contain a skeleton; Monsters use Generic
            if (assetPath.Contains("/Heroes/") || assetPath.Contains("/NPCs/"))
            {
                if (importer.animationType == ModelImporterAnimationType.None)
                    importer.animationType = ModelImporterAnimationType.Human;
            }
            else if (assetPath.Contains("/Monsters/"))
            {
                if (importer.animationType == ModelImporterAnimationType.None)
                    importer.animationType = ModelImporterAnimationType.Generic;
            }
        }

        [MenuItem("CuuThien/3D Models/Kiem Tra Danh Sach File 3D (.fbx / .glb)")]
        public static void AuditImported3DModels()
        {
            string[] expected =
            {
                "Heroes/Hero_KiemTu_Nam", "Heroes/Hero_KiemTu_Nu",
                "Heroes/Hero_DaoTu_Nam", "Heroes/Hero_DaoTu_Nu",
                "Heroes/Hero_PhapTu_Nam", "Heroes/Hero_PhapTu_Nu",
                "Heroes/Hero_TheTu_Nam", "Heroes/Hero_TheTu_Nu",
                "Heroes/Hero_LinhTu_Nam", "Heroes/Hero_LinhTu_Nu",
                "NPCs/NPC_ToVanNinh", "NPCs/NPC_LacVoTran", "NPCs/NPC_MacUyen", "NPCs/NPC_HuyetY",
                "NPCs/NPC_CuuU", "NPCs/NPC_ThienCoTu", "NPCs/NPC_LongThuong",
                "NPCs/Boss_VoThien", "NPCs/Boss_TanHonMaDe",
                "Monsters/Mob_MaThuTrucLam", "Monsters/Boss_ThuLinhHuyenThien",
                "Monsters/Boss_CoThanBiCanh", "Monsters/WorldBoss_CoLongHonNguyen"
            };

            int found = 0;
            foreach (string id in expected)
            {
                var obj = Resources.Load<GameObject>("Models3D/" + id);
                if (obj != null)
                {
                    found++;
                    Debug.Log($"[CuuThien 3D] OK: Assets/Resources/Models3D/{id}");
                }
                else
                {
                    Debug.Log($"[CuuThien 3D] Cho file .fbx/.glb: Assets/Resources/Models3D/{id}");
                }
            }
            Debug.Log($"[CuuThien 3D] Tong ket: {found}/{expected.Length} mo hinh 3D da nap. Cac slot con lai tu dong dung Rig 3D du phong.");
        }
    }
}
