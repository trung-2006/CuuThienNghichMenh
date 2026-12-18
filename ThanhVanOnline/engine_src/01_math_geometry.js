// ============================================================================
// MODULE 01: MATH, GEOMETRY, SPLINES, EASING, NOISE & DETERMINISTIC PRNG
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Math = (() => {
  const PI = Math.PI;
  const TWO_PI = Math.PI * 2;
  const HALF_PI = Math.PI * 0.5;
  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;
  const EPSILON = 1e-6;

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function damp(a, b, lambda, dt) {
    return lerp(a, b, 1 - Math.exp(-lambda * dt));
  }

  function inverseLerp(a, b, v) {
    if (Math.abs(b - a) < EPSILON) return 0;
    return clamp((v - a) / (b - a), 0, 1);
  }

  function remap(v, inMin, inMax, outMin, outMax) {
    return lerp(outMin, outMax, inverseLerp(inMin, inMax, v));
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function smootherstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function wrapAngle(rad) {
    let a = (rad + PI) % TWO_PI;
    if (a < 0) a += TWO_PI;
    return a - PI;
  }

  function lerpAngle(a, b, t) {
    const diff = wrapAngle(b - a);
    return a + diff * t;
  }

  function approxEqual(a, b, eps = EPSILON) {
    return Math.abs(a - b) <= eps;
  }

  function sign(v) {
    return v > 0 ? 1 : (v < 0 ? -1 : 0);
  }

  function moveTowards(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + sign(target - current) * maxDelta;
  }

  function pingPong(t, length) {
    const m = ((t % (length * 2)) + length * 2) % (length * 2);
    return length - Math.abs(m - length);
  }

  // ==================== 2D VECTOR ====================
  class Vec2 {
    constructor(x = 0, y = 0) {
      this.x = x;
      this.y = y;
    }

    static zero() { return new Vec2(0, 0); }
    static one() { return new Vec2(1, 1); }
    static up() { return new Vec2(0, -1); }
    static down() { return new Vec2(0, 1); }
    static left() { return new Vec2(-1, 0); }
    static right() { return new Vec2(1, 0); }
    static fromAngle(rad, len = 1) { return new Vec2(Math.cos(rad) * len, Math.sin(rad) * len); }
    static add(a, b) { return new Vec2(a.x + b.x, a.y + b.y); }
    static sub(a, b) { return new Vec2(a.x - b.x, a.y - b.y); }
    static mul(a, s) { return new Vec2(a.x * s, a.y * s); }
    static dot(a, b) { return a.x * b.x + a.y * b.y; }
    static cross(a, b) { return a.x * b.y - a.y * b.x; }
    static dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    static distSq(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }
    static lerp(a, b, t) { return new Vec2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); }

    clone() { return new Vec2(this.x, this.y); }
    set(x, y) { this.x = x; this.y = y; return this; }
    copy(v) { this.x = v.x; this.y = v.y; return this; }
    add(v) { this.x += v.x; this.y += v.y; return this; }
    addScaled(v, s) { this.x += v.x * s; this.y += v.y * s; return this; }
    sub(v) { this.x -= v.x; this.y -= v.y; return this; }
    scale(s) { this.x *= s; this.y *= s; return this; }
    div(s) { if (Math.abs(s) > EPSILON) { this.x /= s; this.y /= s; } return this; }
    negate() { this.x = -this.x; this.y = -this.y; return this; }
    lengthSq() { return this.x * this.x + this.y * this.y; }
    length() { return Math.hypot(this.x, this.y); }
    angle() { return Math.atan2(this.y, this.x); }

    normalize() {
      const len = this.length();
      if (len > EPSILON) { this.x /= len; this.y /= len; }
      return this;
    }

    normalized() {
      return this.clone().normalize();
    }

    clampLength(maxLen) {
      const lSq = this.lengthSq();
      if (lSq > maxLen * maxLen) {
        const s = maxLen / Math.sqrt(lSq);
        this.x *= s;
        this.y *= s;
      }
      return this;
    }

    rotate(rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      const nx = this.x * c - this.y * s;
      const ny = this.x * s + this.y * c;
      this.x = nx;
      this.y = ny;
      return this;
    }

    perpLeft() { return new Vec2(-this.y, this.x); }
    perpRight() { return new Vec2(this.y, -this.x); }

    reflect(normal) {
      const d = 2 * (this.x * normal.x + this.y * normal.y);
      this.x -= d * normal.x;
      this.y -= d * normal.y;
      return this;
    }

    projectOnto(other) {
      const denom = other.lengthSq();
      if (denom < EPSILON) return Vec2.zero();
      const s = Vec2.dot(this, other) / denom;
      return new Vec2(other.x * s, other.y * s);
    }

    equals(other, eps = EPSILON) {
      return Math.abs(this.x - other.x) <= eps && Math.abs(this.y - other.y) <= eps;
    }

    toArray() { return [this.x, this.y]; }
    toString() { return `Vec2(${this.x.toFixed(2)}, ${this.y.toFixed(2)})`; }
  }

  // ==================== 3D VECTOR (FOR HEIGHT / LIGHTING / PARALLAX) ====================
  class Vec3 {
    constructor(x = 0, y = 0, z = 0) {
      this.x = x; this.y = y; this.z = z;
    }
    clone() { return new Vec3(this.x, this.y, this.z); }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
    scale(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
    lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
    length() { return Math.sqrt(this.lengthSq()); }
    normalize() {
      const l = this.length();
      if (l > EPSILON) { this.x /= l; this.y /= l; this.z /= l; }
      return this;
    }
    static dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
    static cross(a, b) {
      return new Vec3(
        a.y * b.z - a.z * b.y,
        a.z * b.x - a.x * b.z,
        a.x * b.y - a.y * b.x
      );
    }
    static lerp(a, b, t) {
      return new Vec3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
    }
  }

  // ==================== 2D AFFINE MATRIX 3x3 ====================
  class Mat3 {
    constructor(m = null) {
      this.m = m ? new Float32Array(m) : new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    }
    static identity() { return new Mat3(); }
    static translation(tx, ty) { return new Mat3([1, 0, tx, 0, 1, ty, 0, 0, 1]); }
    static scaling(sx, sy) { return new Mat3([sx, 0, 0, 0, sy, 0, 0, 0, 1]); }
    static rotation(rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      return new Mat3([c, -s, 0, s, c, 0, 0, 0, 1]);
    }
    static compose(tx, ty, rad, sx, sy) {
      const c = Math.cos(rad), s = Math.sin(rad);
      return new Mat3([c * sx, -s * sy, tx, s * sx, c * sy, ty, 0, 0, 1]);
    }

    multiply(other) {
      const a = this.m, b = other.m;
      const out = new Float32Array(9);
      out[0] = a[0] * b[0] + a[1] * b[3] + a[2] * b[6];
      out[1] = a[0] * b[1] + a[1] * b[4] + a[2] * b[7];
      out[2] = a[0] * b[2] + a[1] * b[5] + a[2] * b[8];
      out[3] = a[3] * b[0] + a[4] * b[3] + a[5] * b[6];
      out[4] = a[3] * b[1] + a[4] * b[4] + a[5] * b[7];
      out[5] = a[3] * b[2] + a[4] * b[5] + a[5] * b[8];
      out[6] = a[6] * b[0] + a[7] * b[3] + a[8] * b[6];
      out[7] = a[6] * b[1] + a[7] * b[4] + a[8] * b[7];
      out[8] = a[6] * b[2] + a[7] * b[5] + a[8] * b[8];
      return new Mat3(out);
    }

    transformPoint(x, y) {
      const m = this.m;
      return new Vec2(m[0] * x + m[1] * y + m[2], m[3] * x + m[4] * y + m[5]);
    }

    determinant() {
      const m = this.m;
      return m[0] * (m[4] * m[8] - m[5] * m[7])
           - m[1] * (m[3] * m[8] - m[5] * m[6])
           + m[2] * (m[3] * m[7] - m[4] * m[6]);
    }

    invert() {
      const m = this.m;
      const det = this.determinant();
      if (Math.abs(det) < EPSILON) return Mat3.identity();
      const inv = 1 / det;
      return new Mat3([
        (m[4] * m[8] - m[5] * m[7]) * inv,
        (m[2] * m[7] - m[1] * m[8]) * inv,
        (m[1] * m[5] - m[2] * m[4]) * inv,
        (m[5] * m[6] - m[3] * m[8]) * inv,
        (m[0] * m[8] - m[2] * m[6]) * inv,
        (m[2] * m[3] - m[0] * m[5]) * inv,
        (m[3] * m[7] - m[4] * m[6]) * inv,
        (m[1] * m[6] - m[0] * m[7]) * inv,
        (m[0] * m[4] - m[1] * m[3]) * inv,
      ]);
    }
  }

  // ==================== GEOMETRIC PRIMITIVES ====================
  class AABB {
    constructor(x = 0, y = 0, w = 0, h = 0) {
      this.x = x; this.y = y; this.w = w; this.h = h;
    }
    get left() { return this.x; }
    get right() { return this.x + this.w; }
    get top() { return this.y; }
    get bottom() { return this.y + this.h; }
    get cx() { return this.x + this.w * 0.5; }
    get cy() { return this.y + this.h * 0.5; }

    static fromCenter(cx, cy, halfW, halfH) {
      return new AABB(cx - halfW, cy - halfH, halfW * 2, halfH * 2);
    }

    containsPoint(px, py) {
      return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h;
    }

    intersects(other) {
      return this.x < other.x + other.w && this.x + this.w > other.x
          && this.y < other.y + other.h && this.y + this.h > other.y;
    }

    intersectsCircle(cx, cy, r) {
      const closestX = clamp(cx, this.x, this.x + this.w);
      const closestY = clamp(cy, this.y, this.y + this.h);
      const dx = cx - closestX, dy = cy - closestY;
      return dx * dx + dy * dy <= r * r;
    }

    expand(amount) {
      return new AABB(this.x - amount, this.y - amount, this.w + amount * 2, this.h + amount * 2);
    }

    union(other) {
      const x1 = Math.min(this.x, other.x);
      const y1 = Math.min(this.y, other.y);
      const x2 = Math.max(this.right, other.right);
      const y2 = Math.max(this.bottom, other.bottom);
      return new AABB(x1, y1, x2 - x1, y2 - y1);
    }

    intersection(other) {
      const x1 = Math.max(this.x, other.x);
      const y1 = Math.max(this.y, other.y);
      const x2 = Math.min(this.right, other.right);
      const y2 = Math.min(this.bottom, other.bottom);
      if (x2 <= x1 || y2 <= y1) return null;
      return new AABB(x1, y1, x2 - x1, y2 - y1);
    }
  }

  class Circle {
    constructor(x = 0, y = 0, r = 1) {
      this.x = x; this.y = y; this.r = r;
    }
    containsPoint(px, py) {
      const dx = px - this.x, dy = py - this.y;
      return dx * dx + dy * dy <= this.r * this.r;
    }
    intersects(other) {
      const dx = other.x - this.x, dy = other.y - this.y;
      const sumR = this.r + other.r;
      return dx * dx + dy * dy <= sumR * sumR;
    }
    toAABB() {
      return new AABB(this.x - this.r, this.y - this.r, this.r * 2, this.r * 2);
    }
  }

  class Polygon {
    constructor(vertices = []) {
      this.vertices = vertices.map((v) => (v instanceof Vec2 ? v.clone() : new Vec2(v.x, v.y)));
    }
    static regular(cx, cy, r, sides = 6, rot = 0) {
      const pts = [];
      for (let i = 0; i < sides; i++) {
        const a = rot + (i / sides) * TWO_PI;
        pts.push(new Vec2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
      }
      return new Polygon(pts);
    }
    getAxes() {
      const axes = [];
      const n = this.vertices.length;
      for (let i = 0; i < n; i++) {
        const p1 = this.vertices[i];
        const p2 = this.vertices[(i + 1) % n];
        const edge = Vec2.sub(p2, p1);
        axes.push(edge.perpLeft().normalize());
      }
      return axes;
    }
    project(axis) {
      let min = Infinity, max = -Infinity;
      for (const v of this.vertices) {
        const p = Vec2.dot(v, axis);
        if (p < min) min = p;
        if (p > max) max = p;
      }
      return { min, max };
    }
    containsPoint(px, py) {
      let inside = false;
      const vs = this.vertices;
      for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
        const xi = vs[i].x, yi = vs[i].y;
        const xj = vs[j].x, yj = vs[j].y;
        const intersect = ((yi > py) !== (yj > py))
          && (px < ((xj - xi) * (py - yi)) / ((yj - yi) || EPSILON) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }
    getBounds() {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const v of this.vertices) {
        if (v.x < minX) minX = v.x;
        if (v.y < minY) minY = v.y;
        if (v.x > maxX) maxX = v.x;
        if (v.y > maxY) maxY = v.y;
      }
      return new AABB(minX, minY, maxX - minX, maxY - minY);
    }
  }

  class Ray2D {
    constructor(ox, oy, dx, dy) {
      this.origin = new Vec2(ox, oy);
      this.dir = new Vec2(dx, dy).normalize();
    }
    pointAt(t) {
      return new Vec2(this.origin.x + this.dir.x * t, this.origin.y + this.dir.y * t);
    }
    intersectCircle(cx, cy, r) {
      const ocx = this.origin.x - cx;
      const ocy = this.origin.y - cy;
      const b = 2 * (ocx * this.dir.x + ocy * this.dir.y);
      const c = ocx * ocx + ocy * ocy - r * r;
      const disc = b * b - 4 * c;
      if (disc < 0) return null;
      const t = (-b - Math.sqrt(disc)) * 0.5;
      if (t < 0) return null;
      return { t, point: this.pointAt(t) };
    }
    intersectAABB(box) {
      const invX = Math.abs(this.dir.x) > EPSILON ? 1 / this.dir.x : Infinity;
      const invY = Math.abs(this.dir.y) > EPSILON ? 1 / this.dir.y : Infinity;
      const t1 = (box.left - this.origin.x) * invX;
      const t2 = (box.right - this.origin.x) * invX;
      const t3 = (box.top - this.origin.y) * invY;
      const t4 = (box.bottom - this.origin.y) * invY;
      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));
      if (tmax < 0 || tmin > tmax) return null;
      const t = tmin >= 0 ? tmin : tmax;
      return { t, point: this.pointAt(t) };
    }
  }

  // ==================== EASING LIBRARY (30 FUNCTIONS) ====================
  const Easing = {
    linear: (t) => t,
    inQuad: (t) => t * t,
    outQuad: (t) => t * (2 - t),
    inOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
    inCubic: (t) => t * t * t,
    outCubic: (t) => (--t) * t * t + 1,
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1),
    inQuart: (t) => t * t * t * t,
    outQuart: (t) => 1 - (--t) * t * t * t,
    inOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t),
    inQuint: (t) => t * t * t * t * t,
    outQuint: (t) => 1 + (--t) * t * t * t * t,
    inOutQuint: (t) => (t < 0.5 ? 16 * t * t * t * t * t : 1 + 16 * (--t) * t * t * t * t),
    inSine: (t) => 1 - Math.cos((t * PI) / 2),
    outSine: (t) => Math.sin((t * PI) / 2),
    inOutSine: (t) => -(Math.cos(PI * t) - 1) / 2,
    inExpo: (t) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),
    outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    inOutExpo: (t) => {
      if (t === 0 || t === 1) return t;
      return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
    },
    inCirc: (t) => 1 - Math.sqrt(1 - t * t),
    outCirc: (t) => Math.sqrt(1 - (--t) * t),
    inOutCirc: (t) => (t < 0.5 ? (1 - Math.sqrt(1 - 4 * t * t)) / 2 : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2),
    inBack: (t) => { const c1 = 1.70158; return (c1 + 1) * t * t * t - c1 * t * t; },
    outBack: (t) => { const c1 = 1.70158; return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    inOutBack: (t) => {
      const c2 = 1.70158 * 1.525;
      return t < 0.5
        ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
        : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
    },
    inElastic: (t) => {
      if (t === 0 || t === 1) return t;
      return -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * (TWO_PI / 3));
    },
    outElastic: (t) => {
      if (t === 0 || t === 1) return t;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TWO_PI / 3)) + 1;
    },
    outBounce: (t) => {
      const n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    },
    inBounce: (t) => 1 - Easing.outBounce(1 - t),
    inOutBounce: (t) => (t < 0.5 ? (1 - Easing.outBounce(1 - 2 * t)) / 2 : (1 + Easing.outBounce(2 * t - 1)) / 2),
  };

  // ==================== SPLINES (BEZIER & CATMULL-ROM) ====================
  const Spline = {
    quadraticBezier(p0, p1, p2, t) {
      const mt = 1 - t;
      return new Vec2(
        mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
        mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y
      );
    },
    cubicBezier(p0, p1, p2, p3, t) {
      const mt = 1 - t;
      const mt2 = mt * mt, t2 = t * t;
      return new Vec2(
        mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
        mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y
      );
    },
    catmullRom(p0, p1, p2, p3, t) {
      const t2 = t * t, t3 = t2 * t;
      return new Vec2(
        0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
      );
    },
    samplePath(points, segmentsPerSpan = 8) {
      if (points.length < 2) return points.slice();
      const out = [];
      for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[Math.max(0, i - 1)];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[Math.min(points.length - 1, i + 2)];
        for (let s = 0; s < segmentsPerSpan; s++) {
          out.push(Spline.catmullRom(p0, p1, p2, p3, s / segmentsPerSpan));
        }
      }
      out.push(points[points.length - 1]);
      return out;
    },
  };

  // ==================== DETERMINISTIC PRNG & 2D NOISE ====================
  class PRNG {
    constructor(seed = 1337) {
      this.seed = seed >>> 0;
      this.state = this.seed;
    }
    next() {
      let a = (this.state = (this.state + 0x6D2B79F5) | 0);
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(min, max) { return min + this.next() * (max - min); }
    int(min, max) { return Math.floor(this.range(min, max + 1)); }
    chance(p) { return this.next() < p; }
    pick(arr) { return arr.length ? arr[Math.floor(this.next() * arr.length)] : null; }
    weightedPick(items, weightFn) {
      let total = 0;
      for (const it of items) total += Math.max(0, weightFn(it));
      if (total <= 0) return items[0] || null;
      let r = this.next() * total;
      for (const it of items) {
        r -= Math.max(0, weightFn(it));
        if (r <= 0) return it;
      }
      return items[items.length - 1];
    }
    shuffle(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(this.next() * (i + 1));
        const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
      }
      return copy;
    }
  }

  class Noise2D {
    constructor(seed = 2026) {
      this.seed = seed >>> 0;
    }
    hash(ix, iy) {
      let n = (ix * 374761393 + iy * 668265263 + this.seed * 1442695041) | 0;
      n = (n ^ (n >>> 13)) * 1274126177;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    }
    value(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y);
      const fx = x - ix, fy = y - iy;
      const u = fx * fx * (3 - 2 * fx);
      const v = fy * fy * (3 - 2 * fy);
      const a = this.hash(ix, iy);
      const b = this.hash(ix + 1, iy);
      const c = this.hash(ix, iy + 1);
      const d = this.hash(ix + 1, iy + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    fbm(x, y, octaves = 4, lacunarity = 2.0, gain = 0.5) {
      let sum = 0, amp = 0.5, freq = 1, norm = 0;
      for (let i = 0; i < octaves; i++) {
        sum += this.value(x * freq, y * freq) * amp;
        norm += amp;
        freq *= lacunarity;
        amp *= gain;
      }
      return sum / (norm || 1);
    }
    ridged(x, y, octaves = 4) {
      let sum = 0, amp = 0.5, freq = 1, norm = 0;
      for (let i = 0; i < octaves; i++) {
        const n = 1 - Math.abs(this.value(x * freq, y * freq) * 2 - 1);
        sum += n * n * amp;
        norm += amp;
        freq *= 2.05;
        amp *= 0.5;
      }
      return sum / (norm || 1);
    }
    worley(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y);
      let minDist = Infinity;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cx = ix + dx, cy = iy + dy;
          const px = cx + this.hash(cx, cy);
          const py = cy + this.hash(cy + 17, cx + 31);
          const d = Math.hypot(x - px, y - py);
          if (d < minDist) minDist = d;
        }
      }
      return clamp(minDist, 0, 1.5) / 1.5;
    }
  }

  return {
    PI, TWO_PI, HALF_PI, DEG2RAD, RAD2DEG, EPSILON,
    clamp, lerp, damp, inverseLerp, remap, smoothstep, smootherstep,
    wrapAngle, lerpAngle, approxEqual, sign, moveTowards, pingPong,
    Vec2, Vec3, Mat3, AABB, Circle, Polygon, Ray2D, Easing, Spline, PRNG, Noise2D,
  };
})();
