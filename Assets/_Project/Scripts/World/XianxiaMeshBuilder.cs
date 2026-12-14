using System.Collections.Generic;
using UnityEngine;

namespace CuuThien.World
{
    /// <summary>
    /// Builds sculpted non-boxy 3D Dark Xianxia meshes at runtime:
    /// - Sweeping concave Pagoda Roofs with upturned corner eaves (mái đao cong)
    /// - Jagged multi-faceted Mountain Rocks / Boulders (no rectangular bricks!)
    /// - Crossed Foliage Leaf Cards (for airy feathery Bamboo clusters instead of green blocks)
    /// - Arched Moon Stone Bridge (cầu đá vòm)
    /// </summary>
    public static class XianxiaMeshBuilder
    {
        private static readonly Dictionary<string, Mesh> Cache = new();

        public static void ClearCache() => Cache.Clear();

        public static Mesh GetPagodaRoof(float width, float depth, float height, float flare = 0.34f)
        {
            string key = $"PagodaRoof_{width:0.0}_{depth:0.0}_{height:0.0}";
            if (Cache.TryGetValue(key, out Mesh cached) && cached != null) return cached;

            const int segX = 12, segZ = 10;
            var verts = new List<Vector3>();
            var uvs = new List<Vector2>();
            var tris = new List<int>();

            // Build top & underside grid for sweeping concave roof with upturned eaves
            for (int z = 0; z <= segZ; z++)
            for (int x = 0; x <= segX; x++)
            {
                float nx = (x / (float)segX) * 2f - 1f;
                float nz = (z / (float)segZ) * 2f - 1f;
                float ax = Mathf.Abs(nx), az = Mathf.Abs(nz);
                // Ridge along X, sloping concave down toward Z edges, corners lift smoothly upward!
                float slope = Mathf.Max(ax * 0.42f, az);
                float concaveY = Mathf.Pow(1f - Mathf.Clamp01(slope), 1.45f) * height;
                float cornerLift = Mathf.Pow(ax * az, 1.3f) * flare;
                float edgeCurl = Mathf.Pow(Mathf.Max(ax, az), 3.0f) * (flare * 0.45f);

                verts.Add(new Vector3(nx * width * 0.5f, concaveY + cornerLift + edgeCurl, nz * depth * 0.5f));
                uvs.Add(new Vector2(x / (float)segX * (width * 0.45f), z / (float)segZ * (depth * 0.45f)));
            }

            int rowLen = segX + 1;
            for (int z = 0; z < segZ; z++)
            for (int x = 0; x < segX; x++)
            {
                int i0 = z * rowLen + x;
                int i1 = i0 + 1;
                int i2 = i0 + rowLen;
                int i3 = i2 + 1;
                // Top surface
                tris.Add(i0); tris.Add(i2); tris.Add(i1);
                tris.Add(i1); tris.Add(i2); tris.Add(i3);
                // Underside (visible when looking up at upturned pagoda eaves)
                tris.Add(i0); tris.Add(i1); tris.Add(i2);
                tris.Add(i1); tris.Add(i3); tris.Add(i2);
            }

            var mesh = new Mesh { name = key };
            mesh.SetVertices(verts);
            mesh.SetUVs(0, uvs);
            mesh.SetTriangles(tris, 0);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            Cache[key] = mesh;
            return mesh;
        }

        public static Mesh GetJaggedRock(int seed)
        {
            string key = "Rock_" + (seed % 5);
            if (Cache.TryGetValue(key, out Mesh cached) && cached != null) return cached;

            // Subdivided cube morphed to sphere + multi-octave craggy displacement (organic boulder!)
            var go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            Mesh src = Object.Instantiate(go.GetComponent<MeshFilter>().sharedMesh);
            Object.DestroyImmediate(go);

            var v = src.vertices;
            float ox = (seed % 7) * 1.9f, oz = (seed % 11) * 2.3f;
            for (int i = 0; i < v.Length; i++)
            {
                Vector3 p = v[i];
                Vector3 n = p.normalized;
                float crag = Mathf.PerlinNoise(n.x * 2.2f + ox, n.z * 2.2f + oz);
                float ridge = Mathf.Abs(Mathf.PerlinNoise(n.y * 3.1f + ox, n.x * 3.1f) - 0.5f) * 2f;
                float disp = 0.68f + crag * 0.48f - ridge * 0.18f;
                p = n * (0.5f * disp);
                // Flatten bottom slightly so rocks sit naturally embedded in the ground
                if (p.y < -0.15f) p.y = Mathf.Lerp(p.y, -0.22f, 0.55f);
                v[i] = p;
            }
            src.vertices = v;
            src.RecalculateNormals();
            src.RecalculateBounds();
            src.name = key;
            Cache[key] = src;
            return src;
        }

        public static Mesh GetCrossedLeafCluster()
        {
            const string key = "BambooLeafCluster";
            if (Cache.TryGetValue(key, out Mesh cached) && cached != null) return cached;

            // 3 intersecting tilted quads so bamboo canopies look full & feathery from 360°!
            var verts = new List<Vector3>();
            var uvs = new List<Vector2>();
            var tris = new List<int>();

            float[] yaws = { 0f, 60f, 120f };
            float[] pitches = { 16f, -14f, 10f };
            for (int q = 0; q < 3; q++)
            {
                Quaternion rot = Quaternion.Euler(pitches[q], yaws[q], 0f);
                int baseIdx = verts.Count;
                Vector3[] quad = {
                    rot * new Vector3(-0.95f, -0.15f, 0f),
                    rot * new Vector3( 0.95f, -0.15f, 0f),
                    rot * new Vector3( 0.95f,  1.25f, 0f),
                    rot * new Vector3(-0.95f,  1.25f, 0f)
                };
                verts.AddRange(quad);
                uvs.Add(new Vector2(0f, 0f));
                uvs.Add(new Vector2(1f, 0f));
                uvs.Add(new Vector2(1f, 1f));
                uvs.Add(new Vector2(0f, 1f));
                // Double-sided
                tris.Add(baseIdx + 0); tris.Add(baseIdx + 2); tris.Add(baseIdx + 1);
                tris.Add(baseIdx + 0); tris.Add(baseIdx + 3); tris.Add(baseIdx + 2);
                tris.Add(baseIdx + 0); tris.Add(baseIdx + 1); tris.Add(baseIdx + 2);
                tris.Add(baseIdx + 0); tris.Add(baseIdx + 2); tris.Add(baseIdx + 3);
            }

            var mesh = new Mesh { name = key };
            mesh.SetVertices(verts);
            mesh.SetUVs(0, uvs);
            mesh.SetTriangles(tris, 0);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            Cache[key] = mesh;
            return mesh;
        }

        public static Mesh GetArchedBridgeDeck(float width, float length, float archHeight)
        {
            string key = $"BridgeDeck_{width:0.0}_{length:0.0}";
            if (Cache.TryGetValue(key, out Mesh cached) && cached != null) return cached;

            const int segZ = 14;
            var verts = new List<Vector3>();
            var uvs = new List<Vector2>();
            var tris = new List<int>();

            for (int z = 0; z <= segZ; z++)
            {
                float t = z / (float)segZ;
                float nz = (t - 0.5f) * length;
                float yTop = Mathf.Sin(t * Mathf.PI) * archHeight;
                float yBot = yTop - 0.36f;

                verts.Add(new Vector3(-width * 0.5f, yTop, nz));
                verts.Add(new Vector3( width * 0.5f, yTop, nz));
                verts.Add(new Vector3(-width * 0.5f, yBot, nz));
                verts.Add(new Vector3( width * 0.5f, yBot, nz));

                uvs.Add(new Vector2(0f, t * 3f));
                uvs.Add(new Vector2(width * 0.45f, t * 3f));
                uvs.Add(new Vector2(0f, t * 3f));
                uvs.Add(new Vector2(width * 0.45f, t * 3f));
            }

            for (int z = 0; z < segZ; z++)
            {
                int a = z * 4, b = (z + 1) * 4;
                // Top surface
                tris.Add(a + 0); tris.Add(b + 0); tris.Add(a + 1);
                tris.Add(a + 1); tris.Add(b + 0); tris.Add(b + 1);
                // Side L
                tris.Add(a + 2); tris.Add(b + 2); tris.Add(a + 0);
                tris.Add(a + 0); tris.Add(b + 2); tris.Add(b + 0);
                // Side R
                tris.Add(a + 1); tris.Add(b + 1); tris.Add(a + 3);
                tris.Add(a + 3); tris.Add(b + 1); tris.Add(b + 3);
            }

            var mesh = new Mesh { name = key };
            mesh.SetVertices(verts);
            mesh.SetUVs(0, uvs);
            mesh.SetTriangles(tris, 0);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            Cache[key] = mesh;
            return mesh;
        }
    }
}
