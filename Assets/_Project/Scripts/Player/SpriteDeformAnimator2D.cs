using UnityEngine;

namespace CuuThien.Player
{
    /// <summary>
    /// Procedural Subdivided-Mesh 2D Animator ("Living Painting" Rig) for Cửu Thiên Nghịch Mệnh:
    /// - 12x20 deformable mesh quad with planted-feet idle breathing & hair/robe breeze
    /// - Distinct Walk vs Run (Sprint) gait curves: alternating left/right boot stride with
    ///   realistic lift arc, ground-contact push-off, hip weight shift, counter-swinging shoulders/sleeves,
    ///   athletic sprint lean, trailing robe & hair wind inertia, and turn-flip squash impulse
    /// - Snappy attack anticipation, forward strike lunge, and 360° whirlwind spin
    /// - Reusable for Hero, NPCs, Monsters, and Bosses
    /// </summary>
    [RequireComponent(typeof(MeshFilter), typeof(MeshRenderer))]
    public class SpriteDeformAnimator2D : MonoBehaviour
    {
        private const int GridX = 12;
        private const int GridY = 20;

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
        private bool _prevFlipX;
        private Color _tint = Color.white;
        private float _phase;
        private float _prevSin;
        private float _smoothMove;
        private float _smoothDirX;
        private float _turnSquash;
        private float _seedOffset;

        public float LastStepLift { get; private set; }
        public bool JustPlantedFoot { get; private set; }

        public void Initialize(Material baseSpriteMat, float worldHeight)
        {
            _worldHeight = worldHeight;
            _seedOffset = Random.Range(0f, 12f);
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

        public void SetFlipX(bool flip)
        {
            if (_flipX != flip)
            {
                _prevFlipX = _flipX;
                _flipX = flip;
                _turnSquash = 1f;
            }
        }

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

        /// <summary>
        /// Updates procedural Walk / Run / Idle / Attack mesh deformation.
        /// moveBlend: 0 = idle, ~0.6 = brisk walk, 1.0 = full run, 1.35 = sprint/dash.
        /// </summary>
        public void TickAnimation(float dt, float moveBlend, Vector2 facing, float attackProgress, int attackStyle, float hopHeight)
        {
            if (_mesh == null || _baseVerts == null) return;

            float clampedMove = Mathf.Clamp(moveBlend, 0f, 1.4f);
            _smoothMove = Mathf.MoveTowards(_smoothMove, clampedMove, dt * (clampedMove > _smoothMove ? 9.5f : 7.5f));
            float walkAmt = Mathf.Clamp01(_smoothMove);
            float runAmt = Mathf.Clamp01((_smoothMove - 0.55f) / 0.65f);

            float dirX = facing.sqrMagnitude > 0.01f ? facing.normalized.x : 0f;
            _smoothDirX = Mathf.Lerp(_smoothDirX, dirX, dt * 11f);
            _turnSquash = Mathf.MoveTowards(_turnSquash, 0f, dt * 7.5f);

            // Walk cadence vs sprint cadence
            float strideFreq = Mathf.Lerp(2.4f, 10.2f, walkAmt) + runAmt * 3.8f;
            _phase += dt * strideFreq;

            float stepSin = Mathf.Sin(_phase);
            float stepCos = Mathf.Cos(_phase);
            JustPlantedFoot = walkAmt > 0.25f && ((_prevSin > 0f && stepSin <= 0f) || (_prevSin < 0f && stepSin >= 0f));
            _prevSin = stepSin;

            float tNow = Time.time + _seedOffset;
            float idleTime = tNow * 2.2f;
            float idleWeight = Mathf.Lerp(1f, 0.18f, walkAmt);
            float breath = Mathf.Sin(idleTime) * idleWeight;

            // Double-frequency vertical stride bounce (peaks mid-stride, compresses cleanly on heel strike)
            float strideLift = Mathf.Abs(stepSin);
            float stepBounce = (strideLift * 0.15f + runAmt * strideLift * 0.09f) * walkAmt;
            LastStepLift = Mathf.Clamp01(stepBounce * 3.5f + hopHeight);

            float atkPunch = attackProgress > 0f ? Mathf.Sin(Mathf.Clamp01(attackProgress) * Mathf.PI) : 0f;
            float facingSign = _flipX ? 1f : -1f;

            // Whirlwind spin compresses horizontal width smoothly
            float spinScaleX = 1f;
            if (attackProgress > 0f && attackStyle == 3)
            {
                float c = Mathf.Cos(attackProgress * Mathf.PI * 4f);
                spinScaleX = Mathf.Sign(c) * Mathf.Max(0.14f, Mathf.Abs(c));
            }
            // Subtle squash during rapid direction turn
            float turnScaleX = 1f - Mathf.Sin(_turnSquash * Mathf.PI) * 0.16f;

            int idx = 0;
            float w = _worldHeight * _aspect;

            for (int y = 0; y <= GridY; y++)
            {
                float ny = y / (float)GridY; // 0 = boots/feet, 1 = crown/hairpin

                // Anatomical height masks
                float footMask = Mathf.Clamp01(1f - ny / 0.24f);                  // Ankles & boots
                float lowerMask = Mathf.Clamp01(1f - ny / 0.42f);                 // Full legs & lower hem
                float kneeMask = Mathf.Exp(-Mathf.Pow((ny - 0.22f) / 0.12f, 2f)); // Knee bend articulation
                float hipMask = Mathf.Exp(-Mathf.Pow((ny - 0.44f) / 0.16f, 2f));  // Waist/hips
                float sleeveMask = Mathf.Exp(-Mathf.Pow((ny - 0.56f) / 0.18f, 2f)); // Arms & flowing sleeves
                float midClothMask = Mathf.Sin(Mathf.Clamp01(ny / 0.68f) * Mathf.PI) * 0.55f;
                float upperMask = Mathf.SmoothStep(0.30f, 0.88f, ny);             // Torso, shoulders, head
                float topHairMask = Mathf.SmoothStep(0.68f, 1.0f, ny);            // Flowing hair & ribbons

                for (int x = 0; x <= GridX; x++)
                {
                    float nx = x / (float)GridX; // 0..1 across width
                    float cx = nx - 0.5f;        // -0.5..+0.5 from spine center
                    Vector3 v = _baseVerts[idx];

                    float ox = _flipX ? -v.x : v.x;
                    float oy = v.y;

                    // 1. Alternating Left/Right Leg Stride (distinct walk vs athletic run)
                    float sideWeight = Mathf.Clamp(cx * 2.5f, -1f, 1f);
                    float legPhase = _phase + (sideWeight >= 0f ? 0f : Mathf.PI);
                    float sinLeg = Mathf.Sin(legPhase);
                    float cosLeg = Mathf.Cos(legPhase);

                    // Foot lifts clearly during forward swing, stays firmly planted during back push-off
                    float liftCurve = Mathf.Pow(Mathf.Max(0f, sinLeg), 1.35f);
                    float legLift = liftCurve * (0.24f + 0.14f * runAmt) * lowerMask * walkAmt;
                    float legStepX = cosLeg * (0.20f + 0.14f * runAmt) * lowerMask * walkAmt;
                    // Subtle knee bend forward on swing
                    float kneePushX = Mathf.Max(0f, sinLeg) * 0.08f * _smoothDirX * kneeMask * walkAmt;
                    // Slight boot toe-pitch on lift
                    float toeLiftY = Mathf.Max(0f, cosLeg) * 0.04f * footMask * walkAmt;

                    // 2. Natural Hip Sway & Counter-Swinging Shoulders / Sleeves
                    float hipSwayX = Mathf.Sin(idleTime * 0.65f) * 0.04f * idleWeight * hipMask;
                    hipSwayX += stepSin * (0.055f + 0.03f * runAmt) * walkAmt * hipMask;

                    // Counter-swing: outer sleeve/arm edges swing opposite to legs
                    float outerArmMask = Mathf.Clamp01((Mathf.Abs(cx) - 0.14f) / 0.36f) * sleeveMask;
                    float armSwingX = -stepCos * sideWeight * (0.12f + 0.08f * runAmt) * outerArmMask * walkAmt;
                    float armSwingY = Mathf.Abs(stepSin) * 0.04f * outerArmMask * walkAmt;

                    // 3. Athletic Sprint Lean & Flowing Robe/Hair Trailing Wind
                    float leanStrength = 0.16f + 0.20f * runAmt;
                    float sprintLeanX = _smoothDirX * leanStrength * upperMask * walkAmt;
                    float crouchRunY = -runAmt * 0.08f * upperMask; // low athletic center of gravity when running fast
                    float robeLagX = -_smoothDirX * ((0.18f + 0.14f * runAmt) * midClothMask + (0.16f + 0.14f * runAmt) * topHairMask) * walkAmt;
                    float windFreq = 4.2f + runAmt * 4.5f;
                    float windRipple = Mathf.Sin(tNow * windFreq - ny * 5.8f + cx * 2.1f)
                                     * (0.038f * idleWeight + (0.065f + 0.045f * runAmt) * walkAmt)
                                     * (midClothMask + topHairMask * 0.85f);

                    // 4. Planted-Feet Idle Breathing
                    float chestBreathY = breath * 0.052f * upperMask;
                    float chestBreathX = cx * breath * 0.055f * w * upperMask;

                    // 5. Attack Anticipation / Explosive Lunge / Follow-through
                    float lungeX = 0f;
                    float lungeY = 0f;
                    if (attackProgress > 0f && attackStyle != 3)
                    {
                        float dirSign = Mathf.Abs(dirX) > 0.05f ? Mathf.Sign(dirX) : facingSign;
                        float curve = attackProgress < 0.24f
                            ? -Mathf.Sin((attackProgress / 0.24f) * Mathf.PI * 0.5f) * 0.19f
                            : Mathf.Sin(((attackProgress - 0.24f) / 0.76f) * Mathf.PI) * 0.38f;
                        lungeX = dirSign * curve * upperMask;
                        lungeY = atkPunch * 0.08f * upperMask;
                    }

                    // 6. Squash & Stretch synced to cadence, jumps, and impacts
                    float strideStretch = 1f + (strideLift - 0.5f) * 0.045f * walkAmt;
                    float stretchY = strideStretch + (hopHeight > 0.05f ? 0.08f : 0f) - atkPunch * 0.04f;
                    float squashX = (1f / stretchY) * turnScaleX;

                    _deformedVerts[idx] = new Vector3(
                        (ox * spinScaleX * squashX) + legStepX + kneePushX + hipSwayX + armSwingX + sprintLeanX + robeLagX + windRipple + chestBreathX + lungeX,
                        (oy * stretchY) + stepBounce * Mathf.Lerp(0.28f, 1.0f, ny) + legLift + toeLiftY + armSwingY + crouchRunY + chestBreathY + lungeY + hopHeight,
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
