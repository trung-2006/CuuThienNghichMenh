using UnityEngine;

namespace CuuThien.Player
{
    /// <summary>
    /// Procedural Subdivided-Mesh 2D Animator ("Living Painting" Rig) for Cửu Thiên Nghịch Mệnh:
    /// Replaces stiff tilting SpriteRenderers with a 10x18 deformable mesh quad driven by:
    /// - Planted-feet Idle breathing + gentle cloth/hair breeze
    /// - Alternating Left/Right lower-body stride cycle (boots visibly step forward/back & lift!)
    /// - Dynamic sprint lean + trailing hair/ribbon/robe hem inertia
    /// - Snappy attack anticipation, forward strike lunge, and 360° whirlwind spin
    /// - Crisp Y-sorted sortingOrder & damage flash tint
    /// </summary>
    [RequireComponent(typeof(MeshFilter), typeof(MeshRenderer))]
    public class SpriteDeformAnimator2D : MonoBehaviour
    {
        private const int GridX = 10;
        private const int GridY = 18;

        private MeshFilter _mf;
        private MeshRenderer _mr;
        private Material _mat;
        private MaterialPropertyBlock _mpb;

        private Mesh _mesh;
        private Vector3[] _baseVerts;
        private Vector3[] _deformedVerts;
        private Sprite _currentSprite;
        private float _worldHeight = 2.2f;
        private float _aspect = 0.6f;

        private bool _flipX;
        private Color _tint = Color.white;
        private float _phase;
        private float _smoothMove;
        private float _smoothDirX;

        public void Initialize(Material baseSpriteMat, float worldHeight)
        {
            _worldHeight = worldHeight;
            _mf = GetComponent<MeshFilter>();
            _mr = GetComponent<MeshRenderer>();
            _mpb = new MaterialPropertyBlock();

            ApplyMaterial(baseSpriteMat);
            _mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            _mr.receiveShadows = false;

            BuildGridMesh();
        }

        public bool HasShader =>
            _mat != null && _mat.shader != null && _mat.shader.name != "Hidden/InternalErrorShader";

        public void SetRendererEnabled(bool enabled)
        {
            if (_mr != null) _mr.enabled = enabled;
        }

        /// <summary>Rebind the serialized sprite material if Awake ran before the world assigned one.</summary>
        public void EnsureRenderable(Material baseSpriteMat)
        {
            bool sameShader = HasShader && (baseSpriteMat == null || _mat.shader == baseSpriteMat.shader);
            if (sameShader) return;
            ApplyMaterial(baseSpriteMat);
            if (_currentSprite != null) ApplySpriteTexture(_currentSprite);
        }

        private void ApplyMaterial(Material baseSpriteMat)
        {
            Shader shader = baseSpriteMat != null ? baseSpriteMat.shader : Shader.Find("Sprites/Default");
            if (shader == null) shader = Shader.Find("Universal Render Pipeline/2D/Sprite-Unlit-Default");
            if (shader == null) shader = Shader.Find("Unlit/Transparent");
            if (shader == null) return;
            _mat = baseSpriteMat != null
                ? new Material(baseSpriteMat) { name = "Mat_DeformSprite2D" }
                : new Material(shader) { name = "Mat_DeformSprite2D" };
            if (_mat.HasProperty("_Cull")) _mat.SetInt("_Cull", (int)UnityEngine.Rendering.CullMode.Off);
            if (_mat.HasProperty("_ZWrite")) _mat.SetInt("_ZWrite", 0);
            _mat.renderQueue = 3000;
            if (_mr != null) _mr.sharedMaterial = _mat;
        }

        public void SetSprite(Sprite spr)
        {
            if (spr == null || _currentSprite == spr) return;
            _currentSprite = spr;
            _aspect = spr.rect.width / Mathf.Max(1f, spr.rect.height);

            RebuildBaseVertices();
            ApplySpriteTexture(spr);
        }

        private void ApplySpriteTexture(Sprite spr)
        {
            if (spr == null || _mr == null || _mat == null || _mpb == null) return;
            _mat.mainTexture = spr.texture;
            if (_mat.HasProperty("_MainTex")) _mat.SetTexture("_MainTex", spr.texture);
            if (_mat.HasProperty("_BaseMap")) _mat.SetTexture("_BaseMap", spr.texture);
            _mr.GetPropertyBlock(_mpb);
            _mpb.SetTexture("_MainTex", spr.texture);
            if (_mat.HasProperty("_BaseMap")) _mpb.SetTexture("_BaseMap", spr.texture);
            _mpb.SetColor("_Color", _tint);
            _mpb.SetColor("_RendererColor", _tint);
            _mpb.SetColor("_BaseColor", _tint);
            _mr.SetPropertyBlock(_mpb);
        }

        public void SetWorldHeight(float h)
        {
            if (Mathf.Approximately(h, _worldHeight)) return;
            _worldHeight = h;
            RebuildBaseVertices();
        }

        public void SetFlipX(bool flip) => _flipX = flip;

        public void SetColor(Color col)
        {
            if (_tint == col) return;
            _tint = col;
            if (_mr != null && _mpb != null)
            {
                _mr.GetPropertyBlock(_mpb);
                _mpb.SetColor("_Color", _tint);
                _mpb.SetColor("_RendererColor", _tint);
                _mpb.SetColor("_BaseColor", _tint);
                _mr.SetPropertyBlock(_mpb);
            }
        }

        public void SetSortingOrder(int order)
        {
            if (_mr != null) _mr.sortingOrder = order;
        }

        /// <summary>Updates procedural stride, breathing, sprint lean, robe flutter, and combat motion.</summary>
        public void TickAnimation(float dt, float moveBlend, Vector2 facing, float attackProgress, int attackStyle, float hopHeight)
        {
            if (_mesh == null || _baseVerts == null) return;

            _smoothMove = Mathf.MoveTowards(_smoothMove, Mathf.Clamp01(moveBlend), dt * 8f);
            float dirX = facing.sqrMagnitude > 0.01f ? facing.normalized.x : 0f;
            _smoothDirX = Mathf.Lerp(_smoothDirX, dirX, dt * 10f);

            // Fast stride while moving; a slower cycle keeps idle breathing and robe sway running
            float strideFreq = Mathf.Lerp(2.6f, 11.5f, _smoothMove);
            _phase += dt * strideFreq;

            float idleTime = Time.time * 2.4f;
            float idleWeight = Mathf.Lerp(1f, 0.28f, _smoothMove);
            float breath = Mathf.Sin(idleTime) * idleWeight;
            float stepSin = Mathf.Sin(_phase);
            float stepAbs = Mathf.Abs(stepSin);
            float stepBounce = (1f - stepAbs) * 0.16f * _smoothMove;

            float atkPunch = attackProgress > 0f ? Mathf.Sin(Mathf.Clamp01(attackProgress) * Mathf.PI) : 0f;
            float facingSign = _flipX ? 1f : -1f;

            // Whirlwind spin compresses horizontal width smoothly
            float spinScaleX = 1f;
            if (attackProgress > 0f && attackStyle == 3)
            {
                float c = Mathf.Cos(attackProgress * Mathf.PI * 4f);
                spinScaleX = Mathf.Sign(c) * Mathf.Max(0.14f, Mathf.Abs(c));
            }

            int idx = 0;
            float w = _worldHeight * _aspect;

            for (int y = 0; y <= GridY; y++)
            {
                float ny = y / (float)GridY; // 0 = feet, 1 = crown/weapon tip

                // Weight curves by body height
                float lowerMask = Mathf.Clamp01(1f - ny / 0.38f);      // 1 at feet, 0 above knees/hips
                float midClothMask = Mathf.Sin(Mathf.Clamp01(ny / 0.65f) * Mathf.PI) * 0.5f;
                float upperMask = Mathf.SmoothStep(0.28f, 0.88f, ny);   // Torso, arms, shoulders, head
                float topHairMask = Mathf.SmoothStep(0.65f, 1.0f, ny);  // Crown/hair trailing lag

                for (int x = 0; x <= GridX; x++)
                {
                    float nx = x / (float)GridX; // 0..1 across width
                    float cx = nx - 0.5f;        // -0.5..+0.5 from spine center
                    Vector3 v = _baseVerts[idx];

                    float ox = _flipX ? -v.x : v.x;
                    float oy = v.y;

                    // 1. Alternating Left/Right Leg Stride (boots visibly take alternating steps!)
                    float sideWeight = Mathf.Clamp(cx * 2.4f, -1f, 1f);
                    float strideCycle = Mathf.Sin(_phase + (sideWeight >= 0f ? 0f : Mathf.PI));
                    float legLift = Mathf.Max(0f, strideCycle) * 0.28f * lowerMask * _smoothMove;
                    float legStepX = Mathf.Cos(_phase + (sideWeight >= 0f ? 0f : Mathf.PI)) * 0.22f * lowerMask * _smoothMove;

                    // Hip weight shift — still visible while standing
                    float hipSwayX = Mathf.Sin(idleTime * 0.65f) * 0.05f * idleWeight * (1f - Mathf.Abs(ny - 0.45f));
                    hipSwayX += stepSin * 0.06f * _smoothMove * (1f - Mathf.Abs(ny - 0.45f));

                    // 2. Dynamic Sprint Lean & Robe/Hair Wind Trailing
                    float sprintLeanX = _smoothDirX * 0.22f * upperMask * _smoothMove;
                    float robeLagX = -_smoothDirX * (0.18f * midClothMask + 0.14f * topHairMask) * _smoothMove;
                    float windRipple = Mathf.Sin(Time.time * 4.5f - ny * 5.2f) * (0.04f * idleWeight + 0.07f * _smoothMove) * (midClothMask + topHairMask * 0.7f);

                    // 3. Idle Breathing (feet stay planted, chest and shoulders rise)
                    float chestBreathY = breath * 0.055f * upperMask;
                    float chestBreathX = cx * breath * 0.06f * w * upperMask;

                    // 4. Attack Anticipation / Forward Lunge / Follow-through
                    float lungeX = 0f;
                    float lungeY = 0f;
                    if (attackProgress > 0f && attackStyle != 3)
                    {
                        float dirSign = dirX != 0f ? Mathf.Sign(dirX) : facingSign;
                        float curve = attackProgress < 0.25f
                            ? -Mathf.Sin((attackProgress / 0.25f) * Mathf.PI * 0.5f) * 0.16f // fast pull-back
                            : Mathf.Sin(((attackProgress - 0.25f) / 0.75f) * Mathf.PI) * 0.34f; // explosive slash forward
                        lungeX = dirSign * curve * upperMask;
                        lungeY = atkPunch * 0.07f * upperMask;
                    }

                    // 5. Squash & Stretch from step cadence or jump hop
                    float stretchY = 1f + (hopHeight > 0.05f ? 0.07f : 0f) - atkPunch * 0.04f;
                    float squashX = 1f / stretchY;

                    _deformedVerts[idx] = new Vector3(
                        (ox * spinScaleX * squashX) + legStepX + hipSwayX + sprintLeanX + robeLagX + windRipple + chestBreathX + lungeX,
                        (oy * stretchY) + stepBounce * Mathf.Lerp(0.3f, 1.0f, ny) + legLift + chestBreathY + lungeY + hopHeight,
                        0f
                    );
                    idx++;
                }
            }

            _mesh.vertices = _deformedVerts;
            _mesh.RecalculateBounds();
        }

        private void BuildGridMesh()
        {
            _mesh = new Mesh { name = "DeformSpriteMesh2D" };
            _mesh.MarkDynamic();

            int vCount = (GridX + 1) * (GridY + 1);
            _baseVerts = new Vector3[vCount];
            _deformedVerts = new Vector3[vCount];
            var uvs = new Vector2[vCount];
            var colors = new Color[vCount];
            var tris = new int[GridX * GridY * 6];

            int idx = 0;
            for (int y = 0; y <= GridY; y++)
            for (int x = 0; x <= GridX; x++)
            {
                uvs[idx] = new Vector2(x / (float)GridX, y / (float)GridY);
                colors[idx] = Color.white;
                idx++;
            }

            int t = 0;
            int row = GridX + 1;
            for (int y = 0; y < GridY; y++)
            for (int x = 0; x < GridX; x++)
            {
                int i0 = y * row + x;
                int i1 = i0 + 1;
                int i2 = i0 + row;
                int i3 = i2 + 1;
                tris[t++] = i0; tris[t++] = i2; tris[t++] = i1;
                tris[t++] = i1; tris[t++] = i2; tris[t++] = i3;
            }

            RebuildBaseVertices();
            _mesh.uv = uvs;
            _mesh.colors = colors;
            _mesh.triangles = tris;
            _mesh.RecalculateNormals();
            _mf.sharedMesh = _mesh;
        }

        private void RebuildBaseVertices()
        {
            if (_baseVerts == null) return;
            float w = _worldHeight * _aspect;
            int idx = 0;
            for (int y = 0; y <= GridY; y++)
            {
                float py = (y / (float)GridY) * _worldHeight;
                for (int x = 0; x <= GridX; x++)
                {
                    float px = (x / (float)GridX - 0.5f) * w;
                    _baseVerts[idx] = new Vector3(px, py, 0f);
                    _deformedVerts[idx] = _baseVerts[idx];
                    idx++;
                }
            }
            if (_mesh != null)
            {
                _mesh.vertices = _deformedVerts;
                _mesh.RecalculateBounds();
            }
        }
    }
}
