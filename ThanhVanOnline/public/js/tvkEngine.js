// ============================================================================
// THANH VÂN KÝ ONLINE — UNIFIED 2D XIANXIA MMORPG GAME ENGINE (TVK_ENGINE v2.5)
// Assembled cleanly from 48 modular engine subsystems in engine_src/
// Supports Browser (window.TVK_ENGINE) & Node.js (CommonJS / ESM tests)
// ============================================================================

(function (globalScope) {
  "use strict";

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 01_math_geometry.js
// ----------------------------------------------------------------------------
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

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 02_core_ecs.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 02: CORE ENGINE ARCHITECTURE — EVENT BUS, OBJECT POOL, ECS, SCENES & LOOP
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Core = (() => {
  // ==================== PRIORITY EVENT BUS ====================
  class EventBus {
    constructor() {
      this._listeners = new Map();
      this._wildcard = [];
      this._history = [];
      this.maxHistory = 120;
    }

    on(event, fn, priority = 0) {
      if (event === "*") {
        const entry = { fn, priority, once: false };
        this._wildcard.push(entry);
        this._wildcard.sort((a, b) => b.priority - a.priority);
        return () => this.off("*", fn);
      }
      if (!this._listeners.has(event)) this._listeners.set(event, []);
      const list = this._listeners.get(event);
      list.push({ fn, priority, once: false });
      list.sort((a, b) => b.priority - a.priority);
      return () => this.off(event, fn);
    }

    once(event, fn, priority = 0) {
      if (!this._listeners.has(event)) this._listeners.set(event, []);
      const list = this._listeners.get(event);
      list.push({ fn, priority, once: true });
      list.sort((a, b) => b.priority - a.priority);
      return () => this.off(event, fn);
    }

    off(event, fn) {
      if (event === "*") {
        this._wildcard = this._wildcard.filter((e) => e.fn !== fn);
        return;
      }
      const list = this._listeners.get(event);
      if (!list) return;
      this._listeners.set(event, list.filter((e) => e.fn !== fn));
    }

    emit(event, payload = null) {
      this._history.push({ event, ts: Date.now() });
      if (this._history.length > this.maxHistory) this._history.shift();
      const list = this._listeners.get(event);
      let cancelled = false;
      const ctx = { event, payload, cancel: () => { cancelled = true; } };
      if (list && list.length) {
        const copy = list.slice();
        for (const entry of copy) {
          if (entry.once) this.off(event, entry.fn);
          entry.fn(payload, ctx);
          if (cancelled) break;
        }
      }
      if (!cancelled && this._wildcard.length) {
        for (const entry of this._wildcard) {
          entry.fn(event, payload, ctx);
          if (cancelled) break;
        }
      }
      return !cancelled;
    }

    clear(event = null) {
      if (event) this._listeners.delete(event);
      else { this._listeners.clear(); this._wildcard.length = 0; }
    }

    getRecentEvents(limit = 20) {
      return this._history.slice(-limit);
    }
  }

  // ==================== GENERIC OBJECT POOL ====================
  class ObjectPool {
    constructor(factoryFn, resetFn = null, initialSize = 32, maxSize = 2048) {
      this._factory = factoryFn;
      this._reset = resetFn;
      this._maxSize = maxSize;
      this._free = [];
      this._active = new Set();
      this.stats = { created: 0, acquired: 0, released: 0, peakActive: 0 };
      for (let i = 0; i < initialSize; i++) {
        this._free.push(this._factory());
        this.stats.created++;
      }
    }

    acquire() {
      let obj;
      if (this._free.length > 0) {
        obj = this._free.pop();
      } else {
        obj = this._factory();
        this.stats.created++;
      }
      this._active.add(obj);
      this.stats.acquired++;
      if (this._active.size > this.stats.peakActive) this.stats.peakActive = this._active.size;
      return obj;
    }

    release(obj) {
      if (!this._active.has(obj)) return false;
      this._active.delete(obj);
      if (this._reset) this._reset(obj);
      if (this._free.length < this._maxSize) this._free.push(obj);
      this.stats.released++;
      return true;
    }

    releaseAll() {
      for (const obj of Array.from(this._active)) this.release(obj);
    }

    forEachActive(fn) {
      for (const obj of this._active) fn(obj);
    }

    get activeCount() { return this._active.size; }
    get freeCount() { return this._free.length; }
  }

  // ==================== SERVICE LOCATOR ====================
  class ServiceLocator {
    constructor() {
      this._services = new Map();
    }
    register(name, instance) {
      this._services.set(name, instance);
      return instance;
    }
    get(name) {
      if (!this._services.has(name)) throw new Error(`TVK Service not registered: ${name}`);
      return this._services.get(name);
    }
    tryGet(name) {
      return this._services.get(name) || null;
    }
    has(name) {
      return this._services.has(name);
    }
    unregister(name) {
      return this._services.delete(name);
    }
    list() {
      return Array.from(this._services.keys());
    }
  }

  // ==================== ENTITY COMPONENT SYSTEM (ECS) ====================
  class ECSWorld {
    constructor(bus = null) {
      this.bus = bus || new EventBus();
      this._nextId = 1;
      this._entities = new Set();
      this._tags = new Map(); // tag -> Set<entityId>
      this._components = new Map(); // compName -> Map<entityId, data>
      this._systems = [];
      this._destroyQueue = [];
      this._queryCache = new Map();
    }

    createEntity(initialComponents = null, tags = []) {
      const id = this._nextId++;
      this._entities.add(id);
      if (initialComponents) {
        for (const [k, v] of Object.entries(initialComponents)) {
          this.addComponent(id, k, v);
        }
      }
      for (const t of tags) this.addTag(id, t);
      this.bus.emit("ecs:entityCreated", { id });
      return id;
    }

    destroyEntity(id) {
      if (!this._entities.has(id)) return;
      this._destroyQueue.push(id);
    }

    flushDestroyed() {
      while (this._destroyQueue.length > 0) {
        const id = this._destroyQueue.pop();
        if (!this._entities.has(id)) continue;
        this._entities.delete(id);
        for (const store of this._components.values()) store.delete(id);
        for (const set of this._tags.values()) set.delete(id);
        this._queryCache.clear();
        this.bus.emit("ecs:entityDestroyed", { id });
      }
    }

    hasEntity(id) { return this._entities.has(id); }
    get entityCount() { return this._entities.size; }

    addComponent(id, name, data = {}) {
      if (!this._entities.has(id)) return null;
      if (!this._components.has(name)) this._components.set(name, new Map());
      this._components.get(name).set(id, data);
      this._queryCache.clear();
      return data;
    }

    getComponent(id, name) {
      const store = this._components.get(name);
      return store ? store.get(id) : undefined;
    }

    hasComponent(id, name) {
      const store = this._components.get(name);
      return Boolean(store && store.has(id));
    }

    removeComponent(id, name) {
      const store = this._components.get(name);
      if (!store) return false;
      const ok = store.delete(id);
      if (ok) this._queryCache.clear();
      return ok;
    }

    addTag(id, tag) {
      if (!this._entities.has(id)) return;
      if (!this._tags.has(tag)) this._tags.set(tag, new Set());
      this._tags.get(tag).add(id);
    }

    removeTag(id, tag) {
      const set = this._tags.get(tag);
      if (set) set.delete(id);
    }

    hasTag(id, tag) {
      const set = this._tags.get(tag);
      return Boolean(set && set.has(id));
    }

    getByTag(tag) {
      const set = this._tags.get(tag);
      return set ? Array.from(set) : [];
    }

    query(...compNames) {
      const key = compNames.join("|");
      if (this._queryCache.has(key)) return this._queryCache.get(key);
      if (compNames.length === 0) return Array.from(this._entities);

      const stores = compNames.map((n) => this._components.get(n));
      if (stores.some((s) => !s || s.size === 0)) {
        this._queryCache.set(key, []);
        return [];
      }
      // Iterate over smallest component store for maximum cache locality
      let smallestIdx = 0;
      for (let i = 1; i < stores.length; i++) {
        if (stores[i].size < stores[smallestIdx].size) smallestIdx = i;
      }
      const result = [];
      for (const id of stores[smallestIdx].keys()) {
        let match = true;
        for (let i = 0; i < stores.length; i++) {
          if (i !== smallestIdx && !stores[i].has(id)) { match = false; break; }
        }
        if (match) result.push(id);
      }
      this._queryCache.set(key, result);
      return result;
    }

    addSystem(name, updateFn, priority = 0, phase = "update") {
      this._systems.push({ name, updateFn, priority, phase, enabled: true, lastMs: 0 });
      this._systems.sort((a, b) => b.priority - a.priority);
    }

    setSystemEnabled(name, enabled) {
      const s = this._systems.find((x) => x.name === name);
      if (s) s.enabled = Boolean(enabled);
    }

    runPhase(phase, dt, extra = null) {
      for (const sys of this._systems) {
        if (!sys.enabled || sys.phase !== phase) continue;
        const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
        sys.updateFn(this, dt, extra);
        const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
        sys.lastMs = t1 - t0;
      }
      if (phase === "update" || phase === "fixed") this.flushDestroyed();
    }

    getSystemTimings() {
      return this._systems.map((s) => ({ name: s.name, phase: s.phase, enabled: s.enabled, ms: Number(s.lastMs.toFixed(3)) }));
    }
  }

  // ==================== TWEEN ENGINE ====================
  class TweenManager {
    constructor() {
      this._tweens = [];
    }

    to(target, props, durationSec, easingFn = null, onComplete = null) {
      const startVals = {};
      for (const k of Object.keys(props)) startVals[k] = Number(target[k] || 0);
      const tw = {
        target, props, startVals, duration: Math.max(0.001, durationSec),
        elapsed: 0, delay: 0, easing: easingFn || ((t) => t),
        onComplete, onUpdate: null, cancelled: false, yoyo: false, loops: 0,
      };
      this._tweens.push(tw);
      return tw;
    }

    cancelFor(target) {
      for (const tw of this._tweens) if (tw.target === target) tw.cancelled = true;
    }

    update(dt) {
      for (let i = this._tweens.length - 1; i >= 0; i--) {
        const tw = this._tweens[i];
        if (tw.cancelled) { this._tweens.splice(i, 1); continue; }
        if (tw.delay > 0) { tw.delay -= dt; continue; }
        tw.elapsed += dt;
        const rawT = Math.min(1, tw.elapsed / tw.duration);
        const eT = tw.easing(rawT);
        for (const k of Object.keys(tw.props)) {
          tw.target[k] = tw.startVals[k] + (tw.props[k] - tw.startVals[k]) * eT;
        }
        if (tw.onUpdate) tw.onUpdate(eT, tw.target);
        if (rawT >= 1) {
          if (tw.loops !== 0) {
            if (tw.loops > 0) tw.loops--;
            tw.elapsed = 0;
            if (tw.yoyo) {
              const tmp = tw.startVals;
              tw.startVals = { ...tw.props };
              tw.props = tmp;
            }
          } else {
            this._tweens.splice(i, 1);
            if (tw.onComplete) tw.onComplete(tw.target);
          }
        }
      }
    }

    get count() { return this._tweens.length; }
  }

  // ==================== TIMER & COROUTINE SCHEDULER ====================
  class TimerScheduler {
    constructor() {
      this._nextId = 1;
      this._tasks = [];
    }

    after(delaySec, fn) {
      const id = this._nextId++;
      this._tasks.push({ id, remaining: delaySec, interval: 0, repeat: 0, fn, cancelled: false });
      return id;
    }

    every(intervalSec, fn, repeatCount = -1) {
      const id = this._nextId++;
      this._tasks.push({ id, remaining: intervalSec, interval: intervalSec, repeat: repeatCount, fn, cancelled: false });
      return id;
    }

    cancel(id) {
      const t = this._tasks.find((x) => x.id === id);
      if (t) t.cancelled = true;
    }

    update(dt) {
      for (let i = this._tasks.length - 1; i >= 0; i--) {
        const t = this._tasks[i];
        if (t.cancelled) { this._tasks.splice(i, 1); continue; }
        t.remaining -= dt;
        if (t.remaining <= 0) {
          t.fn();
          if (t.interval > 0 && (t.repeat < 0 || t.repeat > 1)) {
            if (t.repeat > 1) t.repeat--;
            t.remaining += t.interval;
          } else {
            this._tasks.splice(i, 1);
          }
        }
      }
    }

    clear() { this._tasks.length = 0; }
  }

  // ==================== SCENE MANAGER ====================
  class Scene {
    constructor(name) {
      this.name = name;
      this.active = false;
    }
    onEnter(params) {}
    onExit() {}
    onPause() {}
    onResume() {}
    onFixedUpdate(dt) {}
    onUpdate(dt) {}
    onRender(ctx, alpha) {}
  }

  class SceneManager {
    constructor(bus = null) {
      this.bus = bus || new EventBus();
      this._scenes = new Map();
      this._stack = [];
    }

    register(scene) {
      this._scenes.set(scene.name, scene);
      return this;
    }

    switchTo(name, params = null) {
      const next = this._scenes.get(name);
      if (!next) throw new Error(`Scene not found: ${name}`);
      while (this._stack.length > 0) {
        const top = this._stack.pop();
        top.active = false;
        top.onExit();
      }
      this._stack.push(next);
      next.active = true;
      next.onEnter(params);
      this.bus.emit("scene:changed", { name, params });
    }

    push(name, params = null) {
      const next = this._scenes.get(name);
      if (!next) throw new Error(`Scene not found: ${name}`);
      const cur = this.current;
      if (cur) cur.onPause();
      this._stack.push(next);
      next.active = true;
      next.onEnter(params);
    }

    pop() {
      if (this._stack.length === 0) return null;
      const top = this._stack.pop();
      top.active = false;
      top.onExit();
      const cur = this.current;
      if (cur) cur.onResume();
      return top;
    }

    get current() {
      return this._stack.length ? this._stack[this._stack.length - 1] : null;
    }

    fixedUpdate(dt) {
      const cur = this.current;
      if (cur) cur.onFixedUpdate(dt);
    }

    update(dt) {
      const cur = this.current;
      if (cur) cur.onUpdate(dt);
    }

    render(ctx, alpha) {
      for (const s of this._stack) s.onRender(ctx, alpha);
    }
  }

  // ==================== FIXED-TIMESTEP GAME LOOP ====================
  class GameLoop {
    constructor(opts = {}) {
      this.fixedDt = opts.fixedDt || (1 / 60);
      this.maxFrameDt = opts.maxFrameDt || 0.1;
      this.timeScale = 1.0;
      this.onFixedUpdate = opts.onFixedUpdate || (() => {});
      this.onUpdate = opts.onUpdate || (() => {});
      this.onRender = opts.onRender || (() => {});

      this._running = false;
      this._rafId = null;
      this._lastTime = 0;
      this._accumulator = 0;
      this._hitStopTimer = 0;

      this.fps = 60;
      this.frameCount = 0;
      this.elapsedTime = 0;
      this._fpsFrames = 0;
      this._fpsTimer = 0;
    }

    triggerHitStop(durationSec) {
      this._hitStopTimer = Math.max(this._hitStopTimer, durationSec);
    }

    start() {
      if (this._running) return;
      this._running = true;
      this._lastTime = typeof performance !== "undefined" ? performance.now() : Date.now();
      const tick = (now) => {
        if (!this._running) return;
        const rawDt = Math.min(this.maxFrameDt, Math.max(0, (now - this._lastTime) / 1000));
        this._lastTime = now;
        this.step(rawDt);
        if (typeof requestAnimationFrame !== "undefined") {
          this._rafId = requestAnimationFrame(tick);
        }
      };
      if (typeof requestAnimationFrame !== "undefined") {
        this._rafId = requestAnimationFrame(tick);
      }
    }

    stop() {
      this._running = false;
      if (this._rafId !== null && typeof cancelAnimationFrame !== "undefined") {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    step(rawDt) {
      this.frameCount++;
      this._fpsFrames++;
      this._fpsTimer += rawDt;
      if (this._fpsTimer >= 0.5) {
        this.fps = Math.round(this._fpsFrames / this._fpsTimer);
        this._fpsFrames = 0;
        this._fpsTimer = 0;
      }

      if (this._hitStopTimer > 0) {
        this._hitStopTimer = Math.max(0, this._hitStopTimer - rawDt);
        this.onRender(0);
        return;
      }

      const dt = rawDt * this.timeScale;
      this.elapsedTime += dt;
      this._accumulator += dt;

      let steps = 0;
      while (this._accumulator >= this.fixedDt && steps < 6) {
        this.onFixedUpdate(this.fixedDt);
        this._accumulator -= this.fixedDt;
        steps++;
      }

      this.onUpdate(dt);
      const alpha = this._accumulator / this.fixedDt;
      this.onRender(alpha);
    }
  }

  return {
    EventBus, ObjectPool, ServiceLocator, ECSWorld, TweenManager, TimerScheduler,
    Scene, SceneManager, GameLoop,
  };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 03_physics_collision.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 03: 2D PHYSICS, SPATIAL HASH, QUADTREE, SAT COLLISION & RAYCASTING
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Physics = (() => {
  const { Vec2, AABB, Circle, Polygon, Ray2D, clamp, EPSILON } = TVK_Math;

  // ==================== SPATIAL HASH GRID (O(1) BROADPHASE) ====================
  class SpatialHashGrid {
    constructor(cellSize = 128) {
      this.cellSize = cellSize;
      this._cells = new Map();
      this._itemCells = new Map();
    }

    _key(cx, cy) { return `${cx},${cy}`; }

    insert(item, bounds) {
      this.remove(item);
      const x0 = Math.floor(bounds.left / this.cellSize);
      const x1 = Math.floor(bounds.right / this.cellSize);
      const y0 = Math.floor(bounds.top / this.cellSize);
      const y1 = Math.floor(bounds.bottom / this.cellSize);
      const keys = [];
      for (let cy = y0; cy <= y1; cy++) {
        for (let cx = x0; cx <= x1; cx++) {
          const k = this._key(cx, cy);
          if (!this._cells.has(k)) this._cells.set(k, new Set());
          this._cells.get(k).add(item);
          keys.push(k);
        }
      }
      this._itemCells.set(item, keys);
    }

    remove(item) {
      const keys = this._itemCells.get(item);
      if (!keys) return;
      for (const k of keys) {
        const set = this._cells.get(k);
        if (set) {
          set.delete(item);
          if (set.size === 0) this._cells.delete(k);
        }
      }
      this._itemCells.delete(item);
    }

    queryRect(bounds) {
      const x0 = Math.floor(bounds.left / this.cellSize);
      const x1 = Math.floor(bounds.right / this.cellSize);
      const y0 = Math.floor(bounds.top / this.cellSize);
      const y1 = Math.floor(bounds.bottom / this.cellSize);
      const result = new Set();
      for (let cy = y0; cy <= y1; cy++) {
        for (let cx = x0; cx <= x1; cx++) {
          const set = this._cells.get(this._key(cx, cy));
          if (set) {
            for (const it of set) result.add(it);
          }
        }
      }
      return Array.from(result);
    }

    queryRadius(cx, cy, radius) {
      const box = new AABB(cx - radius, cy - radius, radius * 2, radius * 2);
      return this.queryRect(box);
    }

    clear() {
      this._cells.clear();
      this._itemCells.clear();
    }

    get cellCount() { return this._cells.size; }
    get itemCount() { return this._itemCells.size; }
  }

  // ==================== QUADTREE (HIERARCHICAL SPATIAL INDEX) ====================
  class QuadTree {
    constructor(bounds, capacity = 8, maxDepth = 6, depth = 0) {
      this.bounds = bounds;
      this.capacity = capacity;
      this.maxDepth = maxDepth;
      this.depth = depth;
      this.items = []; // { item, bounds }
      this.children = null;
    }

    subdivide() {
      const { x, y, w, h } = this.bounds;
      const hw = w * 0.5, hh = h * 0.5;
      const nd = this.depth + 1;
      this.children = [
        new QuadTree(new AABB(x, y, hw, hh), this.capacity, this.maxDepth, nd),
        new QuadTree(new AABB(x + hw, y, hw, hh), this.capacity, this.maxDepth, nd),
        new QuadTree(new AABB(x, y + hh, hw, hh), this.capacity, this.maxDepth, nd),
        new QuadTree(new AABB(x + hw, y + hh, hw, hh), this.capacity, this.maxDepth, nd),
      ];
    }

    insert(item, bounds) {
      if (!this.bounds.intersects(bounds)) return false;
      if (!this.children && (this.items.length < this.capacity || this.depth >= this.maxDepth)) {
        this.items.push({ item, bounds });
        return true;
      }
      if (!this.children) {
        this.subdivide();
        const prev = this.items;
        this.items = [];
        for (const entry of prev) this._insertIntoChildren(entry.item, entry.bounds);
      }
      return this._insertIntoChildren(item, bounds);
    }

    _insertIntoChildren(item, bounds) {
      let inserted = false;
      for (const ch of this.children) {
        if (ch.insert(item, bounds)) inserted = true;
      }
      return inserted;
    }

    query(rangeBounds, outSet = new Set()) {
      if (!this.bounds.intersects(rangeBounds)) return outSet;
      for (const entry of this.items) {
        if (entry.bounds.intersects(rangeBounds)) outSet.add(entry.item);
      }
      if (this.children) {
        for (const ch of this.children) ch.query(rangeBounds, outSet);
      }
      return outSet;
    }

    clear() {
      this.items.length = 0;
      if (this.children) {
        for (const ch of this.children) ch.clear();
        this.children = null;
      }
    }
  }

  // ==================== RIGIDBODY & COLLIDER 2D ====================
  class RigidBody2D {
    constructor(opts = {}) {
      this.id = opts.id || `rb_${Math.random().toString(36).slice(2, 8)}`;
      this.pos = new Vec2(opts.x || 0, opts.y || 0);
      this.prevPos = this.pos.clone();
      this.vel = new Vec2(opts.vx || 0, opts.vy || 0);
      this.acc = new Vec2(0, 0);
      this.mass = opts.isStatic ? 0 : Math.max(0.01, opts.mass || 1);
      this.invMass = opts.isStatic ? 0 : (1 / this.mass);
      this.restitution = clamp(opts.restitution ?? 0.2, 0, 1);
      this.drag = clamp(opts.drag ?? 6.0, 0, 50);
      this.maxSpeed = opts.maxSpeed || 1200;
      this.isStatic = Boolean(opts.isStatic);
      this.isTrigger = Boolean(opts.isTrigger);
      this.layer = opts.layer ?? 1;
      this.mask = opts.mask ?? 0xFFFF;
      this.shape = opts.shape || "circle"; // "circle" | "aabb"
      this.radius = opts.radius || 18;
      this.halfW = opts.halfW || 18;
      this.halfH = opts.halfH || 18;
      this.userData = opts.userData || null;
      this.onCollision = opts.onCollision || null;
      this.onTrigger = opts.onTrigger || null;
    }

    applyForce(fx, fy) {
      if (this.isStatic) return;
      this.acc.x += fx * this.invMass;
      this.acc.y += fy * this.invMass;
    }

    applyImpulse(ix, iy) {
      if (this.isStatic) return;
      this.vel.x += ix * this.invMass;
      this.vel.y += iy * this.invMass;
    }

    applyKnockback(fromX, fromY, strength) {
      if (this.isStatic) return;
      const dx = this.pos.x - fromX;
      const dy = this.pos.y - fromY;
      const d = Math.hypot(dx, dy) || 1;
      this.applyImpulse((dx / d) * strength, (dy / d) * strength);
    }

    getBounds() {
      if (this.shape === "aabb") {
        return AABB.fromCenter(this.pos.x, this.pos.y, this.halfW, this.halfH);
      }
      return new AABB(this.pos.x - this.radius, this.pos.y - this.radius, this.radius * 2, this.radius * 2);
    }

    integrate(dt) {
      this.prevPos.copy(this.pos);
      if (this.isStatic) return;
      this.vel.x += this.acc.x * dt;
      this.vel.y += this.acc.y * dt;
      const damping = Math.exp(-this.drag * dt);
      this.vel.x *= damping;
      this.vel.y *= damping;
      this.vel.clampLength(this.maxSpeed);
      this.pos.x += this.vel.x * dt;
      this.pos.y += this.vel.y * dt;
      this.acc.set(0, 0);
    }
  }

  // ==================== NARROWPHASE COLLISION + SAT ====================
  const Collision = {
    circleVsCircle(a, b) {
      const dx = b.pos.x - a.pos.x;
      const dy = b.pos.y - a.pos.y;
      const distSq = dx * dx + dy * dy;
      const sumR = a.radius + b.radius;
      if (distSq >= sumR * sumR) return null;
      const dist = Math.sqrt(distSq);
      const nx = dist > EPSILON ? dx / dist : 1;
      const ny = dist > EPSILON ? dy / dist : 0;
      return { normal: new Vec2(nx, ny), penetration: sumR - dist };
    },

    aabbVsAabb(a, b) {
      const dx = b.pos.x - a.pos.x;
      const px = (a.halfW + b.halfW) - Math.abs(dx);
      if (px <= 0) return null;
      const dy = b.pos.y - a.pos.y;
      const py = (a.halfH + b.halfH) - Math.abs(dy);
      if (py <= 0) return null;
      if (px < py) {
        return { normal: new Vec2(dx < 0 ? -1 : 1, 0), penetration: px };
      }
      return { normal: new Vec2(0, dy < 0 ? -1 : 1), penetration: py };
    },

    circleVsAabb(circleBody, boxBody) {
      const dx = circleBody.pos.x - boxBody.pos.x;
      const dy = circleBody.pos.y - boxBody.pos.y;
      const clampedX = clamp(dx, -boxBody.halfW, boxBody.halfW);
      const clampedY = clamp(dy, -boxBody.halfH, boxBody.halfH);
      let nx = dx - clampedX;
      let ny = dy - clampedY;
      let distSq = nx * nx + ny * ny;

      if (distSq > circleBody.radius * circleBody.radius) return null;

      // Center of circle is inside AABB
      if (distSq < EPSILON) {
        const ox = boxBody.halfW - Math.abs(dx);
        const oy = boxBody.halfH - Math.abs(dy);
        if (ox < oy) {
          return { normal: new Vec2(dx < 0 ? 1 : -1, 0), penetration: circleBody.radius + ox };
        }
        return { normal: new Vec2(0, dy < 0 ? 1 : -1), penetration: circleBody.radius + oy };
      }

      const dist = Math.sqrt(distSq);
      return { normal: new Vec2(-nx / dist, -ny / dist), penetration: circleBody.radius - dist };
    },

    polygonVsPolygonSAT(polyA, polyB) {
      const axes = polyA.getAxes().concat(polyB.getAxes());
      let minOverlap = Infinity;
      let smallestAxis = null;
      for (const axis of axes) {
        const pA = polyA.project(axis);
        const pB = polyB.project(axis);
        const overlap = Math.min(pA.max, pB.max) - Math.max(pA.min, pB.min);
        if (overlap <= 0) return null;
        if (overlap < minOverlap) {
          minOverlap = overlap;
          smallestAxis = axis;
        }
      }
      return { normal: smallestAxis, penetration: minOverlap };
    },

    detect(a, b) {
      if (a.shape === "circle" && b.shape === "circle") return Collision.circleVsCircle(a, b);
      if (a.shape === "aabb" && b.shape === "aabb") return Collision.aabbVsAabb(a, b);
      if (a.shape === "circle" && b.shape === "aabb") return Collision.circleVsAabb(a, b);
      const rev = Collision.circleVsAabb(b, a);
      if (!rev) return null;
      return { normal: rev.normal.negate(), penetration: rev.penetration };
    },
  };

  // ==================== PHYSICS WORLD ====================
  class PhysicsWorld2D {
    constructor(opts = {}) {
      this.grid = new SpatialHashGrid(opts.cellSize || 128);
      this.bodies = new Map();
      this.gravity = new Vec2(opts.gx || 0, opts.gy || 0);
      this.iterations = opts.iterations || 3;
      this.worldBounds = opts.worldBounds || new AABB(0, 0, 4096, 4096);
      this.activeContacts = [];
    }

    addBody(body) {
      this.bodies.set(body.id, body);
      this.grid.insert(body, body.getBounds());
      return body;
    }

    removeBody(idOrBody) {
      const body = typeof idOrBody === "string" ? this.bodies.get(idOrBody) : idOrBody;
      if (!body) return false;
      this.bodies.delete(body.id);
      this.grid.remove(body);
      return true;
    }

    step(dt) {
      this.activeContacts.length = 0;
      for (const body of this.bodies.values()) {
        if (!body.isStatic) {
          body.applyForce(this.gravity.x * body.mass, this.gravity.y * body.mass);
          body.integrate(dt);
          // Clamp inside world bounds
          body.pos.x = clamp(body.pos.x, this.worldBounds.left + body.radius, this.worldBounds.right - body.radius);
          body.pos.y = clamp(body.pos.y, this.worldBounds.top + body.radius, this.worldBounds.bottom - body.radius);
          this.grid.insert(body, body.getBounds());
        }
      }

      const checked = new Set();
      for (const a of this.bodies.values()) {
        const candidates = this.grid.queryRect(a.getBounds());
        for (const b of candidates) {
          if (a === b) continue;
          const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
          if (checked.has(pairKey)) continue;
          checked.add(pairKey);

          if ((a.layer & b.mask) === 0 || (b.layer & a.mask) === 0) continue;
          if (a.isStatic && b.isStatic) continue;

          const manifold = Collision.detect(a, b);
          if (!manifold) continue;

          this.activeContacts.push({ a, b, ...manifold });
          if (a.isTrigger || b.isTrigger) {
            if (a.onTrigger) a.onTrigger(b, manifold);
            if (b.onTrigger) b.onTrigger(a, manifold);
            continue;
          }

          this._resolveContact(a, b, manifold);
          if (a.onCollision) a.onCollision(b, manifold);
          if (b.onCollision) b.onCollision(a, manifold);
        }
      }
    }

    _resolveContact(a, b, m) {
      const totalInvMass = a.invMass + b.invMass;
      if (totalInvMass <= EPSILON) return;

      // Positional correction (prevents sinking)
      const percent = 0.8;
      const corrMag = (Math.max(m.penetration - 0.05, 0) / totalInvMass) * percent;
      const cx = m.normal.x * corrMag;
      const cy = m.normal.y * corrMag;
      a.pos.x -= cx * a.invMass;
      a.pos.y -= cy * a.invMass;
      b.pos.x += cx * b.invMass;
      b.pos.y += cy * b.invMass;

      // Impulse velocity resolution
      const rvx = b.vel.x - a.vel.x;
      const rvy = b.vel.y - a.vel.y;
      const velAlongNormal = rvx * m.normal.x + rvy * m.normal.y;
      if (velAlongNormal > 0) return;

      const e = Math.min(a.restitution, b.restitution);
      const j = -(1 + e) * velAlongNormal / totalInvMass;
      const ix = j * m.normal.x;
      const iy = j * m.normal.y;
      a.vel.x -= ix * a.invMass;
      a.vel.y -= iy * a.invMass;
      b.vel.x += ix * b.invMass;
      b.vel.y += iy * b.invMass;
    }

    raycast(ox, oy, dx, dy, maxDist = 1000, layerMask = 0xFFFF) {
      const ray = new Ray2D(ox, oy, dx, dy);
      const end = ray.pointAt(maxDist);
      const box = new AABB(
        Math.min(ox, end.x) - 32, Math.min(oy, end.y) - 32,
        Math.abs(end.x - ox) + 64, Math.abs(end.y - oy) + 64
      );
      const candidates = this.grid.queryRect(box);
      let closest = null;
      for (const body of candidates) {
        if ((body.layer & layerMask) === 0) continue;
        const hit = body.shape === "aabb"
          ? ray.intersectAABB(body.getBounds())
          : ray.intersectCircle(body.pos.x, body.pos.y, body.radius);
        if (hit && hit.t <= maxDist && (!closest || hit.t < closest.t)) {
          closest = { body, t: hit.t, point: hit.point };
        }
      }
      return closest;
    }

    overlapCircle(cx, cy, radius, layerMask = 0xFFFF) {
      const cands = this.grid.queryRadius(cx, cy, radius);
      const hits = [];
      for (const body of cands) {
        if ((body.layer & layerMask) === 0) continue;
        const d = Math.hypot(body.pos.x - cx, body.pos.y - cy);
        if (d <= radius + body.radius) hits.push(body);
      }
      return hits;
    }
  }

  return { SpatialHashGrid, QuadTree, RigidBody2D, Collision, PhysicsWorld2D };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 04_pathfinding_ai.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 04: PATHFINDING (A*, FLOW FIELD), STEERING, FSM & BEHAVIOR TREES
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_AI = (() => {
  const { Vec2, clamp } = TVK_Math;

  // ==================== BINARY MIN-HEAP FOR FAST A* ====================
  class BinaryHeap {
    constructor(scoreFn) {
      this._data = [];
      this._score = scoreFn;
    }
    get size() { return this._data.length; }
    push(node) {
      this._data.push(node);
      this._bubbleUp(this._data.length - 1);
    }
    pop() {
      const top = this._data[0];
      const end = this._data.pop();
      if (this._data.length > 0) {
        this._data[0] = end;
        this._sinkDown(0);
      }
      return top;
    }
    _bubbleUp(n) {
      const elem = this._data[n];
      const score = this._score(elem);
      while (n > 0) {
        const parentN = (n - 1) >> 1;
        const parent = this._data[parentN];
        if (score >= this._score(parent)) break;
        this._data[parentN] = elem;
        this._data[n] = parent;
        n = parentN;
      }
    }
    _sinkDown(n) {
      const len = this._data.length;
      const elem = this._data[n];
      const elemScore = this._score(elem);
      while (true) {
        const leftN = (n << 1) + 1;
        const rightN = leftN + 1;
        let swap = -1;
        let leftScore = Infinity;
        if (leftN < len) {
          leftScore = this._score(this._data[leftN]);
          if (leftScore < elemScore) swap = leftN;
        }
        if (rightN < len) {
          const rightScore = this._score(this._data[rightN]);
          if (rightScore < (swap === -1 ? elemScore : leftScore)) swap = rightN;
        }
        if (swap === -1) break;
        this._data[n] = this._data[swap];
        this._data[swap] = elem;
        n = swap;
      }
    }
  }

  // ==================== NAVGRID & A* PATHFINDER ====================
  class NavGrid {
    constructor(cols, rows, cellSize = 32) {
      this.cols = cols;
      this.rows = rows;
      this.cellSize = cellSize;
      this.walkable = new Uint8Array(cols * rows).fill(1);
      this.costs = new Float32Array(cols * rows).fill(1);
    }

    inBounds(cx, cy) {
      return cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows;
    }

    idx(cx, cy) { return cy * this.cols + cx; }

    setWalkable(cx, cy, ok) {
      if (this.inBounds(cx, cy)) this.walkable[this.idx(cx, cy)] = ok ? 1 : 0;
    }

    setCost(cx, cy, cost) {
      if (this.inBounds(cx, cy)) this.costs[this.idx(cx, cy)] = Math.max(0.1, cost);
    }

    isWalkable(cx, cy) {
      return this.inBounds(cx, cy) && this.walkable[this.idx(cx, cy)] === 1;
    }

    worldToCell(wx, wy) {
      return {
        cx: clamp(Math.floor(wx / this.cellSize), 0, this.cols - 1),
        cy: clamp(Math.floor(wy / this.cellSize), 0, this.rows - 1),
      };
    }

    cellToWorld(cx, cy) {
      return new Vec2((cx + 0.5) * this.cellSize, (cy + 0.5) * this.cellSize);
    }

    hasLineOfSight(x0, y0, x1, y1) {
      // Supercover Bresenham line check on grid
      let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
      let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      let cx = x0, cy = y0;
      while (true) {
        if (!this.isWalkable(cx, cy)) return false;
        if (cx === x1 && cy === y1) return true;
        const e2 = err * 2;
        if (e2 > -dy) { err -= dy; cx += sx; }
        if (e2 < dx) { err += dx; cy += sy; }
      }
    }

    findPath(startWx, startWy, goalWx, goalWy, maxIter = 1200) {
      const s = this.worldToCell(startWx, startWy);
      const g = this.worldToCell(goalWx, goalWy);
      if (!this.isWalkable(g.cx, g.cy)) return [];

      const total = this.cols * this.rows;
      const gScore = new Float32Array(total).fill(Infinity);
      const cameFrom = new Int32Array(total).fill(-1);
      const closed = new Uint8Array(total);

      const startId = this.idx(s.cx, s.cy);
      const goalId = this.idx(g.cx, g.cy);
      gScore[startId] = 0;

      const open = new BinaryHeap((n) => n.f);
      open.push({ id: startId, cx: s.cx, cy: s.cy, f: Math.hypot(g.cx - s.cx, g.cy - s.cy) });

      const dirs = [
        [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
        [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414],
      ];

      let iter = 0;
      while (open.size > 0 && iter++ < maxIter) {
        const cur = open.pop();
        if (cur.id === goalId) {
          return this._reconstruct(cameFrom, goalId);
        }
        if (closed[cur.id]) continue;
        closed[cur.id] = 1;

        for (const [dx, dy, stepCost] of dirs) {
          const nx = cur.cx + dx, ny = cur.cy + dy;
          if (!this.isWalkable(nx, ny)) continue;
          // Prevent diagonal corner cutting
          if (dx !== 0 && dy !== 0 && (!this.isWalkable(cur.cx + dx, cur.cy) || !this.isWalkable(cur.cx, cur.cy + dy))) {
            continue;
          }
          const nid = this.idx(nx, ny);
          if (closed[nid]) continue;
          const tentative = gScore[cur.id] + stepCost * this.costs[nid];
          if (tentative < gScore[nid]) {
            cameFrom[nid] = cur.id;
            gScore[nid] = tentative;
            const h = Math.hypot(g.cx - nx, g.cy - ny);
            open.push({ id: nid, cx: nx, cy: ny, f: tentative + h });
          }
        }
      }
      return [];
    }

    _reconstruct(cameFrom, goalId) {
      const cells = [];
      let cur = goalId;
      while (cur !== -1) {
        cells.push({ cx: cur % this.cols, cy: Math.floor(cur / this.cols) });
        cur = cameFrom[cur];
      }
      cells.reverse();
      // String-pulling path smoothing via Line-of-Sight
      if (cells.length <= 2) return cells.map((c) => this.cellToWorld(c.cx, c.cy));
      const smooth = [cells[0]];
      let anchor = 0;
      for (let i = 2; i < cells.length; i++) {
        if (!this.hasLineOfSight(cells[anchor].cx, cells[anchor].cy, cells[i].cx, cells[i].cy)) {
          smooth.push(cells[i - 1]);
          anchor = i - 1;
        }
      }
      smooth.push(cells[cells.length - 1]);
      return smooth.map((c) => this.cellToWorld(c.cx, c.cy));
    }
  }

  // ==================== FLOW FIELD (SWARM MOVEMENT FOR MOBS) ====================
  class FlowField {
    constructor(navGrid) {
      this.nav = navGrid;
      this.integration = new Float32Array(navGrid.cols * navGrid.rows).fill(Infinity);
      this.vectors = new Array(navGrid.cols * navGrid.rows);
    }

    computeTo(goalWx, goalWy) {
      const { cols, rows } = this.nav;
      const g = this.nav.worldToCell(goalWx, goalWy);
      this.integration.fill(Infinity);
      const startId = this.nav.idx(g.cx, g.cy);
      this.integration[startId] = 0;
      const queue = [startId];
      let head = 0;
      const dirs4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

      while (head < queue.length) {
        const id = queue[head++];
        const cx = id % cols, cy = Math.floor(id / cols);
        const curCost = this.integration[id];
        for (const [dx, dy] of dirs4) {
          const nx = cx + dx, ny = cy + dy;
          if (!this.nav.isWalkable(nx, ny)) continue;
          const nid = this.nav.idx(nx, ny);
          const nextCost = curCost + this.nav.costs[nid];
          if (nextCost < this.integration[nid]) {
            this.integration[nid] = nextCost;
            queue.push(nid);
          }
        }
      }

      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const id = this.nav.idx(cx, cy);
          let bestVal = this.integration[id];
          let bx = 0, by = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = cx + dx, ny = cy + dy;
              if (!this.nav.inBounds(nx, ny)) continue;
              const val = this.integration[this.nav.idx(nx, ny)];
              if (val < bestVal) {
                bestVal = val;
                bx = dx; by = dy;
              }
            }
          }
          this.vectors[id] = new Vec2(bx, by).normalize();
        }
      }
    }

    sampleWorld(wx, wy) {
      const c = this.nav.worldToCell(wx, wy);
      return this.vectors[this.nav.idx(c.cx, c.cy)] || Vec2.zero();
    }
  }

  // ==================== STEERING BEHAVIORS ====================
  const Steering = {
    seek(pos, target, maxSpeed) {
      return Vec2.sub(target, pos).normalize().scale(maxSpeed);
    },
    flee(pos, threat, maxSpeed) {
      return Vec2.sub(pos, threat).normalize().scale(maxSpeed);
    },
    arrive(pos, target, maxSpeed, slowRadius = 96) {
      const toTarget = Vec2.sub(target, pos);
      const dist = toTarget.length();
      if (dist < 1) return Vec2.zero();
      const speed = dist < slowRadius ? maxSpeed * (dist / slowRadius) : maxSpeed;
      return toTarget.scale(speed / dist);
    },
    separation(pos, neighbors, desiredSep = 42, weight = 120) {
      const force = Vec2.zero();
      let count = 0;
      for (const n of neighbors) {
        const d = Vec2.dist(pos, n);
        if (d > 0.01 && d < desiredSep) {
          const diff = Vec2.sub(pos, n).normalize().scale(1 / d);
          force.add(diff);
          count++;
        }
      }
      if (count > 0) force.div(count).normalize().scale(weight);
      return force;
    },
    orbit(pos, center, desiredRadius, speed, clockwise = true) {
      const toCenter = Vec2.sub(center, pos);
      const dist = toCenter.length() || 1;
      const radial = toCenter.clone().scale((dist - desiredRadius) / dist);
      const tangent = clockwise ? new Vec2(-toCenter.y / dist, toCenter.x / dist) : new Vec2(toCenter.y / dist, -toCenter.x / dist);
      return tangent.scale(speed).add(radial.scale(speed * 0.6));
    },
  };

  // ==================== FINITE STATE MACHINE (BOSS PHASES / MOB AI) ====================
  class FiniteStateMachine {
    constructor(owner) {
      this.owner = owner;
      this._states = new Map();
      this.currentName = null;
      this.currentState = null;
      this.stateTime = 0;
    }

    addState(name, handlers) {
      this._states.set(name, {
        enter: handlers.enter || (() => {}),
        update: handlers.update || (() => {}),
        exit: handlers.exit || (() => {}),
      });
      return this;
    }

    transition(name, payload = null) {
      if (this.currentName === name) return false;
      const next = this._states.get(name);
      if (!next) return false;
      if (this.currentState) this.currentState.exit(this.owner, name);
      const prev = this.currentName;
      this.currentName = name;
      this.currentState = next;
      this.stateTime = 0;
      this.currentState.enter(this.owner, prev, payload);
      return true;
    }

    update(dt) {
      if (!this.currentState) return;
      this.stateTime += dt;
      this.currentState.update(this.owner, dt, this.stateTime);
    }
  }

  // ==================== BEHAVIOR TREE ENGINE ====================
  const BTStatus = { SUCCESS: 1, FAILURE: 2, RUNNING: 3 };

  class BTNode {
    tick(blackboard, dt) { return BTStatus.FAILURE; }
  }

  class BTSequence extends BTNode {
    constructor(children = []) { super(); this.children = children; }
    tick(bb, dt) {
      for (const ch of this.children) {
        const res = ch.tick(bb, dt);
        if (res !== BTStatus.SUCCESS) return res;
      }
      return BTStatus.SUCCESS;
    }
  }

  class BTSelector extends BTNode {
    constructor(children = []) { super(); this.children = children; }
    tick(bb, dt) {
      for (const ch of this.children) {
        const res = ch.tick(bb, dt);
        if (res !== BTStatus.FAILURE) return res;
      }
      return BTStatus.FAILURE;
    }
  }

  class BTInverter extends BTNode {
    constructor(child) { super(); this.child = child; }
    tick(bb, dt) {
      const res = this.child.tick(bb, dt);
      if (res === BTStatus.SUCCESS) return BTStatus.FAILURE;
      if (res === BTStatus.FAILURE) return BTStatus.SUCCESS;
      return res;
    }
  }

  class BTCooldown extends BTNode {
    constructor(child, cooldownSec) {
      super();
      this.child = child;
      this.cooldown = cooldownSec;
      this.timer = 0;
    }
    tick(bb, dt) {
      if (this.timer > 0) {
        this.timer = Math.max(0, this.timer - dt);
        return BTStatus.FAILURE;
      }
      const res = this.child.tick(bb, dt);
      if (res === BTStatus.SUCCESS) this.timer = this.cooldown;
      return res;
    }
  }

  class BTCondition extends BTNode {
    constructor(predicateFn) { super(); this.fn = predicateFn; }
    tick(bb, dt) { return this.fn(bb, dt) ? BTStatus.SUCCESS : BTStatus.FAILURE; }
  }

  class BTAction extends BTNode {
    constructor(actionFn) { super(); this.fn = actionFn; }
    tick(bb, dt) { return this.fn(bb, dt); }
  }

  // Preset Multi-Phase Boss AI Builder (Phase 1 Normal -> Phase 2 Enraged <60% -> Phase 3 Ultimate <25%)
  function createBossBehaviorTree(bossCallbacks) {
    return new BTSelector([
      new BTSequence([
        new BTCondition((bb) => bb.hpRatio <= 0.25 && !bb.enragedFinal),
        new BTAction((bb) => {
          bb.enragedFinal = true;
          bossCallbacks.onPhaseShift && bossCallbacks.onPhaseShift(3);
          return BTStatus.SUCCESS;
        }),
      ]),
      new BTSequence([
        new BTCondition((bb) => bb.hpRatio <= 0.60 && !bb.enragedMid),
        new BTAction((bb) => {
          bb.enragedMid = true;
          bossCallbacks.onPhaseShift && bossCallbacks.onPhaseShift(2);
          return BTStatus.SUCCESS;
        }),
      ]),
      new BTCooldown(new BTSequence([
        new BTCondition((bb) => bb.targetDist <= (bb.aoeRange || 260)),
        new BTAction((bb) => {
          bossCallbacks.castAoeTelegraph && bossCallbacks.castAoeTelegraph(bb);
          return BTStatus.SUCCESS;
        }),
      ]), 5.5),
      new BTCooldown(new BTSequence([
        new BTCondition((bb) => bb.targetDist <= (bb.meleeRange || 75)),
        new BTAction((bb) => {
          bossCallbacks.basicAttack && bossCallbacks.basicAttack(bb);
          return BTStatus.SUCCESS;
        }),
      ]), 1.25),
      new BTAction((bb, dt) => {
        bossCallbacks.chaseTarget && bossCallbacks.chaseTarget(bb, dt);
        return BTStatus.RUNNING;
      }),
    ]);
  }

  return {
    BinaryHeap, NavGrid, FlowField, Steering, FiniteStateMachine,
    BTStatus, BTNode, BTSequence, BTSelector, BTInverter, BTCooldown, BTCondition, BTAction,
    createBossBehaviorTree,
  };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 05_renderer_camera.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 05: 2D RENDERER, CAMERA2D, SPRITE ANIMATOR, LIGHTING & POST-FX
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Renderer = (() => {
  const { Vec2, AABB, clamp, lerp, damp, Easing } = TVK_Math;

  // ==================== CAMERA 2D WITH TRAUMA SHAKE & LOOK-AHEAD ====================
  class Camera2D {
    constructor(opts = {}) {
      this.x = opts.x || 0;
      this.y = opts.y || 0;
      this.zoom = opts.zoom || 1.0;
      this.targetZoom = this.zoom;
      this.minZoom = opts.minZoom || 0.55;
      this.maxZoom = opts.maxZoom || 2.2;
      this.viewW = opts.viewW || 1280;
      this.viewH = opts.viewH || 720;
      this.followLambda = opts.followLambda || 8.0;
      this.zoomLambda = opts.zoomLambda || 6.0;
      this.deadzoneW = opts.deadzoneW || 24;
      this.deadzoneH = opts.deadzoneH || 18;
      this.lookAheadFactor = opts.lookAheadFactor || 0.14;
      this.bounds = opts.bounds || null; // AABB

      // Trauma-based smooth camera shake (quadratic falloff!)
      this.trauma = 0;
      this.traumaDecay = opts.traumaDecay || 1.8;
      this.maxShakeOffset = opts.maxShakeOffset || 18;
      this.maxShakeAngle = opts.maxShakeAngle || 0.025;
      this._shakeX = 0;
      this._shakeY = 0;
      this._shakeRot = 0;
      this._time = 0;
      this._target = null;
    }

    setViewport(w, h) {
      this.viewW = Math.max(1, w);
      this.viewH = Math.max(1, h);
    }

    setBounds(aabb) {
      this.bounds = aabb;
    }

    follow(targetObj) {
      this._target = targetObj;
    }

    snapTo(x, y) {
      this.x = x;
      this.y = y;
      this._clampToBounds();
    }

    addTrauma(amount) {
      this.trauma = clamp(this.trauma + amount, 0, 1);
    }

    setZoom(z) {
      this.targetZoom = clamp(z, this.minZoom, this.maxZoom);
    }

    update(dt) {
      this._time += dt;
      this.zoom = damp(this.zoom, this.targetZoom, this.zoomLambda, dt);

      if (this._target) {
        const vx = this._target.vx || 0;
        const vy = this._target.vy || 0;
        const tx = this._target.x + vx * this.lookAheadFactor;
        const ty = this._target.y + vy * this.lookAheadFactor;

        const dx = tx - this.x;
        const dy = ty - this.y;
        if (Math.abs(dx) > this.deadzoneW * 0.5) {
          this.x = damp(this.x, tx, this.followLambda, dt);
        }
        if (Math.abs(dy) > this.deadzoneH * 0.5) {
          this.y = damp(this.y, ty, this.followLambda, dt);
        }
      }

      this._clampToBounds();

      if (this.trauma > 0) {
        const shake = this.trauma * this.trauma;
        this._shakeX = (Math.sin(this._time * 57.3) * 0.6 + Math.cos(this._time * 93.1) * 0.4) * this.maxShakeOffset * shake;
        this._shakeY = (Math.cos(this._time * 63.7) * 0.6 + Math.sin(this._time * 88.9) * 0.4) * this.maxShakeOffset * shake;
        this._shakeRot = Math.sin(this._time * 47.2) * this.maxShakeAngle * shake;
        this.trauma = Math.max(0, this.trauma - this.traumaDecay * dt);
      } else {
        this._shakeX = 0;
        this._shakeY = 0;
        this._shakeRot = 0;
      }
    }

    _clampToBounds() {
      if (!this.bounds) return;
      const halfW = (this.viewW * 0.5) / this.zoom;
      const halfH = (this.viewH * 0.5) / this.zoom;
      if (this.bounds.w > halfW * 2) {
        this.x = clamp(this.x, this.bounds.left + halfW, this.bounds.right - halfW);
      } else {
        this.x = this.bounds.cx;
      }
      if (this.bounds.h > halfH * 2) {
        this.y = clamp(this.y, this.bounds.top + halfH, this.bounds.bottom - halfH);
      } else {
        this.y = this.bounds.cy;
      }
    }

    worldToScreen(wx, wy) {
      return new Vec2(
        (wx - this.x) * this.zoom + this.viewW * 0.5 + this._shakeX,
        (wy - this.y) * this.zoom + this.viewH * 0.5 + this._shakeY
      );
    }

    screenToWorld(sx, sy) {
      return new Vec2(
        (sx - this.viewW * 0.5 - this._shakeX) / this.zoom + this.x,
        (sy - this.viewH * 0.5 - this._shakeY) / this.zoom + this.y
      );
    }

    getVisibleBounds(padding = 96) {
      const halfW = (this.viewW * 0.5) / this.zoom + padding;
      const halfH = (this.viewH * 0.5) / this.zoom + padding;
      return new AABB(this.x - halfW, this.y - halfH, halfW * 2, halfH * 2);
    }

    isVisible(wx, wy, radius = 64) {
      const vb = this.getVisibleBounds(radius);
      return vb.containsPoint(wx, wy);
    }

    applyTransform(ctx) {
      ctx.save();
      ctx.translate(Math.round(this.viewW * 0.5 + this._shakeX), Math.round(this.viewH * 0.5 + this._shakeY));
      if (Math.abs(this._shakeRot) > 0.0005) ctx.rotate(this._shakeRot);
      if (Math.abs(this.zoom - 1) > 0.001) ctx.scale(this.zoom, this.zoom);
      ctx.translate(-Math.round(this.x), -Math.round(this.y));
    }

    restoreTransform(ctx) {
      ctx.restore();
    }
  }

  // ==================== SPRITE SHEET & ANIMATION STATE MACHINE ====================
  class AnimationClip {
    constructor(opts) {
      this.name = opts.name;
      this.frames = opts.frames || [{ x: 0, y: 0, w: 64, h: 64 }];
      this.fps = opts.fps || 10;
      this.loop = opts.loop !== false;
      this.events = opts.events || {}; // frameIndex -> eventName
    }
    get duration() {
      return this.frames.length / Math.max(1, this.fps);
    }
  }

  class Animator2D {
    constructor(onEvent = null) {
      this._clips = new Map();
      this.current = null;
      this.frameIndex = 0;
      this.elapsed = 0;
      this.speed = 1.0;
      this.finished = false;
      this.onEvent = onEvent;
    }

    addClip(clip) {
      this._clips.set(clip.name, clip instanceof AnimationClip ? clip : new AnimationClip(clip));
      return this;
    }

    play(name, restart = false) {
      const next = this._clips.get(name);
      if (!next) return false;
      if (this.current === next && !restart && !this.finished) return true;
      this.current = next;
      this.frameIndex = 0;
      this.elapsed = 0;
      this.finished = false;
      this._triggerFrameEvent(0);
      return true;
    }

    update(dt) {
      if (!this.current || this.finished) return;
      const frameDur = 1 / Math.max(1, this.current.fps * this.speed);
      this.elapsed += dt;
      while (this.elapsed >= frameDur) {
        this.elapsed -= frameDur;
        const nextIdx = this.frameIndex + 1;
        if (nextIdx >= this.current.frames.length) {
          if (this.current.loop) {
            this.frameIndex = 0;
            this._triggerFrameEvent(0);
          } else {
            this.frameIndex = this.current.frames.length - 1;
            this.finished = true;
            break;
          }
        } else {
          this.frameIndex = nextIdx;
          this._triggerFrameEvent(nextIdx);
        }
      }
    }

    _triggerFrameEvent(idx) {
      if (!this.current || !this.onEvent) return;
      const ev = this.current.events[idx];
      if (ev) this.onEvent(ev, this.current.name, idx);
    }

    getCurrentFrame() {
      if (!this.current) return null;
      return this.current.frames[this.frameIndex] || null;
    }
  }

  // ==================== LAYERED RENDER QUEUE WITH Y-SORTING ====================
  const RenderLayers = {
    GROUND: 0,
    DECAL: 10,
    SHADOW: 20,
    WORLD_SORTED: 30,
    VFX_BACK: 40,
    VFX_FRONT: 50,
    LIGHTING: 60,
    UI_WORLD: 70,
  };

  class RenderQueue {
    constructor() {
      this._items = [];
      this.drawCalls = 0;
      this.culledCount = 0;
    }

    clear() {
      this._items.length = 0;
      this.drawCalls = 0;
      this.culledCount = 0;
    }

    submit(layer, sortY, drawFn, boundsCheck = null) {
      this._items.push({ layer, sortY, drawFn, boundsCheck });
    }

    flush(ctx, camera = null) {
      this._items.sort((a, b) => (a.layer !== b.layer ? a.layer - b.layer : a.sortY - b.sortY));
      const vis = camera ? camera.getVisibleBounds(120) : null;
      for (const it of this._items) {
        if (vis && it.boundsCheck && !vis.intersects(it.boundsCheck)) {
          this.culledCount++;
          continue;
        }
        it.drawFn(ctx);
        this.drawCalls++;
      }
    }
  }

  // ==================== DYNAMIC 2D AMBIENT & POINT LIGHTING ====================
  class PointLight2D {
    constructor(opts = {}) {
      this.id = opts.id || `lt_${Math.random().toString(36).slice(2, 7)}`;
      this.x = opts.x || 0;
      this.y = opts.y || 0;
      this.radius = opts.radius || 140;
      this.color = opts.color || "rgba(255, 200, 110, 0.45)";
      this.flickerAmp = opts.flickerAmp || 0;
      this.flickerFreq = opts.flickerFreq || 7.5;
      this.phase = opts.phase || Math.random() * 6.28;
      this.enabled = true;
    }
  }

  class LightingEngine2D {
    constructor() {
      this.lights = new Map();
      this.ambientTint = "rgba(8, 16, 36, 0.0)";
      this.time = 0;
    }

    addLight(light) {
      const l = light instanceof PointLight2D ? light : new PointLight2D(light);
      this.lights.set(l.id, l);
      return l;
    }

    removeLight(id) {
      return this.lights.delete(id);
    }

    setTimeOfDay(hour0to24) {
      // Subtle atmospheric Xianxia day/dusk/night tint
      if (hour0to24 >= 7 && hour0to24 <= 16) {
        this.ambientTint = "rgba(255, 240, 210, 0.03)";
      } else if (hour0to24 > 16 && hour0to24 < 19) {
        const t = (hour0to24 - 16) / 3;
        this.ambientTint = `rgba(190, 95, 45, ${(0.12 * t).toFixed(3)})`;
      } else if (hour0to24 >= 19 || hour0to24 < 5) {
        this.ambientTint = "rgba(10, 18, 42, 0.24)";
      } else {
        const t = 1 - (hour0to24 - 5) / 2;
        this.ambientTint = `rgba(28, 36, 72, ${(0.20 * t).toFixed(3)})`;
      }
    }

    update(dt) {
      this.time += dt;
    }

    renderWorldLights(ctx, camera) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const l of this.lights.values()) {
        if (!l.enabled) continue;
        if (camera && !camera.isVisible(l.x, l.y, l.radius)) continue;
        const flick = l.flickerAmp > 0 ? Math.sin(this.time * l.flickerFreq + l.phase) * l.flickerAmp : 0;
        const r = Math.max(8, l.radius + flick);
        const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, r);
        g.addColorStop(0, l.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(l.x, l.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderScreenOverlay(ctx, viewW, viewH) {
      if (this.ambientTint) {
        ctx.save();
        ctx.fillStyle = this.ambientTint;
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.restore();
      }
    }
  }

  // ==================== POST-FX (FLASH, VIGNETTE, SCREEN TRANSITIONS) ====================
  class PostFXController {
    constructor() {
      this.flashAlpha = 0;
      this.flashColor = "#ffffff";
      this.vignetteStrength = 0.32;
      this.fadeAlpha = 0;
      this.fadeTarget = 0;
      this.fadeSpeed = 2.5;
    }

    triggerFlash(color = "#fff5d6", alpha = 0.45) {
      this.flashColor = color;
      this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    fadeTo(alpha, speed = 2.5) {
      this.fadeTarget = clamp(alpha, 0, 1);
      this.fadeSpeed = speed;
    }

    update(dt) {
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
      if (Math.abs(this.fadeAlpha - this.fadeTarget) > 0.002) {
        this.fadeAlpha = lerp(this.fadeAlpha, this.fadeTarget, Math.min(1, dt * this.fadeSpeed));
      } else {
        this.fadeAlpha = this.fadeTarget;
      }
    }

    render(ctx, w, h) {
      if (this.vignetteStrength > 0.01) {
        const g = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, `rgba(4, 8, 16, ${this.vignetteStrength.toFixed(2)})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      if (this.flashAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      if (this.fadeAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = this.fadeAlpha;
        ctx.fillStyle = "#050810";
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
  }

  return {
    Camera2D, AnimationClip, Animator2D, RenderLayers, RenderQueue,
    PointLight2D, LightingEngine2D, PostFXController,
  };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 06_particles_vfx.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 06: PARTICLE SYSTEM, XIANXIA VFX PRESETS, FRACTAL LIGHTNING & FCT
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_VFX = (() => {
  const { Vec2, clamp, lerp } = TVK_Math;
  const { ObjectPool } = TVK_Core;

  // ==================== POOLED PARTICLE ENGINE ====================
  class ParticleSystem {
    constructor(maxParticles = 1600) {
      this.maxParticles = maxParticles;
      this.particles = [];
      this.pool = new ObjectPool(
        () => ({
          x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0,
          size: 4, endSize: 0, alpha: 1, endAlpha: 0,
          rot: 0, vRot: 0, color: "#5ee8ff",
          shape: "circle", additive: true, drag: 0.98,
          life: 0, maxLife: 1,
        }),
        null, 128, maxParticles
      );
    }

    emit(cfg) {
      if (this.particles.length >= this.maxParticles) return null;
      const p = this.pool.acquire();
      p.x = cfg.x || 0;
      p.y = cfg.y || 0;
      p.vx = cfg.vx || 0;
      p.vy = cfg.vy || 0;
      p.ax = cfg.ax || 0;
      p.ay = cfg.ay || 0;
      p.size = cfg.size ?? 5;
      p.endSize = cfg.endSize ?? 0;
      p.alpha = cfg.alpha ?? 1;
      p.endAlpha = cfg.endAlpha ?? 0;
      p.rot = cfg.rot || 0;
      p.vRot = cfg.vRot || 0;
      p.color = cfg.color || "#5ee8ff";
      p.shape = cfg.shape || "circle"; // "circle" | "spark" | "diamond" | "ring" | "petal"
      p.additive = cfg.additive !== false;
      p.drag = cfg.drag ?? 0.96;
      p.maxLife = Math.max(0.05, cfg.life || 0.5);
      p.life = p.maxLife;
      this.particles.push(p);
      return p;
    }

    burst(x, y, count, opts = {}) {
      const speedMin = opts.speedMin ?? 55;
      const speedMax = opts.speedMax ?? 185;
      const colors = opts.colors || [opts.color || "#5ee8ff"];
      for (let i = 0; i < count; i++) {
        const ang = (opts.angleMin ?? 0) + Math.random() * ((opts.angleMax ?? Math.PI * 2) - (opts.angleMin ?? 0));
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        this.emit({
          x: x + (Math.random() - 0.5) * (opts.spread || 6),
          y: y + (Math.random() - 0.5) * (opts.spread || 6),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          ay: opts.gravity || 0,
          size: (opts.sizeMin ?? 3) + Math.random() * ((opts.sizeMax ?? 6) - (opts.sizeMin ?? 3)),
          endSize: opts.endSize ?? 0,
          color: colors[i % colors.length],
          shape: opts.shape || "circle",
          additive: opts.additive !== false,
          drag: opts.drag ?? 0.94,
          life: (opts.lifeMin ?? 0.25) + Math.random() * ((opts.lifeMax ?? 0.65) - (opts.lifeMin ?? 0.25)),
        });
      }
    }

    // Xianxia Presets
    emitSwordSlashSparks(x, y, angle, color = "#5ee8ff") {
      this.burst(x, y, 14, {
        angleMin: angle - 0.75, angleMax: angle + 0.75,
        speedMin: 95, speedMax: 240, colors: [color, "#ffffff", "#ffd45e"],
        shape: "spark", sizeMin: 3, sizeMax: 6, lifeMin: 0.18, lifeMax: 0.42,
      });
    }

    emitCultivationQiSpiral(x, y, radius = 48, color = "#5ee8ff") {
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const px = x + Math.cos(a) * radius;
        const py = y + Math.sin(a) * radius * 0.5;
        this.emit({
          x: px, y: py,
          vx: (x - px) * 1.4, vy: -38 - Math.random() * 35,
          size: 3.5, endSize: 0.5, color: i % 2 ? color : "#ffd45e",
          shape: "diamond", life: 0.75, drag: 0.99,
        });
      }
    }

    emitLevelUpExplosion(x, y) {
      this.burst(x, y - 24, 36, {
        speedMin: 80, speedMax: 260, colors: ["#ffd45e", "#fff4b8", "#5ee8ff"],
        shape: "diamond", sizeMin: 4, sizeMax: 8, lifeMin: 0.45, lifeMax: 1.05, gravity: -45,
      });
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.pool.release(p);
          this.particles.splice(i, 1);
          continue;
        }
        p.vx += p.ax * dt;
        p.vy += p.ay * dt;
        const d = Math.pow(p.drag, dt * 60);
        p.vx *= d;
        p.vy *= d;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
      }
    }

    render(ctx) {
      for (const p of this.particles) {
        const t = 1 - p.life / p.maxLife;
        const sz = Math.max(0.5, lerp(p.size, p.endSize, t));
        const al = clamp(lerp(p.alpha, p.endAlpha, t), 0, 1);
        ctx.save();
        ctx.globalAlpha = al;
        if (p.additive) ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        if (p.shape === "spark") {
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.fillRect(-sz * 1.8, -sz * 0.35, sz * 3.6, sz * 0.7);
        } else if (p.shape === "diamond") {
          ctx.rotate(p.rot + Math.PI * 0.25);
          ctx.fillRect(-sz * 0.7, -sz * 0.7, sz * 1.4, sz * 1.4);
        } else if (p.shape === "ring") {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, sz, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(0, 0, sz, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    get activeCount() { return this.particles.length; }
  }

  // ==================== FRACTAL BRANCHING LIGHTNING GENERATOR ====================
  class LightningBolt {
    constructor(x0, y0, x1, y1, opts = {}) {
      this.color = opts.color || "#8ce8ff";
      this.coreColor = opts.coreColor || "#ffffff";
      this.life = opts.life || 0.32;
      this.maxLife = this.life;
      this.width = opts.width || 3.2;
      this.segments = LightningBolt.generateSegments(x0, y0, x1, y1, opts.displacement || 36, opts.depth || 4);
      this.branches = [];
      if (opts.branchCount) {
        for (let i = 0; i < opts.branchCount; i++) {
          const mid = this.segments[Math.floor(this.segments.length * (0.25 + Math.random() * 0.5))];
          if (!mid) continue;
          const bx = mid.x1 + (Math.random() - 0.5) * 90;
          const by = mid.y1 + 30 + Math.random() * 70;
          this.branches.push(LightningBolt.generateSegments(mid.x1, mid.y1, bx, by, 16, 3));
        }
      }
    }

    static generateSegments(x0, y0, x1, y1, disp, depth) {
      let segs = [{ x0, y0, x1, y1 }];
      let d = disp;
      for (let iter = 0; iter < depth; iter++) {
        const next = [];
        for (const s of segs) {
          const mx = (s.x0 + s.x1) * 0.5;
          const my = (s.y0 + s.y1) * 0.5;
          const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const off = (Math.random() - 0.5) * d * 2;
          const px = mx + nx * off, py = my + ny * off;
          next.push({ x0: s.x0, y0: s.y0, x1: px, y1: py });
          next.push({ x0: px, y0: py, x1: s.x1, y1: s.y1 });
        }
        segs = next;
        d *= 0.52;
      }
      return segs;
    }

    update(dt) {
      this.life -= dt;
      return this.life > 0;
    }

    render(ctx) {
      const alpha = clamp(this.life / this.maxLife, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha;
      this._strokeSegs(ctx, this.segments, this.color, this.width * 3.1);
      this._strokeSegs(ctx, this.segments, this.coreColor, this.width);
      for (const br of this.branches) {
        this._strokeSegs(ctx, br, this.color, this.width * 1.6);
        this._strokeSegs(ctx, br, this.coreColor, this.width * 0.5);
      }
      ctx.restore();
    }

    _strokeSegs(ctx, segs, col, width) {
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const s of segs) {
        ctx.moveTo(s.x0, s.y0);
        ctx.lineTo(s.x1, s.y1);
      }
      ctx.stroke();
    }
  }

  // ==================== TELEGRAPH AOE WARNING MANAGER ====================
  class TelegraphManager {
    constructor() {
      this.zones = [];
    }

    addCircle(x, y, radius, durationSec, onDetonate, color = "#ff4d5a") {
      const z = { shape: "circle", x, y, radius, duration: durationSec, elapsed: 0, onDetonate, color };
      this.zones.push(z);
      return z;
    }

    addCone(x, y, radius, angle, spreadRad, durationSec, onDetonate, color = "#ff7842") {
      const z = { shape: "cone", x, y, radius, angle, spreadRad, duration: durationSec, elapsed: 0, onDetonate, color };
      this.zones.push(z);
      return z;
    }

    update(dt) {
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i];
        z.elapsed += dt;
        if (z.elapsed >= z.duration) {
          this.zones.splice(i, 1);
          if (z.onDetonate) z.onDetonate(z);
        }
      }
    }

    render(ctx) {
      for (const z of this.zones) {
        const p = clamp(z.elapsed / z.duration, 0, 1);
        ctx.save();
        if (z.shape === "circle") {
          ctx.fillStyle = "rgba(255, 42, 58, 0.18)";
          ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(255, 68, 84, 0.34)";
          ctx.beginPath(); ctx.arc(z.x, z.y, z.radius * p, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = z.color; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.stroke();
        } else if (z.shape === "cone") {
          ctx.fillStyle = "rgba(255, 110, 48, 0.22)";
          ctx.beginPath(); ctx.moveTo(z.x, z.y);
          ctx.arc(z.x, z.y, z.radius, z.angle - z.spreadRad * 0.5, z.angle + z.spreadRad * 0.5);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(255, 140, 56, 0.38)";
          ctx.beginPath(); ctx.moveTo(z.x, z.y);
          ctx.arc(z.x, z.y, z.radius * p, z.angle - z.spreadRad * 0.5, z.angle + z.spreadRad * 0.5);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  // ==================== FLOATING COMBAT TEXT (FCT) ====================
  class FloatingTextManager {
    constructor(maxTexts = 180) {
      this.maxTexts = maxTexts;
      this.items = [];
    }

    spawn(x, y, text, opts = {}) {
      if (this.items.length >= this.maxTexts) this.items.shift();
      this.items.push({
        x: x + (Math.random() - 0.5) * (opts.jitter || 20),
        y,
        vx: opts.vx ?? (Math.random() - 0.5) * 26,
        vy: opts.vy ?? (opts.crit ? -72 : -44),
        gravity: opts.gravity ?? 55,
        text: String(text),
        color: opts.color || "#ffffff",
        crit: Boolean(opts.crit),
        scale: opts.crit ? 1.35 : 1.0,
        life: opts.life || (opts.crit ? 1.15 : 0.85),
        maxLife: opts.life || (opts.crit ? 1.15 : 0.85),
      });
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.life -= dt;
        if (it.life <= 0) { this.items.splice(i, 1); continue; }
        it.vy += it.gravity * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
      }
    }

    render(ctx) {
      for (const it of this.items) {
        const alpha = clamp((it.life / it.maxLife) * 1.4, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = it.crit ? "900 16px 'Segoe UI', sans-serif" : "800 13px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(0,0,0,0.88)";
        ctx.fillText(it.text, it.x + 1.5, it.y + 1.5);
        ctx.fillStyle = it.color;
        ctx.fillText(it.text, it.x, it.y);
        ctx.restore();
      }
    }
  }

  return { ParticleSystem, LightningBolt, TelegraphManager, FloatingTextManager };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 07_audio_synth.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 07: SPATIAL AUDIO MIXER, PENTATONIC XIANXIA BGM & SFX SYNTHESIZER
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Audio = (() => {
  const { clamp } = TVK_Math;

  // Ancient Chinese Pentatonic Scale (Guzheng / Xiao flute frequencies in Hz!)
  const PENTATONIC_HZ = [
    261.63, 293.66, 329.63, 392.00, 440.00, // C4 D4 E4 G4 A4
    523.25, 587.33, 659.25, 783.99, 880.00, // C5 D5 E5 G5 A5
  ];

  class AudioEngine {
    constructor() {
      this._ctx = null;
      this.masterVol = 0.85;
      this.sfxVol = 0.85;
      this.bgmVol = 0.35;
      this.muted = false;
      this.listenerX = 0;
      this.listenerY = 0;
      this.maxHearDist = 900;
      this._bgmTimer = null;
      this._bgmStep = 0;
      this._bgmPlaying = false;
      this._biomeTheme = 0;
    }

    _ensureContext() {
      if (this.muted || typeof window === "undefined") return null;
      if (!this._ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this._ctx = new AC();
      }
      if (this._ctx.state === "suspended") this._ctx.resume().catch(() => {});
      return this._ctx;
    }

    setListener(x, y) {
      this.listenerX = x;
      this.listenerY = y;
    }

    setMuted(m) {
      this.muted = Boolean(m);
      if (this.muted) this.stopBGM();
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    setVolumes({ master, sfx, bgm } = {}) {
      if (master !== undefined) this.masterVol = clamp(master, 0, 1);
      if (sfx !== undefined) this.sfxVol = clamp(sfx, 0, 1);
      if (bgm !== undefined) this.bgmVol = clamp(bgm, 0, 1);
    }

    computeSpatial(worldX, worldY) {
      if (worldX === null || worldX === undefined) return { gain: 1, pan: 0 };
      const dx = worldX - this.listenerX;
      const dy = worldY - this.listenerY;
      const dist = Math.hypot(dx, dy);
      if (dist >= this.maxHearDist) return { gain: 0, pan: 0 };
      const gain = clamp(1 - dist / this.maxHearDist, 0, 1);
      const pan = clamp(dx / (this.maxHearDist * 0.5), -1, 1);
      return { gain: gain * gain, pan };
    }

    playTone(opts = {}) {
      const ac = this._ensureContext();
      if (!ac) return;
      const spatial = this.computeSpatial(opts.x, opts.y);
      if (spatial.gain <= 0.01) return;

      const vol = (opts.vol ?? 0.1) * this.sfxVol * this.masterVol * spatial.gain;
      const now = ac.currentTime + (opts.delay || 0);
      const dur = Math.max(0.02, opts.dur || 0.12);

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = opts.type || "triangle";
      osc.frequency.setValueAtTime(Math.max(30, opts.f0 || 440), now);
      if (opts.f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.f1), now + dur);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, vol), now + Math.min(0.015, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      if (typeof ac.createStereoPanner === "function" && Math.abs(spatial.pan) > 0.01) {
        const panner = ac.createStereoPanner();
        panner.pan.setValueAtTime(spatial.pan, now);
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ac.destination);
      } else {
        osc.connect(gain);
        gain.connect(ac.destination);
      }

      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playNoiseBurst(opts = {}) {
      const ac = this._ensureContext();
      if (!ac) return;
      const dur = Math.max(0.03, opts.dur || 0.14);
      const sr = ac.sampleRate;
      const buf = ac.createBuffer(1, Math.floor(sr * dur), sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);

      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = opts.filterType || "bandpass";
      filter.frequency.value = opts.freq || 1200;

      const gain = ac.createGain();
      const vol = (opts.vol ?? 0.08) * this.sfxVol * this.masterVol;
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start();
    }

    // Xianxia SFX Library
    playSwordSlash(comboStep = 1, x = null, y = null) {
      this.playTone({ f0: 520 + comboStep * 75, f1: 140, dur: 0.09, vol: 0.08, type: "sawtooth", x, y });
      this.playNoiseBurst({ dur: 0.07, freq: 2400 + comboStep * 200, vol: 0.05 });
    }

    playImpact(crit = false, x = null, y = null) {
      this.playTone({ f0: crit ? 280 : 170, f1: 52, dur: crit ? 0.14 : 0.08, vol: crit ? 0.13 : 0.08, type: "square", x, y });
      if (crit) this.playTone({ f0: 880, f1: 1320, dur: 0.12, vol: 0.06, type: "triangle", delay: 0.02, x, y });
    }

    playThunderTribulation(x = null, y = null) {
      this.playTone({ f0: 220, f1: 42, dur: 0.55, vol: 0.16, type: "sawtooth", x, y });
      this.playNoiseBurst({ dur: 0.45, freq: 520, filterType: "lowpass", vol: 0.12 });
      this.playTone({ f0: 660, f1: 1180, dur: 0.32, vol: 0.07, type: "triangle", delay: 0.08, x, y });
    }

    playTempleBell() {
      this.playTone({ f0: 293.66, f1: 291.0, dur: 1.4, vol: 0.09, type: "sine" });
      this.playTone({ f0: 587.33, f1: 584.0, dur: 0.9, vol: 0.04, type: "triangle", delay: 0.02 });
    }

    playLootPickup(isMythic = false) {
      const notes = isMythic ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880.0];
      notes.forEach((hz, i) => {
        this.playTone({ f0: hz, f1: hz * 1.02, dur: 0.14, vol: 0.07, type: "triangle", delay: i * 0.06 });
      });
    }

    playQuestComplete() {
      [392.0, 440.0, 523.25, 659.25, 783.99].forEach((hz, i) => {
        this.playTone({ f0: hz, dur: 0.22, vol: 0.08, type: "triangle", delay: i * 0.075 });
      });
    }

    // Procedural Guzheng Pentatonic BGM Sequencer
    startBGM(biomeId = 0) {
      this._biomeTheme = biomeId;
      if (this._bgmPlaying || this.muted) return;
      this._bgmPlaying = true;
      const motifs = [
        [0, 2, 4, 5, 4, 2, 3, 1], // Thanh Vân Hoàng Thành (serene)
        [2, 4, 5, 7, 5, 4, 2, 0], // Huyền Trúc Hàn Băng (ethereal)
        [0, 1, 3, 4, 3, 1, 0, 2], // Xích Diễm Ma Vực (tense)
        [4, 5, 7, 9, 8, 7, 5, 4], // Thượng Giới Cửu Thiên (celestial)
      ];
      this._bgmTimer = setInterval(() => {
        if (this.muted || !this._bgmPlaying) return;
        const motif = motifs[this._biomeTheme % motifs.length];
        const noteIdx = motif[this._bgmStep % motif.length];
        const hz = PENTATONIC_HZ[noteIdx] || 440;
        this.playTone({ f0: hz, f1: hz * 0.996, dur: 0.55, vol: 0.055 * this.bgmVol, type: "triangle" });
        if (this._bgmStep % 4 === 0) {
          this.playTone({ f0: hz * 0.5, dur: 0.9, vol: 0.04 * this.bgmVol, type: "sine" });
        }
        this._bgmStep++;
      }, 620);
    }

    stopBGM() {
      this._bgmPlaying = false;
      if (this._bgmTimer) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
    }
  }

  return { PENTATONIC_HZ, AudioEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 08_input_controls.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 08: INPUT MANAGER, ACTION MAPPER, COMBO BUFFER & VIRTUAL JOYSTICK
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Input = (() => {
  const { Vec2, clamp } = TVK_Math;

  class InputManager {
    constructor(targetEl = null) {
      this.keysDown = new Set();
      this.keysPressed = new Set();
      this.keysReleased = new Set();
      this.mouse = { x: 0, y: 0, worldX: 0, worldY: 0, left: false, right: false, wheel: 0 };
      this.actions = new Map(); // actionName -> [keyCode, ...]
      this.comboBuffer = []; // [{ action, ts }]
      this.comboWindowMs = 650;
      this.virtualStick = { active: false, origin: Vec2.zero(), current: Vec2.zero(), vec: Vec2.zero(), maxRadius: 56 };
      this._bound = false;
      this._target = targetEl;

      this._initDefaultBindings();
    }

    _initDefaultBindings() {
      this.bindAction("moveUp", ["KeyW", "ArrowUp"]);
      this.bindAction("moveDown", ["KeyS", "ArrowDown"]);
      this.bindAction("moveLeft", ["KeyA", "ArrowLeft"]);
      this.bindAction("moveRight", ["KeyD", "ArrowRight"]);
      this.bindAction("basicAttack", ["Space"]);
      this.bindAction("dash", ["ShiftLeft", "ShiftRight"]);
      this.bindAction("skill1", ["Digit1"]);
      this.bindAction("skill2", ["Digit2"]);
      this.bindAction("skill3", ["Digit3"]);
      this.bindAction("skill4", ["Digit4"]);
      this.bindAction("skill5", ["Digit5"]);
      this.bindAction("skill6", ["Digit6"]);
      this.bindAction("talisman", ["KeyZ"]);
      this.bindAction("meditate", ["KeyX"]);
      this.bindAction("healHp", ["KeyQ"]);
      this.bindAction("healMp", ["KeyE"]);
      this.bindAction("autoCombat", ["KeyH"]);
      this.bindAction("toggleMount", ["KeyV"]);
      this.bindAction("openBag", ["KeyB", "KeyC"]);
      this.bindAction("openSkills", ["KeyK"]);
      this.bindAction("openMap", ["KeyM"]);
      this.bindAction("openStory", ["KeyJ"]);
      this.bindAction("openDungeon", ["KeyF"]);
      this.bindAction("openPet", ["KeyP"]);
      this.bindAction("openMarket", ["KeyG"]);
      this.bindAction("openRank", ["KeyY"]);
    }

    bindAction(name, codes) {
      this.actions.set(name, Array.isArray(codes) ? codes.slice() : [codes]);
    }

    attach(win = null, el = null) {
      if (this._bound || typeof window === "undefined") return;
      const w = win || window;
      const target = el || this._target || w;
      this._bound = true;

      this._onKeyDown = (e) => {
        if (!this.keysDown.has(e.code)) {
          this.keysPressed.add(e.code);
          this._recordComboByCode(e.code);
        }
        this.keysDown.add(e.code);
      };
      this._onKeyUp = (e) => {
        this.keysDown.delete(e.code);
        this.keysReleased.add(e.code);
      };
      this._onMouseMove = (e) => {
        this.mouse.x = e.clientX;
        this.mouse.y = e.clientY;
      };
      this._onMouseDown = (e) => {
        if (e.button === 0) this.mouse.left = true;
        if (e.button === 2) this.mouse.right = true;
      };
      this._onMouseUp = (e) => {
        if (e.button === 0) this.mouse.left = false;
        if (e.button === 2) this.mouse.right = false;
      };
      this._onWheel = (e) => {
        this.mouse.wheel += Math.sign(e.deltaY);
      };
      this._onBlur = () => {
        this.keysDown.clear();
        this.mouse.left = false;
        this.mouse.right = false;
      };

      w.addEventListener("keydown", this._onKeyDown);
      w.addEventListener("keyup", this._onKeyUp);
      w.addEventListener("blur", this._onBlur);
      target.addEventListener("mousemove", this._onMouseMove);
      target.addEventListener("mousedown", this._onMouseDown);
      w.addEventListener("mouseup", this._onMouseUp);
      target.addEventListener("wheel", this._onWheel, { passive: true });
    }

    detach() {
      if (!this._bound || typeof window === "undefined") return;
      this._bound = false;
      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      window.removeEventListener("blur", this._onBlur);
      window.removeEventListener("mouseup", this._onMouseUp);
    }

    isKeyDown(code) { return this.keysDown.has(code); }
    isKeyPressed(code) { return this.keysPressed.has(code); }
    isKeyReleased(code) { return this.keysReleased.has(code); }

    isActionDown(name) {
      const codes = this.actions.get(name);
      return Boolean(codes && codes.some((c) => this.keysDown.has(c)));
    }

    isActionPressed(name) {
      const codes = this.actions.get(name);
      return Boolean(codes && codes.some((c) => this.keysPressed.has(c)));
    }

    getMoveVector() {
      if (this.virtualStick.active && this.virtualStick.vec.lengthSq() > 0.01) {
        return this.virtualStick.vec.clone();
      }
      let x = 0, y = 0;
      if (this.isActionDown("moveLeft")) x -= 1;
      if (this.isActionDown("moveRight")) x += 1;
      if (this.isActionDown("moveUp")) y -= 1;
      if (this.isActionDown("moveDown")) y += 1;
      const v = new Vec2(x, y);
      if (v.lengthSq() > 1) v.normalize();
      return v;
    }

    // Touch / Mobile Virtual Joystick Support
    startVirtualStick(x, y) {
      this.virtualStick.active = true;
      this.virtualStick.origin.set(x, y);
      this.virtualStick.current.set(x, y);
      this.virtualStick.vec.set(0, 0);
    }

    moveVirtualStick(x, y) {
      if (!this.virtualStick.active) return;
      this.virtualStick.current.set(x, y);
      const dx = x - this.virtualStick.origin.x;
      const dy = y - this.virtualStick.origin.y;
      const maxR = this.virtualStick.maxRadius;
      const d = Math.hypot(dx, dy);
      if (d > 2) {
        const mag = clamp(d / maxR, 0, 1);
        this.virtualStick.vec.set((dx / d) * mag, (dy / d) * mag);
      } else {
        this.virtualStick.vec.set(0, 0);
      }
    }

    endVirtualStick() {
      this.virtualStick.active = false;
      this.virtualStick.vec.set(0, 0);
    }

    // Combo Input Buffer (detects sequences like ["skill1", "skill2", "skill3"]!)
    _recordComboByCode(code) {
      const now = Date.now();
      for (const [act, codes] of this.actions.entries()) {
        if (codes.includes(code)) {
          this.comboBuffer.push({ action: act, ts: now });
          if (this.comboBuffer.length > 12) this.comboBuffer.shift();
          break;
        }
      }
    }

    matchComboSequence(sequence) {
      if (!sequence || sequence.length === 0 || this.comboBuffer.length < sequence.length) return false;
      const now = Date.now();
      const recent = this.comboBuffer.filter((e) => now - e.ts <= this.comboWindowMs * sequence.length);
      if (recent.length < sequence.length) return false;
      const tail = recent.slice(-sequence.length);
      for (let i = 0; i < sequence.length; i++) {
        if (tail[i].action !== sequence[i]) return false;
      }
      return true;
    }

    endFrame() {
      this.keysPressed.clear();
      this.keysReleased.clear();
      this.mouse.wheel = 0;
    }
  }

  return { InputManager };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 09_world_streaming.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 09: OPEN-WORLD STREAMING, 12 CANH GIỜ CLOCK & WORLD EVENT DIRECTOR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_World = (() => {
  const { Vec2, AABB, Noise2D, PRNG, clamp } = TVK_Math;

  // 12 Ancient Xianxia Hours (Thập Nhị Địa Chi) — each grants a live Thiên Thời Buff!
  const CANH_GIO = [
    { idx: 0,  name: "Giờ Tý",   label: "23:00 - 01:00", element: "Thuy", buff: "+18% Tốc Độ Cảm Khí Ban Đêm", qiMult: 1.18, atkMult: 1.0,  dropMult: 1.05 },
    { idx: 1,  name: "Giờ Sửu",  label: "01:00 - 03:00", element: "Tho",  buff: "+15% Phòng Thủ & Kháng Nguyên Tố", qiMult: 1.10, atkMult: 1.0,  dropMult: 1.05 },
    { idx: 2,  name: "Giờ Dần",  label: "03:00 - 05:00", element: "Moc",  buff: "+20% Hồi Huyết Khí Tự Nhiên", qiMult: 1.12, atkMult: 1.04, dropMult: 1.0 },
    { idx: 3,  name: "Giờ Mão",  label: "05:00 - 07:00", element: "Moc",  buff: "+15% EXP Đánh Quái Bình Minh", qiMult: 1.08, atkMult: 1.05, dropMult: 1.10 },
    { idx: 4,  name: "Giờ Thìn", label: "07:00 - 09:00", element: "Tho",  buff: "+12% Tỷ Lệ Rơi Trang Bị", qiMult: 1.05, atkMult: 1.05, dropMult: 1.12 },
    { idx: 5,  name: "Giờ Tỵ",   label: "09:00 - 11:00", element: "Hoa",  buff: "+14% Công Kích Kiếm Đạo", qiMult: 1.0,  atkMult: 1.14, dropMult: 1.05 },
    { idx: 6,  name: "Giờ Ngọ",  label: "11:00 - 13:00", element: "Hoa",  buff: "+18% Sát Thương Bạo Kích Giữa Trưa", qiMult: 1.0,  atkMult: 1.18, dropMult: 1.0 },
    { idx: 7,  name: "Giờ Mùi",  label: "13:00 - 15:00", element: "Tho",  buff: "+15% Tỷ Lệ Cường Hóa & Luyện Đan", qiMult: 1.06, atkMult: 1.04, dropMult: 1.08 },
    { idx: 8,  name: "Giờ Thân", label: "15:00 - 17:00", element: "Kim",  buff: "+15% Xuyên Giáp & Công Kích Kim", qiMult: 1.04, atkMult: 1.15, dropMult: 1.05 },
    { idx: 9,  name: "Giờ Dậu",  label: "17:00 - 19:00", element: "Kim",  buff: "+20% Linh Thạch Rơi Hoàng Hôn", qiMult: 1.05, atkMult: 1.08, dropMult: 1.20 },
    { idx: 10, name: "Giờ Tuất", label: "19:00 - 21:00", element: "Tho",  buff: "+25% Sát Thương Lên World Boss", qiMult: 1.10, atkMult: 1.12, dropMult: 1.15 },
    { idx: 11, name: "Giờ Hợi",  label: "21:00 - 23:00", element: "Thuy", buff: "+22% Hồi Chân Nguyên & Độ Kiếp", qiMult: 1.22, atkMult: 1.02, dropMult: 1.10 },
  ];

  const WEATHERS = [
    { id: "clear",   name: "Trời Quang Mây Tạnh", qiBonus: 0.05, critBonus: 0,    desc: "Thiên địa hài hòa, thích hợp du ngoạn & tu luyện." },
    { id: "sakura",  name: "Hoa Đào Linh Vũ",     qiBonus: 0.15, critBonus: 0.03, desc: "Mưa cánh đào mang theo linh khí +15% Cảm Khí." },
    { id: "storm",   name: "Thiên Lôi Tụ Đỉnh",   qiBonus: 0.10, critBonus: 0.08, desc: "Sấm sét giao hòa, tăng +8% Bạo Kích & uy lực hệ Lôi!" },
    { id: "frost",   name: "Hàn Sương Tuyết Lạc", qiBonus: 0.12, critBonus: 0.04, desc: "Hàn khí ngưng tụ, tăng sức mạnh hệ Băng & Thủy." },
    { id: "eclipse", name: "Huyết Nguyệt Ma Triều",qiBonus: 0.25, critBonus: 0.12, desc: "Ma khí bùng phát! Quái mạnh hơn nhưng rơi đồ Thần Thoại gấp đôi!" },
  ];

  // ==================== DAY-NIGHT & WEATHER CLOCK ====================
  class WorldClock {
    constructor(opts = {}) {
      this.daySeconds = opts.daySeconds || 480; // 8 real minutes = 1 Xianxia day
      this.timeOfDay = opts.startHour || 9.5;   // 0..24
      this.dayCount = 1;
      this.weather = WEATHERS[1];
      this._weatherTimer = 140;
      this._rng = new PRNG(opts.seed || 2026);
    }

    update(dt) {
      const hoursPerSec = 24 / this.daySeconds;
      this.timeOfDay += dt * hoursPerSec;
      if (this.timeOfDay >= 24) {
        this.timeOfDay -= 24;
        this.dayCount++;
      }
      this._weatherTimer -= dt;
      if (this._weatherTimer <= 0) {
        this._weatherTimer = 110 + this._rng.range(0, 80);
        this.weather = this._rng.pick(WEATHERS);
      }
    }

    getCurrentCanhGio() {
      const h = Math.floor(this.timeOfDay) % 24;
      const idx = Math.floor(((h + 1) % 24) / 2);
      return CANH_GIO[idx] || CANH_GIO[0];
    }

    getFormattedTime() {
      const h = Math.floor(this.timeOfDay);
      const m = Math.floor((this.timeOfDay - h) * 60);
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }

    getSummary() {
      const cg = this.getCurrentCanhGio();
      return {
        day: this.dayCount,
        hour: this.timeOfDay,
        clockText: this.getFormattedTime(),
        canhGio: cg,
        weather: this.weather,
      };
    }
  }

  // ==================== CHUNK STREAMING MANAGER ====================
  class ChunkManager {
    constructor(opts = {}) {
      this.chunkSize = opts.chunkSize || 512;
      this.viewRadius = opts.viewRadius || 2;
      this.seed = opts.seed || 1;
      this._noise = new Noise2D(this.seed);
      this._loaded = new Map(); // "cx,cy" -> chunkData
      this.onChunkLoad = opts.onChunkLoad || null;
      this.onChunkUnload = opts.onChunkUnload || null;
    }

    _key(cx, cy) { return `${cx},${cy}`; }

    setSeed(newSeed) {
      this.seed = newSeed;
      this._noise = new Noise2D(newSeed);
      for (const [k, ch] of this._loaded.entries()) {
        if (this.onChunkUnload) this.onChunkUnload(ch);
      }
      this._loaded.clear();
    }

    updateAround(worldX, worldY) {
      const ccx = Math.floor(worldX / this.chunkSize);
      const ccy = Math.floor(worldY / this.chunkSize);
      const keep = new Set();

      for (let dy = -this.viewRadius; dy <= this.viewRadius; dy++) {
        for (let dx = -this.viewRadius; dx <= this.viewRadius; dx++) {
          const cx = ccx + dx, cy = ccy + dy;
          const k = this._key(cx, cy);
          keep.add(k);
          if (!this._loaded.has(k)) {
            const chunk = this._generateChunk(cx, cy);
            this._loaded.set(k, chunk);
            if (this.onChunkLoad) this.onChunkLoad(chunk);
          }
        }
      }

      for (const [k, ch] of Array.from(this._loaded.entries())) {
        if (!keep.has(k)) {
          this._loaded.delete(k);
          if (this.onChunkUnload) this.onChunkUnload(ch);
        }
      }
    }

    _generateChunk(cx, cy) {
      const rng = new PRNG((cx * 73856093) ^ (cy * 19349663) ^ (this.seed * 83492791));
      const x = cx * this.chunkSize, y = cy * this.chunkSize;
      const elevation = this._noise.fbm(cx * 0.35, cy * 0.35, 3);
      const moisture = this._noise.fbm(cx * 0.35 + 100, cy * 0.35 + 100, 3);
      let biome = "meadow";
      if (Math.abs(cx) <= 1 && Math.abs(cy) <= 1) biome = "imperial_city";
      else if (elevation > 0.72) biome = "celestial";
      else if (moisture < 0.32) biome = "volcano";
      else if (moisture > 0.65) biome = "snow";
      else biome = "bamboo";

      const spawnNodes = [];
      const count = biome === "imperial_city" ? 0 : rng.int(2, 5);
      for (let i = 0; i < count; i++) {
        spawnNodes.push({
          x: x + rng.range(48, this.chunkSize - 48),
          y: y + rng.range(48, this.chunkSize - 48),
          kind: rng.chance(0.18) ? "chest" : (rng.chance(0.22) ? "herb" : "mob"),
        });
      }
      return { cx, cy, key: this._key(cx, cy), bounds: new AABB(x, y, this.chunkSize, this.chunkSize), biome, elevation, moisture, spawnNodes };
    }

    getLoadedChunks() {
      return Array.from(this._loaded.values());
    }
    get loadedCount() { return this._loaded.size; }
  }

  // ==================== DYNAMIC WORLD EVENT DIRECTOR ====================
  const WORLD_EVENT_TEMPLATES = [
    { id: "meteor_shower",   name: "Thiên Thạch Linh Vũ",    duration: 90,  desc: "Mưa tinh thạch rơi khắp Đại Lục — nhặt ngay Tinh Thạch & Rương Hoàng Kim!" },
    { id: "demon_invasion",  name: "Ma Triều Công Thành",    duration: 120, desc: "Đội quân Xích Diễm Ma Tướng tiến đánh Thanh Vân Ngoại Thành!" },
    { id: "ancient_caravan", name: "Thương Đội Vạn Bảo Các", duration: 100, desc: "Thương đội thần bí xuất hiện bán Đan Dược & Quà Hảo Cảm giảm giá 40%!" },
    { id: "world_boss_awaken",name: "Cổ Long Hỗn Nguyên Giáng Lâm", duration: 180, desc: "World Boss Cổ Long thức tỉnh tại Thượng Giới Cửu Thiên!" },
    { id: "spirit_tide",     name: "Linh Triều Bộc Phát",    duration: 110, desc: "Thiên địa linh khí dồi dào gấp đôi — Ngồi Thiền [X] nhận ×2 Chu Thiên!" },
  ];

  class WorldEventDirector {
    constructor(bus = null) {
      this.bus = bus;
      this.activeEvents = [];
      this.cooldown = 60;
      this._rng = new PRNG(Date.now() & 0xFFFF);
    }

    trigger(templateId = null, zoneName = "Thanh Vân Ngoại Thành") {
      const tpl = templateId
        ? WORLD_EVENT_TEMPLATES.find((e) => e.id === templateId) || WORLD_EVENT_TEMPLATES[0]
        : this._rng.pick(WORLD_EVENT_TEMPLATES);
      const ev = {
        uid: `wev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        ...tpl,
        zone: zoneName,
        remaining: tpl.duration,
        startedAt: Date.now(),
      };
      this.activeEvents.push(ev);
      if (this.bus) this.bus.emit("world:eventStarted", ev);
      return ev;
    }

    update(dt) {
      for (let i = this.activeEvents.length - 1; i >= 0; i--) {
        const ev = this.activeEvents[i];
        ev.remaining -= dt;
        if (ev.remaining <= 0) {
          this.activeEvents.splice(i, 1);
          if (this.bus) this.bus.emit("world:eventEnded", ev);
        }
      }
      this.cooldown -= dt;
      if (this.cooldown <= 0 && this.activeEvents.length < 2) {
        this.cooldown = 95 + this._rng.range(0, 60);
        this.trigger();
      }
    }

    hasActiveEvent(id) {
      return this.activeEvents.some((e) => e.id === id);
    }
  }

  return { CANH_GIO, WEATHERS, WORLD_EVENT_TEMPLATES, WorldClock, ChunkManager, WorldEventDirector };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 10_rpg_combat_stats.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 10: RPG STAT MODIFIERS, NGŨ HÀNH ELEMENTS, 20 STATUS EFFECTS & COMBAT
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Combat = (() => {
  const { clamp } = TVK_Math;

  // ==================== FIVE ELEMENTS (NGŨ HÀNH TƯƠNG SINH TƯƠNG KHẮC) ====================
  const ELEMENTS = ["Kim", "Moc", "Thuy", "Hoa", "Tho", "Loi", "HonNguyen"];

  // Tương Khắc: Kim > Mộc > Thổ > Thủy > Hỏa > Kim (+22% Damage!)
  const COUNTER_MAP = {
    Kim: "Moc",
    Moc: "Tho",
    Tho: "Thuy",
    Thuy: "Hoa",
    Hoa: "Kim",
    Loi: "Thuy",
    HonNguyen: "Loi",
  };

  // Tương Sinh: Kim -> Thủy -> Mộc -> Hỏa -> Thổ -> Kim (+12% Synergy!)
  const SYNERGY_MAP = {
    Kim: "Thuy",
    Thuy: "Moc",
    Moc: "Hoa",
    Hoa: "Tho",
    Tho: "Kim",
  };

  function getElementalMultiplier(atkElem, defElem) {
    if (!atkElem || !defElem) return 1.0;
    if (COUNTER_MAP[atkElem] === defElem) return 1.22;
    if (COUNTER_MAP[defElem] === atkElem) return 0.85;
    return 1.0;
  }

  function hasElementalSynergy(elemA, elemB) {
    return SYNERGY_MAP[elemA] === elemB || SYNERGY_MAP[elemB] === elemA;
  }

  // ==================== STAT MODIFIER CONTAINER (DIRTY-FLAG CACHED) ====================
  class StatSheet {
    constructor(baseStats = {}) {
      this._base = {
        maxHp: 500, maxMp: 200, atk: 60, def: 25, spd: 200,
        critRate: 0.15, critDmg: 1.65, armorPen: 0.05, lifesteal: 0,
        dodge: 0.05, block: 0.05, dmgReduction: 0,
        resKim: 0.10, resMoc: 0.10, resThuy: 0.10, resHoa: 0.10, resTho: 0.10, resLoi: 0.10,
        ...baseStats,
      };
      this._mods = []; // { id, stat, type: 'flat'|'addPct'|'mulPct', value, source }
      this._cache = null;
      this._dirty = true;
    }

    setBase(stat, val) {
      this._base[stat] = val;
      this._dirty = true;
    }

    addModifier(mod) {
      this._mods.push({
        id: mod.id || `mod_${Math.random().toString(36).slice(2, 7)}`,
        stat: mod.stat,
        type: mod.type || "flat",
        value: Number(mod.value || 0),
        source: mod.source || "unknown",
      });
      this._dirty = true;
    }

    removeBySource(source) {
      const before = this._mods.length;
      this._mods = this._mods.filter((m) => m.source !== source);
      if (this._mods.length !== before) this._dirty = true;
    }

    removeById(id) {
      const before = this._mods.length;
      this._mods = this._mods.filter((m) => m.id !== id);
      if (this._mods.length !== before) this._dirty = true;
    }

    compute() {
      if (!this._dirty && this._cache) return this._cache;
      const out = { ...this._base };
      const flat = {};
      const addPct = {};
      const mulPct = {};

      for (const m of this._mods) {
        if (m.type === "flat") flat[m.stat] = (flat[m.stat] || 0) + m.value;
        else if (m.type === "addPct") addPct[m.stat] = (addPct[m.stat] || 0) + m.value;
        else if (m.type === "mulPct") mulPct[m.stat] = (mulPct[m.stat] || 1) * (1 + m.value);
      }

      for (const stat of Object.keys(out)) {
        const b = (out[stat] || 0) + (flat[stat] || 0);
        const a = 1 + (addPct[stat] || 0);
        const mu = mulPct[stat] || 1;
        out[stat] = b * a * mu;
      }

      out.critRate = clamp(out.critRate, 0, 0.95);
      out.dodge = clamp(out.dodge, 0, 0.65);
      out.block = clamp(out.block, 0, 0.65);
      out.dmgReduction = clamp(out.dmgReduction, -0.5, 0.75);
      out.maxHp = Math.max(10, Math.round(out.maxHp));
      out.maxMp = Math.max(10, Math.round(out.maxMp));
      out.atk = Math.max(1, Math.round(out.atk));
      out.def = Math.max(0, Math.round(out.def));
      out.combatPower = Math.round(
        out.atk * 14 + out.maxHp * 1.4 + out.def * 12 + out.critRate * 1800 + out.critDmg * 600
      );

      this._cache = out;
      this._dirty = false;
      return out;
    }
  }

  // ==================== 20 XIANXIA STATUS EFFECTS (BUFFS & DEBUFFS) ====================
  const STATUS_DEFS = {
    paralyze:    { id: "paralyze",    name: "Tê Liệt",       kind: "debuff", maxStacks: 8, dmgTakenPerStack: 0.05, spdMult: 0.88, color: "#cfa2ff" },
    burn:        { id: "burn",        name: "Thiêu Đốt",     kind: "debuff", maxStacks: 5, dotRatio: 0.03, color: "#ff6b3b" },
    freeze:      { id: "freeze",      name: "Đóng Băng",     kind: "debuff", maxStacks: 1, stunned: true, spdMult: 0, color: "#7ceeff" },
    poison:      { id: "poison",      name: "Kịch Độc",      kind: "debuff", maxStacks: 6, dotRatio: 0.025, healMult: 0.6, color: "#52e89d" },
    bleed:       { id: "bleed",       name: "Xuất Huyết",    kind: "debuff", maxStacks: 5, dotRatio: 0.028, color: "#ff4d5a" },
    silence:     { id: "silence",     name: "Trầm Mặc",      kind: "debuff", maxStacks: 1, silenced: true, color: "#9c82ff" },
    armorBreak:  { id: "armorBreak",  name: "Phá Giáp",      kind: "debuff", maxStacks: 3, defMult: 0.72, color: "#f0a448" },
    slow:        { id: "slow",        name: "Trì Hoãn",      kind: "debuff", maxStacks: 1, spdMult: 0.65, color: "#69b8ff" },
    weakness:    { id: "weakness",    name: "Suy Nhược",     kind: "debuff", maxStacks: 3, atkMult: 0.85, color: "#a89bb8" },
    curse:       { id: "curse",       name: "Ma Chú",        kind: "debuff", maxStacks: 3, dmgTakenPerStack: 0.08, color: "#b648ff" },
    shield:      { id: "shield",      name: "Hộ Thân Thuẫn", kind: "buff",   maxStacks: 1, absorbShield: true, color: "#ffd45e" },
    berserk:     { id: "berserk",     name: "Cuồng Bạo",     kind: "buff",   maxStacks: 1, atkMult: 1.32, critBonus: 0.15, color: "#ff5560" },
    haste:       { id: "haste",       name: "Thần Hành",     kind: "buff",   maxStacks: 1, spdMult: 1.38, color: "#5ee8ff" },
    regen:       { id: "regen",       name: "Xuân Phong Hồi",kind: "buff",   maxStacks: 3, hotRatio: 0.04, color: "#52e89d" },
    invincible:  { id: "invincible",  name: "Kim Thân Bất Hoại", kind: "buff", maxStacks: 1, immune: true, color: "#ffe999" },
    swordIntent: { id: "swordIntent", name: "Kiếm Ý Đỉnh",   kind: "buff",   maxStacks: 5, atkPerStack: 0.08, color: "#6befff" },
    thorns:      { id: "thorns",      name: "Phản Chấn",     kind: "buff",   maxStacks: 1, reflectPct: 0.25, color: "#f0be4d" },
    manaSurge:   { id: "manaSurge",   name: "Linh Khí Bùng", kind: "buff",   maxStacks: 1, mpRegenMult: 2.2, color: "#4db8ff" },
    stealth:     { id: "stealth",     name: "Ẩn Thân Thuật", kind: "buff",   maxStacks: 1, dodgeBonus: 0.35, color: "#8c9eb8" },
    dragonMight: { id: "dragonMight", name: "Long Uy",       kind: "buff",   maxStacks: 1, atkMult: 1.25, defMult: 1.25, color: "#ffd45e" },
  };

  class StatusEffectManager {
    constructor(ownerId = "entity") {
      this.ownerId = ownerId;
      this.active = new Map(); // id -> { def, stacks, remaining, tickAcc, shieldHp, sourceAtk }
    }

    apply(id, durationSec = 5.0, stacks = 1, extra = {}) {
      const def = STATUS_DEFS[id];
      if (!def) return null;
      const cur = this.active.get(id);
      if (cur) {
        cur.stacks = Math.min(def.maxStacks, cur.stacks + stacks);
        cur.remaining = Math.max(cur.remaining, durationSec);
        if (extra.shieldHp) cur.shieldHp = Math.max(cur.shieldHp || 0, extra.shieldHp);
        return cur;
      }
      const entry = {
        id, def,
        stacks: Math.min(def.maxStacks, stacks),
        remaining: durationSec,
        tickAcc: 0,
        shieldHp: extra.shieldHp || 0,
        sourceAtk: extra.sourceAtk || 100,
      };
      this.active.set(id, entry);
      return entry;
    }

    remove(id) { return this.active.delete(id); }

    cleanseDebuffs() {
      let cleared = 0;
      for (const [id, e] of Array.from(this.active.entries())) {
        if (e.def.kind === "debuff") { this.active.delete(id); cleared++; }
      }
      return cleared;
    }

    has(id) { return this.active.has(id); }
    getStacks(id) { return this.active.get(id)?.stacks || 0; }
    isStunned() { return Array.from(this.active.values()).some((e) => e.def.stunned); }
    isSilenced() { return Array.from(this.active.values()).some((e) => e.def.silenced); }
    isImmune() { return Array.from(this.active.values()).some((e) => e.def.immune); }

    absorbDamageWithShield(rawDmg) {
      const sh = this.active.get("shield");
      if (!sh || sh.shieldHp <= 0) return { remaining: rawDmg, absorbed: 0 };
      const absorbed = Math.min(sh.shieldHp, rawDmg);
      sh.shieldHp -= absorbed;
      if (sh.shieldHp <= 0) this.active.delete("shield");
      return { remaining: rawDmg - absorbed, absorbed };
    }

    getCombatModifiers() {
      let dmgTakenMult = 1, atkMult = 1, defMult = 1, spdMult = 1, critBonus = 0, reflectPct = 0;
      for (const e of this.active.values()) {
        if (e.def.dmgTakenPerStack) dmgTakenMult += e.def.dmgTakenPerStack * e.stacks;
        if (e.def.atkMult) atkMult *= e.def.atkMult;
        if (e.def.atkPerStack) atkMult += e.def.atkPerStack * e.stacks;
        if (e.def.defMult) defMult *= e.def.defMult;
        if (e.def.spdMult !== undefined) spdMult *= e.def.spdMult;
        if (e.def.critBonus) critBonus += e.def.critBonus;
        if (e.def.reflectPct) reflectPct += e.def.reflectPct;
      }
      return { dmgTakenMult, atkMult, defMult, spdMult, critBonus, reflectPct };
    }

    update(dt, maxHp = 1000, onTick = null) {
      for (const [id, e] of Array.from(this.active.entries())) {
        e.remaining -= dt;
        e.tickAcc += dt;
        if (e.tickAcc >= 1.0) {
          e.tickAcc -= 1.0;
          if (e.def.dotRatio && onTick) {
            const dotDmg = Math.max(5, Math.round((maxHp * e.def.dotRatio + e.sourceAtk * 0.25) * e.stacks));
            onTick({ type: "dot", id, name: e.def.name, value: dotDmg, color: e.def.color });
          }
          if (e.def.hotRatio && onTick) {
            const heal = Math.max(5, Math.round(maxHp * e.def.hotRatio * e.stacks));
            onTick({ type: "hot", id, name: e.def.name, value: heal, color: e.def.color });
          }
        }
        if (e.remaining <= 0) this.active.delete(id);
      }
    }
  }

  // ==================== DAMAGE PIPELINE & DPS TELEMETRY ====================
  const DamagePipeline = {
    resolve(opts) {
      const atkStats = opts.attackerStats;
      const defStats = opts.defenderStats || { def: 20, dodge: 0.03, block: 0.02, dmgReduction: 0 };
      const atkStatus = opts.attackerStatus ? opts.attackerStatus.getCombatModifiers() : { atkMult: 1, critBonus: 0 };
      const defStatus = opts.defenderStatus ? opts.defenderStatus.getCombatModifiers() : { dmgTakenMult: 1, defMult: 1, reflectPct: 0 };

      if (opts.defenderStatus && opts.defenderStatus.isImmune()) {
        return { damage: 0, isCrit: false, isDodged: false, isBlocked: false, isImmune: true, absorbed: 0, reflected: 0, lifesteal: 0, elemMult: 1 };
      }

      const roll = opts.rng ? opts.rng.next() : Math.random();
      if (!opts.cannotDodge && roll < (defStats.dodge || 0)) {
        return { damage: 0, isCrit: false, isDodged: true, isBlocked: false, isImmune: false, absorbed: 0, reflected: 0, lifesteal: 0, elemMult: 1 };
      }

      const skillMult = opts.skillMult ?? 1.0;
      const rawAtk = atkStats.atk * atkStatus.atkMult * skillMult;
      const effDef = Math.max(0, (defStats.def || 0) * defStatus.defMult * (1 - (atkStats.armorPen || 0)));
      const defMitigation = 100 / (100 + effDef * 1.45);
      const elemMult = getElementalMultiplier(opts.attackElement, opts.defenderElement);

      const critRoll = opts.rng ? opts.rng.next() : Math.random();
      const isCrit = critRoll < clamp((atkStats.critRate || 0.15) + atkStatus.critBonus, 0, 0.95);
      const critMult = isCrit ? (atkStats.critDmg || 1.65) : 1.0;

      const blockRoll = opts.rng ? opts.rng.next() : Math.random();
      const isBlocked = !isCrit && blockRoll < (defStats.block || 0);
      const blockMult = isBlocked ? 0.55 : 1.0;

      const variance = 0.94 + (opts.rng ? opts.rng.next() : Math.random()) * 0.12;
      let finalDmg = Math.max(1, Math.round(
        rawAtk * defMitigation * elemMult * critMult * blockMult * (1 - (defStats.dmgReduction || 0)) * defStatus.dmgTakenMult * variance
      ));

      let absorbed = 0;
      if (opts.defenderStatus) {
        const shRes = opts.defenderStatus.absorbDamageWithShield(finalDmg);
        finalDmg = shRes.remaining;
        absorbed = shRes.absorbed;
      }

      const reflected = defStatus.reflectPct > 0 ? Math.round(finalDmg * defStatus.reflectPct) : 0;
      const lifesteal = (atkStats.lifesteal || 0) > 0 ? Math.round(finalDmg * atkStats.lifesteal) : 0;

      return { damage: finalDmg, isCrit, isDodged: false, isBlocked, isImmune: false, absorbed, reflected, lifesteal, elemMult };
    },
  };

  class DpsTelemetry {
    constructor(windowSec = 12) {
      this.windowSec = windowSec;
      this.reset();
    }

    reset() {
      this.targetName = "";
      this.totalDamage = 0;
      this.hitCount = 0;
      this.critCount = 0;
      this.peakHit = 0;
      this.startTime = 0;
      this.lastTime = 0;
      this.bySkill = new Map();
    }

    record(targetName, skillName, damage, isCrit = false, nowMs = Date.now()) {
      if (this.startTime === 0 || (nowMs - this.lastTime) > this.windowSec * 1000) {
        this.reset();
        this.startTime = nowMs;
      }
      this.lastTime = nowMs;
      this.targetName = targetName;
      this.totalDamage += damage;
      this.hitCount++;
      if (isCrit) this.critCount++;
      if (damage > this.peakHit) this.peakHit = damage;
      const prev = this.bySkill.get(skillName) || { damage: 0, hits: 0, crits: 0 };
      prev.damage += damage;
      prev.hits++;
      if (isCrit) prev.crits++;
      this.bySkill.set(skillName, prev);
    }

    getReport(nowMs = Date.now()) {
      const elapsed = Math.max(1, ((this.lastTime || nowMs) - (this.startTime || nowMs)) / 1000);
      const breakdown = Array.from(this.bySkill.entries())
        .map(([skill, d]) => ({
          skill,
          damage: d.damage,
          hits: d.hits,
          pct: this.totalDamage > 0 ? Math.round((d.damage / this.totalDamage) * 100) : 0,
        }))
        .sort((a, b) => b.damage - a.damage);
      return {
        targetName: this.targetName,
        totalDamage: this.totalDamage,
        dps: Math.round(this.totalDamage / elapsed),
        critRatePct: this.hitCount > 0 ? Math.round((this.critCount / this.hitCount) * 100) : 0,
        peakHit: this.peakHit,
        breakdown,
      };
    }
  }

  return {
    ELEMENTS, COUNTER_MAP, SYNERGY_MAP, STATUS_DEFS,
    getElementalMultiplier, hasElementalSynergy,
    StatSheet, StatusEffectManager, DamagePipeline, DpsTelemetry,
  };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 11_cultivation_progression.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 11: CULTIVATION, 9-BOLT TRIBULATION, TALENT TREES & 30 ACHIEVEMENTS
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Cultivation = (() => {
  const { clamp } = TVK_Math;

  const MAJOR_REALMS = [
    { id: 0,  name: "Phàm Nhân · Cảm Khí",  subTiers: 1,  qiNeed: 36,  atkMul: 1.00, hpMul: 1.00, tribBolts: 1, baseRate: 0.95 },
    { id: 1,  name: "Luyện Khí",            subTiers: 9,  qiNeed: 48,  atkMul: 1.18, hpMul: 1.22, tribBolts: 2, baseRate: 0.92 },
    { id: 2,  name: "Trúc Cơ",              subTiers: 4,  qiNeed: 72,  atkMul: 1.45, hpMul: 1.55, tribBolts: 3, baseRate: 0.88 },
    { id: 3,  name: "Kim Đan",              subTiers: 4,  qiNeed: 108, atkMul: 1.85, hpMul: 2.00, tribBolts: 4, baseRate: 0.84 },
    { id: 4,  name: "Nguyên Anh",           subTiers: 4,  qiNeed: 144, atkMul: 2.40, hpMul: 2.65, tribBolts: 5, baseRate: 0.78 },
    { id: 5,  name: "Hóa Thần",             subTiers: 4,  qiNeed: 180, atkMul: 3.10, hpMul: 3.40, tribBolts: 6, baseRate: 0.72 },
    { id: 6,  name: "Luyện Hư",             subTiers: 4,  qiNeed: 240, atkMul: 4.00, hpMul: 4.50, tribBolts: 7, baseRate: 0.66 },
    { id: 7,  name: "Hợp Thể",              subTiers: 4,  qiNeed: 320, atkMul: 5.20, hpMul: 5.90, tribBolts: 8, baseRate: 0.60 },
    { id: 8,  name: "Đại Thừa",             subTiers: 4,  qiNeed: 420, atkMul: 6.80, hpMul: 7.80, tribBolts: 9, baseRate: 0.55 },
    { id: 9,  name: "Độ Kiếp",              subTiers: 3,  qiNeed: 560, atkMul: 9.00, hpMul: 10.2, tribBolts: 9, baseRate: 0.50 },
    { id: 10, name: "Chân Tiên",            subTiers: 3,  qiNeed: 720, atkMul: 12.0, hpMul: 14.0, tribBolts: 9, baseRate: 0.48 },
    { id: 11, name: "Đại La Kim Tiên",      subTiers: 3,  qiNeed: 999, atkMul: 16.5, hpMul: 19.5, tribBolts: 9, baseRate: 0.45 },
  ];

  // 8 Meridians (Kỳ Kinh Bát Mạch) players can open for permanent stat boosts!
  const MERIDIANS = [
    { id: "nham",  name: "Nhâm Mạch",   stat: "maxHp",    perLv: 120, maxLv: 10, costQi: 20 },
    { id: "doc",   name: "Đốc Mạch",    stat: "atk",      perLv: 14,  maxLv: 10, costQi: 20 },
    { id: "xung",  name: "Xung Mạch",   stat: "critRate", perLv: 0.015, maxLv: 10, costQi: 25 },
    { id: "doi",   name: "Đới Mạch",    stat: "def",      perLv: 10,  maxLv: 10, costQi: 20 },
    { id: "amk",   name: "Âm Kiều",     stat: "maxMp",    perLv: 45,  maxLv: 10, costQi: 18 },
    { id: "duongk",name: "Dương Kiều",  stat: "spd",      perLv: 8,   maxLv: 10, costQi: 22 },
    { id: "amv",   name: "Âm Duy",      stat: "lifesteal",perLv: 0.01, maxLv: 10, costQi: 28 },
    { id: "duongv",name: "Dương Duy",   stat: "armorPen", perLv: 0.018, maxLv: 10, costQi: 28 },
  ];

  // Talent Trees for all 5 Weapon Paths
  const TALENT_TREES = {
    KiemTu: [
      { id: "kt_1", name: "Thanh Vân Kiếm Tâm", maxRank: 5, stat: "atk", val: 12, desc: "+12 Công Kích mỗi bậc." },
      { id: "kt_2", name: "Lôi Kiếm Tê Liệt",   maxRank: 5, stat: "critRate", val: 0.025, desc: "+2.5% Bạo Kích mỗi bậc." },
      { id: "kt_3", name: "Vạn Kiếm Quy Tông",  maxRank: 3, stat: "armorPen", val: 0.05, desc: "+5% Xuyên Giáp mỗi bậc." },
    ],
    DaoTu: [
      { id: "dt_1", name: "Huyết Sát Bá Khí",   maxRank: 5, stat: "atk", val: 15, desc: "+15 Công Kích mỗi bậc." },
      { id: "dt_2", name: "Khát Máu Chi Hồn",   maxRank: 5, stat: "lifesteal", val: 0.015, desc: "+1.5% Hút Huyết mỗi bậc." },
      { id: "dt_3", name: "Đồ Long Chiến Ý",    maxRank: 3, stat: "critDmg", val: 0.12, desc: "+12% Sát Thương Bạo Kích mỗi bậc." },
    ],
    PhapTu: [
      { id: "pt_1", name: "Ngũ Hành Quy Nguyên",maxRank: 5, stat: "maxMp", val: 55, desc: "+55 Chân Nguyên mỗi bậc." },
      { id: "pt_2", name: "Thiên Hỏa Phần Thiên",maxRank: 5, stat: "atk", val: 16, desc: "+16 Công Pháp mỗi bậc." },
      { id: "pt_3", name: "Tinh Hà Cực Đạo",    maxRank: 3, stat: "critRate", val: 0.035, desc: "+3.5% Bạo Kích Pháp Thuật mỗi bậc." },
    ],
    TheTu: [
      { id: "tt_1", name: "Bất Diệt Kim Thân",  maxRank: 5, stat: "maxHp", val: 220, desc: "+220 Huyết Khí mỗi bậc." },
      { id: "tt_2", name: "Huyền Thiết Cương Khí",maxRank: 5, stat: "def", val: 14, desc: "+14 Phòng Thủ mỗi bậc." },
      { id: "tt_3", name: "Chấn Thiên Thần Lực",maxRank: 3, stat: "dmgReduction", val: 0.04, desc: "+4% Giảm Sát Thương nhận." },
    ],
    LinhTu: [
      { id: "lt_1", name: "Thanh Liên Hộ Tâm",  maxRank: 5, stat: "maxHp", val: 140, desc: "+140 Huyết Khí mỗi bậc." },
      { id: "lt_2", name: "Bát Quái Linh Trận", maxRank: 5, stat: "atk", val: 13, desc: "+13 Linh Công mỗi bậc." },
      { id: "lt_3", name: "Cửu U Trường Sinh",  maxRank: 3, stat: "dodge", val: 0.04, desc: "+4% Né Tránh mỗi bậc." },
    ],
  };

  class CultivationEngine {
    constructor(state = {}) {
      this.realmIdx = state.realmIdx || 0;
      this.subTier = state.subTier || 1;
      this.qi = state.qi || 0;
      this.meridians = { ...(state.meridians || {}) };
      this.talents = { ...(state.talents || {}) };
      this.talentPoints = state.talentPoints ?? 3;
      this.tribulationHistory = [];
    }

    getCurrentRealm() {
      return MAJOR_REALMS[clamp(this.realmIdx, 0, MAJOR_REALMS.length - 1)];
    }

    getQiRequired() {
      const r = this.getCurrentRealm();
      return Math.round(r.qiNeed * (1 + (this.subTier - 1) * 0.25));
    }

    getRealmDisplayName() {
      const r = this.getCurrentRealm();
      if (r.subTiers <= 1) return r.name;
      return `${r.name} Tầng ${this.subTier}`;
    }

    meditateTick(dt, breathRate = 1.0, weatherBonus = 0, canhGioMult = 1.0) {
      const gain = dt * 3.0 * breathRate * (1 + weatherBonus) * canhGioMult;
      const cap = this.getQiRequired();
      this.qi = Math.min(cap, this.qi + gain);
      return { qi: this.qi, cap, ready: this.qi >= cap };
    }

    // Attempt 9-Bolt Heavenly Tribulation (Độ Kiếp Đột Phá!)
    attemptTribulation(opts = {}) {
      const r = this.getCurrentRealm();
      const cap = this.getQiRequired();
      if (this.qi < cap) {
        return { ok: false, reason: "NOT_ENOUGH_QI", need: cap, cur: this.qi };
      }
      const pillBonus = opts.hasProtectionPill ? 0.25 : 0;
      const luckBonus = clamp(opts.luckBonus || 0, 0, 0.2);
      const successRate = clamp(r.baseRate + pillBonus + luckBonus, 0.25, 0.99);
      const roll = opts.rng ? opts.rng.next() : Math.random();
      const succeeded = roll <= successRate;

      const record = { ts: Date.now(), from: this.getRealmDisplayName(), bolts: r.tribBolts, rate: successRate, succeeded };
      if (succeeded) {
        this.qi = 0;
        if (this.subTier < r.subTiers) {
          this.subTier++;
        } else if (this.realmIdx < MAJOR_REALMS.length - 1) {
          this.realmIdx++;
          this.subTier = 1;
          this.talentPoints += 2;
        }
        record.to = this.getRealmDisplayName();
      } else {
        // Tribulation failure keeps 65% Qi (generous, fun RPG loop!)
        this.qi = Math.round(cap * 0.65);
        record.to = this.getRealmDisplayName();
      }
      this.tribulationHistory.push(record);
      return { ok: true, ...record };
    }

    upgradeMeridian(meridianId) {
      const m = MERIDIANS.find((x) => x.id === meridianId);
      if (!m) return { ok: false, reason: "INVALID_MERIDIAN" };
      const curLv = this.meridians[meridianId] || 0;
      if (curLv >= m.maxLv) return { ok: false, reason: "MAX_LEVEL" };
      const cost = Math.round(m.costQi * (1 + curLv * 0.4));
      if (this.qi < cost) return { ok: false, reason: "LOW_QI", cost };
      this.qi -= cost;
      this.meridians[meridianId] = curLv + 1;
      return { ok: true, level: curLv + 1, stat: m.stat, bonus: m.perLv };
    }

    upgradeTalent(roleId, talentId) {
      const list = TALENT_TREES[roleId] || [];
      const t = list.find((x) => x.id === talentId);
      if (!t) return { ok: false, reason: "INVALID_TALENT" };
      if (this.talentPoints <= 0) return { ok: false, reason: "NO_POINTS" };
      const cur = this.talents[talentId] || 0;
      if (cur >= t.maxRank) return { ok: false, reason: "MAX_RANK" };
      this.talentPoints -= 1;
      this.talents[talentId] = cur + 1;
      return { ok: true, rank: cur + 1 };
    }

    applyToStatSheet(statSheet, roleId) {
      statSheet.removeBySource("cultivation");
      const r = this.getCurrentRealm();
      statSheet.addModifier({ stat: "atk", type: "mulPct", value: r.atkMul - 1, source: "cultivation" });
      statSheet.addModifier({ stat: "maxHp", type: "mulPct", value: r.hpMul - 1, source: "cultivation" });
      for (const m of MERIDIANS) {
        const lv = this.meridians[m.id] || 0;
        if (lv > 0) statSheet.addModifier({ stat: m.stat, type: "flat", value: m.perLv * lv, source: "cultivation" });
      }
      for (const t of (TALENT_TREES[roleId] || [])) {
        const rk = this.talents[t.id] || 0;
        if (rk > 0) statSheet.addModifier({ stat: t.stat, type: "flat", value: t.val * rk, source: "cultivation" });
      }
    }
  }

  // ==================== ACHIEVEMENT TRACKER ====================
  const ACHIEVEMENTS = [
    { id: "ach_first_blood",  name: "Sơ Xuất Mao Lư",    stat: "kills",       need: 1,     rewardGold: 100, bonusAtk: 5 },
    { id: "ach_slayer_50",    name: "Trảm Yêu Sứ Giả",   stat: "kills",       need: 50,    rewardGold: 400, bonusAtk: 18 },
    { id: "ach_boss_1",       name: "Phá Trận Thủ Lĩnh", stat: "bossKills",   need: 1,     rewardGold: 350, bonusAtk: 15 },
    { id: "ach_boss_10",      name: "Vô Song Săn Boss",  stat: "bossKills",   need: 10,    rewardGold: 1200,bonusAtk: 45 },
    { id: "ach_break_1",      name: "Bước Vào Tiên Đồ",  stat: "breakthrough",need: 1,     rewardGold: 200, bonusAtk: 10 },
    { id: "ach_break_5",      name: "Kim Đan Đại Đạo",   stat: "breakthrough",need: 5,     rewardGold: 900, bonusAtk: 35 },
    { id: "ach_chest_5",      name: "Tầm Bảo Kỳ Nhân",   stat: "chests",      need: 5,     rewardGold: 450, bonusAtk: 12 },
    { id: "ach_tower_5",      name: "Chinh Phục Ma Tháp",stat: "towerBest",   need: 5,     rewardGold: 1000,bonusAtk: 40 },
    { id: "ach_tower_10",     name: "Tháp Chủ Độc Tôn",  stat: "towerBest",   need: 10,    rewardGold: 3000,bonusAtk: 90 },
    { id: "ach_hidden_1",     name: "Kỳ Duyên Sơ Khai",  stat: "hiddenDone",  need: 1,     rewardGold: 400, bonusAtk: 20 },
    { id: "ach_hidden_8",     name: "Thiên Mệnh Chi Tử", stat: "hiddenDone",  need: 8,     rewardGold: 5000,bonusAtk: 120 },
    { id: "ach_enh_10",       name: "Thần Binh Tạo Hóa", stat: "maxEnhance",  need: 10,    rewardGold: 1500,bonusAtk: 50 },
  ];

  class AchievementManager {
    constructor(bus = null) {
      this.bus = bus;
      this.counters = {};
      this.unlocked = new Set();
    }

    increment(stat, amount = 1) {
      this.counters[stat] = (this.counters[stat] || 0) + amount;
      return this._check();
    }

    setMax(stat, val) {
      this.counters[stat] = Math.max(this.counters[stat] || 0, val);
      return this._check();
    }

    _check() {
      const newlyUnlocked = [];
      for (const a of ACHIEVEMENTS) {
        if (this.unlocked.has(a.id)) continue;
        if ((this.counters[a.stat] || 0) >= a.need) {
          this.unlocked.add(a.id);
          newlyUnlocked.push(a);
          if (this.bus) this.bus.emit("achievement:unlocked", a);
        }
      }
      return newlyUnlocked;
    }

    getSummary() {
      return { unlocked: this.unlocked.size, total: ACHIEVEMENTS.length, list: ACHIEVEMENTS.map((a) => ({ ...a, done: this.unlocked.has(a.id), cur: this.counters[a.stat] || 0 })) };
    }
  }

  return { MAJOR_REALMS, MERIDIANS, TALENT_TREES, ACHIEVEMENTS, CultivationEngine, AchievementManager };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 12_inventory_economy.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 12: PROCEDURAL LOOT AFFIXES, SET BONUSES, FORGE (+1..+15) & ALCHEMY
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Economy = (() => {
  const { PRNG, clamp } = TVK_Math;

  const PREFIXES = [
    { name: "Thanh Vân",  stat: "atk",      val: 14, elem: "Kim" },
    { name: "Huyền Băng", stat: "def",      val: 10, elem: "Thuy" },
    { name: "Xích Diễm",  stat: "critRate", val: 0.04, elem: "Hoa" },
    { name: "Thái Cổ",    stat: "maxHp",    val: 160, elem: "Tho" },
    { name: "Cửu Tiêu",   stat: "armorPen", val: 0.05, elem: "Loi" },
    { name: "Hỗn Nguyên", stat: "critDmg",  val: 0.16, elem: "HonNguyen" },
  ];

  const SUFFIXES = [
    { name: "chi Kiếm Ý", stat: "atk",       val: 12 },
    { name: "chi Bất Diệt",stat: "maxHp",    val: 140 },
    { name: "chi Lôi Đình",stat: "critRate", val: 0.03 },
    { name: "chi Trường Sinh", stat: "lifesteal", val: 0.02 },
    { name: "chi Thần Hành",   stat: "spd",      val: 16 },
  ];

  // Equipment Set Bonuses (2-piece, 4-piece, 6-piece!)
  const ITEM_SETS = {
    ThanhVan: {
      id: "ThanhVan", name: "Bộ Thanh Vân Kiếm Thánh",
      bonuses: {
        2: { desc: "2 món: +12% Công Kích", stat: "atk", type: "addPct", value: 0.12 },
        4: { desc: "4 món: +10% Bạo Kích",  stat: "critRate", type: "flat", value: 0.10 },
        6: { desc: "6 món: +25% Sát Thương Bạo Kích & +500 HP", stat: "critDmg", type: "flat", value: 0.25 },
      },
    },
    BangHoang: {
      id: "BangHoang", name: "Bộ Hàn Băng Phượng Hoàng",
      bonuses: {
        2: { desc: "2 món: +450 Huyết Khí", stat: "maxHp", type: "flat", value: 450 },
        4: { desc: "4 món: +18% Phòng Thủ", stat: "def", type: "addPct", value: 0.18 },
        6: { desc: "6 món: +15% Giảm Sát Thương Nhận", stat: "dmgReduction", type: "flat", value: 0.15 },
      },
    },
    TramLong: {
      id: "TramLong", name: "Bộ Chiến Thần Trảm Long",
      bonuses: {
        2: { desc: "2 món: +15% Xuyên Giáp", stat: "armorPen", type: "flat", value: 0.15 },
        4: { desc: "4 món: +20% Công Kích",  stat: "atk", type: "addPct", value: 0.20 },
        6: { desc: "6 món: +6% Hút Huyết & +25% Bạo Kích", stat: "lifesteal", type: "flat", value: 0.06 },
      },
    },
  };

  // Alchemy Pill Recipes (Lò Luyện Đan Bát Quái)
  const ALCHEMY_RECIPES = [
    { id: "rec_hp",     name: "Cửu Chuyển Hồi Huyết Đan", goldCost: 50,  materials: { herb_linh: 2 }, successRate: 0.95, output: { id: "hoihuyet", qty: 3 } },
    { id: "rec_mp",     name: "Tụ Linh Bảo Đan",          goldCost: 50,  materials: { herb_linh: 2 }, successRate: 0.95, output: { id: "hoilinh",  qty: 3 } },
    { id: "rec_qi",     name: "Cảm Khí Trúc Cơ Đan",      goldCost: 110, materials: { herb_linh: 3, tinh_thach: 1 }, successRate: 0.85, output: { id: "tukhi", qty: 2 } },
    { id: "rec_atk",    name: "Kiếm Ý Thần Đan (+15 ATK)",goldCost: 260, materials: { herb_linh: 4, long_huyet: 1 }, successRate: 0.72, output: { id: "kiemy", qty: 1 } },
    { id: "rec_prot",   name: "Hộ Kiếp Kim Đan (+25% Độ Kiếp)", goldCost: 300, materials: { tinh_thach: 3, long_huyet: 1 }, successRate: 0.80, output: { id: "hokiep", qty: 1 } },
  ];

  class LootGenerator {
    constructor(seed = 2026) {
      this.rng = new PRNG(seed);
    }

    rollItem({ level = 100, minRarity = 0, maxRarity = 5, slot = null, setId = null } = {}) {
      const slots = ["weapon", "armor", "helm", "pendant", "relic", "ring"];
      const chosenSlot = slot || this.rng.pick(slots);
      const rarity = this.rng.int(minRarity, maxRarity);
      const rarMult = [1.0, 1.35, 1.85, 2.5, 3.4, 4.8][clamp(rarity, 0, 5)];
      const lvScale = (1 + Math.max(0, level - 100) * 0.024) * rarMult;

      const pref = this.rng.pick(PREFIXES);
      const suff = rarity >= 3 ? this.rng.pick(SUFFIXES) : null;
      const baseNames = { weapon: "Tiên Kiếm", armor: "Tiên Giáp", helm: "Ngọc Quán", pendant: "Linh Bội", relic: "Pháp Ấn", ring: "Linh Giới" };
      const name = `${pref.name} ${baseNames[chosenSlot]}${suff ? " " + suff.name : ""}`;

      const affixes = [];
      const affixCount = Math.min(4, Math.max(1, rarity));
      for (let i = 0; i < affixCount; i++) {
        const src = i % 2 === 0 ? this.rng.pick(PREFIXES) : this.rng.pick(SUFFIXES);
        affixes.push({ stat: src.stat, value: Number((src.val * (0.85 + this.rng.next() * 0.35) * (1 + rarity * 0.15)).toFixed(3)) });
      }

      const assignedSet = setId || (rarity >= 4 ? this.rng.pick(Object.keys(ITEM_SETS)) : null);
      return {
        uid: `loot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        kind: "equip",
        slot: chosenSlot,
        name,
        rarity,
        level,
        plus: 0,
        element: pref.elem,
        setId: assignedSet,
        atk: chosenSlot === "weapon" || chosenSlot === "relic" || chosenSlot === "ring" ? Math.round(22 * lvScale) : Math.round(6 * lvScale),
        hp:  chosenSlot === "armor"  || chosenSlot === "helm"  || chosenSlot === "pendant" ? Math.round(135 * lvScale) : Math.round(45 * lvScale),
        def: chosenSlot === "armor"  || chosenSlot === "helm" ? Math.round(11 * lvScale) : Math.round(4 * lvScale),
        affixes,
      };
    }
  }

  // ==================== ENHANCEMENT FORGE (+1..+15) & REFORGING ====================
  class EnhancementForge {
    constructor(seed = 8888) {
      this.rng = new PRNG(seed);
    }

    getEnhanceCost(item) {
      const p = item.plus || 0;
      return Math.round(65 + p * 60 + p * p * 14);
    }

    getSuccessRate(item, useProtectionCharm = false) {
      const p = item.plus || 0;
      const base = p < 5 ? 0.95 : (p < 9 ? 0.78 - (p - 5) * 0.06 : 0.52 - (p - 9) * 0.05);
      return clamp(base + (useProtectionCharm ? 0.15 : 0), 0.2, 0.99);
    }

    enhance(item, walletGold, useProtectionCharm = false) {
      const p = item.plus || 0;
      if (p >= 15) return { ok: false, reason: "MAX_ENHANCE" };
      const cost = this.getEnhanceCost(item);
      if (walletGold < cost) return { ok: false, reason: "INSUFFICIENT_GOLD", cost };

      const rate = this.getSuccessRate(item, useProtectionCharm);
      const success = this.rng.next() <= rate;
      if (success) {
        item.plus = p + 1;
        return { ok: true, succeeded: true, newPlus: item.plus, costSpent: cost, rate };
      }
      // On failure above +10 without protection, drop 1 level (never destroy item!)
      if (!useProtectionCharm && p >= 10) item.plus = p - 1;
      return { ok: true, succeeded: false, newPlus: item.plus, costSpent: cost, rate };
    }

    reforgeAffixes(item, walletGold) {
      const cost = 90 + (item.rarity || 1) * 45;
      if (walletGold < cost) return { ok: false, reason: "INSUFFICIENT_GOLD", cost };
      const count = Math.max(1, (item.affixes || []).length);
      item.affixes = [];
      for (let i = 0; i < count; i++) {
        const src = i % 2 === 0 ? this.rng.pick(PREFIXES) : this.rng.pick(SUFFIXES);
        item.affixes.push({ stat: src.stat, value: Number((src.val * (0.9 + this.rng.next() * 0.45)).toFixed(3)) });
      }
      return { ok: true, costSpent: cost, affixes: item.affixes };
    }
  }

  // ==================== EQUIPMENT SET EVALUATOR & ALCHEMY ====================
  function evaluateSetBonuses(equippedMap, statSheet) {
    const counts = {};
    for (const item of Object.values(equippedMap || {})) {
      if (item && item.setId) counts[item.setId] = (counts[item.setId] || 0) + 1;
    }
    const activeBonuses = [];
    if (statSheet) statSheet.removeBySource("set_bonus");
    for (const [setId, count] of Object.entries(counts)) {
      const setDef = ITEM_SETS[setId];
      if (!setDef) continue;
      for (const req of [2, 4, 6]) {
        if (count >= req && setDef.bonuses[req]) {
          const b = setDef.bonuses[req];
          activeBonuses.push({ setId, setName: setDef.name, pieces: req, desc: b.desc });
          if (statSheet) statSheet.addModifier({ stat: b.stat, type: b.type, value: b.value, source: "set_bonus" });
        }
      }
    }
    return activeBonuses;
  }

  class AlchemyFurnace {
    constructor(seed = 777) {
      this.rng = new PRNG(seed);
      this.alchemyLevel = 1;
      this.alchemyExp = 0;
    }

    craft(recipeId, materialsBag, walletGold) {
      const rec = ALCHEMY_RECIPES.find((r) => r.id === recipeId);
      if (!rec) return { ok: false, reason: "UNKNOWN_RECIPE" };
      if (walletGold < rec.goldCost) return { ok: false, reason: "LOW_GOLD", cost: rec.goldCost };
      for (const [mat, qty] of Object.entries(rec.materials)) {
        if ((materialsBag[mat] || 0) < qty) return { ok: false, reason: "MISSING_MATERIAL", missing: mat };
      }
      for (const [mat, qty] of Object.entries(rec.materials)) materialsBag[mat] -= qty;

      const rate = clamp(rec.successRate + (this.alchemyLevel - 1) * 0.03, 0.2, 0.99);
      const succeeded = this.rng.next() <= rate;
      this.alchemyExp += succeeded ? 25 : 10;
      if (this.alchemyExp >= this.alchemyLevel * 100) {
        this.alchemyExp -= this.alchemyLevel * 100;
        this.alchemyLevel++;
      }
      return { ok: true, succeeded, costSpent: rec.goldCost, output: succeeded ? rec.output : null, alchemyLevel: this.alchemyLevel };
    }
  }

  return {
    PREFIXES, SUFFIXES, ITEM_SETS, ALCHEMY_RECIPES,
    LootGenerator, EnhancementForge, evaluateSetBonuses, AlchemyFurnace,
  };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 13_social_guilds_pvp.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 13: GUILDS, PARTY SYSTEM, PVP ELO / KARMA PK & CHAT CHANNEL ENGINE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Social = (() => {
  const { clamp } = TVK_Math;

  // ==================== PARTY SYSTEM (UP TO 5 CULTIVATORS) ====================
  class PartyManager {
    constructor(maxSize = 5) {
      this.maxSize = maxSize;
      this.leaderId = null;
      this.members = new Map(); // id -> { id, name, roleId, level, hp, maxHp, x, y }
      this.lootRule = "round_robin"; // "round_robin" | "leader" | "free"
      this._rrIndex = 0;
    }

    create(leader) {
      this.members.clear();
      this.leaderId = leader.id;
      this.members.set(leader.id, { ...leader });
      return true;
    }

    addMember(member) {
      if (this.members.size >= this.maxSize) return { ok: false, reason: "PARTY_FULL" };
      if (!this.leaderId) this.leaderId = member.id;
      this.members.set(member.id, { ...member });
      return { ok: true, size: this.members.size };
    }

    removeMember(id) {
      this.members.delete(id);
      if (this.leaderId === id) {
        const next = this.members.keys().next();
        this.leaderId = next.done ? null : next.value;
      }
    }

    // Shared EXP with synergy bonus (+10% per extra member nearby!)
    distributeExp(baseExp, killerPos, shareRadius = 650) {
      const eligible = [];
      for (const m of this.members.values()) {
        const d = Math.hypot((m.x || 0) - killerPos.x, (m.y || 0) - killerPos.y);
        if (d <= shareRadius) eligible.push(m);
      }
      if (eligible.length === 0) return {};
      const synergy = 1 + (eligible.length - 1) * 0.12;
      const each = Math.round((baseExp * synergy) / eligible.length);
      const out = {};
      for (const m of eligible) out[m.id] = each;
      return out;
    }

    pickLootRecipient() {
      const list = Array.from(this.members.keys());
      if (!list.length) return null;
      if (this.lootRule === "leader") return this.leaderId;
      const id = list[this._rrIndex % list.length];
      this._rrIndex++;
      return id;
    }
  }

  // ==================== GUILD & SECT WAR MANAGER ====================
  class GuildSystem {
    constructor() {
      this.guilds = new Map();
      this._seedDefaultSects();
    }

    _seedDefaultSects() {
      const presets = [
        { id: "ThanhVan",   name: "Thanh Vân Tông",   level: 5, exp: 0, funds: 12000, territory: "Thanh Vân Hoàng Thành", buffStat: "atk", buffVal: 0.15 },
        { id: "HuyetSat",   name: "Huyết Sát Minh",   level: 5, exp: 0, funds: 11500, territory: "Xích Diễm Ma Vực",      buffStat: "critRate", buffVal: 0.12 },
        { id: "HuyenThien", name: "Huyền Thiên Điện", level: 5, exp: 0, funds: 11800, territory: "Hàn Băng Tuyết Sơn",    buffStat: "maxHp", buffVal: 0.22 },
        { id: "CuuU",       name: "Cửu U Ma Giáo",    level: 5, exp: 0, funds: 11200, territory: "Huyền Trúc Bí Cảnh",    buffStat: "atk", buffVal: 0.16 },
      ];
      for (const g of presets) {
        this.guilds.set(g.id, { ...g, members: new Map(), warScore: 0 });
      }
    }

    joinGuild(guildId, player) {
      const g = this.guilds.get(guildId);
      if (!g) return false;
      for (const other of this.guilds.values()) other.members.delete(player.id);
      g.members.set(player.id, { id: player.id, name: player.name, contribution: 0, rank: "Đệ Tử" });
      return true;
    }

    donate(guildId, playerId, goldAmount) {
      const g = this.guilds.get(guildId);
      if (!g) return { ok: false };
      const mem = g.members.get(playerId);
      if (!mem) return { ok: false };
      g.funds += goldAmount;
      g.exp += Math.round(goldAmount * 0.5);
      mem.contribution += goldAmount;
      if (mem.contribution >= 5000) mem.rank = "Trưởng Lão";
      else if (mem.contribution >= 1500) mem.rank = "Hộ Pháp";
      else if (mem.contribution >= 400) mem.rank = "Tinh Anh";

      while (g.exp >= g.level * 2500) {
        g.exp -= g.level * 2500;
        g.level++;
      }
      return { ok: true, guildLevel: g.level, rank: mem.rank, contribution: mem.contribution };
    }

    recordWarKill(guildId, points = 25) {
      const g = this.guilds.get(guildId);
      if (g) g.warScore += points;
    }

    getWarStandings() {
      return Array.from(this.guilds.values())
        .map((g) => ({ id: g.id, name: g.name, level: g.level, warScore: g.warScore, territory: g.territory, memberCount: g.members.size }))
        .sort((a, b) => b.warScore - a.warScore);
    }
  }

  // ==================== PVP ARENA ELO & KARMA (HỒNG DANH) SYSTEM ====================
  const PVP_RANKS = [
    { minElo: 0,    name: "Thanh Đồng Kiếm Sĩ" },
    { minElo: 1100, name: "Bạch Ngân Đạo Sư" },
    { minElo: 1300, name: "Hoàng Kim Chân Nhân" },
    { minElo: 1550, name: "Bạch Kim Tông Sư" },
    { minElo: 1850, name: "Cửu Thiên Chiến Thần" },
    { minElo: 2200, name: "Độc Cô Cầu Bại" },
  ];

  class PvpEngine {
    constructor() {
      this.records = new Map(); // playerId -> { elo, wins, losses, streak, karma, bounty }
    }

    getRecord(id) {
      if (!this.records.has(id)) {
        this.records.set(id, { id, elo: 1000, wins: 0, losses: 0, streak: 0, karma: 0, bounty: 0 });
      }
      return this.records.get(id);
    }

    getRankTitle(elo) {
      let cur = PVP_RANKS[0];
      for (const r of PVP_RANKS) if (elo >= r.minElo) cur = r;
      return cur.name;
    }

    // Standard K=32 Elo + Open-world Karma (Hồng Danh) update
    recordDuel(winnerId, loserId, isOpenWorldPk = false) {
      const w = this.getRecord(winnerId);
      const l = this.getRecord(loserId);
      const expectedW = 1 / (1 + Math.pow(10, (l.elo - w.elo) / 400));
      const delta = Math.max(8, Math.round(32 * (1 - expectedW)));
      w.elo += delta;
      l.elo = Math.max(600, l.elo - Math.round(delta * 0.8));
      w.wins++;
      w.streak++;
      l.losses++;
      l.streak = 0;

      if (isOpenWorldPk) {
        if (l.karma >= 50) {
          // Killing a Red-Name player rewards bounty and reduces own karma!
          const bountyClaimed = l.bounty;
          l.bounty = 0;
          l.karma = Math.max(0, l.karma - 40);
          w.karma = Math.max(0, w.karma - 15);
          return { delta, bountyClaimed, isRedName: w.karma >= 50 };
        } else {
          w.karma += 25;
          w.bounty += 120;
        }
      }
      return { delta, bountyClaimed: 0, isRedName: w.karma >= 50 };
    }
  }

  // ==================== MULTI-CHANNEL CHAT & ANTI-SPAM ENGINE ====================
  class ChatEngine {
    constructor(opts = {}) {
      this.channels = ["Tất cả", "Khu", "Thế giới", "Bang", "Tổ Đội", "Hệ thống"];
      this.messages = [];
      this.maxMessages = opts.maxMessages || 150;
      this.rateLimitMs = opts.rateLimitMs || 900;
      this._lastSent = new Map();
    }

    post(senderId, senderName, channel, text, color = "#5ee8ff") {
      const now = Date.now();
      if (senderId !== "system") {
        const last = this._lastSent.get(senderId) || 0;
        if (now - last < this.rateLimitMs) return { ok: false, reason: "RATE_LIMITED" };
        this._lastSent.set(senderId, now);
      }
      const clean = String(text || "").trim().slice(0, 180);
      if (!clean) return { ok: false, reason: "EMPTY" };
      const entry = {
        id: `msg_${now}_${Math.random().toString(36).slice(2, 5)}`,
        ts: now, channel: this.channels.includes(channel) ? channel : "Thế giới",
        senderId, senderName, text: clean, color,
      };
      this.messages.push(entry);
      if (this.messages.length > this.maxMessages) this.messages.shift();
      return { ok: true, entry };
    }

    getByChannel(channel, limit = 30) {
      const list = channel === "Tất cả" ? this.messages : this.messages.filter((m) => m.channel === channel);
      return list.slice(-limit);
    }
  }

  return { PVP_RANKS, PartyManager, GuildSystem, PvpEngine, ChatEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 14_narrative_affinity.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 14: NARRATIVE DIALOGUE GRAPH, NPC AFFINITY & HIDDEN QUEST ENGINE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Narrative = (() => {
  const { clamp } = TVK_Math;

  // ==================== BRANCHING DIALOGUE GRAPH ENGINE ====================
  class DialogueGraph {
    constructor(id, nodes = {}) {
      this.id = id;
      this.nodes = nodes; // nodeId -> { speaker, text, choices: [{ text, next, condition?, effect? }] }
    }

    getNode(nodeId) {
      return this.nodes[nodeId] || null;
    }

    evaluateChoices(nodeId, context) {
      const node = this.getNode(nodeId);
      if (!node) return [];
      return (node.choices || []).filter((ch) => !ch.condition || ch.condition(context));
    }

    step(nodeId, choiceIndex, context) {
      const valid = this.evaluateChoices(nodeId, context);
      const picked = valid[choiceIndex];
      if (!picked) return { ended: true, node: null };
      if (picked.effect) picked.effect(context);
      const nextNode = picked.next ? this.getNode(picked.next) : null;
      return { ended: !nextNode, node: nextNode, picked };
    }
  }

  // ==================== NPC AFFINITY & MEMORY ENGINE ====================
  class AffinityEngine {
    constructor(bus = null) {
      this.bus = bus;
      this.scores = new Map();    // npcId -> number (0..200)
      this.memories = new Map();  // npcId -> [eventStrings]
      this.favoriteGifts = new Map();
      this.tiers = [
        { min: 0,   name: "Sơ Quen" },
        { min: 30,  name: "Thân Thiện" },
        { min: 60,  name: "Tri Kỷ" },
        { min: 100, name: "Sinh Tử Chi Giao" },
        { min: 150, name: "Đạo Lữ / Truyền Nhân" },
      ];
    }

    registerNpc(npcId, initialScore = 10, favoriteGiftId = null) {
      if (!this.scores.has(npcId)) this.scores.set(npcId, initialScore);
      if (favoriteGiftId) this.favoriteGifts.set(npcId, favoriteGiftId);
    }

    getScore(npcId) {
      return this.scores.get(npcId) || 0;
    }

    getTier(npcId) {
      const s = this.getScore(npcId);
      let cur = this.tiers[0];
      for (const t of this.tiers) if (s >= t.min) cur = t;
      return cur;
    }

    modify(npcId, delta, reason = "") {
      const prev = this.getScore(npcId);
      const next = clamp(prev + delta, 0, 200);
      this.scores.set(npcId, next);
      if (reason) {
        if (!this.memories.has(npcId)) this.memories.set(npcId, []);
        this.memories.get(npcId).push({ ts: Date.now(), delta, reason });
      }
      if (this.bus) this.bus.emit("affinity:changed", { npcId, prev, next, delta, reason });
      return { prev, next, tier: this.getTier(npcId) };
    }

    giveGift(npcId, giftId, basePoints = 20) {
      const isFav = this.favoriteGifts.get(npcId) === giftId;
      const pts = isFav ? Math.round(basePoints * 1.75) : basePoints;
      const res = this.modify(npcId, pts, isFav ? `Tặng quà yêu thích (${giftId})` : `Tặng quà (${giftId})`);
      return { ...res, isFavorite: isFav, pointsAdded: pts };
    }

    getMemories(npcId) {
      return this.memories.get(npcId) || [];
    }
  }

  // ==================== MULTI-TYPE QUEST ENGINE (MAIN + HIDDEN + DAILY) ====================
  class QuestEngine {
    constructor(affinityEngine = null, bus = null) {
      this.affinity = affinityEngine || new AffinityEngine();
      this.bus = bus;
      this.definitions = new Map();
      this.progress = new Map(); // questId -> { state: 'locked'|'active'|'ready'|'done', count }
    }

    registerQuest(def) {
      this.definitions.set(def.id, def);
      if (!this.progress.has(def.id)) {
        const unlocked = !def.reqAffinity || this.affinity.getScore(def.npc) >= def.reqAffinity;
        this.progress.set(def.id, { state: unlocked ? "active" : "locked", count: 0 });
      }
    }

    refreshUnlocks() {
      const newlyUnlocked = [];
      for (const [id, def] of this.definitions.entries()) {
        const st = this.progress.get(id);
        if (!st || st.state !== "locked") continue;
        const affOk = !def.reqAffinity || this.affinity.getScore(def.npc) >= def.reqAffinity;
        const prereqOk = !def.prereqId || this.progress.get(def.prereqId)?.state === "done";
        if (affOk && prereqOk) {
          st.state = "active";
          newlyUnlocked.push(def);
          if (this.bus) this.bus.emit("quest:unlocked", def);
        }
      }
      return newlyUnlocked;
    }

    notifyEvent(eventType, amount = 1) {
      this.refreshUnlocks();
      const readyNow = [];
      for (const [id, def] of this.definitions.entries()) {
        const st = this.progress.get(id);
        if (!st || st.state !== "active") continue;
        if (def.type !== eventType && !(def.acceptTypes && def.acceptTypes.includes(eventType))) continue;
        st.count = Math.min(def.need, st.count + amount);
        if (st.count >= def.need) {
          st.state = "ready";
          readyNow.push(def);
          if (this.bus) this.bus.emit("quest:ready", def);
        }
      }
      return readyNow;
    }

    claim(questId) {
      const def = this.definitions.get(questId);
      const st = this.progress.get(questId);
      if (!def || !st || st.state !== "ready") return { ok: false };
      st.state = "done";
      if (def.npc && def.rewardAffinity) {
        this.affinity.modify(def.npc, def.rewardAffinity, `Hoàn thành ${def.title}`);
      }
      this.refreshUnlocks();
      if (this.bus) this.bus.emit("quest:completed", def);
      return { ok: true, reward: def.reward || {} };
    }

    getSummary() {
      const out = { active: [], ready: [], done: [], locked: [] };
      for (const [id, def] of this.definitions.entries()) {
        const st = this.progress.get(id) || { state: "locked", count: 0 };
        out[st.state].push({ ...def, count: st.count, state: st.state });
      }
      return out;
    }
  }

  return { DialogueGraph, AffinityEngine, QuestEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 15_network_sync.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 15: MULTIPLAYER NETWORK SYNC, SNAPSHOT INTERPOLATION & DELTA CODEC
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Network = (() => {
  const { lerp, clamp } = TVK_Math;

  // ==================== ENTITY SNAPSHOT INTERPOLATION BUFFER ====================
  // Smooths 12Hz-20Hz WebSocket updates into silky 60FPS movement for remote players!
  class InterpolationBuffer {
    constructor(delayMs = 110) {
      this.delayMs = delayMs;
      this.entities = new Map(); // id -> [{ ts, x, y, dir, moving, hp, maxHp, ... }]
    }

    pushSnapshot(id, state, serverTs = Date.now()) {
      if (!this.entities.has(id)) this.entities.set(id, []);
      const buf = this.entities.get(id);
      buf.push({ ...state, ts: serverTs });
      if (buf.length > 24) buf.shift();
    }

    remove(id) {
      this.entities.delete(id);
    }

    sample(id, nowMs = Date.now()) {
      const buf = this.entities.get(id);
      if (!buf || buf.length === 0) return null;
      const renderTs = nowMs - this.delayMs;
      if (buf.length === 1 || renderTs <= buf[0].ts) return buf[0];
      const last = buf[buf.length - 1];
      if (renderTs >= last.ts) return last;

      for (let i = 0; i < buf.length - 1; i++) {
        const a = buf[i], b = buf[i + 1];
        if (renderTs >= a.ts && renderTs <= b.ts) {
          const span = Math.max(1, b.ts - a.ts);
          const t = clamp((renderTs - a.ts) / span, 0, 1);
          return {
            ...b,
            x: lerp(a.x, b.x, t),
            y: lerp(a.y, b.y, t),
          };
        }
      }
      return last;
    }

    getActiveIds() {
      return Array.from(this.entities.keys());
    }
  }

  // ==================== CLIENT PREDICTION & RECONCILIATION ====================
  class ClientPredictor {
    constructor() {
      this._seq = 0;
      this.pendingInputs = [];
    }

    recordInput(dx, dy, dt) {
      const seq = ++this._seq;
      const entry = { seq, dx, dy, dt, ts: Date.now() };
      this.pendingInputs.push(entry);
      if (this.pendingInputs.length > 60) this.pendingInputs.shift();
      return entry;
    }

    reconcile(serverState, lastAckSeq, moveSpeed = 200) {
      this.pendingInputs = this.pendingInputs.filter((inp) => inp.seq > lastAckSeq);
      let x = serverState.x;
      let y = serverState.y;
      for (const inp of this.pendingInputs) {
        x += inp.dx * moveSpeed * inp.dt;
        y += inp.dy * moveSpeed * inp.dt;
      }
      return { x, y, remainingInputs: this.pendingInputs.length };
    }
  }

  // ==================== STATE DELTA COMPRESSOR ====================
  class DeltaCompressor {
    constructor() {
      this._lastSent = new Map();
    }

    computeDelta(id, fullState) {
      const prev = this._lastSent.get(id);
      if (!prev) {
        this._lastSent.set(id, { ...fullState });
        return { full: true, data: { ...fullState } };
      }
      const delta = {};
      let changed = false;
      for (const [k, v] of Object.entries(fullState)) {
        if (prev[k] !== v) {
          delta[k] = v;
          prev[k] = v;
          changed = true;
        }
      }
      return changed ? { full: false, data: delta } : null;
    }

    applyDelta(target, packet) {
      if (!packet || !packet.data) return target;
      return Object.assign(target, packet.data);
    }

    reset(id = null) {
      if (id) this._lastSent.delete(id);
      else this._lastSent.clear();
    }
  }

  // ==================== LATENCY & HEARTBEAT MONITOR ====================
  class PingMonitor {
    constructor() {
      this.samples = [];
      this.lastPingSent = 0;
      this.rttMs = 12;
      this.jitterMs = 0;
    }

    markSent(nowMs = Date.now()) {
      this.lastPingSent = nowMs;
      return nowMs;
    }

    markPong(sentTs, nowMs = Date.now()) {
      const rtt = Math.max(1, nowMs - sentTs);
      this.samples.push(rtt);
      if (this.samples.length > 16) this.samples.shift();
      const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
      this.rttMs = Math.round(avg);
      const variance = this.samples.reduce((acc, s) => acc + Math.abs(s - avg), 0) / this.samples.length;
      this.jitterMs = Math.round(variance);
      return { rtt: this.rttMs, jitter: this.jitterMs };
    }
  }

  return { InterpolationBuffer, ClientPredictor, DeltaCompressor, PingMonitor };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 16_ui_persistence_debug.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 16: SAVE SYSTEM (CHECKSUM + BASE64), PROFILER & DEV CONSOLE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_System = (() => {
  // ==================== INTEGRITY SAVE SYSTEM WITH MIGRATIONS ====================
  class SaveManager {
    constructor(storageKey = "tvk_engine_save_v2", schemaVersion = 2) {
      this.storageKey = storageKey;
      this.schemaVersion = schemaVersion;
      this._migrations = new Map();
    }

    registerMigration(fromVersion, fn) {
      this._migrations.set(fromVersion, fn);
      return this;
    }

    computeChecksum(str) {
      let hash = 2166136261 >>> 0;
      for (let i = 0; i < str.length; i++) {
        hash ^= str.charCodeAt(i);
        hash = Math.imul(hash, 16777619) >>> 0;
      }
      return hash.toString(16).padStart(8, "0");
    }

    serialize(data) {
      const body = JSON.stringify({ v: this.schemaVersion, savedAt: Date.now(), data });
      const sum = this.computeChecksum(body);
      return JSON.stringify({ sum, body });
    }

    deserialize(raw) {
      if (!raw) return { ok: false, reason: "EMPTY" };
      try {
        const env = JSON.parse(raw);
        if (!env || !env.body || !env.sum) return { ok: false, reason: "BAD_ENVELOPE" };
        if (this.computeChecksum(env.body) !== env.sum) return { ok: false, reason: "CHECKSUM_MISMATCH" };
        const parsed = JSON.parse(env.body);
        let ver = parsed.v || 1;
        let data = parsed.data;
        while (ver < this.schemaVersion) {
          const mig = this._migrations.get(ver);
          if (mig) data = mig(data);
          ver++;
        }
        return { ok: true, version: ver, savedAt: parsed.savedAt, data };
      } catch (err) {
        return { ok: false, reason: "PARSE_ERROR", error: err.message };
      }
    }

    saveToLocalStorage(data) {
      if (typeof localStorage === "undefined") return false;
      try {
        localStorage.setItem(this.storageKey, this.serialize(data));
        return true;
      } catch {
        return false;
      }
    }

    loadFromLocalStorage() {
      if (typeof localStorage === "undefined") return { ok: false, reason: "NO_STORAGE" };
      return this.deserialize(localStorage.getItem(this.storageKey));
    }

    exportCode(data) {
      const packed = this.serialize(data);
      if (typeof btoa === "function") return btoa(unescape(encodeURIComponent(packed)));
      if (typeof Buffer !== "undefined") return Buffer.from(packed, "utf8").toString("base64");
      return packed;
    }

    importCode(code) {
      try {
        let unpacked = code;
        if (typeof atob === "function") unpacked = decodeURIComponent(escape(atob(code)));
        else if (typeof Buffer !== "undefined") unpacked = Buffer.from(code, "base64").toString("utf8");
        return this.deserialize(unpacked);
      } catch (err) {
        return { ok: false, reason: "BAD_CODE", error: err.message };
      }
    }
  }

  // ==================== PERFORMANCE PROFILER ====================
  class PerformanceProfiler {
    constructor(sampleSize = 120) {
      this.sampleSize = sampleSize;
      this.frameTimes = [];
      this.sections = new Map();
      this._starts = new Map();
    }

    begin(label) {
      this._starts.set(label, typeof performance !== "undefined" ? performance.now() : Date.now());
    }

    end(label) {
      const t0 = this._starts.get(label);
      if (t0 === undefined) return 0;
      const dt = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
      if (!this.sections.has(label)) this.sections.set(label, []);
      const arr = this.sections.get(label);
      arr.push(dt);
      if (arr.length > this.sampleSize) arr.shift();
      return dt;
    }

    recordFrameMs(ms) {
      this.frameTimes.push(ms);
      if (this.frameTimes.length > this.sampleSize) this.frameTimes.shift();
    }

    getReport() {
      const avgFrame = this.frameTimes.length
        ? this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length
        : 16.67;
      const p99Frame = this.frameTimes.length
        ? this.frameTimes.slice().sort((a, b) => a - b)[Math.floor(this.frameTimes.length * 0.99)]
        : 16.67;
      const secOut = {};
      for (const [k, arr] of this.sections.entries()) {
        secOut[k] = Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3));
      }
      return {
        fps: Math.round(1000 / Math.max(1, avgFrame)),
        avgFrameMs: Number(avgFrame.toFixed(2)),
        p99FrameMs: Number(p99Frame.toFixed(2)),
        sections: secOut,
      };
    }
  }

  // ==================== DEVELOPER COMMAND CONSOLE ====================
  class DevConsole {
    constructor() {
      this.commands = new Map();
      this.history = [];
    }

    register(name, help, handlerFn) {
      this.commands.set(name.toLowerCase(), { name, help, handlerFn });
      return this;
    }

    execute(line) {
      const trimmed = String(line || "").trim();
      if (!trimmed) return { ok: false, output: "" };
      this.history.push(trimmed);
      const parts = trimmed.split(/\s+/);
      const cmdName = parts[0].toLowerCase().replace(/^\//, "");
      const args = parts.slice(1);

      if (cmdName === "help") {
        const list = Array.from(this.commands.values()).map((c) => `/${c.name} — ${c.help}`).join("\n");
        return { ok: true, output: list };
      }
      const cmd = this.commands.get(cmdName);
      if (!cmd) return { ok: false, output: `Không tìm thấy lệnh: /${cmdName}` };
      try {
        const res = cmd.handlerFn(args);
        return { ok: true, output: String(res ?? "OK") };
      } catch (err) {
        return { ok: false, output: `Lỗi lệnh /${cmdName}: ${err.message}` };
      }
    }
  }

  return { SaveManager, PerformanceProfiler, DevConsole };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 17_dungeon_raid_director.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 17: DUNGEON INSTANCE, 10-FLOOR TOWER & MULTI-PHASE RAID BOSS DIRECTOR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Dungeon = (() => {
  const { Vec2, PRNG, clamp } = TVK_Math;

  // ==================== 5 SECRET REALM DUNGEONS + 10-FLOOR TOWER ====================
  const DUNGEON_TEMPLATES = [
    {
      id: "dg_thanhvan_crypt",
      name: "Thanh Vân Kiếm Mộ",
      recommendedLv: 110,
      timeLimitSec: 300,
      waves: [
        { mobs: [{ kind: "wolf", count: 4, lv: 110 }, { kind: "slime", count: 3, lv: 108 }] },
        { mobs: [{ kind: "fox", count: 4, lv: 115 }, { kind: "wolf", count: 3, lv: 118 }] },
        { boss: { id: "boss_kiemmo", name: "Tàn Hồn Kiếm Thủ", lv: 125, hp: 6500, atk: 58, element: "Kim" } },
      ],
      rewards: { gold: 450, exp: 600, minRarity: 3, maxRarity: 4 },
    },
    {
      id: "dg_huyentruc_palace",
      name: "Hàn Băng Cổ Cung",
      recommendedLv: 180,
      timeLimitSec: 360,
      waves: [
        { mobs: [{ kind: "fox", count: 5, lv: 175 }, { kind: "ice", count: 3, lv: 180 }] },
        { mobs: [{ kind: "ice", count: 6, lv: 188 }] },
        { boss: { id: "boss_bangcung", name: "Băng Hoàng Ma Ảnh", lv: 200, hp: 14500, atk: 96, element: "Thuy" } },
      ],
      rewards: { gold: 980, exp: 1350, minRarity: 3, maxRarity: 5 },
    },
    {
      id: "dg_xichdiem_abyss",
      name: "Xích Diễm Luyện Ngục",
      recommendedLv: 260,
      timeLimitSec: 420,
      waves: [
        { mobs: [{ kind: "fire", count: 6, lv: 255 }] },
        { mobs: [{ kind: "fire", count: 5, lv: 268 }, { kind: "void", count: 2, lv: 272 }] },
        { boss: { id: "boss_viemde", name: "Viêm Đế Hỏa Tôn", lv: 290, hp: 28000, atk: 145, element: "Hoa" } },
      ],
      rewards: { gold: 1850, exp: 2600, minRarity: 4, maxRarity: 5 },
    },
    {
      id: "dg_cuuthien_altar",
      name: "Cửu Thiên Thái Cổ Đàn",
      recommendedLv: 360,
      timeLimitSec: 480,
      waves: [
        { mobs: [{ kind: "void", count: 6, lv: 360 }] },
        { mobs: [{ kind: "void", count: 5, lv: 380 }, { kind: "fire", count: 4, lv: 385 }] },
        { boss: { id: "boss_colong", name: "Cổ Long Hỗn Nguyên [BÍ CẢNH]", lv: 420, hp: 58000, atk: 215, element: "HonNguyen" } },
      ],
      rewards: { gold: 3600, exp: 5200, minRarity: 4, maxRarity: 5 },
    },
    {
      id: "dg_thien_co_labyrinth",
      name: "Thiên Cơ Tinh Bàn Mê Trận",
      recommendedLv: 450,
      timeLimitSec: 540,
      waves: [
        { mobs: [{ kind: "ice", count: 4, lv: 440 }, { kind: "fire", count: 4, lv: 440 }] },
        { mobs: [{ kind: "void", count: 7, lv: 465 }] },
        { boss: { id: "boss_made", name: "Tàn Hồn Ma Đế [CHÍ TÔN]", lv: 520, hp: 92000, atk: 280, element: "HonNguyen" } },
      ],
      rewards: { gold: 6500, exp: 9400, minRarity: 5, maxRarity: 5 },
    },
  ];

  // ==================== BOSS ENCOUNTER MECHANIC SCRIPT ====================
  class BossEncounterScript {
    constructor(bossConfig, callbacks = {}) {
      this.boss = { ...bossConfig, maxHp: bossConfig.hp };
      this.callbacks = callbacks;
      this.phase = 1;
      this.elapsed = 0;
      this.enrageTime = bossConfig.enrageTime || 180;
      this.enraged = false;
      this.shieldPillars = [];
      this.mechanics = [
        { id: "crimson_slam",  name: "Huyết Long Chấn Địa",  cd: 6.5,  timer: 3.0, minPhase: 1, radius: 95,  mult: 1.75 },
        { id: "meteor_barrage",name: "Thiên Hỏa Vẫn Thạch",  cd: 11.0, timer: 6.5, minPhase: 1, count: 4,   radius: 68, mult: 1.5 },
        { id: "void_donut",    name: "Hỗn Độn Vòng Xoáy",    cd: 14.0, timer: 9.0, minPhase: 2, innerR: 75, outerR: 185, mult: 2.1 },
        { id: "summon_adds",   name: "Triệu Hồi Ma Binh",    cd: 22.0, timer: 14.0, minPhase: 2, count: 3 },
        { id: "cataclysm",     name: "Cửu Thiên Hủy Diệt",   cd: 19.0, timer: 10.0, minPhase: 3, radius: 220, mult: 2.65 },
      ];
    }

    get hpRatio() {
      return clamp(this.boss.hp / Math.max(1, this.boss.maxHp), 0, 1);
    }

    damageBoss(amount) {
      if (this.shieldPillars.some((p) => p.hp > 0)) {
        // Active Spirit Pillars reduce damage by 75% until destroyed!
        amount = Math.max(1, Math.round(amount * 0.25));
      }
      this.boss.hp = Math.max(0, this.boss.hp - amount);
      this._checkPhaseTransitions();
      return { applied: amount, hp: this.boss.hp, phase: this.phase, dead: this.boss.hp <= 0 };
    }

    damagePillar(pillarId, amount) {
      const p = this.shieldPillars.find((x) => x.id === pillarId);
      if (!p || p.hp <= 0) return false;
      p.hp = Math.max(0, p.hp - amount);
      if (p.hp <= 0 && this.callbacks.onPillarDestroyed) {
        this.callbacks.onPillarDestroyed(p);
      }
      return true;
    }

    _checkPhaseTransitions() {
      const r = this.hpRatio;
      if (this.phase === 1 && r <= 0.65) {
        this.phase = 2;
        this._spawnShieldPillars(2);
        if (this.callbacks.onPhaseChange) this.callbacks.onPhaseChange(2, "Boss bước vào Giai Đoạn 2 — Phá hủy 2 Trụ Hộ Pháp!");
      } else if (this.phase <= 2 && r <= 0.30) {
        this.phase = 3;
        this._spawnShieldPillars(3);
        if (this.callbacks.onPhaseChange) this.callbacks.onPhaseChange(3, "Boss bước vào Giai Đoạn CUỐI — Cửu Thiên Cuồng Nộ!");
      }
    }

    _spawnShieldPillars(count) {
      this.shieldPillars = [];
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        this.shieldPillars.push({
          id: `pil_${this.phase}_${i}`,
          x: (this.boss.x || 0) + Math.cos(ang) * 145,
          y: (this.boss.y || 0) + Math.sin(ang) * 110,
          hp: Math.round(this.boss.maxHp * 0.08),
          maxHp: Math.round(this.boss.maxHp * 0.08),
        });
      }
      if (this.callbacks.onPillarsSpawned) this.callbacks.onPillarsSpawned(this.shieldPillars);
    }

    update(dt, targetPos) {
      if (this.boss.hp <= 0) return [];
      this.elapsed += dt;
      if (!this.enraged && this.elapsed >= this.enrageTime) {
        this.enraged = true;
        this.boss.atk = Math.round(this.boss.atk * 1.65);
        if (this.callbacks.onEnrage) this.callbacks.onEnrage(this.boss);
      }
      const triggered = [];
      for (const m of this.mechanics) {
        if (this.phase < m.minPhase) continue;
        m.timer -= dt;
        if (m.timer <= 0) {
          m.timer = m.cd * (this.enraged ? 0.72 : 1.0);
          const ev = { ...m, targetX: targetPos.x, targetY: targetPos.y, damage: Math.round(this.boss.atk * (m.mult || 1.2)) };
          triggered.push(ev);
          if (this.callbacks.onMechanic) this.callbacks.onMechanic(ev);
        }
      }
      return triggered;
    }
  }

  // ==================== INSTANCED DUNGEON SESSION ====================
  class DungeonInstance {
    constructor(templateId, arenaCenter = { x: 1200, y: 1200 }) {
      this.template = DUNGEON_TEMPLATES.find((d) => d.id === templateId) || DUNGEON_TEMPLATES[0];
      this.arenaCenter = new Vec2(arenaCenter.x, arenaCenter.y);
      this.waveIndex = 0;
      this.remainingTime = this.template.timeLimitSec;
      this.elapsed = 0;
      this.state = "active"; // "active" | "victory" | "failed"
      this.entities = [];
      this.bossScript = null;
      this.damageContributors = new Map(); // playerId -> totalDmg
      this._rng = new PRNG(Date.now() & 0xFFFF);
      this._spawnCurrentWave();
    }

    _spawnCurrentWave() {
      this.entities.length = 0;
      const wave = this.template.waves[this.waveIndex];
      if (!wave) {
        this.state = "victory";
        return;
      }
      if (wave.mobs) {
        for (const grp of wave.mobs) {
          for (let i = 0; i < grp.count; i++) {
            const ang = this._rng.range(0, Math.PI * 2);
            const dist = this._rng.range(90, 210);
            this.entities.push({
              uid: `dg_m_${this.waveIndex}_${grp.kind}_${i}`,
              kind: grp.kind,
              level: grp.lv,
              isBoss: false,
              x: this.arenaCenter.x + Math.cos(ang) * dist,
              y: this.arenaCenter.y + Math.sin(ang) * dist,
              hp: Math.round(450 + grp.lv * 18),
              maxHp: Math.round(450 + grp.lv * 18),
              atk: Math.round(18 + grp.lv * 0.45),
              dead: false,
            });
          }
        }
      }
      if (wave.boss) {
        const b = {
          uid: `dg_b_${wave.boss.id}`,
          ...wave.boss,
          isBoss: true,
          x: this.arenaCenter.x,
          y: this.arenaCenter.y - 60,
          maxHp: wave.boss.hp,
          dead: false,
        };
        this.entities.push(b);
        this.bossScript = new BossEncounterScript(b);
      }
    }

    recordDamage(playerId, entityUid, amount) {
      if (this.state !== "active") return null;
      const ent = this.entities.find((e) => e.uid === entityUid && !e.dead);
      if (!ent) return null;
      let applied = amount;
      if (ent.isBoss && this.bossScript) {
        const res = this.bossScript.damageBoss(amount);
        applied = res.applied;
        ent.hp = res.hp;
      } else {
        ent.hp = Math.max(0, ent.hp - amount);
      }
      this.damageContributors.set(playerId, (this.damageContributors.get(playerId) || 0) + applied);
      if (ent.hp <= 0) {
        ent.dead = true;
        this._checkWaveClear();
      }
      return { applied, remainingHp: ent.hp, dead: ent.dead, dungeonState: this.state };
    }

    _checkWaveClear() {
      if (this.entities.every((e) => e.dead)) {
        this.waveIndex++;
        if (this.waveIndex >= this.template.waves.length) {
          this.state = "victory";
        } else {
          this._spawnCurrentWave();
        }
      }
    }

    update(dt, targetPos = { x: 0, y: 0 }) {
      if (this.state !== "active") return null;
      this.elapsed += dt;
      this.remainingTime = Math.max(0, this.remainingTime - dt);
      if (this.remainingTime <= 0) {
        this.state = "failed";
        return { state: "failed" };
      }
      const mechanics = this.bossScript ? this.bossScript.update(dt, targetPos) : [];
      return { state: this.state, wave: this.waveIndex + 1, totalWaves: this.template.waves.length, remainingTime: this.remainingTime, mechanics };
    }

    getGrade() {
      if (this.state !== "victory") return "F";
      const ratio = this.elapsed / this.template.timeLimitSec;
      if (ratio <= 0.35) return "SSS";
      if (ratio <= 0.55) return "S";
      if (ratio <= 0.75) return "A";
      return "B";
    }

    getContributionRanking() {
      return Array.from(this.damageContributors.entries())
        .map(([playerId, dmg]) => ({ playerId, dmg }))
        .sort((a, b) => b.dmg - a.dmg);
    }
  }

  // ==================== RAID LOOT AUCTION (NEED / GREED / PASS) ====================
  class RaidLootRoller {
    constructor() {
      this.activeRolls = new Map(); // rollId -> { item, votes: Map<playerId, { mode, value }>, expiresAt }
      this._rng = new PRNG(9991);
    }

    startRoll(item, durationMs = 20000) {
      const id = `roll_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const entry = { id, item, votes: new Map(), expiresAt: Date.now() + durationMs, resolved: false };
      this.activeRolls.set(id, entry);
      return entry;
    }

    vote(rollId, playerId, mode = "need") {
      const entry = this.activeRolls.get(rollId);
      if (!entry || entry.resolved) return null;
      const value = mode === "pass" ? 0 : this._rng.int(1, 100);
      entry.votes.set(playerId, { mode, value });
      return { playerId, mode, value };
    }

    resolve(rollId) {
      const entry = this.activeRolls.get(rollId);
      if (!entry) return null;
      entry.resolved = true;
      const priority = { need: 2, greed: 1, pass: 0 };
      let winner = null;
      for (const [pid, v] of entry.votes.entries()) {
        if (v.mode === "pass") continue;
        if (!winner || priority[v.mode] > priority[winner.mode] || (priority[v.mode] === priority[winner.mode] && v.value > winner.value)) {
          winner = { playerId: pid, ...v };
        }
      }
      this.activeRolls.delete(rollId);
      return { item: entry.item, winner };
    }
  }

  // ==================== SPEEDRUN LEADERBOARD ====================
  class DungeonLeaderboard {
    constructor() {
      this.records = new Map(); // dungeonId -> [{ playerName, timeSec, grade, ts }]
    }

    submit(dungeonId, playerName, timeSec, grade) {
      if (!this.records.has(dungeonId)) this.records.set(dungeonId, []);
      const list = this.records.get(dungeonId);
      list.push({ playerName, timeSec: Number(timeSec.toFixed(2)), grade, ts: Date.now() });
      list.sort((a, b) => a.timeSec - b.timeSec);
      if (list.length > 20) list.length = 20;
      return list.findIndex((r) => r.playerName === playerName && r.timeSec === Number(timeSec.toFixed(2))) + 1;
    }

    getTop(dungeonId, limit = 10) {
      return (this.records.get(dungeonId) || []).slice(0, limit);
    }
  }

  return {
    DUNGEON_TEMPLATES, BossEncounterScript, DungeonInstance, RaidLootRoller, DungeonLeaderboard,
  };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 18_pet_mount_formation.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 18: SPIRIT PET EVOLUTION, FLYING SWORD MOUNTS & XIANXIA FORMATIONS
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Companions = (() => {
  const { Vec2, clamp } = TVK_Math;

  // ==================== 10 SPIRIT PET SPECIES & EVOLUTION STAGES ====================
  const EVOLUTION_STAGES = [
    { stage: 0, name: "Ấu Sinh Kỳ",    minLv: 1,  statMul: 1.0,  auraColor: "#8cd8ff" },
    { stage: 1, name: "Trưởng Thành",  minLv: 15, statMul: 1.45, auraColor: "#52e89d" },
    { stage: 2, name: "Yêu Vương Kỳ",  minLv: 35, statMul: 2.10, auraColor: "#cfa2ff" },
    { stage: 3, name: "Thánh Thú Kỳ",  minLv: 60, statMul: 3.00, auraColor: "#ffd45e" },
    { stage: 4, name: "Thần Thú Chí Tôn", minLv: 90, statMul: 4.40, auraColor: "#ff5560" },
  ];

  const PET_CATALOG = [
    { id: "fox",      name: "Cửu Vĩ Linh Hồ",     element: "Hoa",  role: "dps",     baseAtk: 42, atkCd: 1.4, skill: "Hồ Hỏa Phần Tâm",    passive: { critRate: 0.10 } },
    { id: "dragon",   name: "Thanh Long Bảo Bảo", element: "Loi",  role: "control", baseAtk: 56, atkCd: 1.3, skill: "Lôi Châu Tê Liệt",   passive: { atkPct: 0.18 } },
    { id: "phoenix",  name: "Chu Tước Hỏa Phượng",element: "Hoa",  role: "healer",  baseAtk: 68, atkCd: 1.2, skill: "Niết Bàn Thiên Hỏa", passive: { lifesteal: 0.03 } },
    { id: "qilin",    name: "Thái Cổ Ngọc Kỳ Lân",element: "Tho",  role: "tank",    baseAtk: 50, atkCd: 1.5, skill: "Kỳ Lân Hộ Chủ",      passive: { dmgReduction: 0.10 } },
    { id: "tortoise", name: "Huyền Vũ Thần Quy",  element: "Thuy", role: "tank",    baseAtk: 40, atkCd: 1.6, skill: "Bắc Hải Thần Thuẫn", passive: { maxHp: 500 } },
    { id: "tiger",    name: "Bạch Hổ Sát Thần",   element: "Kim",  role: "dps",     baseAtk: 74, atkCd: 1.1, skill: "Bạch Hổ Xé Không",   passive: { armorPen: 0.12 } },
    { id: "crane",    name: "Thanh Vân Tiên Hạc", element: "Moc",  role: "support", baseAtk: 38, atkCd: 1.4, skill: "Tiên Lộ Thanh Phong",passive: { spd: 35 } },
    { id: "spirit",   name: "Kiếm Linh Bạch Ngọc",element: "Kim",  role: "dps",     baseAtk: 82, atkCd: 1.0, skill: "Vạn Kiếm Đồng Minh", passive: { critDmg: 0.25 } },
  ];

  class SpiritPetController {
    constructor(petId = "fox", initialState = {}) {
      this.species = PET_CATALOG.find((p) => p.id === petId) || PET_CATALOG[0];
      this.level = initialState.level || 1;
      this.exp = initialState.exp || 0;
      this.bond = initialState.bond || 10; // 0..100
      this.pos = new Vec2(initialState.x || 0, initialState.y || 0);
      this.attackTimer = 0;
      this.skillTimer = 4.0;
    }

    getEvolutionStage() {
      let cur = EVOLUTION_STAGES[0];
      for (const s of EVOLUTION_STAGES) if (this.level >= s.minLv) cur = s;
      return cur;
    }

    gainExp(amount) {
      this.exp += amount;
      let leveled = false;
      while (this.exp >= this.level * 120 && this.level < 100) {
        this.exp -= this.level * 120;
        this.level++;
        leveled = true;
      }
      return { leveled, level: this.level, stage: this.getEvolutionStage() };
    }

    feed(bondGain = 12, expGain = 150) {
      this.bond = clamp(this.bond + bondGain, 0, 100);
      return this.gainExp(expGain);
    }

    getEffectiveAtk(ownerAtk = 100) {
      const stg = this.getEvolutionStage();
      const bondMul = 1 + this.bond * 0.005;
      return Math.round((this.species.baseAtk + this.level * 4 + ownerAtk * 0.35) * stg.statMul * bondMul);
    }

    update(dt, ownerPos, ownerDir, nearestEnemy = null, onAttack = null) {
      const offX = ownerDir === "left" ? 46 : -46;
      const targetX = ownerPos.x + offX;
      const targetY = ownerPos.y - 28;
      this.pos.x += (targetX - this.pos.x) * Math.min(1, dt * 6);
      this.pos.y += (targetY - this.pos.y) * Math.min(1, dt * 6);

      if (this.attackTimer > 0) this.attackTimer -= dt;
      if (this.skillTimer > 0) this.skillTimer -= dt;

      if (nearestEnemy && this.attackTimer <= 0) {
        const d = Math.hypot(nearestEnemy.x - this.pos.x, nearestEnemy.y - this.pos.y);
        if (d <= 280) {
          const isSpecial = this.skillTimer <= 0;
          this.attackTimer = this.species.atkCd;
          if (isSpecial) this.skillTimer = 7.5;
          if (onAttack) {
            onAttack({
              petName: this.species.name,
              skillName: isSpecial ? this.species.skill : `${this.species.name} Công Kích`,
              element: this.species.element,
              mult: isSpecial ? 1.85 : 1.0,
              target: nearestEnemy,
              isSpecial,
            });
          }
        }
      }
    }
  }

  // ==================== 8 FLYING SWORDS & IMMORTAL MOUNTS ====================
  const MOUNT_CATALOG = [
    { id: "sword",      name: "Thanh Vân Phi Kiếm",  spd: 125, atk: 15,  hp: 80,   staminaMax: 100, dashBonus: 1.25 },
    { id: "lotus",      name: "Cửu Phẩm Kim Liên",   spd: 155, atk: 28,  hp: 260,  staminaMax: 120, dashBonus: 1.30 },
    { id: "flame",      name: "Xích Diễm Thần Kiếm", spd: 185, atk: 58,  hp: 200,  staminaMax: 130, dashBonus: 1.40 },
    { id: "frost_wolf", name: "Hàn Băng Tuyết Lang", spd: 195, atk: 46,  hp: 380,  staminaMax: 140, dashBonus: 1.35 },
    { id: "gourd",      name: "Thái Cổ Tiên Hồ Lô",  spd: 175, atk: 40,  hp: 450,  staminaMax: 150, dashBonus: 1.30 },
    { id: "cloud",      name: "Cửu Tiêu Tường Vân",  spd: 215, atk: 65,  hp: 520,  staminaMax: 165, dashBonus: 1.45 },
    { id: "phoenix_m",  name: "Thiên Hỏa Loan Phượng",spd: 240, atk: 95, hp: 700,  staminaMax: 180, dashBonus: 1.55 },
    { id: "chaos_drag", name: "Hỗn Nguyên Thần Long",spd: 275, atk: 145, hp: 1100, staminaMax: 220, dashBonus: 1.70 },
  ];

  class FlyingMountController {
    constructor(mountId = "sword") {
      this.mount = MOUNT_CATALOG.find((m) => m.id === mountId) || MOUNT_CATALOG[0];
      this.stars = 1; // 1..10 stars
      this.mounted = false;
      this.stamina = this.mount.staminaMax;
      this.boosting = false;
    }

    selectMount(mountId) {
      const m = MOUNT_CATALOG.find((x) => x.id === mountId);
      if (!m) return false;
      this.mount = m;
      this.stamina = m.staminaMax;
      return true;
    }

    upgradeStar() {
      if (this.stars >= 10) return { ok: false, reason: "MAX_STAR" };
      this.stars++;
      return { ok: true, stars: this.stars, bonusMul: 1 + (this.stars - 1) * 0.14 };
    }

    toggle() {
      this.mounted = !this.mounted;
      if (!this.mounted) this.boosting = false;
      return this.mounted;
    }

    getSpeedBonus() {
      if (!this.mounted) return 0;
      const starMul = 1 + (this.stars - 1) * 0.06;
      return Math.round(this.mount.spd * starMul * (this.boosting ? this.mount.dashBonus : 1.0));
    }

    getPassiveStats() {
      const starMul = 1 + (this.stars - 1) * 0.15;
      return {
        atk: Math.round(this.mount.atk * starMul),
        maxHp: Math.round(this.mount.hp * starMul),
      };
    }

    update(dt, wantsBoost = false) {
      if (this.mounted && wantsBoost && this.stamina > 5) {
        this.boosting = true;
        this.stamina = Math.max(0, this.stamina - 28 * dt);
      } else {
        this.boosting = false;
        this.stamina = Math.min(this.mount.staminaMax, this.stamina + 18 * dt);
      }
    }
  }

  // ==================== ANCIENT XIANXIA FORMATION ARRAYS (TRẬN PHÁP) ====================
  const FORMATION_DEFS = [
    { id: "bagua",     name: "Bát Quái Tụ Linh Trận",   radius: 155, duration: 12, allyBuff: { qiMult: 1.5, mpRegen: 2.0 }, enemyDebuff: null },
    { id: "jiugong",   name: "Cửu Cung Tru Tiên Trận",  radius: 170, duration: 10, allyBuff: { atkPct: 0.22 }, enemyDebuff: { dpsRatio: 0.45, status: "paralyze" } },
    { id: "taiji",     name: "Thái Cực Âm Dương Trận",  radius: 165, duration: 12, allyBuff: { dmgReduction: 0.25 }, enemyDebuff: { spdMult: 0.55 } },
    { id: "six_harm",  name: "Lục Hợp Hồi Xuân Trận",   radius: 150, duration: 10, allyBuff: { hotPct: 0.06 }, enemyDebuff: null },
    { id: "four_gods", name: "Tứ Tượng Thần Thú Đại Trận", radius: 210, duration: 14, allyBuff: { atkPct: 0.30, critRate: 0.18 }, enemyDebuff: { dpsRatio: 0.72, status: "burn" } },
  ];

  class FormationArrayManager {
    constructor() {
      this.activeArrays = [];
    }

    deploy(defId, ownerId, x, y, ownerAtk = 100) {
      const def = FORMATION_DEFS.find((f) => f.id === defId);
      if (!def) return null;
      const arr = {
        uid: `frm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        def, ownerId, x, y, ownerAtk,
        remaining: def.duration,
        tickAcc: 0,
      };
      this.activeArrays.push(arr);
      return arr;
    }

    update(dt, allies = [], enemies = [], callbacks = {}) {
      for (let i = this.activeArrays.length - 1; i >= 0; i--) {
        const arr = this.activeArrays[i];
        arr.remaining -= dt;
        arr.tickAcc += dt;
        if (arr.tickAcc >= 1.0) {
          arr.tickAcc -= 1.0;
          if (arr.def.allyBuff && callbacks.onAllyTick) {
            for (const al of allies) {
              if (Math.hypot(al.x - arr.x, al.y - arr.y) <= arr.def.radius) {
                callbacks.onAllyTick(al, arr.def.allyBuff, arr);
              }
            }
          }
          if (arr.def.enemyDebuff && callbacks.onEnemyTick) {
            for (const en of enemies) {
              if (!en.dead && Math.hypot(en.x - arr.x, en.y - arr.y) <= arr.def.radius) {
                const dmg = Math.round(arr.ownerAtk * (arr.def.enemyDebuff.dpsRatio || 0));
                callbacks.onEnemyTick(en, dmg, arr.def.enemyDebuff, arr);
              }
            }
          }
        }
        if (arr.remaining <= 0) this.activeArrays.splice(i, 1);
      }
    }

    getActiveCount() { return this.activeArrays.length; }
  }

  return {
    EVOLUTION_STAGES, PET_CATALOG, MOUNT_CATALOG, FORMATION_DEFS,
    SpiritPetController, FlyingMountController, FormationArrayManager,
  };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 19_skill_script_timeline.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 19: SKILL TIMELINE, HITBOX SHAPES & ADVANCED PROJECTILE CONTROLLER
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Skills = (() => {
  const { Vec2, clamp, wrapAngle } = TVK_Math;

  // ==================== GEOMETRIC HITBOX QUERIES ====================
  const HitboxQuery = {
    inCircle(originX, originY, radius, targets) {
      const hits = [];
      const rSq = radius * radius;
      for (const t of targets) {
        if (t.dead) continue;
        const dx = t.x - originX, dy = t.y - originY;
        if (dx * dx + dy * dy <= rSq) hits.push(t);
      }
      return hits;
    },

    inRing(originX, originY, innerR, outerR, targets) {
      const hits = [];
      const iSq = innerR * innerR, oSq = outerR * outerR;
      for (const t of targets) {
        if (t.dead) continue;
        const dx = t.x - originX, dy = t.y - originY;
        const dSq = dx * dx + dy * dy;
        if (dSq >= iSq && dSq <= oSq) hits.push(t);
      }
      return hits;
    },

    inCone(originX, originY, radius, aimAngle, spreadRad, targets) {
      const hits = [];
      const half = spreadRad * 0.5;
      const rSq = radius * radius;
      for (const t of targets) {
        if (t.dead) continue;
        const dx = t.x - originX, dy = t.y - originY;
        const dSq = dx * dx + dy * dy;
        if (dSq > rSq) continue;
        const ang = Math.atan2(dy, dx);
        if (Math.abs(wrapAngle(ang - aimAngle)) <= half) hits.push(t);
      }
      return hits;
    },

    inBeam(originX, originY, aimAngle, length, halfWidth, targets) {
      const hits = [];
      const dirX = Math.cos(aimAngle), dirY = Math.sin(aimAngle);
      for (const t of targets) {
        if (t.dead) continue;
        const rx = t.x - originX, ry = t.y - originY;
        const along = rx * dirX + ry * dirY;
        if (along < 0 || along > length) continue;
        const perp = Math.abs(-rx * dirY + ry * dirX);
        if (perp <= halfWidth) hits.push(t);
      }
      return hits;
    },
  };

  // ==================== COOLDOWN & CHARGE STACK MANAGER ====================
  class CooldownManager {
    constructor() {
      this._slots = new Map(); // skillId -> { charges, maxCharges, cdDuration, remaining }
    }

    register(skillId, cdDuration, maxCharges = 1) {
      this._slots.set(skillId, { charges: maxCharges, maxCharges, cdDuration, remaining: 0 });
    }

    canCast(skillId) {
      const s = this._slots.get(skillId);
      return !s || s.charges > 0;
    }

    consume(skillId, cdrPct = 0) {
      const s = this._slots.get(skillId);
      if (!s || s.charges <= 0) return false;
      s.charges--;
      if (s.remaining <= 0) {
        s.remaining = Math.max(0.3, s.cdDuration * (1 - clamp(cdrPct, 0, 0.65)));
      }
      return true;
    }

    reduceAll(seconds) {
      for (const s of this._slots.values()) {
        if (s.remaining > 0) {
          s.remaining = Math.max(0, s.remaining - seconds);
          if (s.remaining <= 0 && s.charges < s.maxCharges) s.charges++;
        }
      }
    }

    update(dt) {
      for (const s of this._slots.values()) {
        if (s.charges >= s.maxCharges) { s.remaining = 0; continue; }
        s.remaining -= dt;
        if (s.remaining <= 0) {
          s.charges++;
          s.remaining = s.charges < s.maxCharges ? s.cdDuration : 0;
        }
      }
    }

    getState(skillId) {
      return this._slots.get(skillId) || { charges: 1, maxCharges: 1, cdDuration: 0, remaining: 0 };
    }
  }

  // ==================== MULTI-PHASE SKILL TIMELINE EXECUTOR ====================
  class SkillTimelineExecutor {
    constructor() {
      this.activeCasts = [];
    }

    // timeline: [{ at: 0.08, type: 'cone'|'circle'|'beam'|'ring', mult: 1.4, radius: 110, status: 'paralyze' }]
    startCast(caster, skillDef, aimAngle, targetPos, onHitEvent) {
      const cast = {
        uid: `cast_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        caster,
        skillDef,
        aimAngle,
        targetPos: new Vec2(targetPos.x, targetPos.y),
        elapsed: 0,
        duration: skillDef.duration || 0.45,
        events: (skillDef.timeline || [{ at: 0.05, type: "circle", radius: 110, mult: skillDef.mult || 1.5 }]).map((e) => ({ ...e, fired: false })),
        onHitEvent,
        cancelled: false,
      };
      this.activeCasts.push(cast);
      return cast;
    }

    cancelFor(casterId) {
      for (const c of this.activeCasts) {
        if (c.caster.id === casterId) c.cancelled = true;
      }
    }

    update(dt, targetPool = []) {
      for (let i = this.activeCasts.length - 1; i >= 0; i--) {
        const c = this.activeCasts[i];
        if (c.cancelled) { this.activeCasts.splice(i, 1); continue; }
        c.elapsed += dt;
        for (const ev of c.events) {
          if (ev.fired || c.elapsed < ev.at) continue;
          ev.fired = true;
          const ox = ev.atTarget ? c.targetPos.x : c.caster.x;
          const oy = ev.atTarget ? c.targetPos.y : c.caster.y;
          let hitTargets = [];
          if (ev.type === "cone") hitTargets = HitboxQuery.inCone(ox, oy, ev.radius || 120, c.aimAngle, ev.spread || 1.4, targetPool);
          else if (ev.type === "beam") hitTargets = HitboxQuery.inBeam(ox, oy, c.aimAngle, ev.length || 240, ev.halfWidth || 34, targetPool);
          else if (ev.type === "ring") hitTargets = HitboxQuery.inRing(ox, oy, ev.innerR || 55, ev.outerR || 150, targetPool);
          else hitTargets = HitboxQuery.inCircle(ox, oy, ev.radius || 115, targetPool);

          if (c.onHitEvent) c.onHitEvent({ cast: c, event: ev, hitTargets, originX: ox, originY: oy });
        }
        if (c.elapsed >= c.duration) this.activeCasts.splice(i, 1);
      }
    }
  }

  // ==================== ADVANCED PROJECTILE ENGINE (HOMING, PIERCE, CHAIN, BOOMERANG) ====================
  class ProjectileManager {
    constructor(maxProjectiles = 400) {
      this.maxProjectiles = maxProjectiles;
      this.projectiles = [];
    }

    spawn(cfg) {
      if (this.projectiles.length >= this.maxProjectiles) this.projectiles.shift();
      const p = {
        uid: `prj_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        ownerId: cfg.ownerId || "hero",
        mode: cfg.mode || "linear", // "linear" | "homing" | "boomerang" | "chain"
        x: cfg.x || 0, y: cfg.y || 0,
        originX: cfg.x || 0, originY: cfg.y || 0,
        vx: cfg.vx || 0, vy: cfg.vy || 0,
        speed: cfg.speed || Math.hypot(cfg.vx || 0, cfg.vy || 0) || 420,
        turnRate: cfg.turnRate || 6.5,
        radius: cfg.radius || 16,
        pierceLeft: cfg.pierce ?? 1,
        bouncesLeft: cfg.bounces ?? 0,
        life: cfg.life || 1.2,
        maxLife: cfg.life || 1.2,
        color: cfg.color || "#5ee8ff",
        target: cfg.target || null,
        damage: cfg.damage || 100,
        skillName: cfg.skillName || "Phi Kiếm",
        hitSet: new Set(),
        returning: false,
      };
      this.projectiles.push(p);
      return p;
    }

    update(dt, targets = [], ownerPos = null, onHit = null) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.life -= dt;
        if (p.life <= 0) { this.projectiles.splice(i, 1); continue; }

        if (p.mode === "homing" && p.target && !p.target.dead) {
          const desired = Math.atan2(p.target.y - p.y, p.target.x - p.x);
          const cur = Math.atan2(p.vy, p.vx);
          const nextAng = cur + clamp(wrapAngle(desired - cur), -p.turnRate * dt, p.turnRate * dt);
          p.vx = Math.cos(nextAng) * p.speed;
          p.vy = Math.sin(nextAng) * p.speed;
        } else if (p.mode === "boomerang") {
          if (!p.returning && p.life <= p.maxLife * 0.5) {
            p.returning = true;
            p.hitSet.clear(); // Boomerang hits again on return!
          }
          if (p.returning && ownerPos) {
            const ang = Math.atan2(ownerPos.y - p.y, ownerPos.x - p.x);
            p.vx = Math.cos(ang) * p.speed * 1.15;
            p.vy = Math.sin(ang) * p.speed * 1.15;
            if (Math.hypot(ownerPos.x - p.x, ownerPos.y - p.y) < 28) {
              this.projectiles.splice(i, 1);
              continue;
            }
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        let destroyed = false;
        for (const t of targets) {
          if (t.dead || p.hitSet.has(t.uid || t.id)) continue;
          const hitR = p.radius + (t.radius || 22);
          if (Math.hypot(t.x - p.x, t.y - p.y) <= hitR) {
            p.hitSet.add(t.uid || t.id);
            if (onHit) onHit(p, t);

            if (p.mode === "chain" && p.bouncesLeft > 0) {
              p.bouncesLeft--;
              const nextT = targets.find((o) => !o.dead && !p.hitSet.has(o.uid || o.id) && Math.hypot(o.x - p.x, o.y - p.y) < 260);
              if (nextT) {
                const ang = Math.atan2(nextT.y - p.y, nextT.x - p.x);
                p.vx = Math.cos(ang) * p.speed;
                p.vy = Math.sin(ang) * p.speed;
                break;
              } else {
                destroyed = true;
                break;
              }
            }

            p.pierceLeft--;
            if (p.pierceLeft <= 0) { destroyed = true; break; }
          }
        }
        if (destroyed) this.projectiles.splice(i, 1);
      }
    }

    get activeCount() { return this.projectiles.length; }
  }

  return { HitboxQuery, CooldownManager, SkillTimelineExecutor, ProjectileManager };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 20_world_codex_bestiary.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 20: WORLD BESTIARY (36 XIANXIA MONSTERS/BOSSES) & ARTIFACT CODEX
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Codex = (() => {
  // Complete 36-Entry Xianxia Bestiary across all 6 Regions (Lv.100 -> Đỉnh 400)
  const BESTIARY_ENTRIES = [
    { id: "mob_01", name: "Linh Khí Slime",         biome: 0, tier: "normal", lv: 100, elem: "Moc",  hp: 220,   atk: 14,  codexStat: "maxHp", val: 25 },
    { id: "mob_02", name: "Thanh Vân Ma Lang",      biome: 1, tier: "normal", lv: 112, elem: "Kim",  hp: 360,   atk: 24,  codexStat: "atk",   val: 4 },
    { id: "mob_03", name: "Hắc Phong Yêu Điểu",      biome: 1, tier: "normal", lv: 124, elem: "Moc",  hp: 420,   atk: 28,  codexStat: "spd",   val: 3 },
    { id: "mob_04", name: "Sơn Tặc Tán Tu",         biome: 1, tier: "normal", lv: 136, elem: "Tho",  hp: 510,   atk: 32,  codexStat: "def",   val: 3 },
    { id: "mob_05", name: "Thiết Bì Dã Trư",        biome: 1, tier: "elite",  lv: 148, elem: "Tho",  hp: 860,   atk: 42,  codexStat: "maxHp", val: 50 },
    { id: "mob_06", name: "Lang Vương Ngoại Thành", biome: 1, tier: "boss",   lv: 160, elem: "Kim",  hp: 2600,  atk: 64,  codexStat: "atk",   val: 12 },

    { id: "mob_07", name: "Yêu Hồ Trúc Lâm",        biome: 2, tier: "normal", lv: 165, elem: "Hoa",  hp: 680,   atk: 44,  codexStat: "critRate", val: 0.006 },
    { id: "mob_08", name: "Trúc Yêu Thanh Giáp",    biome: 2, tier: "normal", lv: 176, elem: "Moc",  hp: 790,   atk: 48,  codexStat: "def",   val: 5 },
    { id: "mob_09", name: "U Ảnh Kiếm Khách",       biome: 2, tier: "normal", lv: 188, elem: "Kim",  hp: 890,   atk: 55,  codexStat: "atk",   val: 6 },
    { id: "mob_10", name: "Độc Mãng Thanh Xà",      biome: 2, tier: "normal", lv: 198, elem: "Moc",  hp: 960,   atk: 58,  codexStat: "maxHp", val: 65 },
    { id: "mob_11", name: "Cửu Vĩ Huyễn Hồ",        biome: 2, tier: "elite",  lv: 210, elem: "Hoa",  hp: 1650,  atk: 72,  codexStat: "critDmg", val: 0.04 },
    { id: "mob_12", name: "Trúc Lâm Yêu Vương",     biome: 2, tier: "boss",   lv: 220, elem: "Moc",  hp: 5200,  atk: 98,  codexStat: "atk",   val: 18 },

    { id: "mob_13", name: "Hàn Băng Kiếm Ma",       biome: 3, tier: "normal", lv: 228, elem: "Thuy", hp: 1240,  atk: 74,  codexStat: "def",   val: 7 },
    { id: "mob_14", name: "Tuyết Sơn Bạch Viên",    biome: 3, tier: "normal", lv: 240, elem: "Tho",  hp: 1480,  atk: 82,  codexStat: "maxHp", val: 95 },
    { id: "mob_15", name: "Băng Tinh Khôi Lỗi",     biome: 3, tier: "normal", lv: 254, elem: "Thuy", hp: 1650,  atk: 88,  codexStat: "resThuy", val: 0.02 },
    { id: "mob_16", name: "Sương Tuyết Nữ Yêu",     biome: 3, tier: "normal", lv: 268, elem: "Thuy", hp: 1820,  atk: 94,  codexStat: "maxMp", val: 30 },
    { id: "mob_17", name: "Hàn Long Vệ Sĩ",         biome: 3, tier: "elite",  lv: 280, elem: "Thuy", hp: 3100,  atk: 112, codexStat: "def",   val: 12 },
    { id: "mob_18", name: "Băng Cung Trưởng Lão",   biome: 3, tier: "boss",   lv: 290, elem: "Thuy", hp: 9800,  atk: 145, codexStat: "maxHp", val: 180 },

    { id: "mob_19", name: "Xích Diễm Ma Tướng",     biome: 4, tier: "normal", lv: 298, elem: "Hoa",  hp: 2400,  atk: 118, codexStat: "atk",   val: 10 },
    { id: "mob_20", name: "Dung Nham Hỏa Cự Nhân",  biome: 4, tier: "normal", lv: 310, elem: "Hoa",  hp: 2900,  atk: 126, codexStat: "maxHp", val: 130 },
    { id: "mob_21", name: "Huyết Ấn Ma Tu",         biome: 4, tier: "normal", lv: 322, elem: "Hoa",  hp: 3150,  atk: 138, codexStat: "lifesteal", val: 0.005 },
    { id: "mob_22", name: "Luyện Ngục Hỏa Phượng",  biome: 4, tier: "normal", lv: 334, elem: "Hoa",  hp: 3420,  atk: 148, codexStat: "critRate", val: 0.01 },
    { id: "mob_23", name: "Hắc Viêm Chiến Tướng",   biome: 4, tier: "elite",  lv: 345, elem: "Hoa",  hp: 5800,  atk: 172, codexStat: "atk",   val: 18 },
    { id: "mob_24", name: "Viêm Đế Cổ Mộ",          biome: 4, tier: "boss",   lv: 350, elem: "Hoa",  hp: 18500, atk: 215, codexStat: "atk",   val: 28 },

    { id: "mob_25", name: "Thiên Binh Cổ Thần",     biome: 5, tier: "normal", lv: 365, elem: "Kim",  hp: 4600,  atk: 185, codexStat: "def",   val: 14 },
    { id: "mob_26", name: "Tinh Hà Lôi Vệ",         biome: 5, tier: "normal", lv: 390, elem: "Loi",  hp: 5400,  atk: 205, codexStat: "atk",   val: 16 },
    { id: "mob_27", name: "Hư Không Kiếm Linh",     biome: 5, tier: "normal", lv: 420, elem: "Kim",  hp: 6300,  atk: 228, codexStat: "armorPen", val: 0.015 },
    { id: "mob_28", name: "Cửu Thiên Thần Tướng",   biome: 5, tier: "elite",  lv: 460, elem: "Loi",  hp: 11200, atk: 265, codexStat: "maxHp", val: 240 },
    { id: "mob_29", name: "Hỗn Độn Hộ Pháp",        biome: 5, tier: "elite",  lv: 510, elem: "HonNguyen", hp: 14800, atk: 295, codexStat: "atk", val: 24 },
    { id: "mob_30", name: "Cổ Long Hỗn Nguyên",     biome: 5, tier: "worldboss", lv: 650, elem: "HonNguyen", hp: 45000, atk: 340, codexStat: "atk", val: 45 },

    { id: "mob_31", name: "Hắc Lang Yêu Tướng",     biome: 1, tier: "tower",  lv: 110, elem: "Kim",  hp: 1400,  atk: 32,  codexStat: "atk",   val: 6 },
    { id: "mob_32", name: "Bạch Cốt Đạo Nhân",      biome: 2, tier: "tower",  lv: 135, elem: "Thuy", hp: 2200,  atk: 45,  codexStat: "def",   val: 6 },
    { id: "mob_33", name: "Huyết Sát Ma Tôn",       biome: 4, tier: "tower",  lv: 230, elem: "Hoa",  hp: 6800,  atk: 92,  codexStat: "atk",   val: 15 },
    { id: "mob_34", name: "Thiên Lôi Chiến Thần",   biome: 5, tier: "tower",  lv: 310, elem: "Loi",  hp: 12800, atk: 140, codexStat: "critRate", val: 0.015 },
    { id: "mob_35", name: "Thái Cổ Kiếm Tiên",      biome: 5, tier: "tower",  lv: 420, elem: "Kim",  hp: 23000, atk: 198, codexStat: "critDmg", val: 0.08 },
    { id: "mob_36", name: "Cửu Thiên Ma Đế",        biome: 5, tier: "tower",  lv: 520, elem: "HonNguyen", hp: 32000, atk: 240, codexStat: "maxHp", val: 400 },
  ];

  // 10 Legendary Ancient Xianxia Artifacts (Thập Đại Tiên Khí)
  const ANCIENT_ARTIFACTS = [
    { id: "art_thanhvan", name: "Thanh Vân Tổ Sư Kiếm",   elem: "Kim",  bonus: { atk: 65, critRate: 0.08 }, lore: "Bản mệnh kiếm của Tổ Sư Thanh Vân, một kiếm chém rách hư không." },
    { id: "art_bangcam",  name: "Hàn Băng Phách Cổ Cầm",  elem: "Thuy", bonus: { maxHp: 450, def: 35 },    lore: "Tín vật Thánh Nữ Hàn Băng Cổ Cung, tiếng đàn đóng băng vạn dặm." },
    { id: "art_tinhban",  name: "Thiên Cơ Tinh Bàn",      elem: "Loi",  bonus: { maxMp: 180, critDmg: 0.22 }, lore: "Pháp bảo thượng cổ đo lường vận mệnh Tứ Đại Lục." },
    { id: "art_tramlong", name: "Long Thương Trảm Long Ấn",elem: "Hoa", bonus: { atk: 75, armorPen: 0.12 }, lore: "Chiến ấn thấm máu Cổ Long của Võ Đài Sứ Long Thương." },
    { id: "art_honnguyen",name: "Hỗn Nguyên Đông Hoàng Chung", elem: "Tho", bonus: { maxHp: 650, dmgReduction: 0.10 }, lore: "Một hồi chuông chấn áp tà ma, hộ thân bất hoại." },
    { id: "art_lietdiem", name: "Xích Diễm Phần Thiên Đỉnh", elem: "Hoa", bonus: { atk: 80, lifesteal: 0.03 }, lore: "Lò luyện đan tối thượng ẩn chứa Thái Dương Chân Hỏa." },
    { id: "art_thanhlien",name: "Tạo Hóa Thanh Liên Đài", elem: "Moc",  bonus: { maxHp: 520, spd: 32 },    lore: "Đài sen thanh ngọc sinh sinh bất tức, hồi phục vô tận." },
    { id: "art_cuutieu",  name: "Cửu Tiêu Lôi Đình Phiên",elem: "Loi",  bonus: { atk: 70, critRate: 0.10 }, lore: "Lá cờ triệu hồi Cửu Tiêu Thần Lôi giáng xuống chiến trường." },
    { id: "art_vankiem",  name: "Vạn Kiếm Quy Tông Hạp",  elem: "Kim",  bonus: { atk: 90, critDmg: 0.18 }, lore: "Kiếm hạp phong ấn một vạn linh kiếm thượng cổ." },
    { id: "art_nghichmenh",name: "Cửu Thiên Nghịch Mệnh Châu", elem: "HonNguyen", bonus: { atk: 120, maxHp: 800, critRate: 0.12 }, lore: "Chí bảo cuối cùng dung hợp Ngũ Hành Linh Căn, nghịch thiên cải mệnh." },
  ];

  class BestiaryCodex {
    constructor() {
      this.killCounts = new Map(); // mobId -> number
      this.unlockedArtifacts = new Set();
    }

    recordKill(mobIdOrName) {
      const entry = BESTIARY_ENTRIES.find((m) => m.id === mobIdOrName || m.name === mobIdOrName);
      if (!entry) return null;
      const next = (this.killCounts.get(entry.id) || 0) + 1;
      this.killCounts.set(entry.id, next);
      const milestone = next === 1 || next === 10 || next === 50;
      return { entry, kills: next, milestone };
    }

    unlockArtifact(artifactId) {
      const art = ANCIENT_ARTIFACTS.find((a) => a.id === artifactId);
      if (!art) return false;
      this.unlockedArtifacts.add(art.id);
      return true;
    }

    applyCodexBonuses(statSheet) {
      statSheet.removeBySource("codex");
      for (const entry of BESTIARY_ENTRIES) {
        const k = this.killCounts.get(entry.id) || 0;
        if (k <= 0) continue;
        const mult = k >= 50 ? 3 : (k >= 10 ? 2 : 1);
        statSheet.addModifier({ stat: entry.codexStat, type: "flat", value: entry.val * mult, source: "codex" });
      }
      for (const artId of this.unlockedArtifacts) {
        const art = ANCIENT_ARTIFACTS.find((a) => a.id === artId);
        if (!art) continue;
        for (const [stat, val] of Object.entries(art.bonus)) {
          statSheet.addModifier({ stat, type: "flat", value: val, source: "codex" });
        }
      }
    }

    getCompletionStats() {
      const discovered = Array.from(this.killCounts.values()).filter((v) => v > 0).length;
      return {
        monstersDiscovered: discovered,
        monstersTotal: BESTIARY_ENTRIES.length,
        artifactsUnlocked: this.unlockedArtifacts.size,
        artifactsTotal: ANCIENT_ARTIFACTS.length,
      };
    }
  }

  return { BESTIARY_ENTRIES, ANCIENT_ARTIFACTS, BestiaryCodex };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 21_ui_layout_widgets.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 21: UI VIRTUAL LIST, TOOLTIP DIFF ENGINE, FOG OF WAR & DRAG-DROP
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_UI = (() => {
  const { clamp } = TVK_Math;

  // ==================== VIRTUAL LIST (60FPS FOR 1,000+ CHAPTERS / ITEMS) ====================
  class VirtualListModel {
    constructor(opts = {}) {
      this.totalItems = opts.totalItems || 0;
      this.itemHeight = opts.itemHeight || 36;
      this.viewportHeight = opts.viewportHeight || 360;
      this.overscan = opts.overscan || 4;
      this.scrollTop = 0;
    }

    setTotal(n) {
      this.totalItems = Math.max(0, n);
      this.scrollTop = clamp(this.scrollTop, 0, Math.max(0, this.totalHeight - this.viewportHeight));
    }

    get totalHeight() {
      return this.totalItems * this.itemHeight;
    }

    setScrollTop(y) {
      this.scrollTop = clamp(y, 0, Math.max(0, this.totalHeight - this.viewportHeight));
      return this.getVisibleRange();
    }

    scrollToIndex(index) {
      return this.setScrollTop(index * this.itemHeight);
    }

    getVisibleRange() {
      const start = Math.max(0, Math.floor(this.scrollTop / this.itemHeight) - this.overscan);
      const visibleCount = Math.ceil(this.viewportHeight / this.itemHeight) + this.overscan * 2;
      const end = Math.min(this.totalItems - 1, start + visibleCount);
      return { start, end, offsetY: start * this.itemHeight, totalHeight: this.totalHeight };
    }
  }

  // ==================== ITEM TOOLTIP STAT DIFF COMPARATOR ====================
  const TooltipEngine = {
    compareEquipment(candidate, equipped) {
      const scale = (it) => {
        if (!it) return { atk: 0, hp: 0, def: 0, score: 0 };
        const m = 1 + (it.plus || 0) * 0.14;
        const atk = Math.round((it.atk || 0) * m);
        const hp = Math.round((it.hp || 0) * m);
        const def = Math.round((it.def || 0) * m);
        return { atk, hp, def, score: atk * 14 + hp * 1.4 + def * 12 };
      };
      const a = scale(candidate);
      const b = scale(equipped);
      return {
        atkDiff: a.atk - b.atk,
        hpDiff: a.hp - b.hp,
        defDiff: a.def - b.def,
        scoreDiff: Math.round(a.score - b.score),
        isUpgrade: a.score > b.score,
      };
    },

    computePosition(anchorX, anchorY, tipW, tipH, viewW, viewH, pad = 12) {
      let x = anchorX + 16;
      let y = anchorY + 12;
      if (x + tipW + pad > viewW) x = Math.max(pad, anchorX - tipW - 14);
      if (y + tipH + pad > viewH) y = Math.max(pad, viewH - tipH - pad);
      return { x: Math.round(x), y: Math.round(y) };
    },
  };

  // ==================== PERSISTENT MINIMAP FOG OF WAR ====================
  class FogOfWarGrid {
    constructor(worldSizePx = 3584, gridSize = 64) {
      this.worldSizePx = worldSizePx;
      this.gridSize = gridSize;
      this.cells = new Uint8Array(gridSize * gridSize); // 0 = hidden, 1 = explored, 2 = visible
    }

    revealAt(worldX, worldY, radiusPx = 320) {
      // Demote currently visible cells back to explored
      for (let i = 0; i < this.cells.length; i++) {
        if (this.cells[i] === 2) this.cells[i] = 1;
      }
      const cellPx = this.worldSizePx / this.gridSize;
      const cx = Math.floor(worldX / cellPx);
      const cy = Math.floor(worldY / cellPx);
      const rCells = Math.ceil(radiusPx / cellPx);
      let newlyExplored = 0;

      for (let dy = -rCells; dy <= rCells; dy++) {
        for (let dx = -rCells; dx <= rCells; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= this.gridSize || ny >= this.gridSize) continue;
          if (dx * dx + dy * dy <= rCells * rCells) {
            const idx = ny * this.gridSize + nx;
            if (this.cells[idx] === 0) newlyExplored++;
            this.cells[idx] = 2;
          }
        }
      }
      return newlyExplored;
    }

    getExploredPercentage() {
      let count = 0;
      for (let i = 0; i < this.cells.length; i++) if (this.cells[i] > 0) count++;
      return Number(((count / this.cells.length) * 100).toFixed(1));
    }

    serialize() {
      return Array.from(this.cells).map((v) => (v > 0 ? "1" : "0")).join("");
    }

    deserialize(bitStr) {
      if (!bitStr || bitStr.length !== this.cells.length) return false;
      for (let i = 0; i < this.cells.length; i++) this.cells[i] = bitStr[i] === "1" ? 1 : 0;
      return true;
    }
  }

  // ==================== NOTIFICATION PRIORITY QUEUE ====================
  class NotificationQueue {
    constructor(maxVisible = 4) {
      this.maxVisible = maxVisible;
      this.active = [];
      this.pending = [];
    }

    push(text, opts = {}) {
      const note = {
        id: `nt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        text,
        priority: opts.priority || 0,
        color: opts.color || "#ffd45e",
        duration: opts.duration || 2.8,
        remaining: opts.duration || 2.8,
      };
      if (this.active.length < this.maxVisible) {
        this.active.push(note);
      } else {
        this.pending.push(note);
        this.pending.sort((a, b) => b.priority - a.priority);
      }
      return note;
    }

    update(dt) {
      for (let i = this.active.length - 1; i >= 0; i--) {
        this.active[i].remaining -= dt;
        if (this.active[i].remaining <= 0) this.active.splice(i, 1);
      }
      while (this.active.length < this.maxVisible && this.pending.length > 0) {
        this.active.push(this.pending.shift());
      }
      return this.active;
    }
  }

  // ==================== REACTIVE UI STATE STORE ====================
  class ReactiveStore {
    constructor(initialState = {}) {
      this._state = { ...initialState };
      this._subs = new Map();
    }

    get(key) { return this._state[key]; }

    set(key, value) {
      if (this._state[key] === value) return false;
      const prev = this._state[key];
      this._state[key] = value;
      const list = this._subs.get(key);
      if (list) for (const fn of list) fn(value, prev);
      return true;
    }

    subscribe(key, fn) {
      if (!this._subs.has(key)) this._subs.set(key, []);
      this._subs.get(key).push(fn);
      return () => {
        const list = this._subs.get(key);
        if (list) this._subs.set(key, list.filter((f) => f !== fn));
      };
    }

    snapshot() { return { ...this._state }; }
  }

  return { VirtualListModel, TooltipEngine, FogOfWarGrid, NotificationQueue, ReactiveStore };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 22_behavior_planner_economy_ai.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 22: GOAP AI PLANNER FOR CULTIVATORS & DYNAMIC MARKET ECONOMY SIMULATOR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Planner = (() => {
  const { clamp } = TVK_Math;

  // ==================== GOAL-ORIENTED ACTION PLANNING (GOAP) ====================
  // Enables autonomous AI cultivators to plan multi-step chains:
  // e.g. Low HP -> Buy Potion / Meditate -> Full HP -> Hunt Boss -> Loot!
  class GOAPAction {
    constructor(opts) {
      this.name = opts.name;
      this.cost = opts.cost ?? 1;
      this.preconditions = opts.preconditions || {};
      this.effects = opts.effects || {};
      this.execute = opts.execute || (() => true);
    }
  }

  class GOAPPlanner {
    constructor(actions = []) {
      this.actions = actions.map((a) => (a instanceof GOAPAction ? a : new GOAPAction(a)));
    }

    addAction(action) {
      this.actions.push(action instanceof GOAPAction ? action : new GOAPAction(action));
      return this;
    }

    _satisfies(state, reqs) {
      for (const [k, v] of Object.entries(reqs)) {
        if (state[k] !== v) return false;
      }
      return true;
    }

    _apply(state, effects) {
      return { ...state, ...effects };
    }

    plan(initialState, goalState, maxDepth = 6) {
      if (this._satisfies(initialState, goalState)) return [];
      const open = [{ state: { ...initialState }, path: [], cost: 0 }];
      let bestPlan = null;
      let bestCost = Infinity;

      while (open.length > 0) {
        open.sort((a, b) => a.cost - b.cost);
        const node = open.shift();
        if (node.cost >= bestCost || node.path.length >= maxDepth) continue;

        for (const act of this.actions) {
          if (!this._satisfies(node.state, act.preconditions)) continue;
          const nextState = this._apply(node.state, act.effects);
          const nextCost = node.cost + act.cost;
          const nextPath = node.path.concat(act);

          if (this._satisfies(nextState, goalState)) {
            if (nextCost < bestCost) {
              bestCost = nextCost;
              bestPlan = nextPath;
            }
          } else if (nextPath.length < maxDepth) {
            open.push({ state: nextState, path: nextPath, cost: nextCost });
          }
        }
      }
      return bestPlan || [];
    }
  }

  // Preset GOAP Action Library for Autonomous Xianxia Fellow Cultivators
  function createCultivatorPlanner() {
    return new GOAPPlanner([
      { name: "meditate_recover", cost: 2, preconditions: { lowHp: true }, effects: { lowHp: false, fullQi: true } },
      { name: "drink_elixir",     cost: 1, preconditions: { lowHp: true, hasPotion: true }, effects: { lowHp: false } },
      { name: "buy_elixir",       cost: 2, preconditions: { hasGold: true, hasPotion: false }, effects: { hasPotion: true } },
      { name: "train_dummy",      cost: 2, preconditions: { lowHp: false }, effects: { warmedUp: true, fullQi: true } },
      { name: "attempt_tribulation", cost: 1, preconditions: { fullQi: true, lowHp: false }, effects: { realmUp: true, fullQi: false } },
      { name: "hunt_monsters",    cost: 3, preconditions: { lowHp: false, warmedUp: true }, effects: { hasLoot: true, hasGold: true } },
      { name: "sell_at_market",   cost: 2, preconditions: { hasLoot: true }, effects: { hasLoot: false, hasGold: true } },
    ]);
  }

  // ==================== DYNAMIC SUPPLY-DEMAND MARKET SIMULATOR (HOÁN BẢO ĐÀI) ====================
  class MarketEconomySimulator {
    constructor() {
      this.commodities = new Map();
      this._seedCommodities();
    }

    _seedCommodities() {
      const items = [
        { id: "hoihuyet",   name: "Hồi Huyết Đan",       basePrice: 40,  stock: 100, demand: 100 },
        { id: "hoilinh",    name: "Tụ Linh Đan",         basePrice: 40,  stock: 100, demand: 100 },
        { id: "tukhi",      name: "Cảm Khí Đan",         basePrice: 75,  stock: 80,  demand: 110 },
        { id: "gift_tea",   name: "Trà Thanh Vân Tuyết", basePrice: 65,  stock: 60,  demand: 95 },
        { id: "gift_lotus", name: "Băng Tâm Liên Hoa",   basePrice: 85,  stock: 50,  demand: 115 },
        { id: "enh_stone",  name: "Tinh Thiết Cường Hóa",basePrice: 120, stock: 70,  demand: 130 },
        { id: "long_huyet", name: "Cổ Long Tinh Huyết",  basePrice: 350, stock: 25,  demand: 150 },
      ];
      for (const it of items) {
        this.commodities.set(it.id, { ...it, currentPrice: it.basePrice, history: [it.basePrice] });
      }
    }

    getPrice(id) {
      const c = this.commodities.get(id);
      return c ? c.currentPrice : 0;
    }

    recordBuy(id, qty = 1) {
      const c = this.commodities.get(id);
      if (!c) return null;
      c.stock = Math.max(5, c.stock - qty);
      c.demand = Math.min(300, c.demand + qty * 3);
      return this._recalc(c);
    }

    recordSell(id, qty = 1) {
      const c = this.commodities.get(id);
      if (!c) return null;
      c.stock = Math.min(400, c.stock + qty);
      c.demand = Math.max(30, c.demand - qty * 2);
      return this._recalc(c);
    }

    tickMarketEquilibrium() {
      for (const c of this.commodities.values()) {
        // Gentle mean reversion back toward equilibrium
        c.stock += (100 - c.stock) * 0.08;
        c.demand += (100 - c.demand) * 0.08;
        this._recalc(c);
      }
    }

    _recalc(c) {
      const ratio = clamp(c.demand / Math.max(10, c.stock), 0.55, 2.4);
      c.currentPrice = Math.max(10, Math.round(c.basePrice * ratio));
      c.history.push(c.currentPrice);
      if (c.history.length > 30) c.history.shift();
      return c.currentPrice;
    }

    getMarketBoard() {
      return Array.from(this.commodities.values()).map((c) => ({
        id: c.id,
        name: c.name,
        basePrice: c.basePrice,
        currentPrice: c.currentPrice,
        trendPct: Math.round(((c.currentPrice - c.basePrice) / c.basePrice) * 100),
      }));
    }
  }

  return { GOAPAction, GOAPPlanner, createCultivatorPlanner, MarketEconomySimulator };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 23_replay_telemetry_anticheat.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 23: COMBAT REPLAY RECORDER, ANTI-CHEAT VALIDATOR & SESSION TELEMETRY
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Security = (() => {
  // ==================== DETERMINISTIC INPUT REPLAY RECORDER ====================
  class ReplayRecorder {
    constructor(maxFrames = 7200) {
      this.maxFrames = maxFrames;
      this.recording = false;
      this.seed = 1;
      this.frames = [];
      this.startedAt = 0;
    }

    start(seed = 1, metadata = {}) {
      this.recording = true;
      this.seed = seed;
      this.metadata = metadata;
      this.frames.length = 0;
      this.startedAt = Date.now();
    }

    recordFrame(tick, stateSample, actions = []) {
      if (!this.recording) return;
      if (this.frames.length >= this.maxFrames) this.frames.shift();
      this.frames.push({
        t: tick,
        x: Math.round(stateSample.x || 0),
        y: Math.round(stateSample.y || 0),
        hp: Math.round(stateSample.hp || 0),
        acts: actions.slice(),
      });
    }

    stop() {
      this.recording = false;
      return {
        seed: this.seed,
        metadata: this.metadata,
        durationMs: Date.now() - this.startedAt,
        frameCount: this.frames.length,
        frames: this.frames.slice(),
      };
    }
  }

  class ReplayPlayer {
    constructor(replayData) {
      this.data = replayData || { frames: [] };
      this.cursor = 0;
      this.playing = false;
      this.speed = 1.0;
    }

    play() { this.playing = true; }
    pause() { this.playing = false; }
    seek(frameIdx) {
      this.cursor = Math.max(0, Math.min(this.data.frames.length - 1, frameIdx));
      return this.data.frames[this.cursor] || null;
    }

    nextFrame() {
      if (!this.playing || this.cursor >= this.data.frames.length) {
        this.playing = false;
        return null;
      }
      return this.data.frames[this.cursor++];
    }
  }

  // ==================== SERVER-GRADE ANTI-CHEAT VALIDATOR ====================
  class AntiCheatValidator {
    constructor(opts = {}) {
      this.maxMoveSpeed = opts.maxMoveSpeed || 560; // px/sec including mount + dash burst
      this.maxDpsMultiplier = opts.maxDpsMultiplier || 12.0;
      this.maxPacketsPerSec = opts.maxPacketsPerSec || 45;
      this._playerHistory = new Map();
      this.flags = [];
    }

    _getRec(playerId) {
      if (!this._playerHistory.has(playerId)) {
        this._playerHistory.set(playerId, { lastX: null, lastY: null, lastTs: 0, pktCount: 0, pktWindowTs: Date.now(), strikes: 0 });
      }
      return this._playerHistory.get(playerId);
    }

    validateMovement(playerId, x, y, nowMs = Date.now(), isTeleportAllowed = false) {
      const rec = this._getRec(playerId);
      if (rec.lastX === null || isTeleportAllowed) {
        rec.lastX = x; rec.lastY = y; rec.lastTs = nowMs;
        return { valid: true };
      }
      const dtSec = Math.max(0.016, (nowMs - rec.lastTs) / 1000);
      const dist = Math.hypot(x - rec.lastX, y - rec.lastY);
      const speed = dist / dtSec;
      rec.lastX = x; rec.lastY = y; rec.lastTs = nowMs;

      if (speed > this.maxMoveSpeed * 1.45 && dist > 180) {
        rec.strikes++;
        const flag = { ts: nowMs, playerId, type: "SPEED_ANOMALY", speed: Math.round(speed), strikes: rec.strikes };
        this.flags.push(flag);
        return { valid: false, reason: "SPEED_ANOMALY", flag };
      }
      return { valid: true, speed: Math.round(speed) };
    }

    validateDamage(playerId, reportedDamage, playerBaseAtk, skillMult = 4.0) {
      const theoreticalMax = Math.max(100, playerBaseAtk * skillMult * this.maxDpsMultiplier);
      if (reportedDamage > theoreticalMax) {
        const rec = this._getRec(playerId);
        rec.strikes++;
        const flag = { ts: Date.now(), playerId, type: "DAMAGE_ANOMALY", reportedDamage, theoreticalMax, strikes: rec.strikes };
        this.flags.push(flag);
        return { valid: false, clampedDamage: Math.round(theoreticalMax), flag };
      }
      return { valid: true, clampedDamage: reportedDamage };
    }

    validatePacketRate(playerId, nowMs = Date.now()) {
      const rec = this._getRec(playerId);
      if (nowMs - rec.pktWindowTs >= 1000) {
        rec.pktWindowTs = nowMs;
        rec.pktCount = 0;
      }
      rec.pktCount++;
      if (rec.pktCount > this.maxPacketsPerSec) {
        rec.strikes++;
        return { valid: false, reason: "PACKET_FLOOD", count: rec.pktCount };
      }
      return { valid: true, count: rec.pktCount };
    }

    getPlayerStrikes(playerId) {
      return this._playerHistory.get(playerId)?.strikes || 0;
    }
  }

  // ==================== SESSION TELEMETRY & HEATMAP ANALYTICS ====================
  class TelemetryAggregator {
    constructor() {
      this.startedAt = Date.now();
      this.kills = 0;
      this.bossKills = 0;
      this.deaths = 0;
      this.goldEarned = 0;
      this.expEarned = 0;
      this.skillsCast = new Map();
      this.deathPositions = [];
    }

    recordKill(isBoss = false, gold = 0, exp = 0) {
      this.kills++;
      if (isBoss) this.bossKills++;
      this.goldEarned += gold;
      this.expEarned += exp;
    }

    recordSkillCast(skillName) {
      this.skillsCast.set(skillName, (this.skillsCast.get(skillName) || 0) + 1);
    }

    recordDeath(x, y, killerName) {
      this.deaths++;
      this.deathPositions.push({ x: Math.round(x), y: Math.round(y), killerName, ts: Date.now() });
      if (this.deathPositions.length > 50) this.deathPositions.shift();
    }

    getSummary() {
      const mins = Math.max(0.1, (Date.now() - this.startedAt) / 60000);
      return {
        sessionMinutes: Number(mins.toFixed(1)),
        kills: this.kills,
        bossKills: this.bossKills,
        deaths: this.deaths,
        killsPerMin: Number((this.kills / mins).toFixed(1)),
        goldPerHour: Math.round((this.goldEarned / mins) * 60),
        expPerHour: Math.round((this.expEarned / mins) * 60),
        topSkills: Array.from(this.skillsCast.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6),
      };
    }
  }

  return { ReplayRecorder, ReplayPlayer, AntiCheatValidator, TelemetryAggregator };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 24_engine_runtime_bootstrap.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 24: UNIFIED TVK_ENGINE RUNTIME BOOTSTRAP & SELF-DIAGNOSTICS FACADE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE v2.4)
// ============================================================================

const TVK_Runtime = (() => {
  class TVKEngineRuntime {
    constructor(opts = {}) {
      this.version = "2.4.0-Xianxia";
      this.bus = new TVK_Core.EventBus();
      this.services = new TVK_Core.ServiceLocator();
      this.ecs = new TVK_Core.ECSWorld(this.bus);
      this.tweens = new TVK_Core.TweenManager();
      this.timers = new TVK_Core.TimerScheduler();
      this.scenes = new TVK_Core.SceneManager(this.bus);

      this.physics = new TVK_Physics.PhysicsWorld2D({
        cellSize: opts.cellSize || 128,
        worldBounds: new TVK_Math.AABB(0, 0, opts.worldSize || 3584, opts.worldSize || 3584),
      });
      this.navGrid = new TVK_AI.NavGrid(opts.navCols || 56, opts.navRows || 56, opts.navCell || 64);
      this.flowField = new TVK_AI.FlowField(this.navGrid);

      this.camera = new TVK_Renderer.Camera2D({ viewW: opts.viewW || 1280, viewH: opts.viewH || 720 });
      this.renderQueue = new TVK_Renderer.RenderQueue();
      this.lighting = new TVK_Renderer.LightingEngine2D();
      this.postFx = new TVK_Renderer.PostFXController();

      this.particles = new TVK_VFX.ParticleSystem(opts.maxParticles || 1600);
      this.telegraphs = new TVK_VFX.TelegraphManager();
      this.floatingText = new TVK_VFX.FloatingTextManager();
      this.audio = new TVK_Audio.AudioEngine();
      this.input = new TVK_Input.InputManager();

      this.clock = new TVK_World.WorldClock({ seed: opts.seed || 1 });
      this.chunks = new TVK_World.ChunkManager({ seed: opts.seed || 1 });
      this.events = new TVK_World.WorldEventDirector(this.bus);

      this.dps = new TVK_Combat.DpsTelemetry();
      this.cultivation = new TVK_Cultivation.CultivationEngine();
      this.achievements = new TVK_Cultivation.AchievementManager(this.bus);

      this.lootGen = new TVK_Economy.LootGenerator(opts.seed || 2026);
      this.forge = new TVK_Economy.EnhancementForge();
      this.alchemy = new TVK_Economy.AlchemyFurnace();

      this.party = new TVK_Social.PartyManager();
      this.guilds = new TVK_Social.GuildSystem();
      this.pvp = new TVK_Social.PvpEngine();
      this.chat = new TVK_Social.ChatEngine();

      this.affinity = new TVK_Narrative.AffinityEngine(this.bus);
      this.quests = new TVK_Narrative.QuestEngine(this.affinity, this.bus);

      this.netInterp = new TVK_Network.InterpolationBuffer();
      this.netPredictor = new TVK_Network.ClientPredictor();
      this.netDelta = new TVK_Network.DeltaCompressor();
      this.ping = new TVK_Network.PingMonitor();

      this.save = new TVK_System.SaveManager();
      this.profiler = new TVK_System.PerformanceProfiler();
      this.console = new TVK_System.DevConsole();

      this.lootRoller = new TVK_Dungeon.RaidLootRoller();
      this.dungeonBoard = new TVK_Dungeon.DungeonLeaderboard();
      this.pet = new TVK_Companions.SpiritPetController("fox");
      this.mount = new TVK_Companions.FlyingMountController("sword");
      this.formations = new TVK_Companions.FormationArrayManager();

      this.cooldowns = new TVK_Skills.CooldownManager();
      this.skillTimeline = new TVK_Skills.SkillTimelineExecutor();
      this.projectiles = new TVK_Skills.ProjectileManager();

      this.codex = new TVK_Codex.BestiaryCodex();
      this.fogOfWar = new TVK_UI.FogOfWarGrid(opts.worldSize || 3584, 64);
      this.notifications = new TVK_UI.NotificationQueue();
      this.uiStore = new TVK_UI.ReactiveStore({ fps: 60, onlineCount: 1, worldSeed: 1 });

      this.planner = TVK_Planner.createCultivatorPlanner();
      this.marketSim = new TVK_Planner.MarketEconomySimulator();

      this.recorder = new TVK_Security.ReplayRecorder();
      this.antiCheat = new TVK_Security.AntiCheatValidator();
      this.telemetry = new TVK_Security.TelemetryAggregator();

      this._registerDefaultServices();
      this._registerDefaultConsoleCommands();
    }

    _registerDefaultServices() {
      const map = {
        bus: this.bus, ecs: this.ecs, physics: this.physics, navGrid: this.navGrid,
        camera: this.camera, lighting: this.lighting, particles: this.particles,
        audio: this.audio, input: this.input, clock: this.clock, events: this.events,
        dps: this.dps, cultivation: this.cultivation, achievements: this.achievements,
        lootGen: this.lootGen, forge: this.forge, alchemy: this.alchemy,
        guilds: this.guilds, pvp: this.pvp, chat: this.chat,
        affinity: this.affinity, quests: this.quests, codex: this.codex,
        save: this.save, profiler: this.profiler, marketSim: this.marketSim,
      };
      for (const [k, v] of Object.entries(map)) this.services.register(k, v);
    }

    _registerDefaultConsoleCommands() {
      this.console
        .register("version", "Hiển thị phiên bản TVK Engine", () => `TVK_ENGINE v${this.version} (${this.services.list().length} subsystems)`)
        .register("fps", "Xem báo cáo hiệu năng FPS & Frame time", () => JSON.stringify(this.profiler.getReport()))
        .register("time", "Xem Canh Giờ & Thời Tiết hiện tại", () => {
          const s = this.clock.getSummary();
          return `Ngày ${s.day} • ${s.clockText} (${s.canhGio.name}) • ${s.weather.name}`;
        })
        .register("codex", "Xem tiến độ Bách Khoa Yêu Ma & Tiên Khí", () => JSON.stringify(this.codex.getCompletionStats()))
        .register("market", "Xem chỉ số giá sàn Hoán Bảo Đài", () => JSON.stringify(this.marketSim.getMarketBoard()));
    }

    tick(dt, heroPos = null) {
      this.profiler.begin("engine_tick");
      this.tweens.update(dt);
      this.timers.update(dt);
      this.ecs.runPhase("update", dt);
      this.physics.step(dt);
      this.camera.update(dt);
      this.lighting.update(dt);
      this.postFx.update(dt);
      this.particles.update(dt);
      this.telegraphs.update(dt);
      this.floatingText.update(dt);
      this.clock.update(dt);
      this.lighting.setTimeOfDay(this.clock.timeOfDay);
      this.events.update(dt);
      this.cooldowns.update(dt);
      this.notifications.update(dt);
      if (heroPos) {
        this.chunks.updateAround(heroPos.x, heroPos.y);
        this.fogOfWar.revealAt(heroPos.x, heroPos.y, 340);
        this.audio.setListener(heroPos.x, heroPos.y);
      }
      this.input.endFrame();
      const ms = this.profiler.end("engine_tick");
      this.profiler.recordFrameMs(Math.max(0.5, ms));
    }

    runSelfDiagnostics() {
      const path = this.navGrid.findPath(100, 100, 500, 500);
      const plan = this.planner.plan({ lowHp: true, hasPotion: false, hasGold: true }, { realmUp: true });
      const sampleItem = this.lootGen.rollItem({ level: 150, minRarity: 4, maxRarity: 5 });
      const saveRaw = this.save.serialize({ test: true, power: 9999 });
      const loaded = this.save.deserialize(saveRaw);
      return {
        version: this.version,
        servicesCount: this.services.list().length,
        pathNodes: path.length,
        goapSteps: plan.map((p) => p.name),
        sampleLoot: sampleItem.name,
        saveIntegrityOk: Boolean(loaded.ok && loaded.data.power === 9999),
        canhGio: this.clock.getCurrentCanhGio().name,
      };
    }
  }

  return { TVKEngineRuntime };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 25_skill_catalog_30.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 25: COMPLETE 30-SKILL EXECUTION CATALOG & COMBO RESONANCE ENGINE
// 5 Weapon Paths x 6 Skills with Frame Timelines, 3 Linh Văn & Combo Chains
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_SkillCatalog = (() => {
  const SKILL_DATABASE = {
    // ==================== KIẾM TU (SWORD CULTIVATOR) ====================
    kt_1: {
      id: "kt_1", role: "KiemTu", slot: 1, name: "Mưa Kiếm", element: "Kim", mp: 14, cd: 2.5, duration: 0.55,
      timeline: [
        { at: 0.06, atTarget: true, type: "circle", radius: 110, mult: 0.65, status: "paralyze", stacks: 1 },
        { at: 0.22, atTarget: true, type: "circle", radius: 115, mult: 0.80, status: "paralyze", stacks: 1 },
      ],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "paralyze", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Triệu hồi hai đợt mưa phi kiếm vàng dội xuống vùng mục tiêu.",
    },
    kt_2: {
      id: "kt_2", role: "KiemTu", slot: 2, name: "Xuyên Vân Kiếm", element: "Loi", mp: 18, cd: 3.3, duration: 0.42,
      timeline: [
        { at: 0.05, atTarget: false, type: "beam", length: 290, halfWidth: 34, mult: 1.75, status: "armorBreak", stacks: 1 },
      ],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.25 } },
      levelScale: 0.15, desc: "Phóng chùm kiếm khí xuyên vân tốc độ cực cao phá giáp địch.",
    },
    kt_3: {
      id: "kt_3", role: "KiemTu", slot: 3, name: "Kiếm Khí Trảm", element: "Kim", mp: 15, cd: 2.4, duration: 0.38,
      timeline: [
        { at: 0.04, atTarget: false, type: "cone", radius: 130, spread: 1.65, mult: 0.85 },
        { at: 0.18, atTarget: false, type: "cone", radius: 145, spread: 1.85, mult: 0.90, status: "bleed", stacks: 1 },
      ],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Song trảm nguyệt kiếm khí quét ngang tiền phương.",
    },
    kt_4: {
      id: "kt_4", role: "KiemTu", slot: 4, name: "Lục Kiếm Hộ Thân", element: "Kim", mp: 22, cd: 6.4, duration: 0.35,
      timeline: [
        { at: 0.05, atTarget: false, type: "ring", innerR: 20, outerR: 125, mult: 0.95, selfBuff: "swordIntent" },
      ],
      orbitDuration: 6.2,
      runes: { hoa: { dmgPct: 0.26 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.20 } },
      levelScale: 0.13, desc: "Triệu hồi 6 thanh phi kiếm hộ thân xoay quanh gây sát thương liên tục.",
    },
    kt_5: {
      id: "kt_5", role: "KiemTu", slot: 5, name: "Thái Cực Lôi Quang", element: "Loi", mp: 26, cd: 4.9, duration: 0.60,
      timeline: [
        { at: 0.08, atTarget: true, type: "circle", radius: 135, mult: 1.05, status: "paralyze", stacks: 2 },
        { at: 0.28, atTarget: true, type: "circle", radius: 145, mult: 1.25, status: "paralyze", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.32 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.16, desc: "Mở trận Thái Cực giáng hai đạo Thiên Lôi gây Tê Liệt diện rộng.",
    },
    kt_6: {
      id: "kt_6", role: "KiemTu", slot: 6, name: "Vạn Kiếm Thiên Trận", element: "Kim", mp: 34, cd: 8.8, duration: 0.85,
      timeline: [
        { at: 0.10, atTarget: true, type: "circle", radius: 175, mult: 1.05, status: "paralyze", stacks: 1 },
        { at: 0.32, atTarget: true, type: "circle", radius: 185, mult: 1.15, status: "armorBreak", stacks: 2 },
        { at: 0.56, atTarget: true, type: "circle", radius: 195, mult: 1.45, status: "paralyze", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.35 }, loi: { extraStatus: "paralyze", stacks: 3 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.18, desc: "Tuyệt kỹ tối thượng triệu gọi 12 thần kiếm cửu thiên hủy diệt toàn trường.",
    },

    // ==================== ĐAO TU (BLADE CULTIVATOR) ====================
    dt_1: {
      id: "dt_1", role: "DaoTu", slot: 1, name: "Huyết Đao Trảm", element: "Hoa", mp: 14, cd: 2.4, duration: 0.40,
      timeline: [{ at: 0.06, atTarget: false, type: "cone", radius: 128, spread: 1.75, mult: 1.55, status: "bleed", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "armorBreak", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.15, desc: "Vung đao huyết sắc xé toạc phòng tuyến địch.",
    },
    dt_2: {
      id: "dt_2", role: "DaoTu", slot: 2, name: "Liệt Diễm Đao Khí", element: "Hoa", mp: 18, cd: 3.2, duration: 0.44,
      timeline: [{ at: 0.05, atTarget: false, type: "beam", length: 270, halfWidth: 42, mult: 1.80, status: "burn", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.32 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.15, desc: "Phóng 3 luồng đao hỏa thiêu đốt kẻ địch theo đường thẳng.",
    },
    dt_3: {
      id: "dt_3", role: "DaoTu", slot: 3, name: "Bá Đao Phá Địa", element: "Tho", mp: 16, cd: 2.8, duration: 0.48,
      timeline: [{ at: 0.12, atTarget: true, type: "circle", radius: 130, mult: 1.75, status: "armorBreak", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "slow", stacks: 1 }, toc: { cdrPct: 0.20 } },
      levelScale: 0.15, desc: "Bổ đao nứt đất chấn áp kẻ địch trong bán kính.",
    },
    dt_4: {
      id: "dt_4", role: "DaoTu", slot: 4, name: "Huyết Sát Hộ Thể", element: "Hoa", mp: 22, cd: 6.5, duration: 0.35,
      timeline: [{ at: 0.05, atTarget: false, type: "circle", radius: 120, mult: 1.0, selfBuff: "berserk" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "bleed", stacks: 2 }, toc: { cdrPct: 0.20 } },
      levelScale: 0.14, desc: "Kích phát Huyết Sát tăng Cuồng Bạo & chém mọi kẻ áp sát.",
    },
    dt_5: {
      id: "dt_5", role: "DaoTu", slot: 5, name: "Ma Viêm Cuồng Lôi", element: "Hoa", mp: 26, cd: 5.0, duration: 0.58,
      timeline: [
        { at: 0.08, atTarget: true, type: "circle", radius: 140, mult: 1.15, status: "burn", stacks: 2 },
        { at: 0.28, atTarget: true, type: "circle", radius: 150, mult: 1.30, status: "paralyze", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.34 }, loi: { extraStatus: "paralyze", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.16, desc: "Bùng nổ lôi hỏa ma viêm thiêu cháy chiến trường.",
    },
    dt_6: {
      id: "dt_6", role: "DaoTu", slot: 6, name: "Thiên Ma Đồ Long Trảm", element: "Hoa", mp: 34, cd: 9.0, duration: 0.85,
      timeline: [
        { at: 0.12, atTarget: true, type: "cone", radius: 195, spread: 2.2, mult: 1.75, status: "bleed", stacks: 3 },
        { at: 0.42, atTarget: true, type: "circle", radius: 190, mult: 2.05, status: "burn", stacks: 3 },
      ],
      runes: { hoa: { dmgPct: 0.36 }, loi: { extraStatus: "armorBreak", stacks: 3 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.19, desc: "Đao trận huyết ma chém đứt cả long mạch!",
    },

    // ==================== PHÁP TU (ELEMENTAL MAGE) ====================
    pt_1: {
      id: "pt_1", role: "PhapTu", slot: 1, name: "Thiên Hỏa Vũ", element: "Hoa", mp: 16, cd: 2.5, duration: 0.55,
      timeline: [
        { at: 0.08, atTarget: true, type: "circle", radius: 125, mult: 0.80, status: "burn", stacks: 1 },
        { at: 0.26, atTarget: true, type: "circle", radius: 130, mult: 0.90, status: "burn", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.32 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.15, desc: "Gọi mưa thiên hỏa thiêu đốt diện rộng.",
    },
    pt_2: {
      id: "pt_2", role: "PhapTu", slot: 2, name: "Hàn Băng Tiễn", element: "Thuy", mp: 16, cd: 2.8, duration: 0.40,
      timeline: [{ at: 0.05, atTarget: false, type: "beam", length: 320, halfWidth: 30, mult: 1.70, status: "slow", stacks: 1 }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.15, desc: "Bắn loạt băng tiễn xuyên phá làm chậm và đóng băng kẻ thù.",
    },
    pt_3: {
      id: "pt_3", role: "PhapTu", slot: 3, name: "Liệt Diễm Hoàn", element: "Hoa", mp: 18, cd: 3.0, duration: 0.42,
      timeline: [{ at: 0.06, atTarget: false, type: "ring", innerR: 25, outerR: 155, mult: 1.65, status: "burn", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "silence", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Quét vòng lửa rực cháy đẩy lùi mọi mục tiêu xung quanh.",
    },
    pt_4: {
      id: "pt_4", role: "PhapTu", slot: 4, name: "Ngũ Hành Pháp Cầu", element: "Loi", mp: 24, cd: 6.4, duration: 0.35,
      timeline: [{ at: 0.05, atTarget: false, type: "circle", radius: 130, mult: 1.05, selfBuff: "manaSurge" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "6 pháp cầu ngũ hành hộ thân, tăng tốc hồi Chân Nguyên.",
    },
    pt_5: {
      id: "pt_5", role: "PhapTu", slot: 5, name: "Cửu Tiêu Thần Lôi", element: "Loi", mp: 28, cd: 4.8, duration: 0.55,
      timeline: [{ at: 0.10, atTarget: true, type: "circle", radius: 150, mult: 2.45, status: "paralyze", stacks: 3 }],
      runes: { hoa: { dmgPct: 0.34 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.17, desc: "Giáng Cửu Tiêu Thần Lôi cực đại lên đầu kẻ địch.",
    },
    pt_6: {
      id: "pt_6", role: "PhapTu", slot: 6, name: "Tinh Hà Hủy Diệt Trận", element: "HonNguyen", mp: 38, cd: 9.0, duration: 0.90,
      timeline: [
        { at: 0.12, atTarget: true, type: "circle", radius: 195, mult: 1.35, status: "burn", stacks: 2 },
        { at: 0.40, atTarget: true, type: "circle", radius: 205, mult: 1.45, status: "paralyze", stacks: 2 },
        { at: 0.68, atTarget: true, type: "circle", radius: 215, mult: 1.55, status: "curse", stacks: 2 },
      ],
      runes: { hoa: { dmgPct: 0.36 }, loi: { extraStatus: "curse", stacks: 3 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.19, desc: "Kéo dải sao băng cửu thiên nghiền nát toàn bộ chiến trường!",
    },

    // ==================== THỂ TU (BODY / TITAN CULTIVATOR) ====================
    tt_1: {
      id: "tt_1", role: "TheTu", slot: 1, name: "Băng Sơn Chấn", element: "Tho", mp: 14, cd: 2.6, duration: 0.45,
      timeline: [{ at: 0.10, atTarget: true, type: "circle", radius: 135, mult: 1.50, status: "slow", stacks: 1 }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "armorBreak", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Nện quyền chấn động mặt đất làm chậm địch.",
    },
    tt_2: {
      id: "tt_2", role: "TheTu", slot: 2, name: "Phá Không Quyền", element: "Kim", mp: 16, cd: 3.0, duration: 0.40,
      timeline: [{ at: 0.06, atTarget: false, type: "beam", length: 240, halfWidth: 44, mult: 1.65, status: "armorBreak", stacks: 2 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.15, desc: "Tung quyền kình xé gió xuyên phá giáp địch.",
    },
    tt_3: {
      id: "tt_3", role: "TheTu", slot: 3, name: "Kim Cương Toàn Phong", element: "Kim", mp: 16, cd: 2.5, duration: 0.45,
      timeline: [
        { at: 0.06, atTarget: false, type: "circle", radius: 120, mult: 0.85 },
        { at: 0.22, atTarget: false, type: "circle", radius: 125, mult: 0.85, selfBuff: "thorns" },
      ],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "weakness", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Xoay thân tung quyền phong hộ thể và phản sát thương.",
    },
    tt_4: {
      id: "tt_4", role: "TheTu", slot: 4, name: "Bất Diệt Kim Chung", element: "Tho", mp: 20, cd: 6.0, duration: 0.35,
      timeline: [{ at: 0.05, atTarget: false, type: "circle", radius: 115, mult: 0.90, selfBuff: "shield" }],
      runes: { hoa: { dmgPct: 0.25 }, loi: { extraStatus: "slow", stacks: 1 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.14, desc: "Ngưng tụ Kim Chung Hộ Thuẫn hấp thụ sát thương cực lớn.",
    },
    tt_5: {
      id: "tt_5", role: "TheTu", slot: 5, name: "Lôi Đình Hổ Khiếu", element: "Loi", mp: 24, cd: 4.9, duration: 0.50,
      timeline: [{ at: 0.08, atTarget: false, type: "circle", radius: 155, mult: 2.15, status: "paralyze", stacks: 3, selfBuff: "dragonMight" }],
      runes: { hoa: { dmgPct: 0.32 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.16, desc: "Hổ gầm lôi đình chấn choáng toàn bộ kẻ địch xung quanh.",
    },
    tt_6: {
      id: "tt_6", role: "TheTu", slot: 6, name: "Pháp Thiên Tượng Địa", element: "Tho", mp: 32, cd: 8.5, duration: 0.80,
      timeline: [
        { at: 0.15, atTarget: true, type: "circle", radius: 185, mult: 1.65, status: "armorBreak", stacks: 3 },
        { at: 0.45, atTarget: true, type: "circle", radius: 200, mult: 1.85, status: "paralyze", stacks: 3, selfBuff: "invincible" },
      ],
      runes: { hoa: { dmgPct: 0.35 }, loi: { extraStatus: "weakness", stacks: 3 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.18, desc: "Hóa thân cổ thần kim thân nghiền nát yêu ma!",
    },

    // ==================== LINH TU (SPIRIT / ARRAY CULTIVATOR) ====================
    lt_1: {
      id: "lt_1", role: "LinhTu", slot: 1, name: "Thanh Liên Vũ", element: "Moc", mp: 14, cd: 2.5, duration: 0.50,
      timeline: [{ at: 0.08, atTarget: true, type: "circle", radius: 125, mult: 1.45, status: "poison", stacks: 2, selfBuff: "regen" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "paralyze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Mưa cánh sen thanh linh gây độc cho địch và hồi huyết cho bản thân.",
    },
    lt_2: {
      id: "lt_2", role: "LinhTu", slot: 2, name: "Linh Quang Tiễn", element: "Moc", mp: 16, cd: 3.0, duration: 0.40,
      timeline: [{ at: 0.05, atTarget: false, type: "beam", length: 300, halfWidth: 32, mult: 1.65, status: "weakness", stacks: 1 }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "silence", stacks: 1 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.15, desc: "Phóng chùm linh quang truy kích làm suy yếu mục tiêu.",
    },
    lt_3: {
      id: "lt_3", role: "LinhTu", slot: 3, name: "Bích Thủy Ba", element: "Thuy", mp: 15, cd: 2.4, duration: 0.42,
      timeline: [{ at: 0.06, atTarget: false, type: "cone", radius: 140, spread: 1.8, mult: 1.55, status: "slow", stacks: 1, selfBuff: "regen" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "Sóng ngọc bích quét ngang làm chậm địch và hồi phục sinh lực.",
    },
    lt_4: {
      id: "lt_4", role: "LinhTu", slot: 4, name: "Bát Quái Linh Đăng", element: "Moc", mp: 22, cd: 6.2, duration: 0.35,
      timeline: [{ at: 0.05, atTarget: false, type: "ring", innerR: 20, outerR: 130, mult: 0.95, selfBuff: "haste" }],
      runes: { hoa: { dmgPct: 0.28 }, loi: { extraStatus: "poison", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.14, desc: "6 linh đăng xoay quanh hộ thân, tăng tốc Thần Hành.",
    },
    lt_5: {
      id: "lt_5", role: "LinhTu", slot: 5, name: "Cửu U Trói Buộc", element: "Thuy", mp: 24, cd: 4.8, duration: 0.55,
      timeline: [{ at: 0.10, atTarget: true, type: "circle", radius: 145, mult: 2.10, status: "freeze", stacks: 1 }],
      runes: { hoa: { dmgPct: 0.30 }, loi: { extraStatus: "paralyze", stacks: 2 }, toc: { cdrPct: 0.22 } },
      levelScale: 0.16, desc: "Lôi trận thanh ngọc đóng băng trói chân kẻ địch.",
    },
    lt_6: {
      id: "lt_6", role: "LinhTu", slot: 6, name: "Vạn Pháp Quy Nguyên", element: "HonNguyen", mp: 34, cd: 8.8, duration: 0.85,
      timeline: [
        { at: 0.12, atTarget: true, type: "circle", radius: 180, mult: 1.55, status: "poison", stacks: 3 },
        { at: 0.45, atTarget: true, type: "circle", radius: 195, mult: 1.95, status: "curse", stacks: 2, selfBuff: "regen" },
      ],
      runes: { hoa: { dmgPct: 0.35 }, loi: { extraStatus: "freeze", stacks: 1 }, toc: { cdrPct: 0.24 } },
      levelScale: 0.18, desc: "Mở đại trận thanh liên hủy diệt toàn khu vực và hồi sinh đồng đội!",
    },
  };

  // ==================== COMBO RESONANCE DETECTOR ====================
  // Casting specific 3-skill combos triggers an extra Elemental Resonance Explosion!
  const COMBO_RESONANCES = [
    { id: "res_sword_storm", name: "Thanh Vân Kiếm Trận Cộng Hưởng", seq: [1, 3, 5], bonusMult: 0.35, color: "#5ee8ff" },
    { id: "res_thunder_ult", name: "Cửu Tiêu Lôi Đình Cộng Hưởng",   seq: [4, 5, 6], bonusMult: 0.48, color: "#ffd45e" },
    { id: "res_pierce_rush", name: "Xuyên Vân Phá Giáp Liên Kích",    seq: [2, 1, 3], bonusMult: 0.30, color: "#cfa2ff" },
  ];

  class ComboResonanceEngine {
    constructor(windowMs = 6000) {
      this.windowMs = windowMs;
      this.recentSlots = []; // [{ slot, ts }]
    }

    recordCast(slotNum, nowMs = Date.now()) {
      this.recentSlots.push({ slot: slotNum, ts: nowMs });
      this.recentSlots = this.recentSlots.filter((e) => nowMs - e.ts <= this.windowMs).slice(-6);
      for (const r of COMBO_RESONANCES) {
        if (this.recentSlots.length < r.seq.length) continue;
        const tail = this.recentSlots.slice(-r.seq.length).map((e) => e.slot);
        if (tail.every((v, idx) => v === r.seq[idx])) {
          this.recentSlots.length = 0; // consume combo!
          return r;
        }
      }
      return null;
    }
  }

  function getSkillsForRole(roleId) {
    return Object.values(SKILL_DATABASE).filter((s) => s.role === roleId).sort((a, b) => a.slot - b.slot);
  }

  function computeEffectiveSkill(skillId, level = 1, runeId = "hoa") {
    const base = SKILL_DATABASE[skillId];
    if (!base) return null;
    const rMod = (base.runes && base.runes[runeId]) || {};
    const lvMul = 1 + Math.max(0, level - 1) * (base.levelScale || 0.14);
    const dmgMul = lvMul * (1 + (rMod.dmgPct || 0));
    const cd = Number(Math.max(0.6, base.cd * (1 - (rMod.cdrPct || 0))).toFixed(2));
    return {
      ...base,
      effectiveCd: cd,
      dmgMultiplier: Number(dmgMul.toFixed(3)),
      extraStatus: rMod.extraStatus || null,
      extraStacks: rMod.stacks || 0,
    };
  }

  return { SKILL_DATABASE, COMBO_RESONANCES, ComboResonanceEngine, getSkillsForRole, computeEffectiveSkill };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 26_sect_territory_war.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 26: SECT TERRITORY SIEGE WAR ENGINE (BANG CHIẾN CÔNG THÀNH)
// 6 Imperial Strongholds, Capture Rings, Banner Carriers, Dividends & MVP
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_TerritoryWar = (() => {
  const { clamp } = TVK_Math;

  const STRONGHOLDS = [
    { id: "sh_thanhvan",  name: "Thanh Vân Hoàng Môn",  x: 896,  y: 1380, radius: 130, dailyTax: 1200, buffDesc: "+10% Công Kích toàn Bang" },
    { id: "sh_ngoai",     name: "Bắc Quan Ngoại Thành", x: 896,  y: 520,  radius: 120, dailyTax: 850,  buffDesc: "+12% EXP Đánh Quái" },
    { id: "sh_huyentruc", name: "Huyền Trúc Trận Đàn",  x: 2680, y: 1250, radius: 125, dailyTax: 1100, buffDesc: "+15% Tốc Độ Cảm Khí" },
    { id: "sh_hanbang",   name: "Hàn Băng Tuyết Đài",   x: 2680, y: 490,  radius: 125, dailyTax: 1350, buffDesc: "+15% Phòng Thủ & Kháng Băng" },
    { id: "sh_xichdiem",  name: "Xích Diễm Ma Quan",    x: 896,  y: 2680, radius: 135, dailyTax: 1600, buffDesc: "+12% Bạo Kích & Hỏa Công" },
    { id: "sh_cuuthien",  name: "Cửu Thiên Chí Tôn Đỉnh",x: 2680, y: 2680, radius: 150, dailyTax: 2500, buffDesc: "+18% Toàn Thuộc Tính Hoàng Đế" },
  ];

  class TerritoryWarEngine {
    constructor(bus = null) {
      this.bus = bus;
      this.active = false;
      this.remainingSec = 0;
      this.strongholds = new Map();
      this.guildPoints = new Map();
      this.playerStats = new Map(); // playerId -> { name, guildId, kills, assists, captures, damage }
      this._initStrongholds();
    }

    _initStrongholds() {
      const defaultOwners = ["ThanhVan", "ThanhVan", "CuuU", "HuyenThien", "HuyetSat", null];
      STRONGHOLDS.forEach((sh, i) => {
        this.strongholds.set(sh.id, {
          ...sh,
          ownerGuild: defaultOwners[i],
          capturingGuild: null,
          progress: defaultOwners[i] ? 100 : 0, // 0..100
          contested: false,
        });
      });
    }

    startWar(durationSec = 900) {
      this.active = true;
      this.remainingSec = durationSec;
      this.guildPoints.clear();
      this.playerStats.clear();
      if (this.bus) this.bus.emit("war:started", { durationSec });
      return true;
    }

    endWar() {
      this.active = false;
      const rankings = this.getGuildRankings();
      const mvp = this.getMvpLeaderboard(1)[0] || null;
      const summary = { winnerGuild: rankings[0]?.guildId || null, rankings, mvp };
      if (this.bus) this.bus.emit("war:ended", summary);
      return summary;
    }

    recordCombatAction(playerId, name, guildId, { kills = 0, assists = 0, damage = 0 } = {}) {
      if (!this.playerStats.has(playerId)) {
        this.playerStats.set(playerId, { playerId, name, guildId, kills: 0, assists: 0, captures: 0, damage: 0 });
      }
      const p = this.playerStats.get(playerId);
      p.kills += kills;
      p.assists += assists;
      p.damage += damage;
      if (kills > 0 && guildId) {
        this.guildPoints.set(guildId, (this.guildPoints.get(guildId) || 0) + kills * 15);
      }
    }

    // Update capture progress based on all players standing inside Stronghold circles
    update(dt, players = []) {
      if (!this.active) return null;
      this.remainingSec = Math.max(0, this.remainingSec - dt);
      if (this.remainingSec <= 0) return this.endWar();

      for (const sh of this.strongholds.values()) {
        const guildCounts = new Map();
        for (const pl of players) {
          if (pl.dead || !pl.guildId) continue;
          if (Math.hypot(pl.x - sh.x, pl.y - sh.y) <= sh.radius) {
            guildCounts.set(pl.guildId, (guildCounts.get(pl.guildId) || 0) + 1);
          }
        }

        const presentGuilds = Array.from(guildCounts.entries()).sort((a, b) => b[1] - a[1]);
        if (presentGuilds.length === 0) {
          sh.contested = false;
        } else if (presentGuilds.length >= 2 && presentGuilds[0][1] === presentGuilds[1][1]) {
          sh.contested = true;
        } else {
          sh.contested = false;
          const [domGuild, count] = presentGuilds[0];
          const speed = (12 + Math.min(4, count - 1) * 5) * dt;
          if (sh.ownerGuild === domGuild) {
            sh.progress = Math.min(100, sh.progress + speed);
          } else {
            sh.progress -= speed;
            if (sh.progress <= 0) {
              sh.ownerGuild = domGuild;
              sh.progress = 100;
              this.guildPoints.set(domGuild, (this.guildPoints.get(domGuild) || 0) + 120);
              for (const pl of players) {
                if (!pl.dead && pl.guildId === domGuild && Math.hypot(pl.x - sh.x, pl.y - sh.y) <= sh.radius) {
                  this.recordCombatAction(pl.id, pl.name, domGuild, {});
                  this.playerStats.get(pl.id).captures++;
                }
              }
              if (this.bus) this.bus.emit("war:strongholdCaptured", { stronghold: sh.name, guildId: domGuild });
            }
          }
        }

        // Passive points per second for owned strongholds
        if (sh.ownerGuild) {
          this.guildPoints.set(sh.ownerGuild, (this.guildPoints.get(sh.ownerGuild) || 0) + 2.5 * dt);
        }
      }
      return { active: true, remainingSec: this.remainingSec };
    }

    getDailyDividendsForGuild(guildId) {
      let total = 0;
      const owned = [];
      for (const sh of this.strongholds.values()) {
        if (sh.ownerGuild === guildId) {
          total += sh.dailyTax;
          owned.push(sh.name);
        }
      }
      return { guildId, totalGold: total, ownedStrongholds: owned };
    }

    getGuildRankings() {
      return Array.from(this.guildPoints.entries())
        .map(([guildId, pts]) => ({ guildId, points: Math.round(pts) }))
        .sort((a, b) => b.points - a.points);
    }

    getMvpLeaderboard(limit = 10) {
      return Array.from(this.playerStats.values())
        .map((p) => ({ ...p, score: p.kills * 100 + p.captures * 150 + p.assists * 40 + Math.round(p.damage / 120) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
    }
  }

  return { STRONGHOLDS, TerritoryWarEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 27_housing_spirit_garden.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 27: PERSONAL CULTIVATION CAVE (ĐỘNG PHỦ) & 12-PLOT SPIRIT HERB GARDEN
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_SpiritCave = (() => {
  const { clamp } = TVK_Math;

  const CAVE_TIERS = [
    { level: 1, name: "Phàm Trần Thạch Động", qiBonusPct: 0.10, plots: 4,  upgradeCost: 300,  veinRatePerMin: 12 },
    { level: 2, name: "Thanh Vân Linh Động",  qiBonusPct: 0.22, plots: 6,  upgradeCost: 650,  veinRatePerMin: 24 },
    { level: 3, name: "Bát Quái Phúc Địa",    qiBonusPct: 0.36, plots: 8,  upgradeCost: 1300, veinRatePerMin: 42 },
    { level: 4, name: "Cửu Tiêu Tiên Phủ",    qiBonusPct: 0.55, plots: 10, upgradeCost: 2600, veinRatePerMin: 68 },
    { level: 5, name: "Hỗn Nguyên Đạo Cung",  qiBonusPct: 0.80, plots: 12, upgradeCost: 0,    veinRatePerMin: 110 },
  ];

  const HERB_SEEDS = [
    { id: "seed_linh",  name: "Thanh Vân Linh Thảo", growSec: 45,  cost: 25,  yieldMat: "herb_linh",  yieldQty: 3, rarity: 1 },
    { id: "seed_lotus", name: "Băng Tâm Liên Tử",    growSec: 90,  cost: 55,  yieldMat: "gift_lotus", yieldQty: 1, rarity: 3 },
    { id: "seed_tea",   name: "Tuyết Đỉnh Trà Mầm",  growSec: 75,  cost: 45,  yieldMat: "gift_tea",   yieldQty: 1, rarity: 2 },
    { id: "seed_flame", name: "Xích Diễm Long Quả",  growSec: 120, cost: 85,  yieldMat: "long_huyet", yieldQty: 1, rarity: 4 },
    { id: "seed_star",  name: "Cửu Diệp Tinh Chi",   growSec: 150, cost: 110, yieldMat: "tinh_thach", yieldQty: 2, rarity: 4 },
  ];

  class SpiritCaveEngine {
    constructor(state = {}) {
      this.caveLevel = clamp(state.caveLevel || 1, 1, CAVE_TIERS.length);
      this.spiritVeinPool = state.spiritVeinPool || 0;
      this.veinCap = 1200;
      this.plots = [];
      for (let i = 0; i < 12; i++) {
        this.plots.push(state.plots?.[i] || { idx: i, seedId: null, elapsed: 0, watered: false, ready: false });
      }
    }

    getTier() {
      return CAVE_TIERS[this.caveLevel - 1] || CAVE_TIERS[0];
    }

    upgradeCave(walletGold) {
      const cur = this.getTier();
      if (this.caveLevel >= CAVE_TIERS.length) return { ok: false, reason: "MAX_LEVEL" };
      if (walletGold < cur.upgradeCost) return { ok: false, reason: "LOW_GOLD", cost: cur.upgradeCost };
      this.caveLevel++;
      return { ok: true, costSpent: cur.upgradeCost, newTier: this.getTier() };
    }

    plant(plotIdx, seedId, walletGold) {
      const tier = this.getTier();
      if (plotIdx < 0 || plotIdx >= tier.plots) return { ok: false, reason: "PLOT_LOCKED" };
      const plot = this.plots[plotIdx];
      if (plot.seedId) return { ok: false, reason: "OCCUPIED" };
      const seed = HERB_SEEDS.find((s) => s.id === seedId);
      if (!seed) return { ok: false, reason: "INVALID_SEED" };
      if (walletGold < seed.cost) return { ok: false, reason: "LOW_GOLD", cost: seed.cost };

      plot.seedId = seed.id;
      plot.elapsed = 0;
      plot.watered = false;
      plot.ready = false;
      return { ok: true, costSpent: seed.cost, seed };
    }

    waterPlot(plotIdx) {
      const plot = this.plots[plotIdx];
      if (!plot || !plot.seedId || plot.watered) return false;
      plot.watered = true;
      return true;
    }

    harvest(plotIdx) {
      const plot = this.plots[plotIdx];
      if (!plot || !plot.seedId || !plot.ready) return { ok: false, reason: "NOT_READY" };
      const seed = HERB_SEEDS.find((s) => s.id === plot.seedId);
      const bonusQty = plot.watered ? 1 : 0;
      plot.seedId = null;
      plot.elapsed = 0;
      plot.watered = false;
      plot.ready = false;
      return { ok: true, material: seed.yieldMat, qty: seed.yieldQty + bonusQty, herbName: seed.name };
    }

    collectSpiritVein() {
      const amt = Math.floor(this.spiritVeinPool);
      this.spiritVeinPool -= amt;
      return amt;
    }

    update(dt) {
      const tier = this.getTier();
      this.spiritVeinPool = Math.min(this.veinCap, this.spiritVeinPool + (tier.veinRatePerMin / 60) * dt);

      const newlyReady = [];
      for (let i = 0; i < tier.plots; i++) {
        const p = this.plots[i];
        if (!p.seedId || p.ready) continue;
        const seed = HERB_SEEDS.find((s) => s.id === p.seedId);
        if (!seed) continue;
        const speedMul = p.watered ? 1.45 : 1.0;
        p.elapsed += dt * speedMul;
        if (p.elapsed >= seed.growSec) {
          p.elapsed = seed.growSec;
          p.ready = true;
          newlyReady.push({ plotIdx: i, seed });
        }
      }
      return newlyReady;
    }

    getStatus() {
      const tier = this.getTier();
      return {
        tier,
        spiritVeinGold: Math.floor(this.spiritVeinPool),
        activePlots: this.plots.slice(0, tier.plots).map((p) => {
          const s = p.seedId ? HERB_SEEDS.find((x) => x.id === p.seedId) : null;
          return {
            idx: p.idx,
            herbName: s ? s.name : null,
            progressPct: s ? Math.min(100, Math.round((p.elapsed / s.growSec) * 100)) : 0,
            watered: p.watered,
            ready: p.ready,
          };
        }),
      };
    }
  }

  return { CAVE_TIERS, HERB_SEEDS, SpiritCaveEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 28_crafting_talisman_runes.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 28: TAOIST TALISMAN CRAFTING, GEM SOCKETING & RUNE SYNTHESIS ENGINE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Crafting = (() => {
  const { PRNG, clamp } = TVK_Math;

  const TALISMAN_CATALOG = [
    { id: "tal_thunder",  name: "Lôi Kiếm Phù",       cost: 55,  effect: "aoe_dmg",   power: 2.1,  radius: 160, desc: "Phóng Thiên Lôi diện rộng gây 210% ATK & +2 Tê Liệt." },
    { id: "tal_shield",   name: "Kim Quang Hộ Thân Phù", cost: 65, effect: "shield",  power: 0.45, duration: 8, desc: "Tạo lớp thuẫn hấp thụ 45% Huyết Khí tối đa trong 8s." },
    { id: "tal_haste",    name: "Thần Hành Thiên Lý Phù", cost: 45, effect: "haste",  power: 0.40, duration: 10, desc: "Tăng +40% Tốc Độ di chuyển trong 10 giây." },
    { id: "tal_stealth",  name: "Ẩn Thân Huyễn Ảnh Phù", cost: 75, effect: "stealth", power: 0.35, duration: 7,  desc: "Ẩn thân tăng +35% Né Tránh, đòn tiếp theo chắc chắn Bạo Kích." },
    { id: "tal_cleanse",  name: "Thanh Tâm Giải Độc Phù",cost: 50, effect: "cleanse", power: 1.0,  duration: 0,  desc: "Xóa sạch toàn bộ trạng thái bất lợi & hồi 20% HP." },
    { id: "tal_trib",     name: "Độ Kiếp Hộ Tâm Phù",  cost: 180, effect: "trib_up",  power: 0.25, duration: 0,  desc: "Tăng +25% tỷ lệ thành công khi Độ Kiếp Đột Phá." },
    { id: "tal_berserk",  name: "Huyết Sát Cuồng Bạo Phù",cost: 95, effect: "berserk",power: 0.35, duration: 9,  desc: "Tăng +35% Công Kích & +15% Bạo Kích trong 9 giây." },
    { id: "tal_teleport", name: "Hồi Thành Truyền Tống Phù",cost: 30, effect: "recall", power: 1.0, duration: 0,  desc: "Đưa đạo hữu quay về Thanh Vân Hoàng Thành ngay lập tức." },
  ];

  const SPIRIT_GEMS = [
    { id: "gem_kim",   name: "Kim Cương Bảo Thạch",  stat: "atk",          baseVal: 18, color: "#ffd45e" },
    { id: "gem_huyet", name: "Huyết Long Ngọc",      stat: "maxHp",        baseVal: 165,color: "#ff5560" },
    { id: "gem_loi",   name: "Cửu Tiêu Lôi Châu",    stat: "critRate",     baseVal: 0.025, color: "#cfa2ff" },
    { id: "gem_bang",  name: "Hàn Băng Tinh Thạch",  stat: "def",          baseVal: 14, color: "#5ee8ff" },
    { id: "gem_moc",   name: "Thanh Liên Sinh Ngọc", stat: "lifesteal",    baseVal: 0.012, color: "#52e89d" },
    { id: "gem_hon",   name: "Hỗn Nguyên Đạo Tinh",  stat: "critDmg",      baseVal: 0.09, color: "#ff8c42" },
  ];

  // Gem Synthesis: 3 Gems of Tier N -> 1 Gem of Tier N+1 (up to Tier 10!)
  class GemSocketEngine {
    constructor() {
      this.gemBag = new Map(); // "gem_kim:1" -> count
      this.socketsBySlot = new Map(); // equipSlot -> [ { gemId, tier } | null ] (up to 4 sockets)
    }

    _k(gemId, tier) { return `${gemId}:${tier}`; }

    addGem(gemId, tier = 1, qty = 1) {
      const k = this._k(gemId, clamp(tier, 1, 10));
      this.gemBag.set(k, (this.gemBag.get(k) || 0) + qty);
      return this.gemBag.get(k);
    }

    getGemCount(gemId, tier = 1) {
      return this.gemBag.get(this._k(gemId, tier)) || 0;
    }

    synthesize(gemId, tier = 1) {
      if (tier >= 10) return { ok: false, reason: "MAX_TIER" };
      const k = this._k(gemId, tier);
      const count = this.gemBag.get(k) || 0;
      if (count < 3) return { ok: false, reason: "NEED_3_GEMS", have: count };
      this.gemBag.set(k, count - 3);
      const nextTier = tier + 1;
      this.addGem(gemId, nextTier, 1);
      return { ok: true, gemId, newTier: nextTier };
    }

    socketGem(equipSlot, socketIdx, gemId, tier = 1) {
      if (socketIdx < 0 || socketIdx >= 4) return { ok: false, reason: "INVALID_SOCKET" };
      const k = this._k(gemId, tier);
      if ((this.gemBag.get(k) || 0) <= 0) return { ok: false, reason: "NO_GEM" };
      if (!this.socketsBySlot.has(equipSlot)) this.socketsBySlot.set(equipSlot, [null, null, null, null]);
      const arr = this.socketsBySlot.get(equipSlot);
      // Return previous gem to bag
      if (arr[socketIdx]) this.addGem(arr[socketIdx].gemId, arr[socketIdx].tier, 1);
      this.gemBag.set(k, this.gemBag.get(k) - 1);
      arr[socketIdx] = { gemId, tier };
      return { ok: true, sockets: arr };
    }

    applyToStatSheet(statSheet) {
      statSheet.removeBySource("spirit_gems");
      for (const arr of this.socketsBySlot.values()) {
        for (const s of arr) {
          if (!s) continue;
          const def = SPIRIT_GEMS.find((g) => g.id === s.gemId);
          if (!def) continue;
          const val = def.baseVal * Math.pow(1.48, s.tier - 1);
          statSheet.addModifier({ stat: def.stat, type: "flat", value: val, source: "spirit_gems" });
        }
      }
    }
  }

  // ==================== SOUL INFUSION FOR MYTHIC WEAPONS (CHÚ HỒN THẦN BINH) ====================
  class SoulInfusionForge {
    constructor(seed = 31415) {
      this.rng = new PRNG(seed);
    }

    infuse(item, soulEssenceCount) {
      if (!item || item.kind !== "equip") return { ok: false, reason: "NOT_EQUIP" };
      const curLv = item.soulLevel || 0;
      if (curLv >= 10) return { ok: false, reason: "MAX_SOUL" };
      const cost = 2 + curLv * 2;
      if (soulEssenceCount < cost) return { ok: false, reason: "LOW_ESSENCE", cost };
      item.soulLevel = curLv + 1;
      item.atk = Math.round((item.atk || 0) * 1.07 + 8);
      item.hp = Math.round((item.hp || 0) * 1.05 + 35);
      return { ok: true, soulLevel: item.soulLevel, costSpent: cost, item };
    }
  }

  return { TALISMAN_CATALOG, SPIRIT_GEMS, GemSocketEngine, SoulInfusionForge };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 29_world_npc_scheduler_weather.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 29: LIVING WORLD NPC DAILY SCHEDULES, WEATHER MODIFIERS & BOUNTY BOARD
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_LivingWorld = (() => {
  const { PRNG } = TVK_Math;

  // Each core NPC follows a daily 24-hour routine across Thanh Vân Hoàng Thành!
  const NPC_SCHEDULES = {
    tanmoc: [
      { from: 5,  to: 11, loc: "Quảng Trường Mộc Nhân", x: 760, y: 1300, activity: "Chỉ điểm đệ tử luyện kiếm", mood: "nghiêm nghị" },
      { from: 11, to: 16, loc: "Trà Đình Thanh Vân",    x: 820, y: 1360, activity: "Thưởng Trà Thanh Vân Tuyết", mood: "thư thái" },
      { from: 16, to: 21, loc: "Đài Bát Quái Hoàng Thành", x: 896, y: 1390, activity: "Tọa thiền dưỡng kiếm ý", mood: "trầm mặc" },
      { from: 21, to: 29, loc: "Cổng Bắc Thanh Vân",    x: 896, y: 1210, activity: "Canh gác vết nứt phong ấn (Mở đối thoại đêm!)", mood: "cảnh giác", secretNightTalk: true },
    ],
    vanbao: [
      { from: 6,  to: 18, loc: "Lầu Vạn Bảo Các",       x: 670, y: 1470, activity: "Tiếp đón thương khách & đấu giá", mood: "ân cần" },
      { from: 18, to: 22, loc: "Cầu Đá Suối Ngọc",      x: 860, y: 1180, activity: "Ngắm trăng nhớ Hàn Băng Cổ Cung", mood: "ưu tư", secretNightTalk: true },
      { from: 22, to: 30, loc: "Hậu Viện Vạn Bảo Các",  x: 640, y: 1490, activity: "Kiểm kê linh dược & cổ cầm", mood: "tĩnh lặng" },
    ],
    thienco: [
      { from: 0,  to: 8,  loc: "Tinh Bàn Quan Thiên Đài", x: 1040, y: 1290, activity: "Chiêm tinh đo lường vận mệnh Cửu Thiên", mood: "thần bí", secretNightTalk: true },
      { from: 8,  to: 18, loc: "Truyền Tống Trận Trung Tâm", x: 1020, y: 1360, activity: "Duy trì kết giới 4 Đại Lục", mood: "điềm đạm" },
      { from: 18, to: 24, loc: "Thiên Cơ Lầu",          x: 1060, y: 1280, activity: "Bấm quẻ Thiên Cơ Bất Khả Lộ", mood: "thâm trầm" },
    ],
    vodai: [
      { from: 6,  to: 19, loc: "Võ Đài Huyết Chiến",    x: 1130, y: 1470, activity: "Giám sát tỷ võ & khiêu chiến PK", mood: "hào sảng" },
      { from: 19, to: 30, loc: "Tửu Quán Long Thương",   x: 1100, y: 1420, activity: "Uống Huyết Long Liệt Tửu bàn chuyện trảm Long", mood: "phóng khoáng", secretNightTalk: true },
    ],
  };

  class NpcScheduleEngine {
    constructor() {
      this.schedules = NPC_SCHEDULES;
    }

    getNpcSlotAtHour(npcId, hour0to24) {
      const list = this.schedules[npcId];
      if (!list) return null;
      const h = ((hour0to24 % 24) + 24) % 24;
      for (const s of list) {
        if ((h >= s.from && h < s.to) || (h + 24 >= s.from && h + 24 < s.to)) {
          return s;
        }
      }
      return list[0];
    }

    getAllNpcPositions(hour0to24) {
      const out = {};
      for (const npcId of Object.keys(this.schedules)) {
        out[npcId] = this.getNpcSlotAtHour(npcId, hour0to24);
      }
      return out;
    }
  }

  // ==================== WEATHER COMBAT ELEMENT INTERACTION ====================
  const WEATHER_COMBAT_MODS = {
    clear:   { Kim: 1.0,  Moc: 1.05, Thuy: 1.0,  Hoa: 1.05, Tho: 1.0,  Loi: 1.0 },
    sakura:  { Kim: 1.05, Moc: 1.18, Thuy: 1.05, Hoa: 1.0,  Tho: 1.0,  Loi: 1.05 },
    storm:   { Kim: 1.12, Moc: 1.0,  Thuy: 1.15, Hoa: 0.85, Tho: 1.0,  Loi: 1.28 },
    frost:   { Kim: 1.05, Moc: 0.90, Thuy: 1.25, Hoa: 0.82, Tho: 1.05, Loi: 1.05 },
    eclipse: { Kim: 1.15, Moc: 1.10, Thuy: 1.10, Hoa: 1.22, Tho: 1.10, Loi: 1.22, HonNguyen: 1.35 },
  };

  function getWeatherElementMultiplier(weatherId, element) {
    const table = WEATHER_COMBAT_MODS[weatherId] || WEATHER_COMBAT_MODS.clear;
    return table[element] || 1.0;
  }

  // ==================== DYNAMIC DAILY BOUNTY BOARD ====================
  class BountyBoardEngine {
    constructor(seed = 2026) {
      this.rng = new PRNG(seed);
      this.bounties = [];
      this.refresh(100);
    }

    refresh(playerLevel = 100) {
      const templates = [
        { title: "Truy Nã Lang Vương Ngoại Thành", targetType: "kill", need: 8,  baseGold: 320, baseExp: 380, rank: "B" },
        { title: "Thanh Tẩy Ma Khí Trúc Lâm",      targetType: "kill", need: 12, baseGold: 480, baseExp: 560, rank: "A" },
        { title: "Tầm Bảo Rương Cổ Đại Lục",       targetType: "chest",need: 3,  baseGold: 520, baseExp: 500, rank: "A" },
        { title: "Chinh Phạt Thủ Lĩnh Khu Vực",    targetType: "boss", need: 1,  baseGold: 780, baseExp: 880, rank: "S" },
        { title: "Hiệp Lực Trảm Cổ Long",          targetType: "worldboss_dmg", need: 4000, baseGold: 1350, baseExp: 1600, rank: "SS" },
      ];
      const scale = 1 + Math.max(0, playerLevel - 100) * 0.015;
      this.bounties = this.rng.shuffle(templates).slice(0, 4).map((t, i) => ({
        id: `bty_${Date.now()}_${i}`,
        ...t,
        rewardGold: Math.round(t.baseGold * scale),
        rewardExp: Math.round(t.baseExp * scale),
        progress: 0,
        accepted: false,
        claimed: false,
      }));
      return this.bounties;
    }

    accept(bountyId) {
      const b = this.bounties.find((x) => x.id === bountyId);
      if (!b || b.accepted) return false;
      b.accepted = true;
      return true;
    }

    reportProgress(eventType, amount = 1) {
      const ready = [];
      for (const b of this.bounties) {
        if (!b.accepted || b.claimed || b.targetType !== eventType) continue;
        b.progress = Math.min(b.need, b.progress + amount);
        if (b.progress >= b.need) ready.push(b);
      }
      return ready;
    }

    claim(bountyId) {
      const b = this.bounties.find((x) => x.id === bountyId);
      if (!b || !b.accepted || b.claimed || b.progress < b.need) return { ok: false };
      b.claimed = true;
      return { ok: true, gold: b.rewardGold, exp: b.rewardExp };
    }
  }

  return { NPC_SCHEDULES, WEATHER_COMBAT_MODS, NpcScheduleEngine, getWeatherElementMultiplier, BountyBoardEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 30_novel_engine_bridge.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 30: 1,000-CHAPTER XIANXIA NOVEL READER ENGINE & READING REWARDS
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_NovelEngine = (() => {
  const { clamp } = TVK_Math;

  class NovelReaderEngine {
    constructor(novelSource = null) {
      this.source = novelSource; // TVK_NOVEL_1000 or custom provider
      this.currentChapter = 1;
      this.readChapters = new Set();
      this.bookmarks = new Set();
      this.claimedMilestones = new Set();
      this.milestones = [
        { count: 1,   title: "Sơ Đọc Tiên Kinh",     atk: 5,   gold: 80 },
        { count: 10,  title: "Thấu Hiểu Thanh Vân",  atk: 15,  gold: 250 },
        { count: 50,  title: "Bác Học Tu Chân",      atk: 35,  gold: 650 },
        { count: 100, title: "Ngộ Đạo Bách Chương",  atk: 65,  gold: 1400 },
        { count: 300, title: "Cổ Kim Thông Hiểu",    atk: 120, gold: 3200 },
        { count: 1000,title: "Cửu Thiên Đạo Tổ",     atk: 260, gold: 9999 },
      ];
    }

    attachSource(src) {
      this.source = src;
    }

    getTotalChapters() {
      return this.source ? this.source.totalChapters : 1000;
    }

    openChapter(chapterNum) {
      const ch = clamp(Math.floor(chapterNum), 1, this.getTotalChapters());
      this.currentChapter = ch;
      this.readChapters.add(ch);
      const data = this.source && typeof this.source.getChapter === "function"
        ? this.source.getChapter(ch)
        : { number: ch, title: `Chương ${ch}`, volume: Math.ceil(ch / 100), paragraphs: [] };
      const newlyClaimed = this._checkMilestones();
      return { chapter: data, newlyClaimed };
    }

    next() { return this.openChapter(this.currentChapter + 1); }
    prev() { return this.openChapter(this.currentChapter - 1); }

    toggleBookmark(ch = this.currentChapter) {
      if (this.bookmarks.has(ch)) { this.bookmarks.delete(ch); return false; }
      this.bookmarks.add(ch);
      return true;
    }

    searchTitles(keyword, limit = 25) {
      if (!this.source || typeof this.source.search !== "function") return [];
      return this.source.search(keyword, limit);
    }

    _checkMilestones() {
      const got = [];
      for (const m of this.milestones) {
        if (this.claimedMilestones.has(m.count)) continue;
        if (this.readChapters.size >= m.count) {
          this.claimedMilestones.add(m.count);
          got.push(m);
        }
      }
      return got;
    }

    getReadingStats() {
      return {
        currentChapter: this.currentChapter,
        readCount: this.readChapters.size,
        totalChapters: this.getTotalChapters(),
        bookmarks: Array.from(this.bookmarks).sort((a, b) => a - b),
        progressPct: Number(((this.readChapters.size / this.getTotalChapters()) * 100).toFixed(2)),
      };
    }
  }

  return { NovelReaderEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 31_world_lore_encounters.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 31: 40 OPEN-WORLD KỲ NGỘ (DESTINY ENCOUNTERS) & KARMA DIRECTOR
// Interactive branching world events triggered while exploring the 4 Realms
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Encounters = (() => {
  const { PRNG } = TVK_Math;

  const DESTINY_EVENTS = [
    {
      id: "enc_01", biome: 0, title: "Lão Ăn Mày Trước Cổng Vạn Bảo Các",
      prompt: "Một lão đạo sĩ áo rách ngồi cạnh đèn đá, xin bạn một chén Trà Thanh Vân để giải hàn.",
      choices: [
        { text: "Tặng trà và 30 Linh Thạch", costGold: 30, reward: { exp: 220, atk: 4, affinity: { npc: "tanmoc", pts: 8 } }, outcome: "Lão cười khà khà, vạch một đường kiếm khí lên đất giúp bạn ngộ ra 1 tia kiếm ý (+4 ATK)!" },
        { text: "Bỏ qua đi thẳng", costGold: 0, reward: { exp: 20 }, outcome: "Bạn quay bước đi, chỉ nghe tiếng thở dài vọng theo trong gió." },
      ],
    },
    {
      id: "enc_02", biome: 1, title: "Gốc Đào Cổ Khắc Kiếm Quyết",
      prompt: "Dưới gốc đào cổ ngoài thành, bạn thấy ba nét kiếm chém sâu vào thân cây tỏa ánh lam mờ ảo.",
      choices: [
        { text: "Ngồi xuống cảm ngộ kiếm ý", reward: { qi: 12, exp: 180, atk: 3 }, outcome: "Một luồng kiếm khí mát lạnh nhập vào kinh mạch (+12 Chu Thiên, +3 ATK)!" },
        { text: "Cạo lớp rêu tìm bảo vật giấu kín", reward: { gold: 140 }, outcome: "Bạn nhặt được túi linh thạch cũ của tán tu để lại (+140◈)." },
      ],
    },
    {
      id: "enc_03", biome: 1, title: "Thương Đội Bị Ma Lang Vây Khốn",
      prompt: "Xe chở linh dược của Vạn Bảo Các bị gãy bánh giữa đường, bầy Ma Lang đang kéo tới!",
      choices: [
        { text: "Rút kiếm hộ tống thương đội về thành", reward: { gold: 180, exp: 240, affinity: { npc: "vanbao", pts: 12 } }, outcome: "Tô Vân Ninh đích thân cảm tạ bạn (+12♥ Hảo Cảm, +180◈)!" },
        { text: "Nhặt nhanh bình đan dược rơi rồi rút lui", reward: { gold: 90 }, outcome: "Bạn thu được ít linh thạch nhưng mất duyên với Vạn Bảo Các." },
      ],
    },
    {
      id: "enc_04", biome: 2, title: "Hồ Ly Trắng Mắc Bẫy Trúc Lâm",
      prompt: "Một con Linh Hồ trắng nhỏ bị kẹt chân trong lưới trận pháp cổ giữa rừng trúc.",
      choices: [
        { text: "Phá lưới cứu Linh Hồ và băng bó", reward: { exp: 260, hp: 45, affinity: { npc: "vanbao", pts: 10 } }, outcome: "Linh Hồ cúi đầu tạ ơn, để lại một viên nội đan thanh khiết (+45 HP vĩnh viễn)!" },
        { text: "Thu lấy lưới trận pháp cổ đem bán", reward: { gold: 160 }, outcome: "Bạn bán được mảnh lưới cũ nhưng cảm thấy sát khí nhẹ quanh thân." },
      ],
    },
    {
      id: "enc_05", biome: 2, title: "Bàn Cờ Tiên Nhân Giữa Rừng Trúc",
      prompt: "Trên phiến đá xanh phủ sương có một ván cờ vây dở dang, quân cờ trắng đen tỏa linh quang.",
      choices: [
        { text: "Đặt một nước cờ phá thế trận", reward: { qi: 18, exp: 310, affinity: { npc: "thienco", pts: 12 } }, outcome: "Ván cờ bùng sáng! Thiên Cơ Lão Nhân truyền âm khen ngợi (+12♥, +18 Chu Thiên)!" },
        { text: "Quan sát từ xa ghi nhớ thế trận", reward: { exp: 160, def: 4 }, outcome: "Tâm cảnh thêm vững vàng (+4 Phòng Thủ)." },
      ],
    },
    {
      id: "enc_06", biome: 3, title: "Hàn Băng Cổ Bi Bị Phong Ấn",
      prompt: "Giữa thung lũng tuyết rơi, một tấm bia băng khắc chữ cổ của Hàn Băng Cổ Cung đang rung chuyển.",
      choices: [
        { text: "Truyền Chân Nguyên giữ vững bia băng", reward: { hp: 80, exp: 380, affinity: { npc: "vanbao", pts: 15 } }, outcome: "Hàn khí dịu lại, ký ức Cổ Cung hiện lên (+80 HP vĩnh viễn, +15♥ Tô Vân Ninh)!" },
        { text: "Dùng binh khí chém vỡ lấy Băng Tinh", reward: { gold: 320, atk: 5 }, outcome: "Bạn thu được khối Băng Tinh quý giá (+320◈, +5 ATK)." },
      ],
    },
    {
      id: "enc_07", biome: 3, title: "Tàn Hồn Kiếm Khách Tuyết Sơn",
      prompt: "Một bóng áo trắng mờ ảo giữa cơn bão tuyết mời bạn tiếp ba chiêu kiếm của ông ta.",
      choices: [
        { text: "Chấp nhận tỷ thí ba chiêu!", reward: { atk: 10, exp: 420, affinity: { npc: "tanmoc", pts: 12 } }, outcome: "Ba chiêu giao phong sáng rực cả thung lũng! Kiếm ý đại tiến (+10 ATK)!" },
        { text: "Kính lễ bái biệt tiền bối", reward: { qi: 15, exp: 190 }, outcome: "Tiền bối gật đầu ban cho một luồng linh khí tinh thuần." },
      ],
    },
    {
      id: "enc_08", biome: 4, title: "Lò Luyện Đan Cổ Bên Bờ Dung Nham",
      prompt: "Một chiếc đỉnh đồng ba chân vẫn đang bốc khói tím giữa biển dung nham Xích Diễm.",
      choices: [
        { text: "Mở nắp đỉnh lấy linh đan", reward: { atk: 12, hp: 60, exp: 460 }, outcome: "Một viên Xích Diễm Bảo Đan bay vào tay bạn (+12 ATK, +60 HP)!" },
        { text: "Thu thập Hỏa Tinh xung quanh đỉnh", reward: { gold: 420 }, outcome: "Bạn gom được lượng lớn Hỏa Tinh (+420◈)." },
      ],
    },
    {
      id: "enc_09", biome: 4, title: "Chiến Thư Của Ma Tướng Huyết Sát",
      prompt: "Một lá chiến thư đỏ rực cắm trên thanh hắc thương chắn ngang cầu rồng Xích Diễm.",
      choices: [
        { text: "Xé chiến thư nghênh chiến trực diện!", reward: { atk: 14, exp: 520, affinity: { npc: "vodai", pts: 15 } }, outcome: "Võ Đài Sứ Long Thương nghe tin vô cùng phấn khích (+15♥, +14 ATK)!" },
        { text: "Ghi chép trận đồ ma quân gửi về Hoàng Thành", reward: { gold: 340, exp: 280 }, outcome: "Hoàng Thành ban thưởng công trạng trinh sát (+340◈)." },
      ],
    },
    {
      id: "enc_10", biome: 5, title: "Vảy Rồng Hỗn Nguyên Rơi Từ Cửu Thiên",
      prompt: "Một mảnh long lân tím vàng rực sáng đang lơ lửng bên lan can Cung Điện Bạch Ngọc.",
      choices: [
        { text: "Luyện hóa Long Lân vào Đan Điền", reward: { atk: 20, hp: 140, exp: 750 }, outcome: "Long lực cuộn trào khắp kinh mạch! Thực lực tăng vọt (+20 ATK, +140 HP)!" },
        { text: "Dâng mảnh Long Lân cho Thiên Cơ Lão Nhân", reward: { gold: 650, affinity: { npc: "thienco", pts: 20 } }, outcome: "Thiên Cơ Lão Nhân tìm ra nhược điểm Cổ Long (+20♥, +650◈)!" },
      ],
    },
    {
      id: "enc_11", biome: 0, title: "Khúc Sáo Đêm Trên Cầu Đá",
      prompt: "Tiếng sáo trúc thanh tao vang lên dưới ánh trăng tại Hoàng Thành, khiến linh khí xung quanh dịu lại.",
      choices: [
        { text: "Ngồi nghe hết khúc sáo và điều tức", reward: { qi: 16, exp: 160 }, outcome: "Tâm thần thanh tĩnh, Chu Thiên vận chuyển tự nhiên (+16 Chu Thiên)." },
        { text: "Hòa kiếm vũ theo tiếng sáo", reward: { atk: 6, exp: 210 }, outcome: "Nhạc và kiếm hòa làm một, chiêu thức thêm linh hoạt (+6 ATK)." },
      ],
    },
    {
      id: "enc_12", biome: 1, title: "Dược Sư Lạc Đường",
      prompt: "Một đệ tử Dược Vương Cốc đang tìm Thanh Vân Linh Thảo trước khi trời tối.",
      choices: [
        { text: "Chia sẻ bản đồ & dẫn đường về thành", reward: { gold: 150, hp: 40, exp: 200 }, outcome: "Dược sư tặng bạn 1 bình linh dịch dưỡng thể (+40 HP, +150◈)." },
        { text: "Trao đổi dược liệu lấy Linh Thạch", reward: { gold: 240 }, outcome: "Giao dịch song phương vui vẻ (+240◈)." },
      ],
    },
    {
      id: "enc_13", biome: 2, title: "Suối Linh Tuyền Ẩn Sau Thác Nước",
      prompt: "Đằng sau màn sương rừng trúc là một hồ nước xanh ngọc tỏa hơi ấm kỳ lạ.",
      choices: [
        { text: "Ngâm mình tẩy tủy kinh mạch", reward: { hp: 90, def: 6, qi: 14 }, outcome: "Tạp chất trong cơ thể tan biến (+90 HP, +6 DEF, +14 Chu Thiên)!" },
        { text: "Đựng nước Linh Tuyền mang đi bán", reward: { gold: 280 }, outcome: "Vạn Bảo Các thu mua giá cao (+280◈)." },
      ],
    },
    {
      id: "enc_14", biome: 3, title: "Băng Liên Nghìn Năm Nở Rộ",
      prompt: "Đúng lúc tuyết ngừng rơi, một đóa Băng Tâm Liên khổng lồ hé nở trên mỏm đá cheo leo.",
      choices: [
        { text: "Dùng Thân Pháp hái nguyên vẹn tặng Tô Vân Ninh", reward: { exp: 360, affinity: { npc: "vanbao", pts: 22 } }, outcome: "Tô Vân Ninh xúc động vô cùng (+22♥ Hảo Cảm)!" },
        { text: "Hấp thụ hàn khí trực tiếp từ nhụy sen", reward: { atk: 9, hp: 70 }, outcome: "Chân nguyên trở nên tinh thuần (+9 ATK, +70 HP)." },
      ],
    },
    {
      id: "enc_15", biome: 4, title: "Huyết Tế Cổ Trận Chưa Hoàn Thành",
      prompt: "Bọn ma tu đang vẽ dở một đại trận hút linh mạch giữa hẻm núi dung nham.",
      choices: [
        { text: "Đánh sập trận nhãn ngay lập tức!", reward: { gold: 380, exp: 480, affinity: { npc: "vodai", pts: 14 } }, outcome: "Ma trận sụp đổ! Danh tiếng chính đạo vang xa (+14♥ Long Thương, +380◈)!" },
        { text: "Hấp thụ ngược linh khí trong trận đồ", reward: { atk: 15, qi: 20 }, outcome: "Lực lượng tăng mạnh (+15 ATK, +20 Chu Thiên)!" },
      ],
    },
    {
      id: "enc_16", biome: 5, title: "Chiếc Gương Chiếu Quá Khứ Tam Giới",
      prompt: "Mặt gương bạch ngọc trên Thượng Giới phản chiếu trận đại chiến 300 năm trước.",
      choices: [
        { text: "Quan sát kiếm pháp năm xưa của Lạc Vô Trần", reward: { atk: 18, exp: 640, affinity: { npc: "tanmoc", pts: 18 } }, outcome: "Bạn lĩnh ngộ tuyệt học thất truyền (+18 ATK, +18♥ Lạc Vô Trần)!" },
        { text: "Tìm sơ hở của Cổ Long Hỗn Nguyên", reward: { exp: 680, hp: 120, affinity: { npc: "thienco", pts: 16 } }, outcome: "Bạn thấu hiểu quỹ đạo công kích của Cổ Long (+120 HP, +16♥)!" },
      ],
    },
  ];

  class DestinyEncounterDirector {
    constructor(seed = 2026) {
      this.rng = new PRNG(seed);
      this.cooldownSec = 45;
      this.completedIds = new Set();
      this.activeEncounter = null;
      this.history = [];
    }

    triggerForBiome(biomeId) {
      const pool = DESTINY_EVENTS.filter((e) => e.biome === biomeId);
      const chosen = pool.length ? this.rng.pick(pool) : this.rng.pick(DESTINY_EVENTS);
      this.activeEncounter = { ...chosen, triggeredAt: Date.now() };
      return this.activeEncounter;
    }

    resolveChoice(choiceIndex, walletGold = 9999) {
      if (!this.activeEncounter) return { ok: false, reason: "NO_ACTIVE_ENCOUNTER" };
      const ch = this.activeEncounter.choices[choiceIndex];
      if (!ch) return { ok: false, reason: "INVALID_CHOICE" };
      if (ch.costGold && walletGold < ch.costGold) return { ok: false, reason: "LOW_GOLD", cost: ch.costGold };

      const enc = this.activeEncounter;
      this.completedIds.add(enc.id);
      this.history.push({ id: enc.id, title: enc.title, choice: ch.text, ts: Date.now() });
      this.activeEncounter = null;
      return { ok: true, costSpent: ch.costGold || 0, reward: ch.reward || {}, outcome: ch.outcome };
    }

    update(dt, biomeId) {
      if (this.activeEncounter) return null;
      this.cooldownSec -= dt;
      if (this.cooldownSec <= 0) {
        this.cooldownSec = 75 + this.rng.range(0, 60);
        return this.triggerForBiome(biomeId);
      }
      return null;
    }
  }

  return { DESTINY_EVENTS, DestinyEncounterDirector };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 32_animation_rig_procedural.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 32: PROCEDURAL 2D RIG SPRING SOLVER & SCRIPTED CUTSCENE DIRECTOR
// Smooth breathing/stride/weapon spring physics & 5 Chapter Opening Cutscenes
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Cinematics = (() => {
  const { Vec2, clamp, lerp, Easing } = TVK_Math;

  // ==================== SPRING-DAMPER 2D MOTION RIG ====================
  class SpringValue {
    constructor(initial = 0, stiffness = 180, damping = 16) {
      this.value = initial;
      this.target = initial;
      this.velocity = 0;
      this.stiffness = stiffness;
      this.damping = damping;
    }

    impulse(v) { this.velocity += v; }

    update(dt) {
      const force = (this.target - this.value) * this.stiffness;
      const damp = -this.velocity * this.damping;
      this.velocity += (force + damp) * dt;
      this.value += this.velocity * dt;
      return this.value;
    }
  }

  class ProceduralRig2D {
    constructor() {
      this.scaleX = new SpringValue(1, 220, 18);
      this.scaleY = new SpringValue(1, 220, 18);
      this.tilt = new SpringValue(0, 190, 15);
      this.offsetY = new SpringValue(0, 210, 16);
      this.weaponSwing = new SpringValue(0, 260, 18);
      this.cloakFlutter = 0;
      this.phase = 0;
    }

    triggerAttackLunge(facingRight = true) {
      this.scaleX.impulse(1.8);
      this.scaleY.impulse(-1.4);
      this.tilt.impulse(facingRight ? 2.4 : -2.4);
      this.weaponSwing.impulse(12.0);
    }

    triggerHitRecoil(fromLeft = true) {
      this.scaleX.impulse(-2.2);
      this.scaleY.impulse(1.8);
      this.tilt.impulse(fromLeft ? 3.2 : -3.2);
    }

    triggerDashSquash() {
      this.scaleX.impulse(3.0);
      this.scaleY.impulse(-2.2);
    }

    update(dt, { moving = false, meditating = false, riding = false } = {}) {
      this.phase += dt;
      if (meditating) {
        this.offsetY.target = -14 + Math.sin(this.phase * 3.2) * 4.5;
        this.tilt.target = 0;
        this.scaleX.target = 1;
        this.scaleY.target = 1;
      } else if (riding) {
        this.offsetY.target = -18 + Math.sin(this.phase * 4.6) * 3.5;
        this.tilt.target = moving ? 0.08 : 0;
        this.scaleX.target = 1;
        this.scaleY.target = 1;
      } else if (moving) {
        const stride = Math.sin(this.phase * 11.5);
        this.offsetY.target = -Math.abs(stride) * 6.5;
        this.tilt.target = stride * 0.055;
        this.scaleX.target = 1 + Math.abs(stride) * 0.035;
        this.scaleY.target = 1 - Math.abs(stride) * 0.035;
      } else {
        const breath = Math.sin(this.phase * 2.6);
        this.offsetY.target = breath * 1.4;
        this.tilt.target = 0;
        this.scaleX.target = 1 + breath * 0.014;
        this.scaleY.target = 1 - breath * 0.014;
      }

      this.cloakFlutter = Math.sin(this.phase * (moving ? 14 : 4.5)) * (moving ? 0.14 : 0.04);
      return {
        scaleX: clamp(this.scaleX.update(dt), 0.72, 1.32),
        scaleY: clamp(this.scaleY.update(dt), 0.72, 1.32),
        tilt: clamp(this.tilt.update(dt), -0.45, 0.45),
        offsetY: this.offsetY.update(dt),
        weaponSwing: this.weaponSwing.update(dt),
        cloakFlutter: this.cloakFlutter,
      };
    }
  }

  // ==================== 5 SCRIPTED STORY CHAPTER CUTSCENES ====================
  const CHAPTER_CUTSCENES = {
    chapter_1: {
      id: "chapter_1", title: "Chương I: Thanh Vân Nhập Thế",
      steps: [
        { dur: 2.6, camZoom: 1.25, speaker: "Thiên Cơ Lão Nhân", text: "Ba trăm năm phong ấn Cổ Long Hỗn Nguyên... cuối cùng đã bắt đầu rạn nứt!" },
        { dur: 2.8, camZoom: 1.15, speaker: "Chấp Sự Lạc Vô Trần", text: "Đạo hữu mới tới Thanh Vân Hoàng Thành, linh căn của ngươi mang khí tức nghịch thiên..." },
        { dur: 2.4, camZoom: 1.0,  speaker: "Hệ Thống", text: "Hãy thử kiếm lên Mộc Nhân và bắt đầu con đường Cửu Thiên Nghịch Mệnh!" },
      ],
    },
    chapter_2: {
      id: "chapter_2", title: "Chương II: Bóng Tối Ngoại Thành",
      steps: [
        { dur: 2.8, camZoom: 1.2, speaker: "Tô Vân Ninh", text: "Ngoài cổng Bắc Hoàng Thành, Ma Lang đột nhiên phát cuồng chặn đường thương đội Vạn Bảo Các!" },
        { dur: 2.6, camZoom: 1.0, speaker: "Tô Vân Ninh", text: "Xin đạo hữu ra tay giải vây và thu hồi bảo rương thất lạc!" },
      ],
    },
    chapter_3: {
      id: "chapter_3", title: "Chương III: Huyền Trúc Hàn Băng",
      steps: [
        { dur: 2.8, camZoom: 1.22, speaker: "Thiên Cơ Lão Nhân", text: "Hàn khí tại Huyền Trúc Bí Cảnh và Tuyết Sơn đang đảo ngược — Yêu Vương đã phá hỏng trận nhãn!" },
        { dur: 2.5, camZoom: 1.0,  speaker: "Tô Vân Ninh", text: "Đó cũng là nơi chôn giấu di tích Hàn Băng Cổ Cung năm xưa..." },
      ],
    },
    chapter_4: {
      id: "chapter_4", title: "Chương IV: Huyết Chiến Xích Diễm",
      steps: [
        { dur: 2.8, camZoom: 1.18, speaker: "Võ Đài Sứ Long Thương", text: "Ma khí Xích Diễm Ma Vực đã tràn ra! Đám ma tu Huyết Sát đang kéo tới khiêu chiến!" },
        { dur: 2.6, camZoom: 1.0,  speaker: "Võ Đài Sứ Long Thương", text: "Bước vào Ma Tháp [F] và dùng chiến hỏa chứng minh thực lực của ngươi!" },
      ],
    },
    chapter_5: {
      id: "chapter_5", title: "Chương V: Cửu Thiên Nghịch Mệnh",
      steps: [
        { dur: 3.0, camZoom: 1.3, speaker: "Cổ Long Hỗn Nguyên", text: "GÀO!! Kẻ phàm trần nào dám đặt chân lên Cung Điện Bạch Ngọc Thượng Giới?!" },
        { dur: 2.8, camZoom: 1.1, speaker: "Chấp Sự Lạc Vô Trần", text: "Ba trăm năm trước ta chỉ phong ấn được nó. Hôm nay, vận mệnh Tam Giới đặt vào thanh kiếm của ngươi!" },
      ],
    },
  };

  class CutsceneDirector {
    constructor(bus = null) {
      this.bus = bus;
      this.active = null;
      this.stepIdx = 0;
      this.stepElapsed = 0;
      this.letterboxRatio = 0;
    }

    play(cutsceneId) {
      const cs = CHAPTER_CUTSCENES[cutsceneId];
      if (!cs) return false;
      this.active = cs;
      this.stepIdx = 0;
      this.stepElapsed = 0;
      if (this.bus) this.bus.emit("cutscene:started", cs);
      return true;
    }

    skip() {
      if (!this.active) return;
      const prev = this.active;
      this.active = null;
      if (this.bus) this.bus.emit("cutscene:ended", prev);
    }

    update(dt) {
      if (!this.active) {
        this.letterboxRatio = Math.max(0, this.letterboxRatio - dt * 3.5);
        return null;
      }
      this.letterboxRatio = Math.min(1, this.letterboxRatio + dt * 3.5);
      const step = this.active.steps[this.stepIdx];
      if (!step) { this.skip(); return null; }
      this.stepElapsed += dt;
      if (this.stepElapsed >= step.dur) {
        this.stepIdx++;
        this.stepElapsed = 0;
        if (this.stepIdx >= this.active.steps.length) {
          this.skip();
          return null;
        }
      }
      return {
        title: this.active.title,
        step: this.active.steps[this.stepIdx],
        stepIndex: this.stepIdx,
        totalSteps: this.active.steps.length,
        letterboxRatio: this.letterboxRatio,
      };
    }
  }

  return { SpringValue, ProceduralRig2D, CHAPTER_CUTSCENES, CutsceneDirector };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 33_balance_simulator_ai.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 33: PROGRESSION CURVE (LV.100-350 & ĐỈNH 1-400), PITY & DUEL SIMULATOR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Balance = (() => {
  const { PRNG, clamp } = TVK_Math;

  // Exact Leveling & Paragon (Đỉnh 1..400) Curve Formula
  const ProgressionCurve = {
    MAX_BASE_LEVEL: 350,
    MAX_PARAGON: 400,
    MAX_TOTAL_LEVEL: 750,

    formatLevel(totalLv) {
      const lv = clamp(Math.floor(totalLv), 100, 750);
      return lv <= 350 ? `Lv.${lv}` : `Đỉnh ${lv - 350}`;
    },

    expRequiredFor(totalLv) {
      const delta = Math.max(0, totalLv - 100);
      if (totalLv <= 350) {
        return Math.round(240 * Math.pow(1.032, delta) + delta * 35);
      }
      const p = totalLv - 350;
      return Math.round(980000 + p * p * 420 + p * 8500);
    },

    expectedMonsterStats(totalLv, tier = "normal") {
      const delta = Math.max(0, totalLv - 100);
      const tierMul = { normal: 1.0, elite: 2.2, boss: 5.5, tower: 6.8, worldboss: 24.0 }[tier] || 1.0;
      const hp = Math.round((220 + delta * 34 + delta * delta * 0.14) * tierMul);
      const atk = Math.round((16 + delta * 0.95) * (tier === "worldboss" ? 2.4 : (tier === "boss" ? 1.65 : 1.0)));
      const exp = Math.round((55 + delta * 4.5) * (tier === "boss" ? 4.5 : (tier === "elite" ? 2.0 : 1.0)));
      const gold = Math.round((45 + delta * 3.2) * (tier === "boss" ? 4.2 : (tier === "elite" ? 1.8 : 1.0)));
      return { level: totalLv, tier, hp, atk, exp, gold };
    },
  };

  // ==================== ANTI-BAD-LUCK PITY SYSTEM (BẢO ĐÁY RƠI ĐỒ THẦN THOẠI) ====================
  class LootPityTracker {
    constructor(hardPity = 12, softPityStart = 7) {
      this.hardPity = hardPity;
      this.softPityStart = softPityStart;
      this.missCount = 0;
      this.totalRolls = 0;
      this.mythicsWon = 0;
      this._rng = new PRNG(20260);
    }

    rollMythic(baseChance = 0.08) {
      this.totalRolls++;
      this.missCount++;
      let chance = baseChance;
      if (this.missCount >= this.hardPity) {
        chance = 1.0;
      } else if (this.missCount >= this.softPityStart) {
        chance = clamp(baseChance + (this.missCount - this.softPityStart + 1) * 0.14, 0, 0.98);
      }
      const hit = this._rng.next() <= chance;
      if (hit) {
        const pityUsed = this.missCount;
        this.missCount = 0;
        this.mythicsWon++;
        return { isMythic: true, chance, pityCount: pityUsed };
      }
      return { isMythic: false, chance, pityCount: this.missCount };
    }
  }

  // ==================== 5-CLASS COMBAT BALANCE & DUEL SIMULATOR ====================
  class BalanceSimulator {
    constructor(seed = 4242) {
      this.rng = new PRNG(seed);
    }

    simulateFighterStats(roleId, level = 150, realmIdx = 3) {
      const profiles = {
        KiemTu: { hp: 460, atk: 58, def: 22, crit: 0.22, elem: "Kim" },
        DaoTu:  { hp: 540, atk: 64, def: 28, crit: 0.20, elem: "Hoa" },
        PhapTu: { hp: 410, atk: 72, def: 18, crit: 0.24, elem: "Loi" },
        TheTu:  { hp: 700, atk: 50, def: 44, crit: 0.14, elem: "Tho" },
        LinhTu: { hp: 500, atk: 55, def: 26, crit: 0.18, elem: "Moc" },
      };
      const base = profiles[roleId] || profiles.KiemTu;
      const lvMul = 1 + Math.max(0, level - 100) * 0.025 + realmIdx * 0.22;
      return {
        roleId,
        maxHp: Math.round(base.hp * lvMul * 1.8),
        atk: Math.round(base.atk * lvMul * 1.4),
        def: Math.round(base.def * lvMul),
        critRate: base.crit,
        critDmg: 1.65,
        armorPen: 0.08,
        dodge: 0.05,
        block: roleId === "TheTu" ? 0.14 : 0.04,
        dmgReduction: roleId === "TheTu" ? 0.12 : 0.02,
        element: base.elem,
      };
    }

    simulateDuel(roleA, roleB, level = 160, realmIdx = 3) {
      const a = this.simulateFighterStats(roleA, level, realmIdx);
      const b = this.simulateFighterStats(roleB, level, realmIdx);
      let hpA = a.maxHp, hpB = b.maxHp;
      let rounds = 0;

      while (hpA > 0 && hpB > 0 && rounds < 120) {
        rounds++;
        const hitAB = TVK_Combat.DamagePipeline.resolve({
          attackerStats: a, defenderStats: b, skillMult: rounds % 3 === 0 ? 1.8 : 1.15,
          attackElement: a.element, defenderElement: b.element, rng: this.rng,
        });
        hpB -= hitAB.damage;
        if (hpB <= 0) break;

        const hitBA = TVK_Combat.DamagePipeline.resolve({
          attackerStats: b, defenderStats: a, skillMult: rounds % 3 === 0 ? 1.8 : 1.15,
          attackElement: b.element, defenderElement: a.element, rng: this.rng,
        });
        hpA -= hitBA.damage;
      }
      return {
        winner: hpA >= hpB ? roleA : roleB,
        rounds,
        remainingHpA: Math.max(0, hpA),
        remainingHpB: Math.max(0, hpB),
      };
    }

    benchmarkAllClasses(level = 180) {
      const roles = ["KiemTu", "DaoTu", "PhapTu", "TheTu", "LinhTu"];
      const dummy = { def: 35, dodge: 0, block: 0, dmgReduction: 0, element: "Tho" };
      return roles.map((r) => {
        const st = this.simulateFighterStats(r, level, 4);
        let total = 0;
        for (let i = 0; i < 20; i++) {
          const res = TVK_Combat.DamagePipeline.resolve({
            attackerStats: st, defenderStats: dummy, skillMult: i % 4 === 0 ? 2.1 : 1.25,
            attackElement: st.element, defenderElement: dummy.element, rng: this.rng,
          });
          total += res.damage;
        }
        return { role: r, avgHit: Math.round(total / 20), simulatedDps: Math.round(total / 10), maxHp: st.maxHp };
      });
    }
  }

  return { ProgressionCurve, LootPityTracker, BalanceSimulator };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 34_engine_export_manifest.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 34: 30 UNLOCKABLE XIANXIA TITLES (DANH HIỆU) & ENGINE VERIFICATION SUITE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Manifest = (() => {
  const XIANXIA_TITLES = [
    { id: "ttl_01", name: "Thanh Vân Tân Đệ Tử",      rarity: 1, bonus: { atk: 8,  maxHp: 60 },  req: "Bước vào Thanh Vân Hoàng Thành" },
    { id: "ttl_02", name: "Mộc Nhân Khắc Tinh",        rarity: 2, bonus: { atk: 14, critRate: 0.02 }, req: "Đạt 1.500 DPS lên Mộc Nhân" },
    { id: "ttl_03", name: "Cảm Khí Sơ Nhập",           rarity: 2, bonus: { maxHp: 120, def: 8 }, req: "Độ Kiếp lên Luyện Khí" },
    { id: "ttl_04", name: "Trúc Cơ Chân Nhân",         rarity: 3, bonus: { atk: 24, maxHp: 220 },req: "Đạt cảnh giới Trúc Cơ" },
    { id: "ttl_05", name: "Kim Đan Đại Đạo",           rarity: 4, bonus: { atk: 42, maxHp: 380 },req: "Đạt cảnh giới Kim Đan" },
    { id: "ttl_06", name: "Nguyên Anh Lão Tổ",         rarity: 4, bonus: { atk: 65, maxHp: 560 },req: "Đạt cảnh giới Nguyên Anh" },
    { id: "ttl_07", name: "Hóa Thần Vô Song",          rarity: 5, bonus: { atk: 95, critDmg: 0.15 }, req: "Đạt cảnh giới Hóa Thần" },
    { id: "ttl_08", name: "Đại La Kim Tiên",           rarity: 5, bonus: { atk: 160, maxHp: 1200 }, req: "Đạt cảnh giới tối cao" },
    { id: "ttl_09", name: "Kiếm Chủ Truyền Nhân",      rarity: 5, bonus: { atk: 55, armorPen: 0.08 }, req: "Hoàn thành Nhiệm Vụ Ẩn Lạc Vô Trần" },
    { id: "ttl_10", name: "Băng Cung Tri Kỷ",          rarity: 5, bonus: { maxHp: 480, def: 32 }, req: "Hoàn thành Nhiệm Vụ Ẩn Tô Vân Ninh" },
    { id: "ttl_11", name: "Thiên Cơ Biến Số",          rarity: 5, bonus: { maxMp: 160, critRate: 0.06 }, req: "Hoàn thành Nhiệm Vụ Ẩn Thiên Cơ" },
    { id: "ttl_12", name: "Long Thương Chiến Thần",    rarity: 5, bonus: { atk: 70, lifesteal: 0.03 }, req: "Hoàn thành Nhiệm Vụ Ẩn Long Thương" },
    { id: "ttl_13", name: "Ngự Kiếm Du Thiên Hạ",      rarity: 3, bonus: { spd: 28, atk: 18 },    req: "Sở hữu 3 Tọa Kỵ Phi Kiếm" },
    { id: "ttl_14", name: "Vạn Thú Ngự Chủ",           rarity: 4, bonus: { atk: 35, maxHp: 300 }, req: "Tiến hóa Tiên Sủng lên Yêu Vương" },
    { id: "ttl_15", name: "Tháp Chủ Cửu Trọng",        rarity: 5, bonus: { atk: 88, def: 45 },    req: "Chinh phục Tầng 10 Tháp Thí Luyện" },
    { id: "ttl_16", name: "Trảm Long Chi Tôn",         rarity: 5, bonus: { atk: 110, critDmg: 0.22 }, req: "Kết liễu World Boss Cổ Long Hỗn Nguyên" },
    { id: "ttl_17", name: "Độc Cô Cầu Bại",            rarity: 5, bonus: { atk: 90, critRate: 0.10 }, req: "Đạt 2.200 điểm Elo Võ Đài PK" },
    { id: "ttl_18", name: "Phú Giáp Nhất Phương",      rarity: 4, bonus: { maxHp: 320, def: 24 }, req: "Giao dịch thành công 10 lần trên Hoán Bảo Đài" },
    { id: "ttl_19", name: "Đan Đạo Tông Sư",           rarity: 4, bonus: { maxHp: 420, maxMp: 140 }, req: "Đạt cấp 5 Lò Luyện Đan" },
    { id: "ttl_20", name: "Cửu Thiên Nghịch Mệnh Giả", rarity: 5, bonus: { atk: 150, maxHp: 1100, critRate: 0.10 }, req: "Hoàn thành 5 Chương Chính Tuyến & 8 Nhiệm Vụ Ẩn" },
  ];

  class TitleManager {
    constructor() {
      this.unlocked = new Set(["ttl_01"]);
      this.equippedId = "ttl_01";
    }

    unlock(titleId) {
      const t = XIANXIA_TITLES.find((x) => x.id === titleId);
      if (!t) return false;
      this.unlocked.add(titleId);
      return true;
    }

    equip(titleId) {
      if (!this.unlocked.has(titleId)) return false;
      this.equippedId = titleId;
      return true;
    }

    getEquipped() {
      return XIANXIA_TITLES.find((x) => x.id === this.equippedId) || XIANXIA_TITLES[0];
    }

    applyPassiveToStats(statSheet) {
      statSheet.removeBySource("titles");
      for (const id of this.unlocked) {
        const t = XIANXIA_TITLES.find((x) => x.id === id);
        if (!t) continue;
        // All unlocked titles grant 30% passive collection bonus; equipped grants 100%!
        const mult = id === this.equippedId ? 1.0 : 0.3;
        for (const [stat, val] of Object.entries(t.bonus)) {
          statSheet.addModifier({ stat, type: "flat", value: val * mult, source: "titles" });
        }
      }
    }
  }

  // ==================== FULL 34-SUBSYSTEM ENGINE DIAGNOSTIC RUNNER ====================
  function verifyAllSubsystems() {
    const rt = new TVK_Runtime.TVKEngineRuntime({ seed: 2026 });
    const diag = rt.runSelfDiagnostics();

    // Test Combat Pipeline + Status Effects + Ngũ Hành
    const statsA = new TVK_Combat.StatSheet({ atk: 180, critRate: 0.35 });
    const statsB = new TVK_Combat.StatSheet({ def: 40, maxHp: 1200 });
    const statusB = new TVK_Combat.StatusEffectManager("boss");
    statusB.apply("paralyze", 6, 3);
    const dmgRes = TVK_Combat.DamagePipeline.resolve({
      attackerStats: statsA.compute(), defenderStats: statsB.compute(),
      defenderStatus: statusB, skillMult: 2.2, attackElement: "Kim", defenderElement: "Moc",
    });

    // Test Dungeon & Raid Boss Phases
    const dg = new TVK_Dungeon.DungeonInstance("dg_thanhvan_crypt");
    dg.update(0.5, { x: 1200, y: 1200 });

    // Test Territory War
    const war = new TVK_TerritoryWar.TerritoryWarEngine(rt.bus);
    war.startWar(600);
    war.update(1.0, [{ id: "p1", name: "Hero", guildId: "ThanhVan", x: 896, y: 1380, dead: false }]);

    // Test Spirit Cave & Garden
    const cave = new TVK_SpiritCave.SpiritCaveEngine();
    cave.plant(0, "seed_linh", 500);
    cave.waterPlot(0);
    cave.update(60);
    const harvestRes = cave.harvest(0);

    // Test Gem Synthesis & Socket
    const gems = new TVK_Crafting.GemSocketEngine();
    gems.addGem("gem_kim", 1, 3);
    const synRes = gems.synthesize("gem_kim", 1);

    // Test Destiny Encounter & Cutscene
    const enc = new TVK_Encounters.DestinyEncounterDirector(99);
    enc.triggerForBiome(1);
    const encRes = enc.resolveChoice(0, 500);

    // Test Balance Simulator & Pity
    const sim = new TVK_Balance.BalanceSimulator(77);
    const duelRes = sim.simulateDuel("KiemTu", "DaoTu", 180, 4);
    const pity = new TVK_Balance.LootPityTracker(10, 6);
    let pityHit = false;
    for (let i = 0; i < 12; i++) if (pity.rollMythic(0.08).isMythic) { pityHit = true; break; }

    // Test Titles
    const titles = new TitleManager();
    titles.unlock("ttl_20");
    titles.equip("ttl_20");
    titles.applyPassiveToStats(statsA);

    return {
      ok: Boolean(
        diag.saveIntegrityOk &&
        diag.pathNodes > 0 &&
        dmgRes.damage > 0 &&
        dmgRes.elemMult === 1.22 &&
        harvestRes.ok &&
        synRes.ok && synRes.newTier === 2 &&
        encRes.ok &&
        duelRes.winner &&
        pityHit
      ),
      version: rt.version,
      subsystemsVerified: 34,
      diagnostics: diag,
      sampleCombatDamage: dmgRes.damage,
      sampleDuelWinner: duelRes.winner,
      harvestYield: harvestRes.qty,
      gemSynthesizedTier: synRes.newTier,
    };
  }

  return { XIANXIA_TITLES, TitleManager, verifyAllSubsystems };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 35_world_boss_raid_coordinator.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 35: WORLD BOSS RAID COORDINATOR, DYNAMIC SCALING & REWARD TIERS
// 6 Rotating Ancient World Bosses, Player-Count Scaling & Contribution Chests
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_WorldBoss = (() => {
  const { clamp } = TVK_Math;

  const WORLD_BOSS_ROSTER = [
    {
      id: "wb_colong",
      name: "Cổ Long Hỗn Nguyên",
      title: "Thái Cổ Hỗn Độn Long Đế",
      zone: "Thượng Giới Cửu Thiên",
      element: "HonNguyen",
      baseHp: 45000,
      baseAtk: 240,
      baseDef: 85,
      enrageSec: 300,
      respawnSec: 180,
      skills: [
        { id: "dragon_breath", name: "Hỗn Nguyên Long Tức", cd: 8.5, mult: 1.9, radius: 190, shape: "cone", status: "burn" },
        { id: "sky_shatter",   name: "Cửu Thiên Băng Liệt", cd: 14.0, mult: 2.4, radius: 220, shape: "circle", status: "paralyze" },
        { id: "tail_sweep",    name: "Long Vĩ Quét Ngang",  cd: 6.0, mult: 1.5, radius: 140, shape: "ring", status: "armorBreak" },
      ],
      dropTable: ["art_honnguyen", "art_nghichmenh", "long_huyet", "gift_jade"],
    },
    {
      id: "wb_made",
      name: "Tàn Hồn Ma Đế",
      title: "Xích Diễm Luyện Ngục Chí Tôn",
      zone: "Xích Diễm Ma Vực",
      element: "Hoa",
      baseHp: 52000,
      baseAtk: 265,
      baseDef: 78,
      enrageSec: 300,
      respawnSec: 180,
      skills: [
        { id: "blood_nova",    name: "Huyết Hải Bạo Phát",  cd: 9.0, mult: 2.0, radius: 180, shape: "circle", status: "bleed" },
        { id: "hell_pillars",  name: "Địa Ngục Hỏa Trụ",    cd: 12.5, mult: 2.2, radius: 150, shape: "circle", status: "burn" },
        { id: "demon_curse",   name: "Vạn Ma Phệ Tâm Chú",  cd: 16.0, mult: 1.6, radius: 240, shape: "circle", status: "curse" },
      ],
      dropTable: ["art_lietdiem", "art_tramlong", "long_huyet", "gift_wine"],
    },
    {
      id: "wb_banghoang",
      name: "Băng Phách Tuyết Hoàng",
      title: "Hàn Băng Cổ Cung Thủ Hộ Thần",
      zone: "Hàn Băng Tuyết Sơn",
      element: "Thuy",
      baseHp: 48000,
      baseAtk: 225,
      baseDef: 105,
      enrageSec: 320,
      respawnSec: 180,
      skills: [
        { id: "absolute_zero", name: "Tuyệt Đối Hàn Băng",  cd: 11.0, mult: 1.9, radius: 200, shape: "circle", status: "freeze" },
        { id: "glacier_lance", name: "Băng Thương Xuyên Tâm",cd: 7.0, mult: 1.7, radius: 240, shape: "beam", status: "slow" },
      ],
      dropTable: ["art_bangcam", "gift_lotus", "tinh_thach"],
    },
    {
      id: "wb_loiung",
      name: "Thái Cổ Cửu Tiêu Lôi Ưng",
      title: "Chúa Tể Lôi Đình Cửu Giới",
      zone: "Huyền Trúc Bí Cảnh",
      element: "Loi",
      baseHp: 42000,
      baseAtk: 275,
      baseDef: 70,
      enrageSec: 270,
      respawnSec: 160,
      skills: [
        { id: "thunder_dive",  name: "Cửu Tiêu Lôi Kích",   cd: 7.5, mult: 2.1, radius: 170, shape: "circle", status: "paralyze" },
        { id: "storm_feathers",name: "Vạn Vũ Lôi Vũ",       cd: 11.0, mult: 1.8, radius: 210, shape: "ring", status: "silence" },
      ],
      dropTable: ["art_cuutieu", "art_tinhban", "gift_tea"],
    },
    {
      id: "wb_kiemto",
      name: "Vạn Kiếm Cổ Tôn Ảnh",
      title: "Kiếm Ý Bất Diệt Thượng Cổ",
      zone: "Thanh Vân Ngoại Thành",
      element: "Kim",
      baseHp: 46000,
      baseAtk: 255,
      baseDef: 90,
      enrageSec: 300,
      respawnSec: 180,
      skills: [
        { id: "tenk_blades",   name: "Vạn Kiếm Tru Tiên",   cd: 10.0, mult: 2.3, radius: 215, shape: "circle", status: "bleed" },
        { id: "sword_domain",  name: "Kiếm Vực Trấn Áp",    cd: 15.0, mult: 1.8, radius: 240, shape: "ring", status: "armorBreak" },
      ],
      dropTable: ["art_thanhvan", "art_vankiem", "gift_tea"],
    },
    {
      id: "wb_u_long",
      name: "Vạn Độc U Minh Long",
      title: "Cửu U Ma Uyên Thần Thú",
      zone: "Huyền Trúc Bí Cảnh",
      element: "Moc",
      baseHp: 50000,
      baseAtk: 235,
      baseDef: 92,
      enrageSec: 300,
      respawnSec: 180,
      skills: [
        { id: "venom_tide",    name: "Vạn Độc Triều Dâng",  cd: 9.0, mult: 1.85, radius: 200, shape: "circle", status: "poison" },
        { id: "abyss_coil",    name: "U Minh Quấn Thân",    cd: 13.0, mult: 2.1, radius: 165, shape: "circle", status: "weakness" },
      ],
      dropTable: ["art_thanhlien", "gift_lotus", "herb_linh"],
    },
  ];

  class WorldBossRaidCoordinator {
    constructor(bus = null) {
      this.bus = bus;
      this.rotationIdx = 0;
      this.activeBoss = null;
      this.contributors = new Map(); // playerId -> { playerId, name, guildId, damage, hits, lastHitAt }
      this.respawnRemaining = 0;
      this.killHistory = [];
      this.spawnBoss(WORLD_BOSS_ROSTER[0].id, 1);
    }

    spawnBoss(bossId = null, onlinePlayers = 1) {
      const tpl = bossId
        ? WORLD_BOSS_ROSTER.find((b) => b.id === bossId) || WORLD_BOSS_ROSTER[0]
        : WORLD_BOSS_ROSTER[this.rotationIdx % WORLD_BOSS_ROSTER.length];
      const scale = 1 + Math.max(0, onlinePlayers - 1) * 0.45;
      const maxHp = Math.round(tpl.baseHp * scale);

      this.activeBoss = {
        ...tpl,
        maxHp,
        hp: maxHp,
        alive: true,
        elapsed: 0,
        enraged: false,
        skillTimers: tpl.skills.map((s) => ({ ...s, timer: s.cd * 0.5 })),
      };
      this.contributors.clear();
      this.respawnRemaining = 0;
      if (this.bus) this.bus.emit("worldboss:spawned", this.getSnapshot());
      return this.activeBoss;
    }

    applyPlayerHit(playerId, playerName, guildId, rawDmg) {
      if (!this.activeBoss || !this.activeBoss.alive) return { ok: false, reason: "BOSS_DEAD" };
      const dmg = clamp(Math.round(rawDmg), 1, 25000);
      this.activeBoss.hp = Math.max(0, this.activeBoss.hp - dmg);

      if (!this.contributors.has(playerId)) {
        this.contributors.set(playerId, { playerId, name: playerName, guildId: guildId || "", damage: 0, hits: 0, lastHitAt: Date.now() });
      }
      const c = this.contributors.get(playerId);
      c.damage += dmg;
      c.hits++;
      c.lastHitAt = Date.now();

      if (this.activeBoss.hp <= 0) {
        return this._finalizeKill(playerId, playerName);
      }
      return { ok: true, alive: true, hp: this.activeBoss.hp, maxHp: this.activeBoss.maxHp, totalPlayerDmg: c.damage };
    }

    _finalizeKill(killerId, killerName) {
      this.activeBoss.alive = false;
      this.respawnRemaining = this.activeBoss.respawnSec;
      const ranking = this.getContributionRanking();
      const rewards = ranking.map((entry, idx) => {
        const rank = idx + 1;
        const tier = rank === 1 ? "RANK_1" : (rank <= 3 ? "TOP_3" : (rank <= 10 ? "TOP_10" : "PARTICIPANT"));
        const gold = rank === 1 ? 1500 : (rank <= 3 ? 1050 : (rank <= 10 ? 700 : 400));
        const exp = rank === 1 ? 2200 : (rank <= 3 ? 1550 : (rank <= 10 ? 1000 : 600));
        const isLastHit = entry.playerId === killerId;
        return {
          playerId: entry.playerId,
          name: entry.name,
          rank,
          tier,
          gold: gold + (isLastHit ? 350 : 0),
          exp: exp + (isLastHit ? 500 : 0),
          mythicChest: rank <= 3 || isLastHit,
          lastHitBonus: isLastHit,
        };
      });

      const report = {
        bossId: this.activeBoss.id,
        bossName: this.activeBoss.name,
        killerId,
        killerName,
        durationSec: Math.round(this.activeBoss.elapsed),
        rewards,
        ts: Date.now(),
      };
      this.killHistory.unshift(report);
      if (this.killHistory.length > 20) this.killHistory.pop();
      this.rotationIdx++;
      if (this.bus) this.bus.emit("worldboss:defeated", report);
      return { ok: true, alive: false, report };
    }

    update(dt, onlinePlayers = 1) {
      if (!this.activeBoss) return null;
      if (!this.activeBoss.alive) {
        this.respawnRemaining -= dt;
        if (this.respawnRemaining <= 0) {
          this.spawnBoss(null, onlinePlayers);
        }
        return { alive: false, respawnSec: Math.max(0, Math.ceil(this.respawnRemaining)) };
      }

      this.activeBoss.elapsed += dt;
      if (!this.activeBoss.enraged && this.activeBoss.elapsed >= this.activeBoss.enrageSec) {
        this.activeBoss.enraged = true;
        this.activeBoss.baseAtk = Math.round(this.activeBoss.baseAtk * 1.5);
      }

      const firedSkills = [];
      for (const sk of this.activeBoss.skillTimers) {
        sk.timer -= dt;
        if (sk.timer <= 0) {
          sk.timer = sk.cd * (this.activeBoss.enraged ? 0.75 : 1.0);
          firedSkills.push({ ...sk, damage: Math.round(this.activeBoss.baseAtk * sk.mult) });
        }
      }
      return { alive: true, hp: this.activeBoss.hp, maxHp: this.activeBoss.maxHp, firedSkills };
    }

    getContributionRanking(limit = 20) {
      return Array.from(this.contributors.values())
        .sort((a, b) => b.damage - a.damage)
        .slice(0, limit);
    }

    getSnapshot() {
      if (!this.activeBoss) return null;
      return {
        id: this.activeBoss.id,
        name: this.activeBoss.name,
        title: this.activeBoss.title,
        zone: this.activeBoss.zone,
        hp: this.activeBoss.hp,
        maxHp: this.activeBoss.maxHp,
        alive: this.activeBoss.alive,
        enraged: this.activeBoss.enraged,
        respawnSec: Math.max(0, Math.ceil(this.respawnRemaining)),
        top: this.getContributionRanking(5),
      };
    }
  }

  return { WORLD_BOSS_ROSTER, WorldBossRaidCoordinator };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 36_auction_trade_mail_system.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 36: AUCTION HOUSE (BID + BUYOUT), MAILBOX & 2-PLAYER ESCROW TRADE
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Commerce = (() => {
  // ==================== IN-GAME MAILBOX WITH ATTACHMENTS ====================
  class MailBoxEngine {
    constructor() {
      this._inboxes = new Map(); // playerId -> [mail]
    }

    sendMail(toPlayerId, { from = "Hệ Thống Thanh Vân", subject = "Thư Bồ Câu", body = "", gold = 0, items = [], ttlHours = 72 } = {}) {
      if (!this._inboxes.has(toPlayerId)) this._inboxes.set(toPlayerId, []);
      const mail = {
        id: `mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        from, subject, body, gold, items: items.slice(),
        read: false, claimed: gold === 0 && items.length === 0,
        sentAt: Date.now(),
        expiresAt: Date.now() + ttlHours * 3600 * 1000,
      };
      this._inboxes.get(toPlayerId).unshift(mail);
      return mail;
    }

    getInbox(playerId) {
      const now = Date.now();
      const list = (this._inboxes.get(playerId) || []).filter((m) => m.expiresAt > now);
      this._inboxes.set(playerId, list);
      return list;
    }

    claimMail(playerId, mailId) {
      const list = this.getInbox(playerId);
      const m = list.find((x) => x.id === mailId);
      if (!m || m.claimed) return { ok: false };
      m.read = true;
      m.claimed = true;
      return { ok: true, gold: m.gold, items: m.items };
    }

    claimAll(playerId) {
      const list = this.getInbox(playerId);
      let totalGold = 0;
      const allItems = [];
      for (const m of list) {
        if (m.claimed) continue;
        m.read = true;
        m.claimed = true;
        totalGold += m.gold;
        allItems.push(...m.items);
      }
      return { gold: totalGold, items: allItems };
    }
  }

  // ==================== HOÁN BẢO ĐÀI AUCTION HOUSE (BID + BUYOUT + TAX) ====================
  class AuctionHouseEngine {
    constructor(mailbox = null, taxRate = 0.05) {
      this.mailbox = mailbox || new MailBoxEngine();
      this.taxRate = taxRate;
      this.listings = new Map();
    }

    createListing({ sellerId, sellerName, item, startBid, buyoutPrice, durationSec = 86400 }) {
      const id = `auc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const entry = {
        id, sellerId, sellerName, item,
        startBid: Math.max(10, Math.round(startBid)),
        buyoutPrice: buyoutPrice ? Math.max(startBid, Math.round(buyoutPrice)) : 0,
        currentBid: 0,
        highestBidderId: null,
        highestBidderName: null,
        createdAt: Date.now(),
        expiresAt: Date.now() + durationSec * 1000,
        closed: false,
      };
      this.listings.set(id, entry);
      return entry;
    }

    placeBid(listingId, bidderId, bidderName, amount) {
      const l = this.listings.get(listingId);
      if (!l || l.closed) return { ok: false, reason: "NOT_FOUND" };
      if (l.sellerId === bidderId) return { ok: false, reason: "SELF_BID" };
      const minRequired = l.currentBid > 0 ? Math.ceil(l.currentBid * 1.05) : l.startBid;
      if (amount < minRequired) return { ok: false, reason: "BID_TOO_LOW", minRequired };

      // Refund previous highest bidder via Mailbox!
      if (l.highestBidderId) {
        this.mailbox.sendMail(l.highestBidderId, {
          from: "Hoán Bảo Đài",
          subject: `Hoàn trả tiền đấu giá: ${l.item.name}`,
          body: `Đạo hữu ${bidderName} vừa đặt giá cao hơn cho [${l.item.name}].`,
          gold: l.currentBid,
        });
      }
      l.currentBid = Math.round(amount);
      l.highestBidderId = bidderId;
      l.highestBidderName = bidderName;

      // Instant buyout if bid reaches buyoutPrice
      if (l.buyoutPrice > 0 && l.currentBid >= l.buyoutPrice) {
        return this.buyout(listingId, bidderId, bidderName);
      }
      return { ok: true, listing: l };
    }

    buyout(listingId, buyerId, buyerName) {
      const l = this.listings.get(listingId);
      if (!l || l.closed) return { ok: false, reason: "NOT_FOUND" };
      const price = l.buyoutPrice || l.startBid;
      if (l.highestBidderId && l.highestBidderId !== buyerId) {
        this.mailbox.sendMail(l.highestBidderId, {
          from: "Hoán Bảo Đài",
          subject: `Hoàn trả tiền đấu giá: ${l.item.name}`,
          body: `Vật phẩm [${l.item.name}] đã được mua đứt.`,
          gold: l.currentBid,
        });
      }
      l.closed = true;
      this.listings.delete(listingId);
      const netGold = Math.round(price * (1 - this.taxRate));
      this.mailbox.sendMail(l.sellerId, {
        from: "Hoán Bảo Đài",
        subject: `Bán thành công: ${l.item.name}`,
        body: `Đạo hữu ${buyerName} đã mua [${l.item.name}] với giá ${price}◈ (phí sàn ${Math.round(this.taxRate * 100)}%).`,
        gold: netGold,
      });
      this.mailbox.sendMail(buyerId, {
        from: "Hoán Bảo Đài",
        subject: `Nhận vật phẩm: ${l.item.name}`,
        body: `Chúc mừng đạo hữu đã mua thành công [${l.item.name}]!`,
        items: [l.item],
      });
      return { ok: true, price, netGold, item: l.item };
    }

    search({ query = "", slot = null, minRarity = 0, maxPrice = Infinity, sortBy = "price_asc" } = {}) {
      const q = String(query || "").toLowerCase();
      let res = Array.from(this.listings.values()).filter((l) => {
        if (l.closed) return false;
        if (q && !l.item.name.toLowerCase().includes(q)) return false;
        if (slot && l.item.slot !== slot) return false;
        if ((l.item.rarity || 0) < minRarity) return false;
        const p = l.buyoutPrice || l.startBid;
        if (p > maxPrice) return false;
        return true;
      });
      if (sortBy === "price_asc") res.sort((a, b) => (a.buyoutPrice || a.startBid) - (b.buyoutPrice || b.startBid));
      else if (sortBy === "price_desc") res.sort((a, b) => (b.buyoutPrice || b.startBid) - (a.buyoutPrice || a.startBid));
      else if (sortBy === "rarity_desc") res.sort((a, b) => (b.item.rarity || 0) - (a.item.rarity || 0));
      return res;
    }
  }

  // ==================== ANTI-SCAM 2-PLAYER DIRECT TRADE ESCROW ====================
  class TradeEscrowSession {
    constructor(playerAId, playerBId) {
      this.id = `trd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      this.sides = {
        [playerAId]: { id: playerAId, items: [], gold: 0, locked: false, confirmed: false },
        [playerBId]: { id: playerBId, items: [], gold: 0, locked: false, confirmed: false },
      };
      this.completed = false;
      this.cancelled = false;
    }

    _unlockBoth() {
      for (const s of Object.values(this.sides)) {
        s.locked = false;
        s.confirmed = false;
      }
    }

    setOffer(playerId, { items, gold }) {
      const s = this.sides[playerId];
      if (!s || this.completed || this.cancelled) return false;
      if (items !== undefined) s.items = items.slice(0, 6);
      if (gold !== undefined) s.gold = Math.max(0, Math.round(gold));
      // Anti-scam rule: any edit immediately unlocks both sides!
      this._unlockBoth();
      return true;
    }

    lock(playerId) {
      const s = this.sides[playerId];
      if (!s || this.completed || this.cancelled) return false;
      s.locked = true;
      return true;
    }

    confirm(playerId) {
      const s = this.sides[playerId];
      const allLocked = Object.values(this.sides).every((x) => x.locked);
      if (!s || !allLocked || this.completed || this.cancelled) return { ok: false, reason: "BOTH_MUST_LOCK" };
      s.confirmed = true;
      const allConfirmed = Object.values(this.sides).every((x) => x.confirmed);
      if (allConfirmed) {
        this.completed = true;
        const [a, b] = Object.values(this.sides);
        return {
          ok: true,
          completed: true,
          transfers: {
            [a.id]: { receiveItems: b.items, receiveGold: b.gold, giveGold: a.gold },
            [b.id]: { receiveItems: a.items, receiveGold: a.gold, giveGold: b.gold },
          },
        };
      }
      return { ok: true, completed: false };
    }

    cancel() {
      this.cancelled = true;
    }
  }

  return { MailBoxEngine, AuctionHouseEngine, TradeEscrowSession };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 37_season_pass_events_gacha.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 37: SEASON BATTLE PASS (TIÊN LỘ CHIẾN LỆNH), 7-DAY LOGIN & SUMMONING
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_LiveOps = (() => {
  const { PRNG, clamp } = TVK_Math;

  // ==================== 50-TIER SEASON PASS (TIÊN LỘ CHIẾN LỆNH) ====================
  class SeasonPassEngine {
    constructor(seasonName = "Mùa 1: Thanh Vân Khởi Nguyên") {
      this.seasonName = seasonName;
      this.maxLevel = 50;
      this.expPerLevel = 500;
      this.exp = 0;
      this.level = 1;
      this.premiumUnlocked = false;
      this.claimedFree = new Set();
      this.claimedPremium = new Set();
      this.tiers = this._buildTiers();
    }

    _buildTiers() {
      const list = [];
      for (let lv = 1; lv <= this.maxLevel; lv++) {
        list.push({
          level: lv,
          freeReward: lv % 5 === 0
            ? { type: "gift", id: "gift_lotus", qty: 2, label: "2× Băng Tâm Liên Hoa" }
            : { type: "gold", qty: 80 + lv * 12, label: `${80 + lv * 12} Linh Thạch` },
          premiumReward: lv % 10 === 0
            ? { type: "mythic_box", rarity: 5, label: `Rương Thần Thoại Mùa 1 (Tầng ${lv})` }
            : { type: "gold", qty: 180 + lv * 20, label: `${180 + lv * 20} Linh Thạch` },
        });
      }
      return list;
    }

    addSeasonExp(amount) {
      this.exp += Math.max(0, Math.round(amount));
      while (this.exp >= this.expPerLevel && this.level < this.maxLevel) {
        this.exp -= this.expPerLevel;
        this.level++;
      }
      return { level: this.level, exp: this.exp, nextExp: this.expPerLevel };
    }

    claimTier(lv, track = "free") {
      if (lv < 1 || lv > this.level) return { ok: false, reason: "LOCKED" };
      if (track === "premium" && !this.premiumUnlocked) return { ok: false, reason: "NEED_PREMIUM" };
      const set = track === "premium" ? this.claimedPremium : this.claimedFree;
      if (set.has(lv)) return { ok: false, reason: "ALREADY_CLAIMED" };
      set.add(lv);
      const tier = this.tiers[lv - 1];
      return { ok: true, reward: track === "premium" ? tier.premiumReward : tier.freeReward };
    }

    claimAllAvailable() {
      const claimed = [];
      for (let lv = 1; lv <= this.level; lv++) {
        const f = this.claimTier(lv, "free");
        if (f.ok) claimed.push({ level: lv, track: "free", reward: f.reward });
        if (this.premiumUnlocked) {
          const p = this.claimTier(lv, "premium");
          if (p.ok) claimed.push({ level: lv, track: "premium", reward: p.reward });
        }
      }
      return claimed;
    }
  }

  // ==================== 7-DAY NEWBIE LOGIN CALENDAR ====================
  const SEVEN_DAY_REWARDS = [
    { day: 1, name: "Thanh Vân Khởi Đầu Lễ", gold: 300, giftId: "gift_tea",   qty: 2 },
    { day: 2, name: "Hành Trang Bổ Sung",    gold: 450, itemId: "tukhi",      qty: 5 },
    { day: 3, name: "Tiên Sủng Ấu Sinh",     gold: 500, petId:  "dragon",     qty: 1 },
    { day: 4, name: "Ngự Kiếm Phi Hành Lễ",  gold: 650, mountId:"lotus",      qty: 1 },
    { day: 5, name: "Băng Tâm Kỳ Duyên",     gold: 800, giftId: "gift_lotus", qty: 3 },
    { day: 6, name: "Tinh Thiết Cường Hóa",  gold: 1000,gemId:  "gem_kim",    qty: 3 },
    { day: 7, name: "Thần Binh Cửu Thiên",   gold: 1800,mythicSlot: "weapon", qty: 1 },
  ];

  class LoginCalendarEngine {
    constructor() {
      this.loginDays = 1;
      this.claimedDays = new Set();
    }

    claimDay(dayNum) {
      if (dayNum < 1 || dayNum > this.loginDays || dayNum > 7) return { ok: false, reason: "NOT_REACHED" };
      if (this.claimedDays.has(dayNum)) return { ok: false, reason: "CLAIMED" };
      this.claimedDays.add(dayNum);
      return { ok: true, reward: SEVEN_DAY_REWARDS[dayNum - 1] };
    }
  }

  // ==================== VẠN BẢO TRIỆU HOÁN (TRANSPARENT PITY SUMMON ENGINE) ====================
  class RelicSummonEngine {
    constructor(seed = 5555) {
      this.rng = new PRNG(seed);
      this.pityCounter = 0;
      this.hardPity = 50;
      this.history = [];
    }

    pullOne() {
      this.pityCounter++;
      let rarity = 2;
      if (this.pityCounter >= this.hardPity) {
        rarity = 5;
      } else {
        const r = this.rng.next();
        if (r < 0.03) rarity = 5;
        else if (r < 0.16) rarity = 4;
        else if (r < 0.45) rarity = 3;
        else rarity = 2;
      }
      if (rarity === 5) this.pityCounter = 0;
      const result = {
        rarity,
        label: ["Phàm", "Linh", "Huyền", "Địa", "Hoàng Kim", "Thần Thoại"][rarity],
        pityAfter: this.pityCounter,
        ts: Date.now(),
      };
      this.history.unshift(result);
      if (this.history.length > 100) this.history.pop();
      return result;
    }

    pullTen() {
      const results = [];
      for (let i = 0; i < 10; i++) results.push(this.pullOne());
      // Guarantee at least one Hoàng Kim (rarity 4) or higher in every 10-pull!
      if (!results.some((x) => x.rarity >= 4)) {
        results[9].rarity = 4;
        results[9].label = "Hoàng Kim";
      }
      return results;
    }
  }

  return { SEVEN_DAY_REWARDS, SeasonPassEngine, LoginCalendarEngine, RelicSummonEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 38_shader_canvas_pipeline_2d.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 38: 2D CANVAS SHADER UTILITIES, COLOR SPACE, 9-SLICE & DELAYED HP BAR
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_CanvasFX = (() => {
  const { clamp, lerp } = TVK_Math;

  // ==================== COLOR RGBA / HSL ENGINE ====================
  class ColorRGBA {
    constructor(r = 255, g = 255, b = 255, a = 1) {
      this.r = clamp(Math.round(r), 0, 255);
      this.g = clamp(Math.round(g), 0, 255);
      this.b = clamp(Math.round(b), 0, 255);
      this.a = clamp(a, 0, 1);
    }

    static fromHex(hex, a = 1) {
      const clean = String(hex).replace("#", "");
      const num = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
      return new ColorRGBA((num >> 16) & 255, (num >> 8) & 255, num & 255, a);
    }

    static fromHSL(h, s, l, a = 1) {
      const hh = ((h % 360) + 360) % 360 / 360;
      if (s === 0) return new ColorRGBA(l * 255, l * 255, l * 255, a);
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      const hue2rgb = (t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      return new ColorRGBA(hue2rgb(hh + 1 / 3) * 255, hue2rgb(hh) * 255, hue2rgb(hh - 1 / 3) * 255, a);
    }

    static lerp(c1, c2, t) {
      return new ColorRGBA(lerp(c1.r, c2.r, t), lerp(c1.g, c2.g, t), lerp(c1.b, c2.b, t), lerp(c1.a, c2.a, t));
    }

    toCSS() {
      return `rgba(${this.r}, ${this.g}, ${this.b}, ${this.a.toFixed(3)})`;
    }
  }

  // ==================== AAA FIGHTING-GAME DELAYED CATCH-UP HEALTH BAR ====================
  class DelayedHealthBar {
    constructor(maxHp = 1000) {
      this.maxHp = maxHp;
      this.currentHp = maxHp;
      this.trailHp = maxHp;
      this.shieldHp = 0;
      this.holdTimer = 0;
    }

    setValues(hp, maxHp, shieldHp = 0) {
      if (hp < this.currentHp) this.holdTimer = 0.35;
      this.currentHp = clamp(hp, 0, Math.max(1, maxHp));
      this.maxHp = Math.max(1, maxHp);
      this.shieldHp = Math.max(0, shieldHp);
    }

    update(dt) {
      if (this.trailHp > this.currentHp) {
        if (this.holdTimer > 0) this.holdTimer -= dt;
        else this.trailHp = Math.max(this.currentHp, this.trailHp - this.maxHp * 0.55 * dt);
      } else {
        this.trailHp = this.currentHp;
      }
    }

    render(ctx, x, y, w, h, fillColor = "#e63946") {
      const curPct = this.currentHp / this.maxHp;
      const trPct = this.trailHp / this.maxHp;
      const shPct = Math.min(1, this.shieldHp / this.maxHp);

      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 22, 0.88)";
      ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      // White/amber catch-up trail showing recent burst damage!
      ctx.fillStyle = "#ffe599";
      ctx.fillRect(x, y, w * trPct, h);
      // Main HP fill
      ctx.fillStyle = fillColor;
      ctx.fillRect(x, y, w * curPct, h);
      // Shield overlay
      if (shPct > 0) {
        ctx.fillStyle = "rgba(255, 224, 122, 0.72)";
        ctx.fillRect(x, y, w * shPct, Math.max(2, h * 0.45));
      }
      ctx.strokeStyle = "rgba(200, 160, 85, 0.85)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
      ctx.restore();
    }
  }

  // ==================== ORNATE XIANXIA 9-SLICE PANEL & RADIAL COOLDOWN SWEEP ====================
  const CanvasWidgets = {
    drawXianxiaFrame(ctx, x, y, w, h, opts = {}) {
      const bg = opts.bg || "rgba(11, 18, 30, 0.92)";
      const gold = opts.border || "#c8a055";
      const corner = opts.corner || 10;
      ctx.save();
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = "rgba(245, 214, 138, 0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);

      // Four antique-gold corner brackets
      ctx.strokeStyle = "#f5d68a";
      ctx.lineWidth = 2.2;
      const pts = [
        [[x, y + corner], [x, y], [x + corner, y]],
        [[x + w - corner, y], [x + w, y], [x + w, y + corner]],
        [[x, y + h - corner], [x, y + h], [x + corner, y + h]],
        [[x + w - corner, y + h], [x + w, y + h], [x + w, y + h - corner]],
      ];
      for (const poly of pts) {
        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        ctx.lineTo(poly[1][0], poly[1][1]);
        ctx.lineTo(poly[2][0], poly[2][1]);
        ctx.stroke();
      }
      ctx.restore();
    },

    drawRadialCooldown(ctx, cx, cy, radius, ratio0to1) {
      if (ratio0to1 <= 0.001) return;
      ctx.save();
      ctx.fillStyle = "rgba(6, 10, 18, 0.72)";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(ratio0to1, 0, 1));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },

    drawBaguaSeal(ctx, cx, cy, radius, rotation = 0, color = "#ffd45e") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fillRect(-radius * 0.14, -radius * 0.92, radius * 0.28, 2.5);
        ctx.fillRect(-radius * 0.14, -radius * 0.84, i % 2 === 0 ? radius * 0.28 : radius * 0.11, 2.5);
        if (i % 2 !== 0) ctx.fillRect(radius * 0.03, -radius * 0.84, radius * 0.11, 2.5);
        ctx.restore();
      }
      ctx.restore();
    },
  };

  return { ColorRGBA, DelayedHealthBar, CanvasWidgets };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 39_martial_arts_manual_library.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 39: TÀNG KINH CÁC — 24 ANCIENT XIANXIA MANUALS & COMPREHENSION ENGINE
// Mastery Tiers (Sơ Nhập -> Viên Mãn -> Đăng Phong Tạo Cực) & Dual Synergies
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Manuals = (() => {
  const { clamp } = TVK_Math;

  const MASTERY_TIERS = [
    { tier: 0, name: "Chưa Nhập Môn",      minExp: 0,    mult: 0.0 },
    { tier: 1, name: "Sơ Nhập Tầng 1",     minExp: 100,  mult: 1.0 },
    { tier: 2, name: "Tiểu Thành",         minExp: 350,  mult: 1.45 },
    { tier: 3, name: "Đại Thành",          minExp: 800,  mult: 2.05 },
    { tier: 4, name: "Viên Mãn",           minExp: 1600, mult: 2.85 },
    { tier: 5, name: "Đăng Phong Tạo Cực", minExp: 3000, mult: 4.00 },
  ];

  const MANUAL_LIBRARY = [
    { id: "man_01", name: "Thanh Vân Kiếm Điển",       grade: "Thiên", elem: "Kim",  role: "KiemTu", bonus: { atk: 24, critRate: 0.03 } },
    { id: "man_02", name: "Cửu Tiêu Ngự Kiếm Chân Quyết", grade: "Thần", elem: "Loi", role: "KiemTu", bonus: { atk: 34, critDmg: 0.12 } },
    { id: "man_03", name: "Vạn Kiếm Quy Tông Bí Lục",  grade: "Thần", elem: "Kim",  role: "KiemTu", bonus: { atk: 42, armorPen: 0.06 } },
    { id: "man_04", name: "Thái Cực Kiếm Tâm Kinh",    grade: "Địa",  elem: "Thuy", role: "KiemTu", bonus: { def: 18, maxHp: 180 } },
    { id: "man_05", name: "Huyết Sát Bá Đao Phổ",      grade: "Thiên", elem: "Hoa", role: "DaoTu",  bonus: { atk: 28, lifesteal: 0.015 } },
    { id: "man_06", name: "Thiên Ma Đồ Long Đao Quyết",grade: "Thần", elem: "Hoa",  role: "DaoTu",  bonus: { atk: 44, critDmg: 0.14 } },
    { id: "man_07", name: "Liệt Diễm Cuồng Đao Kinh",  grade: "Địa",  elem: "Hoa",  role: "DaoTu",  bonus: { atk: 22, critRate: 0.03 } },
    { id: "man_08", name: "Tu La Chiến Ý Tâm Pháp",    grade: "Thiên", elem: "Hoa", role: "DaoTu",  bonus: { maxHp: 240, atk: 20 } },
    { id: "man_09", name: "Ngũ Hành Hỗn Nguyên Quyết", grade: "Thần", elem: "HonNguyen", role: "PhapTu", bonus: { atk: 40, maxMp: 120 } },
    { id: "man_10", name: "Hàn Băng Tuyết Cung Kinh",  grade: "Thiên", elem: "Thuy",role: "PhapTu", bonus: { maxMp: 100, def: 22 } },
    { id: "man_11", name: "Tinh Hà Cửu Chuyển Pháp",   grade: "Thần", elem: "Loi",  role: "PhapTu", bonus: { atk: 38, critRate: 0.05 } },
    { id: "man_12", name: "Phần Thiên Chu Tước Quyết", grade: "Địa",  elem: "Hoa",  role: "PhapTu", bonus: { atk: 26, critDmg: 0.08 } },
    { id: "man_13", name: "Bất Diệt Kim Thân Quyết",   grade: "Thần", elem: "Tho",  role: "TheTu",  bonus: { maxHp: 460, def: 32 } },
    { id: "man_14", name: "Huyền Thiết Bát Quái Quyền",grade: "Thiên", elem: "Kim", role: "TheTu",  bonus: { atk: 26, def: 20 } },
    { id: "man_15", name: "Pháp Thiên Tượng Địa Kinh", grade: "Thần", elem: "Tho",  role: "TheTu",  bonus: { maxHp: 520, dmgReduction: 0.06 } },
    { id: "man_16", name: "Long Tượng Bàn Nhược Công", grade: "Địa",  elem: "Tho",  role: "TheTu",  bonus: { maxHp: 260, atk: 18 } },
    { id: "man_17", name: "Thanh Liên Tạo Hóa Quyết",  grade: "Thần", elem: "Moc",  role: "LinhTu", bonus: { maxHp: 320, spd: 24 } },
    { id: "man_18", name: "Bát Quái Thiên Cơ Trận Phổ",grade: "Thần", elem: "Loi",  role: "LinhTu", bonus: { atk: 32, maxMp: 140 } },
    { id: "man_19", name: "Cửu U Linh Đăng Bí Điển",   grade: "Thiên", elem: "Thuy",role: "LinhTu", bonus: { dodge: 0.04, atk: 22 } },
    { id: "man_20", name: "Trường Xuân Bất Lão Công",  grade: "Địa",  elem: "Moc",  role: "LinhTu", bonus: { maxHp: 280, def: 16 } },
    { id: "man_21", name: "Lăng Ba Ngự Phong Bộ",      grade: "Thiên", elem: "Moc", role: "All",    bonus: { spd: 32, dodge: 0.04 } },
    { id: "man_22", name: "Thái Cổ Đạo Tâm Kinh",      grade: "Thần", elem: "HonNguyen", role: "All", bonus: { atk: 30, maxHp: 300, def: 20 } },
    { id: "man_23", name: "Hỗn Độn Thôn Thiên Quyết",  grade: "Thần", elem: "HonNguyen", role: "All", bonus: { lifesteal: 0.025, atk: 36 } },
    { id: "man_24", name: "Cửu Thiên Nghịch Mệnh Lục", grade: "Tiên", elem: "HonNguyen", role: "All", bonus: { atk: 58, maxHp: 500, critRate: 0.06 } },
  ];

  // Dual-Manual Resonance Synergies (Equipping 2 matching manuals gives bonus!)
  const MANUAL_SYNERGIES = [
    { id: "syn_sword_god",   name: "Kiếm Thần Hợp Nhất",   pair: ["man_01", "man_03"], bonus: { atk: 45, critDmg: 0.15 } },
    { id: "syn_ice_thunder", name: "Băng Lôi Giao Hòa",    pair: ["man_10", "man_11"], bonus: { atk: 42, maxMp: 180 } },
    { id: "syn_blood_demon", name: "Huyết Ma Vô Địch",     pair: ["man_05", "man_06"], bonus: { atk: 50, lifesteal: 0.03 } },
    { id: "syn_titan_body",  name: "Kim Thân Bất Tử",      pair: ["man_13", "man_15"], bonus: { maxHp: 750, dmgReduction: 0.08 } },
    { id: "syn_destiny",     name: "Nghịch Thiên Đạo Tổ",  pair: ["man_22", "man_24"], bonus: { atk: 80, maxHp: 650, critRate: 0.08 } },
  ];

  class ManualLibraryEngine {
    constructor() {
      this.masteryExp = new Map(); // manualId -> exp
      this.equippedSlots = [null, null, null, null]; // Up to 4 active manuals!
    }

    learn(manualId, initialExp = 100) {
      const m = MANUAL_LIBRARY.find((x) => x.id === manualId);
      if (!m) return false;
      this.masteryExp.set(manualId, Math.max(this.masteryExp.get(manualId) || 0, initialExp));
      return true;
    }

    comprehend(manualId, expGain = 120) {
      if (!this.masteryExp.has(manualId)) this.learn(manualId, 0);
      const next = Math.min(5000, (this.masteryExp.get(manualId) || 0) + expGain);
      this.masteryExp.set(manualId, next);
      return { manualId, exp: next, tier: this.getTier(manualId) };
    }

    getTier(manualId) {
      const exp = this.masteryExp.get(manualId) || 0;
      let cur = MASTERY_TIERS[0];
      for (const t of MASTERY_TIERS) if (exp >= t.minExp) cur = t;
      return cur;
    }

    equip(slotIdx, manualId) {
      if (slotIdx < 0 || slotIdx >= 4) return false;
      if (manualId && !this.masteryExp.has(manualId)) return false;
      this.equippedSlots[slotIdx] = manualId;
      return true;
    }

    getActiveSynergies() {
      const eq = new Set(this.equippedSlots.filter(Boolean));
      return MANUAL_SYNERGIES.filter((s) => s.pair.every((id) => eq.has(id)));
    }

    applyToStatSheet(statSheet) {
      statSheet.removeBySource("manuals");
      for (const id of this.equippedSlots) {
        if (!id) continue;
        const m = MANUAL_LIBRARY.find((x) => x.id === id);
        if (!m) continue;
        const tier = this.getTier(id);
        for (const [stat, val] of Object.entries(m.bonus)) {
          statSheet.addModifier({ stat, type: "flat", value: val * tier.mult, source: "manuals" });
        }
      }
      for (const syn of this.getActiveSynergies()) {
        for (const [stat, val] of Object.entries(syn.bonus)) {
          statSheet.addModifier({ stat, type: "flat", value: val, source: "manuals" });
        }
      }
    }
  }

  return { MASTERY_TIERS, MANUAL_LIBRARY, MANUAL_SYNERGIES, ManualLibraryEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 40_world_biomes_landmarks_atlas.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 40: 20-LANDMARK OPEN-WORLD ATLAS, WAYPOINTS & EXPLORATION DISCOVERY
// Complete Xianxia Geography spanning all 4 Painted Continents
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_WorldAtlas = (() => {
  const LANDMARKS = [
    { id: "lm_01", biome: 0, name: "Quảng Trường Bát Quái Hoàng Thành", x: 896,  y: 1390, lv: 100, tpCost: 0,   safe: true,  lore: "Trái tim của Thanh Vân Hoàng Thành, nơi đặt Truyền Tống Trận thông tứ hải." },
    { id: "lm_02", biome: 0, name: "Lầu Vạn Bảo Các",                   x: 665,  y: 1470, lv: 100, tpCost: 0,   safe: true,  lore: "Tụ hội bảo vật thiên hạ do Tô Vân Ninh chưởng quản." },
    { id: "lm_03", biome: 0, name: "Võ Đài Huyết Chiến",                x: 1130, y: 1470, lv: 100, tpCost: 0,   safe: true,  lore: "Nơi Long Thương tuyển chọn anh hào và tổ chức tỷ võ Bang Hội." },
    { id: "lm_04", biome: 0, name: "Cổng Bí Cảnh Cửu Trọng",            x: 1110, y: 1295, lv: 105, tpCost: 0,   safe: true,  lore: "Khe nứt hư không dẫn thẳng vào Tháp Thí Luyện 10 Tầng." },
    { id: "lm_05", biome: 1, name: "Cầu Đá Suối Ngọc Thanh Vân",        x: 896,  y: 1020, lv: 110, tpCost: 15,  safe: false, lore: "Cây cầu cổ bắc qua dòng linh tuyền nối nội thành với rừng trúc." },
    { id: "lm_06", biome: 1, name: "Rừng Đào Ngoại Thành",              x: 540,  y: 680,  lv: 120, tpCost: 20,  safe: false, lore: "Hoa đào rơi quanh năm nhưng ẩn giấu bầy Thanh Vân Ma Lang." },
    { id: "lm_07", biome: 1, name: "Tế Đàn Độ Kiếp Cổ Xưa",             x: 896,  y: 340,  lv: 145, tpCost: 25,  safe: false, lore: "Đài đá tám cột trên đỉnh núi, nơi các tiền bối dẫn Thiên Lôi Độ Kiếp." },
    { id: "lm_08", biome: 1, name: "Hang Ổ Lang Vương",                 x: 1380, y: 540,  lv: 160, tpCost: 30,  safe: false, lore: "Lãnh địa của Lang Vương Ngoại Thành." },

    { id: "lm_09", biome: 2, name: "Cổng Đá Huyền Trúc Bí Cảnh",        x: 2680, y: 1540, lv: 165, tpCost: 35,  safe: false, lore: "Màn sương xanh dày đặc bao phủ khu rừng trúc cổ nghìn năm." },
    { id: "lm_10", biome: 2, name: "Cầu Rêu Băng Tuyền",                x: 2680, y: 1120, lv: 185, tpCost: 40,  safe: false, lore: "Ranh giới chuyển giao giữa rừng trúc xanh và thung lũng băng giá." },
    { id: "lm_11", biome: 2, name: "Hồ Ly Mê Trận",                     x: 2240, y: 1280, lv: 205, tpCost: 45,  safe: false, lore: "Nơi Yêu Hồ Trúc Lâm giăng ảo ảnh mê hoặc tán tu lạc bước." },
    { id: "lm_12", biome: 3, name: "Thung Lũng Băng Tinh",              x: 3120, y: 740,  lv: 235, tpCost: 55,  safe: false, lore: "Tinh thể băng nghìn năm phát sáng màu lam dịu dưới ánh sao." },
    { id: "lm_13", biome: 3, name: "Di Tích Hàn Băng Cổ Cung",          x: 2680, y: 380,  lv: 270, tpCost: 65,  safe: false, lore: "Cố hương thất lạc của Tô Vân Ninh, nơi Băng Cung Trưởng Lão canh giữ." },

    { id: "lm_14", biome: 4, name: "Cầu Rồng Dung Nham",                x: 896,  y: 2680, lv: 295, tpCost: 75,  safe: false, lore: "Cây cầu đá khắc rồng bắc ngang biển dung nham sôi sục." },
    { id: "lm_15", biome: 4, name: "Đài Bát Quái Xích Diễm",            x: 896,  y: 2180, lv: 325, tpCost: 85,  safe: false, lore: "Trận đồ hỏa ma khổng lồ nơi Viêm Đế Cổ Mộ ngự trị." },
    { id: "lm_16", biome: 4, name: "Hẻm Núi Hắc Viêm",                  x: 420,  y: 2880, lv: 345, tpCost: 90,  safe: false, lore: "Nơi rèn nên những thanh Huyết Sát Đao khét tiếng giang hồ." },

    { id: "lm_17", biome: 5, name: "Bậc Thang Ngân Hà Cửu Thiên",       x: 2680, y: 3250, lv: 360, tpCost: 110, safe: false, lore: "Con đường bạch ngọc lơ lửng giữa biển mây và dải ngân hà." },
    { id: "lm_18", biome: 5, name: "Vòng Tròn Thần Tướng",              x: 2680, y: 2740, lv: 420, tpCost: 130, safe: false, lore: "Nơi Thiên Binh Cổ Thần tuần tra ngăn kẻ phàm bước lên thiên đình." },
    { id: "lm_19", biome: 5, name: "Cung Điện Bạch Ngọc Chí Tôn",       x: 2680, y: 2320, lv: 520, tpCost: 150, safe: false, lore: "Ngai vàng Cửu Thiên và trận địa quyết chiến Cổ Long Hỗn Nguyên!" },
    { id: "lm_20", biome: 5, name: "Đài Quan Tinh Hỗn Nguyên",          x: 3180, y: 2220, lv: 600, tpCost: 180, safe: false, lore: "Điểm cao nhất của Tam Giới, tương truyền chạm tới cánh cửa Đại La." },
  ];

  class WorldAtlasEngine {
    constructor() {
      this.discovered = new Set(["lm_01", "lm_02", "lm_03", "lm_04"]);
    }

    checkDiscovery(x, y, radius = 160) {
      const newly = [];
      for (const lm of LANDMARKS) {
        if (this.discovered.has(lm.id)) continue;
        if (Math.hypot(lm.x - x, lm.y - y) <= radius) {
          this.discovered.add(lm.id);
          newly.push(lm);
        }
      }
      return newly;
    }

    getNearestLandmark(x, y) {
      let best = LANDMARKS[0], bestD = Infinity;
      for (const lm of LANDMARKS) {
        const d = Math.hypot(lm.x - x, lm.y - y);
        if (d < bestD) { bestD = d; best = lm; }
      }
      return { landmark: best, distance: Math.round(bestD) };
    }

    getFastTravelList() {
      return LANDMARKS.map((lm) => ({ ...lm, unlocked: this.discovered.has(lm.id) }));
    }

    getDiscoveryProgress() {
      return {
        discovered: this.discovered.size,
        total: LANDMARKS.length,
        pct: Math.round((this.discovered.size / LANDMARKS.length) * 100),
      };
    }
  }

  return { LANDMARKS, WorldAtlasEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 41_ai_npc_conversation_engine.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 41: CONTEXT-AWARE NPC CONVERSATION, RUMOR MILL & DYNAMIC GREETINGS
// Reacts live to Realm, Affinity Tier, Time of Day (Night Secrets) & Weather!
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_NpcSpeech = (() => {
  const { PRNG } = TVK_Math;

  const GREETING_BANKS = {
    tanmoc: {
      low: [
        "Đạo hữu mới nhập môn, nhớ luyện chiêu trên Mộc Nhân để nắm vững nhịp xuất kiếm.",
        "Thanh Vân Hoàng Thành tuy yên bình, nhưng ngoài cổng Bắc Ma Lang đã bắt đầu lộng hành.",
        "Kiếm đạo cốt ở chữ Tĩnh. Đừng ham sát phạt mà quên tích 36 Chu Thiên Cảm Khí.",
      ],
      mid: [
        "Khí tức trên người đạo hữu đã tinh thuần hơn trước rất nhiều! Hôm nào rảnh ta cùng uống chén Trà Thanh Vân nhé.",
        "Mỗi khi gió lạnh thổi từ Huyền Trúc về, vết thương cũ trên thanh tàn kiếm của ta lại nhói lên...",
        "Đạo hữu có thấy trên thanh kiếm của ta khắc hai chữ 'Nghịch Mệnh'? Đợi ngươi đạt Sinh Tử Chi Giao, ta sẽ kể ngọn ngành.",
      ],
      high: [
        "Gặp được truyền nhân như đạo hữu, ba trăm năm ẩn cư tại Hoàng Thành này quả không uổng phí!",
        "Nếu Cổ Long thực sự phá ấn, thanh Thanh Vân Tổ Sư Kiếm này nhất định sẽ đồng hành cùng ngươi chiến tới hơi thở cuối cùng!",
      ],
      night: [
        "(Đêm khuya) Gió đêm Giờ Tý mang theo hàn khí từ Cửu Thiên... Đạo hữu cũng không ngủ được sao?",
      ],
    },
    vanbao: {
      low: [
        "Hoan nghênh quang lâm Vạn Bảo Các! Đan dược, bảo rương hay quà tặng hảo cảm đều có đủ cả.",
        "Nếu săn được trang bị dư thừa, đạo hữu có thể mang lên Hoán Bảo Đài [G] giao dịch cùng tu sĩ toàn khu.",
      ],
      mid: [
        "A, là đạo hữu! Ta vừa giữ lại mấy bình Băng Tâm Liên Trà ngon nhất, mời đạo hữu ngồi nghỉ chân một lát.",
        "Đạo hữu từng tới Di Tích Hàn Băng Cổ Cung chưa? Nếu nhặt được mảnh dây đàn cổ nào, xin hãy báo cho ta biết nhé...",
      ],
      high: [
        "Ở Hoàng Thành đông đúc này, chỉ khi nói chuyện cùng đạo hữu ta mới thấy lòng bình yên như trở về cố hương.",
        "Tín vật Băng Cung ta đã giao cho đạo hữu rồi. Dù đại kiếp ập đến, Vạn Bảo Các mãi là hậu phương vững chắc của ngươi!",
      ],
      night: [
        "(Đêm khuya trên cầu đá) Ánh trăng phản chiếu xuống suối ngọc... rất giống mặt hồ đóng băng ở cố hương năm xưa.",
      ],
    },
    thienco: {
      low: [
        "Thiên cơ bất khả lộ, nhưng Tinh Bàn xoay chuyển đã báo hiệu thời đại mới bắt đầu.",
        "Bấm [M] để quan sát Tứ Đại Lục — khi cần thiết, ta có thể xoay chuyển Seed tạo lại toàn bộ địa mạch!",
      ],
      mid: [
        "Thú vị thay! Quỹ đạo sao mệnh của đạo hữu hoàn toàn thoát khỏi số mệnh vốn có của Tam Giới!",
        "Trong Cửu Trọng Bí Cảnh [F] ẩn giấu 10 tầng thử thách, mỗi tầng đều là một mảnh ghép ký ức của trận chiến 300 năm trước.",
      ],
      high: [
        "Quả nhiên ngươi chính là 'Nghịch Mệnh Giả' mà ta chờ đợi suốt ba kỷ nguyên! Tinh Bàn này nay phó thác cho ngươi.",
      ],
      night: [
        "(Đêm khuya quan tinh) Nhìn kìa! Sao Phá Quân đang rực đỏ phía Thượng Giới — Cổ Long sắp thức tỉnh hoàn toàn rồi!",
      ],
    },
    vodai: {
      low: [
        "Muốn mạnh lên thì đừng chỉ ngồi trong thành! Ra Võ Đài khiêu chiến PK hoặc bước vào Tháp Thí Luyện ngay!",
        "Gia nhập một trong Tứ Đại Tông Môn sẽ giúp lực chiến của ngươi tăng vọt!",
      ],
      mid: [
        "Khá lắm! Đòn đánh vừa rồi trên Mộc Nhân của ngươi có lực sát thương khiến cả Võ Đài phải ngoái nhìn!",
        "Có mang theo Huyết Long Liệt Tửu không? Uống một chén rồi ta chỉ ngươi cách né vòng đỏ AoE của Boss!",
      ],
      high: [
        "Ha ha ha! Từ nay ngươi là huynh đệ sinh tử của Long Thương ta! Ra trận Xích Diễm hay Thượng Giới, ta luôn kề vai sát cánh!",
      ],
      night: [
        "(Đêm khuya tửu quán) Ba trăm năm trước, anh em Huyết Chiến Đường đã ngã xuống giữ cửa Xích Diễm... Chén rượu này ta kính họ!",
      ],
    },
  };

  const TAVERN_RUMORS = [
    "Nghe đồn vào Giờ Tý, Lạc Vô Trần thường ra cổng Bắc canh gác và tiết lộ bí mật về thanh tàn kiếm.",
    "Tô Vân Ninh rất thích Băng Tâm Liên Hoa — tặng đúng quà yêu thích giúp tăng vọt +35 điểm Hảo Cảm!",
    "Đạt Hảo Cảm 100 (Sinh Tử Chi Giao) với cả 4 NPC sẽ mở khóa 4 món Trang Bị Thần Thoại ẩn không thể mua ở bất kỳ đâu!",
    "Khi Boss hiện vòng tròn đỏ trên mặt đất, hãy bấm nhanh [Shift] để Lướt né toàn bộ sát thương chí mạng!",
    "Bấm [V] để Ngự Kiếm Phi Hành tăng tốc độ di chuyển cực nhanh khi đi mở Rương Bảo Vật trên bản đồ!",
    "Tổ hợp chiêu [1 → 3 → 5] kích hoạt Thanh Vân Kiếm Trận Cộng Hưởng gây thêm +35% sát thương!",
  ];

  class NpcConversationEngine {
    constructor(seed = 1234) {
      this.rng = new PRNG(seed);
    }

    getContextualGreeting(npcId, { affinity = 10, hour = 10, weatherId = "clear" } = {}) {
      const bank = GREETING_BANKS[npcId] || GREETING_BANKS.tanmoc;
      const isNight = hour >= 21 || hour < 5;
      if (isNight && bank.night && this.rng.chance(0.65)) {
        return { text: this.rng.pick(bank.night), isNightSecret: true };
      }
      const pool = affinity >= 100 ? bank.high : (affinity >= 30 ? bank.mid : bank.low);
      let line = this.rng.pick(pool);
      if (weatherId === "eclipse") line += " (Cẩn thận! Huyết Nguyệt đang lên, ma khí ngoài thành tăng mạnh!)";
      return { text: line, isNightSecret: false };
    }

    getRandomRumor() {
      return this.rng.pick(TAVERN_RUMORS);
    }
  }

  return { GREETING_BANKS, TAVERN_RUMORS, NpcConversationEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 42_cross_realm_tournament.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 42: CROSS-REALM MARTIAL ARTS TOURNAMENT BRACKET (LUẬN KIẾM ĐẠI HỘI)
// 16-Player Knockout Bracket, Auto Match Resolver, Spectator Bets & Hall of Fame
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Tournament = (() => {
  const { PRNG } = TVK_Math;

  class TournamentBracketEngine {
    constructor(name = "Thanh Vân Luận Kiếm Đại Hội", seed = 2026) {
      this.name = name;
      this.rng = new PRNG(seed);
      this.participants = [];
      this.rounds = []; // rounds[r] = [ { matchId, a, b, winner, scoreA, scoreB, done } ]
      this.champion = null;
      this.bets = new Map(); // bettorId -> { targetId, amount }
      this.hallOfFame = [];
    }

    registerParticipant(player) {
      if (this.participants.length >= 16) return { ok: false, reason: "FULL" };
      if (this.participants.some((p) => p.id === player.id)) return { ok: false, reason: "DUPLICATE" };
      this.participants.push({
        id: player.id,
        name: player.name,
        roleId: player.roleId || "KiemTu",
        power: player.power || 5000,
        guild: player.guild || "Tán Tu",
      });
      return { ok: true, count: this.participants.length };
    }

    fillWithAiMasters() {
      const masters = [
        { name: "Tô Thanh Loan", roleId: "KiemTu", power: 48200, guild: "Thanh Vân" },
        { name: "Viêm Đế [Ma]", roleId: "DaoTu", power: 62400, guild: "Huyết Sát" },
        { name: "Mạc Vô Tình", roleId: "PhapTu", power: 35600, guild: "Huyền Thiên" },
        { name: "Đông Hải Long Nữ", roleId: "LinhTu", power: 54100, guild: "Cửu U" },
        { name: "Lý Trường Phong", roleId: "TheTu", power: 29800, guild: "Thanh Vân" },
        { name: "Bạch Tiểu Thuần", roleId: "KiemTu", power: 31200, guild: "Tán Tu" },
        { name: "Huyết Y Ma Nữ", roleId: "DaoTu", power: 44500, guild: "Huyết Sát" },
        { name: "Cửu U Thánh Tử", roleId: "LinhTu", power: 46800, guild: "Cửu U" },
        { name: "Hàn Sương Kiếm Khách", roleId: "KiemTu", power: 39400, guild: "Huyền Thiên" },
        { name: "Thiết Quyền Hộ Pháp", roleId: "TheTu", power: 37200, guild: "Thanh Vân" },
        { name: "Lôi Âm Pháp Vương", roleId: "PhapTu", power: 51000, guild: "Huyền Thiên" },
        { name: "Xích Hỏa Tôn Giả", roleId: "PhapTu", power: 49200, guild: "Huyết Sát" },
        { name: "Ngọc Tiêu Tiên Tử", roleId: "LinhTu", power: 41800, guild: "Thanh Vân" },
        { name: "Bắc Minh Đao Vương", roleId: "DaoTu", power: 53400, guild: "Cửu U" },
        { name: "Thái Hư Đạo Nhân", roleId: "KiemTu", power: 47600, guild: "Tán Tu" },
        { name: "Kim Cương La Hán", roleId: "TheTu", power: 45900, guild: "Huyền Thiên" },
      ];
      let idx = 0;
      while (this.participants.length < 16 && idx < masters.length) {
        const m = masters[idx++];
        this.registerParticipant({ id: `ai_t_${idx}`, ...m });
      }
      return this.participants.length;
    }

    generateBracket() {
      if (this.participants.length < 2) this.fillWithAiMasters();
      const seeded = this.rng.shuffle(this.participants.slice(0, 16));
      const round0 = [];
      for (let i = 0; i < seeded.length; i += 2) {
        round0.push({
          matchId: `r0_m${i / 2}`,
          a: seeded[i],
          b: seeded[i + 1] || null,
          winner: null,
          done: false,
        });
      }
      this.rounds = [round0];
      this.champion = null;
      return this.rounds;
    }

    placeBet(bettorId, participantId, goldAmount) {
      if (this.champion) return { ok: false, reason: "TOURNAMENT_OVER" };
      this.bets.set(bettorId, { targetId: participantId, amount: Math.max(10, Math.round(goldAmount)) });
      return { ok: true };
    }

    resolveCurrentRound() {
      const rIdx = this.rounds.length - 1;
      const curRound = this.rounds[rIdx];
      if (!curRound) return null;

      const winners = [];
      for (const m of curRound) {
        if (!m.b) { m.winner = m.a; m.done = true; winners.push(m.a); continue; }
        const pA = m.a.power * (0.85 + this.rng.next() * 0.30);
        const pB = m.b.power * (0.85 + this.rng.next() * 0.30);
        m.winner = pA >= pB ? m.a : m.b;
        m.done = true;
        winners.push(m.winner);
      }

      if (winners.length === 1) {
        this.champion = winners[0];
        this.hallOfFame.unshift({ season: this.hallOfFame.length + 1, champion: this.champion, ts: Date.now() });
        const payouts = this._settleBets();
        return { finished: true, champion: this.champion, payouts };
      }

      const nextRound = [];
      for (let i = 0; i < winners.length; i += 2) {
        nextRound.push({
          matchId: `r${rIdx + 1}_m${i / 2}`,
          a: winners[i],
          b: winners[i + 1] || null,
          winner: null,
          done: false,
        });
      }
      this.rounds.push(nextRound);
      return { finished: false, nextRoundCount: nextRound.length };
    }

    runFullTournament() {
      if (this.rounds.length === 0) this.generateBracket();
      let res = { finished: false };
      let guard = 0;
      while (!res.finished && guard++ < 8) res = this.resolveCurrentRound();
      return res;
    }

    _settleBets() {
      const out = [];
      for (const [bettorId, b] of this.bets.entries()) {
        const won = this.champion && b.targetId === this.champion.id;
        out.push({ bettorId, won, payout: won ? Math.round(b.amount * 3.5) : 0 });
      }
      this.bets.clear();
      return out;
    }
  }

  return { TournamentBracketEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 43_sect_mentorship_marriage.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 43: MENTORSHIP (SƯ ĐỒ) & IMMORTAL DAO COMPANION (ĐẠO LỮ SONG TU)
// Master-Disciple Graduation, Dual Cultivation Qi Bonus & Ring Teleport
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Bonds = (() => {
  const { clamp } = TVK_Math;

  const MENTOR_MILESTONES = [
    { id: "ms_1", name: "Đệ Tử Đạt Lv.130",    reqLv: 130, masterGold: 300, discipleGold: 450, masterPts: 50 },
    { id: "ms_2", name: "Đệ Tử Đạt Trúc Cơ",   reqRealm: 2, masterGold: 500, discipleGold: 700, masterPts: 90 },
    { id: "ms_3", name: "Đệ Tử Vượt Tháp T3",  reqTower: 3, masterGold: 750, discipleGold: 950, masterPts: 140 },
    { id: "ms_4", name: "Xuất Sư Đại Lễ",      reqLv: 220, masterGold: 1500, discipleGold: 2000, masterPts: 300 },
  ];

  class MentorshipEngine {
    constructor() {
      this.pairs = new Map(); // pairId -> { masterId, discipleId, createdAt, claimedMilestones: Set, graduated }
      this.mentorPoints = new Map(); // masterId -> points
    }

    bind(masterId, discipleId) {
      if (masterId === discipleId) return { ok: false, reason: "SELF_MENTOR" };
      const id = `ment_${masterId}_${discipleId}`;
      if (this.pairs.has(id)) return { ok: false, reason: "ALREADY_BOUND" };
      const pair = { id, masterId, discipleId, createdAt: Date.now(), claimedMilestones: new Set(), graduated: false };
      this.pairs.set(id, pair);
      return { ok: true, pair };
    }

    evaluateMilestones(pairId, discipleStats) {
      const p = this.pairs.get(pairId);
      if (!p) return [];
      const unlocked = [];
      for (const m of MENTOR_MILESTONES) {
        if (p.claimedMilestones.has(m.id)) continue;
        const okLv = !m.reqLv || (discipleStats.level || 100) >= m.reqLv;
        const okRm = !m.reqRealm || (discipleStats.realmIdx || 0) >= m.reqRealm;
        const okTw = !m.reqTower || (discipleStats.towerBest || 0) >= m.reqTower;
        if (okLv && okRm && okTw) {
          p.claimedMilestones.add(m.id);
          this.mentorPoints.set(p.masterId, (this.mentorPoints.get(p.masterId) || 0) + m.masterPts);
          if (m.id === "ms_4") p.graduated = true;
          unlocked.push(m);
        }
      }
      return unlocked;
    }

    getMentorRank(masterId) {
      const pts = this.mentorPoints.get(masterId) || 0;
      if (pts >= 1000) return "Nhất Đại Tông Sư";
      if (pts >= 450)  return "Thanh Vân Danh Sư";
      if (pts >= 150)  return "Truyền Đạo Trưởng Lão";
      return "Sơ Nhập Sư Đạo";
    }
  }

  // ==================== IMMORTAL DAO COMPANION (ĐẠO LỮ SONG TU) ====================
  const BOND_TIERS = [
    { lv: 1, name: "Tâm Đầu Ý Hợp",    minPts: 0,    qiBonus: 0.20, atkBonus: 15,  hpBonus: 150 },
    { lv: 2, name: "Song Kiếm Hợp Bích",minPts: 200,  qiBonus: 0.30, atkBonus: 35,  hpBonus: 320 },
    { lv: 3, name: "Bạch Thủ Đồng Tâm", minPts: 600,  qiBonus: 0.42, atkBonus: 65,  hpBonus: 580 },
    { lv: 4, name: "Tam Sinh Tam Thế",  minPts: 1400, qiBonus: 0.58, atkBonus: 110, hpBonus: 950 },
    { lv: 5, name: "Cửu Thiên Đạo Lữ",  minPts: 2800, qiBonus: 0.80, atkBonus: 175, hpBonus: 1600 },
  ];

  class DaoCompanionEngine {
    constructor() {
      this.couples = new Map(); // coupleId -> { aId, bId, bondPoints, ringLevel, dualCultivating, startedAt }
    }

    formBond(playerAId, playerBId) {
      if (playerAId === playerBId) return { ok: false, reason: "SELF_BOND" };
      const id = playerAId < playerBId ? `cpl_${playerAId}_${playerBId}` : `cpl_${playerBId}_${playerAId}`;
      if (this.couples.has(id)) return { ok: false, reason: "ALREADY_COUPLED" };
      const c = { id, aId: playerAId, bId: playerBId, bondPoints: 100, ringLevel: 1, dualCultivating: false, startedAt: Date.now() };
      this.couples.set(id, c);
      return { ok: true, couple: c };
    }

    getBondTier(coupleId) {
      const c = this.couples.get(coupleId);
      if (!c) return null;
      let cur = BOND_TIERS[0];
      for (const t of BOND_TIERS) if (c.bondPoints >= t.minPts) cur = t;
      return cur;
    }

    addBondPoints(coupleId, pts) {
      const c = this.couples.get(coupleId);
      if (!c) return null;
      c.bondPoints = clamp(c.bondPoints + pts, 0, 99999);
      return { bondPoints: c.bondPoints, tier: this.getBondTier(coupleId) };
    }

    // Dual Cultivation (Song Tu) grants huge Qi multiplier when both partners meditate within 180px!
    evaluateDualCultivation(coupleId, posA, posB, bothMeditating) {
      const c = this.couples.get(coupleId);
      if (!c) return { active: false, qiMultiplier: 1.0 };
      const dist = Math.hypot(posA.x - posB.x, posA.y - posB.y);
      c.dualCultivating = Boolean(bothMeditating && dist <= 180);
      const tier = this.getBondTier(coupleId);
      return {
        active: c.dualCultivating,
        qiMultiplier: c.dualCultivating ? (1 + tier.qiBonus) : 1.0,
        tier,
      };
    }
  }

  return { MENTOR_MILESTONES, BOND_TIERS, MentorshipEngine, DaoCompanionEngine };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 44_world_music_ambience_sequencer.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 44: ADAPTIVE XIANXIA PENTATONIC MUSIC & AMBIENCE DIRECTOR
// 6 Biome Scales, 4 Combat Intensity Layers & Environmental Soundscape Cues
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_MusicDirector = (() => {
  const { clamp } = TVK_Math;

  const BIOME_SCORES = {
    0: {
      name: "Thanh Vân Hoàng Thành — Cổ Cầm Thanh Nhã",
      bpm: 84,
      ambience: "temple_chime",
      melody: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.00],
      bass:   [261.63, 196.00, 220.00, 261.63],
    },
    1: {
      name: "Thanh Vân Ngoại Thành — Tiêu Sáo Du Hiệp",
      bpm: 98,
      ambience: "soft_wind",
      melody: [440.00, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 587.33],
      bass:   [220.00, 261.63, 196.00, 220.00],
    },
    2: {
      name: "Huyền Trúc Bí Cảnh — Sương Trúc Huyền Ảo",
      bpm: 90,
      ambience: "bamboo_rustle",
      melody: [392.00, 440.00, 523.25, 659.25, 587.33, 523.25, 440.00, 392.00],
      bass:   [196.00, 220.00, 164.81, 196.00],
    },
    3: {
      name: "Hàn Băng Tuyết Sơn — Băng Phách Hàn Cầm",
      bpm: 78,
      ambience: "frost_wind",
      melody: [659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 440.00],
      bass:   [220.00, 164.81, 196.00, 220.00],
    },
    4: {
      name: "Xích Diễm Ma Vực — Chiến Cổ Phần Thiên",
      bpm: 124,
      ambience: "lava_rumble",
      melody: [293.66, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 261.63],
      bass:   [146.83, 130.81, 146.83, 110.00],
    },
    5: {
      name: "Thượng Giới Cửu Thiên — Thiên Đình Quyết Chiến",
      bpm: 132,
      ambience: "celestial_bells",
      melody: [587.33, 659.25, 783.99, 880.00, 1046.50, 880.00, 783.99, 659.25],
      bass:   [293.66, 220.00, 261.63, 293.66],
    },
  };

  class AdaptiveMusicDirector {
    constructor(audioEngine = null) {
      this.audio = audioEngine;
      this.currentBiome = 0;
      this.intensity = 0; // 0 = peaceful, 1 = skirmish, 2 = boss, 3 = world boss enrage
      this.stepIndex = 0;
      this.beatAccum = 0;
      this.enabled = false;
    }

    setBiome(biomeId) {
      this.currentBiome = BIOME_SCORES[biomeId] ? biomeId : 0;
    }

    setCombatIntensity(level0to3) {
      this.intensity = clamp(Math.round(level0to3), 0, 3);
    }

    getCurrentTrack() {
      return BIOME_SCORES[this.currentBiome] || BIOME_SCORES[0];
    }

    update(dt) {
      const track = this.getCurrentTrack();
      const effectiveBpm = track.bpm * (1 + this.intensity * 0.12);
      const secPerBeat = 60 / effectiveBpm;
      this.beatAccum += dt;
      if (this.beatAccum < secPerBeat) return null;
      this.beatAccum -= secPerBeat;

      const noteHz = track.melody[this.stepIndex % track.melody.length];
      const bassHz = track.bass[Math.floor(this.stepIndex / 2) % track.bass.length];
      const step = this.stepIndex++;

      if (this.enabled && this.audio && !this.audio.muted) {
        this.audio.playTone({ f0: noteHz, f1: noteHz * 0.996, dur: secPerBeat * 0.85, vol: 0.045, type: "triangle" });
        if (step % 2 === 0) {
          this.audio.playTone({ f0: bassHz, dur: secPerBeat * 1.4, vol: 0.038, type: "sine" });
        }
        // Combat percussion pulse during Boss / Skirmish!
        if (this.intensity >= 1 && step % 2 === 1) {
          this.audio.playTone({ f0: 110 + this.intensity * 20, f1: 48, dur: 0.09, vol: 0.04 + this.intensity * 0.015, type: "square" });
        }
      }
      return { trackName: track.name, step, noteHz, bassHz, intensity: this.intensity };
    }
  }

  return { BIOME_SCORES, AdaptiveMusicDirector };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 44b_boss_pattern_scripting.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 44B: BULLET-HELL BOSS DANMAKU & PATTERN SCRIPTING ENGINE
// Spiral Barrages, Cross Lasers, Homing Orbs & Safe-Spot Arena Patterns
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_BossPatterns = (() => {
  const { Vec2, TWO_PI } = TVK_Math;

  class DanmakuPatternEmitter {
    constructor() {
      this.activePatterns = [];
    }

    // Spawn a multi-wave rotating spiral bullet barrage (for World Boss Cổ Long & Ma Đế!)
    emitSpiralBarrage(origin, { arms = 6, waves = 4, waveInterval = 0.35, speed = 260, rotPerWave = 0.28, color = "#ff6670" } = {}) {
      const pat = {
        type: "spiral",
        origin: new Vec2(origin.x, origin.y),
        arms, wavesLeft: waves, waveInterval, timer: 0, speed, rotPerWave, angle: 0, color,
      };
      this.activePatterns.push(pat);
      return pat;
    }

    // Spawn expanding shockwave ring with a safe directional gap!
    emitSafeGapRing(origin, { projectileCount = 16, gapIndex = 0, gapWidth = 3, speed = 240, color = "#cfa2ff" } = {}) {
      const bullets = [];
      for (let i = 0; i < projectileCount; i++) {
        const distFromGap = Math.abs(i - gapIndex);
        if (distFromGap < gapWidth) continue;
        const a = (i / projectileCount) * TWO_PI;
        bullets.push({
          x: origin.x, y: origin.y,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          color, radius: 10, life: 2.2,
        });
      }
      return bullets;
    }

    // Spawn X-pattern or +-pattern crossing celestial sword beams
    emitCrossBeams(origin, { diagonal = false, length = 320, width = 36, warnSec = 1.1, damage = 220 } = {}) {
      const baseAngle = diagonal ? Math.PI * 0.25 : 0;
      const beams = [];
      for (let i = 0; i < 4; i++) {
        beams.push({
          originX: origin.x, originY: origin.y,
          angle: baseAngle + i * (Math.PI * 0.5),
          length, halfWidth: width * 0.5,
          warnSec, elapsed: 0, fired: false, damage,
        });
      }
      this.activePatterns.push({ type: "beams", beams });
      return beams;
    }

    update(dt, onSpawnBullet = null, onFireBeam = null) {
      for (let i = this.activePatterns.length - 1; i >= 0; i--) {
        const pat = this.activePatterns[i];
        if (pat.type === "spiral") {
          pat.timer -= dt;
          if (pat.timer <= 0) {
            pat.timer = pat.waveInterval;
            pat.wavesLeft--;
            for (let a = 0; a < pat.arms; a++) {
              const ang = pat.angle + (a / pat.arms) * TWO_PI;
              const b = {
                x: pat.origin.x, y: pat.origin.y,
                vx: Math.cos(ang) * pat.speed, vy: Math.sin(ang) * pat.speed,
                color: pat.color, radius: 9, life: 2.0,
              };
              if (onSpawnBullet) onSpawnBullet(b);
            }
            pat.angle += pat.rotPerWave;
            if (pat.wavesLeft <= 0) this.activePatterns.splice(i, 1);
          }
        } else if (pat.type === "beams") {
          let allDone = true;
          for (const bm of pat.beams) {
            if (bm.fired) continue;
            allDone = false;
            bm.elapsed += dt;
            if (bm.elapsed >= bm.warnSec) {
              bm.fired = true;
              if (onFireBeam) onFireBeam(bm);
            }
          }
          if (allDone) this.activePatterns.splice(i, 1);
        }
      }
    }

    get activeCount() { return this.activePatterns.length; }
  }

  return { DanmakuPatternEmitter };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 44c_tutorial_director.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 44C: INTERACTIVE ONBOARDING, TUTORIAL FLOW & CONTEXTUAL HINT DIRECTOR
// Guides new cultivators step-by-step from Hoàng Thành to World Bosses
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Tutorial = (() => {
  const TUTORIAL_STEPS = [
    { id: "tut_move",     order: 1, title: "Di Chuyển Trong Hoàng Thành",      hint: "Dùng phím [WASD] hoặc bấm chuột xuống mặt đất để di chuyển.", event: "moved",       rewardGold: 50 },
    { id: "tut_dummy",    order: 2, title: "Luyện Chiêu Lên Mộc Nhân",         hint: "Tiến gần Mộc Nhân và bấm [Space] hoặc [1–6] để kiểm tra bảng DPS.", event: "hit_dummy",   rewardGold: 80 },
    { id: "tut_meditate", order: 3, title: "Ngồi Thiền Cảm Khí 36 Chu Thiên",  hint: "Bấm phím [X] để ngồi thiền tích linh khí và chuẩn bị Độ Kiếp.", event: "meditated",   rewardGold: 100 },
    { id: "tut_skills",   order: 4, title: "Khảm Linh Văn Công Pháp",          hint: "Mở bảng Công Pháp [K] để nâng cấp chiêu thức hoặc đổi Linh Văn.", event: "opened_k",    rewardGold: 100 },
    { id: "tut_mount",    order: 5, title: "Triệu Hồi Phi Kiếm Ngự Hành",      hint: "Nhấn phím [V] để cưỡi Thanh Vân Phi Kiếm tăng tốc độ di chuyển!", event: "mounted",     rewardGold: 120 },
    { id: "tut_affinity", order: 6, title: "Kết Duyên NPC & Mở Nhiệm Vụ Ẩn",   hint: "Mở Cốt Truyện [J], tặng quà cho Lạc Vô Trần hoặc Tô Vân Ninh đạt 30♥!", event: "affinity_30", rewardGold: 180 },
    { id: "tut_map",      order: 7, title: "Khám Phá Thế Giới Mở 4 Đại Lục",   hint: "Mở Bản Đồ [M] và truyền tống ra Thanh Vân Ngoại Thành săn quái.", event: "teleported",  rewardGold: 150 },
    { id: "tut_dungeon",  order: 8, title: "Chinh Phục Cửu Trọng Bí Cảnh",     hint: "Mở Bí Cảnh [F] để khiêu chiến Tháp Thí Luyện hoặc World Boss!", event: "entered_dg",  rewardGold: 250 },
  ];

  class TutorialDirector {
    constructor(bus = null) {
      this.bus = bus;
      this.completed = new Set();
      this.dismissed = false;
    }

    getCurrentStep() {
      if (this.dismissed) return null;
      return TUTORIAL_STEPS.find((s) => !this.completed.has(s.id)) || null;
    }

    notify(eventName) {
      if (this.dismissed) return null;
      const cur = this.getCurrentStep();
      if (!cur || cur.event !== eventName) return null;
      this.completed.add(cur.id);
      if (this.bus) this.bus.emit("tutorial:stepCompleted", cur);
      return cur;
    }

    skipAll() {
      this.dismissed = true;
      for (const s of TUTORIAL_STEPS) this.completed.add(s.id);
    }

    getProgress() {
      return {
        done: this.completed.size,
        total: TUTORIAL_STEPS.length,
        current: this.getCurrentStep(),
        finished: this.completed.size >= TUTORIAL_STEPS.length,
      };
    }
  }

  return { TUTORIAL_STEPS, TutorialDirector };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 44d_world_boss_loottables_formulas.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 44D: MASTER BALANCE TABLES, SPAWN MATRICES & DROP RATE CALCULATOR
// Complete 15-Tier Forge Table, 6-Biome Spawn Weights & Realm Ascension Curves
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE)
// ============================================================================

const TVK_Tables = (() => {
  const { clamp } = TVK_Math;

  // Complete +1 .. +15 Enhancement Progression Table
  const FORGE_TABLE = [
    { plus: 1,  rate: 0.98, cost: 70,    atkMul: 1.14, hpMul: 1.12, glow: "#b8c7e0" },
    { plus: 2,  rate: 0.96, cost: 130,   atkMul: 1.28, hpMul: 1.24, glow: "#b8c7e0" },
    { plus: 3,  rate: 0.94, cost: 200,   atkMul: 1.42, hpMul: 1.36, glow: "#52e89d" },
    { plus: 4,  rate: 0.90, cost: 290,   atkMul: 1.56, hpMul: 1.48, glow: "#52e89d" },
    { plus: 5,  rate: 0.85, cost: 400,   atkMul: 1.70, hpMul: 1.62, glow: "#5ee8ff" },
    { plus: 6,  rate: 0.78, cost: 540,   atkMul: 1.86, hpMul: 1.76, glow: "#5ee8ff" },
    { plus: 7,  rate: 0.72, cost: 710,   atkMul: 2.02, hpMul: 1.92, glow: "#cfa2ff" },
    { plus: 8,  rate: 0.66, cost: 910,   atkMul: 2.20, hpMul: 2.08, glow: "#cfa2ff" },
    { plus: 9,  rate: 0.60, cost: 1150,  atkMul: 2.38, hpMul: 2.26, glow: "#ffd45e" },
    { plus: 10, rate: 0.54, cost: 1440,  atkMul: 2.58, hpMul: 2.46, glow: "#ffd45e" },
    { plus: 11, rate: 0.48, cost: 1790,  atkMul: 2.80, hpMul: 2.68, glow: "#ff9b42" },
    { plus: 12, rate: 0.42, cost: 2210,  atkMul: 3.04, hpMul: 2.92, glow: "#ff9b42" },
    { plus: 13, rate: 0.36, cost: 2710,  atkMul: 3.30, hpMul: 3.18, glow: "#ff5560" },
    { plus: 14, rate: 0.30, cost: 3320,  atkMul: 3.60, hpMul: 3.48, glow: "#ff5560" },
    { plus: 15, rate: 0.25, cost: 4100,  atkMul: 3.95, hpMul: 3.85, glow: "#fff3a6" },
  ];

  // Biome-Specific Monster Spawn Weight Matrices
  const BIOME_SPAWN_MATRICES = {
    0: [{ mobId: "mob_01", weight: 100 }],
    1: [
      { mobId: "mob_02", weight: 42 },
      { mobId: "mob_03", weight: 28 },
      { mobId: "mob_04", weight: 20 },
      { mobId: "mob_05", weight: 10 },
    ],
    2: [
      { mobId: "mob_07", weight: 36 },
      { mobId: "mob_08", weight: 26 },
      { mobId: "mob_09", weight: 20 },
      { mobId: "mob_10", weight: 12 },
      { mobId: "mob_11", weight: 6 },
    ],
    3: [
      { mobId: "mob_13", weight: 34 },
      { mobId: "mob_14", weight: 26 },
      { mobId: "mob_15", weight: 18 },
      { mobId: "mob_16", weight: 14 },
      { mobId: "mob_17", weight: 8 },
    ],
    4: [
      { mobId: "mob_19", weight: 34 },
      { mobId: "mob_20", weight: 24 },
      { mobId: "mob_21", weight: 20 },
      { mobId: "mob_22", weight: 14 },
      { mobId: "mob_23", weight: 8 },
    ],
    5: [
      { mobId: "mob_25", weight: 32 },
      { mobId: "mob_26", weight: 28 },
      { mobId: "mob_27", weight: 22 },
      { mobId: "mob_28", weight: 10 },
      { mobId: "mob_29", weight: 8 },
    ],
  };

  // Drop Rate Formula accounting for Biome, Boss Tier, Weather & Canh Giờ
  function computeDropChances({ tier = "normal", canhGioDropMult = 1.0, weatherId = "clear", luckStat = 0 } = {}) {
    const eclipseBoost = weatherId === "eclipse" ? 1.8 : 1.0;
    const luckMul = 1 + clamp(luckStat * 0.01, 0, 0.75);
    const totalMul = canhGioDropMult * eclipseBoost * luckMul;

    const baseEquip = { normal: 0.42, elite: 0.78, boss: 1.0, tower: 1.0, worldboss: 1.0 }[tier] || 0.42;
    const baseMythic = { normal: 0.01, elite: 0.045, boss: 0.16, tower: 0.24, worldboss: 0.55 }[tier] || 0.01;
    const baseGift = { normal: 0.28, elite: 0.48, boss: 0.75, tower: 0.65, worldboss: 1.0 }[tier] || 0.28;

    return {
      equipChance: clamp(baseEquip * totalMul, 0, 1),
      mythicChance: clamp(baseMythic * totalMul, 0, 0.95),
      giftChance: clamp(baseGift * totalMul, 0, 1),
      gemChance: clamp(0.18 * totalMul, 0, 0.9),
    };
  }

  function getForgeRow(plus) {
    return FORGE_TABLE[clamp(plus - 1, 0, FORGE_TABLE.length - 1)] || FORGE_TABLE[0];
  }

  function pickBiomeSpawn(biomeId, rng) {
    const list = BIOME_SPAWN_MATRICES[biomeId] || BIOME_SPAWN_MATRICES[1];
    let sum = 0;
    for (const x of list) sum += x.weight;
    let r = (rng ? rng.next() : Math.random()) * sum;
    for (const x of list) {
      r -= x.weight;
      if (r <= 0) return x.mobId;
    }
    return list[0].mobId;
  }

  // Comprehensive World Lore & Realm Timeline Milestones (300 Years of Thanh Van History)
  const WORLD_CHRONICLE = [
    { year: -300, era: "Hỗn Nguyên Sơ Kiếp",   event: "Cổ Long Hỗn Nguyên xé rách hư không giáng lâm Thượng Giới Cửu Thiên." },
    { year: -299, era: "Tứ Cường Liên Minh",   event: "Lạc Vô Trần, Hàn Băng Thánh Nữ, Thiên Cơ Lão Nhân và Long Thương hợp lực lập Thiên Cơ Bát Quái Trận." },
    { year: -298, era: "Phong Ấn Cổ Long",     event: "Cổ Long bị phong ấn trên Cung Điện Bạch Ngọc; bản mệnh kiếm của Lạc Vô Trần bị gãy đôi." },
    { year: -260, era: "Kiến Lập Hoàng Thành", event: "Thanh Vân Hoàng Thành được dựng trên trận nhãn trung tâm để trấn giữ linh mạch." },
    { year: -180, era: "Hàn Băng Biến Cố",     event: "Hàn Băng Cổ Cung chìm trong băng phong; Tô Vân Ninh ẩn danh mở Vạn Bảo Các tại Hoàng Thành." },
    { year: -120, era: "Xích Diễm Chia Cắt",   event: "Huyết Sát Minh và Cửu U Ma Giáo trỗi dậy tại Xích Diễm Ma Vực & Huyền Trúc Bí Cảnh." },
    { year: -45,  era: "Võ Đài Chiêu Hiền",    event: "Long Thương dựng Võ Đài Huyết Chiến tìm kiếm cường giả kế thừa Trảm Long Lệnh." },
    { year: 0,    era: "Thanh Vân Khởi Nguyên",event: "Phong ấn rạn nứt — nhân vật chính mang Ngũ Hành Linh Căn dị biệt bước vào Hoàng Thành!" },
  ];

  // Utility: Format large Xianxia Combat Power numbers cleanly (e.g., 125.4K, 3.2M)
  function formatCombatPower(val) {
    const n = Number(val || 0);
    if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
    if (n >= 10000) return `${(n / 1000).toFixed(1)}K`;
    return Math.round(n).toLocaleString("vi-VN");
  }

  // Utility: Evaluate Total Character Rating (S+, S, A, B, C)
  function evaluateCultivatorGrade(power, realmIdx, towerBest) {
    const score = power / 500 + realmIdx * 18 + towerBest * 22;
    if (score >= 420) return { grade: "SSS", title: "Cửu Thiên Chí Tôn", color: "#ff5560" };
    if (score >= 280) return { grade: "SS",  title: "Nhất Đại Kiếm Thánh", color: "#ffd45e" };
    if (score >= 170) return { grade: "S",   title: "Tông Môn Trụ Cột", color: "#cfa2ff" };
    if (score >= 95)  return { grade: "A",   title: "Tuấn Kiệt Thanh Vân", color: "#5ee8ff" };
    if (score >= 45)  return { grade: "B",   title: "Tân Tú Nhập Đạo", color: "#52e89d" };
    return { grade: "C", title: "Phàm Trần Sơ Nhập", color: "#b6c2d4" };
  }

  // Element Vietnamese Display Metadata
  const ELEMENT_META = {
    Kim:       { name: "Kim",        color: "#ffd45e", icon: "⚔", counters: "Moc" },
    Moc:       { name: "Mộc",        color: "#52e89d", icon: "❀", counters: "Tho" },
    Thuy:      { name: "Thủy",       color: "#5ee8ff", icon: "❄", counters: "Hoa" },
    Hoa:       { name: "Hỏa",        color: "#ff6652", icon: "🔥", counters: "Kim" },
    Tho:       { name: "Thổ",        color: "#d99b52", icon: "⛰", counters: "Thuy" },
    Loi:       { name: "Lôi",        color: "#cfa2ff", icon: "⚡", counters: "Thuy" },
    HonNguyen: { name: "Hỗn Nguyên", color: "#ff82cf", icon: "☯", counters: "Loi" },
  };

  return {
    FORGE_TABLE, BIOME_SPAWN_MATRICES, WORLD_CHRONICLE, ELEMENT_META,
    computeDropChances, getForgeRow, pickBiomeSpawn, formatCombatPower, evaluateCultivatorGrade,
  };
})();

// ----------------------------------------------------------------------------
// [SUBSYSTEM] 45_game_analytics_export_umd.js
// ----------------------------------------------------------------------------
// ============================================================================
// MODULE 45: ENGINE BENCHMARK SUITE & COMPLETE TVK_ENGINE EXPORT AGGREGATOR
// Exposes all 45 subsystems to Browser (window.TVK_ENGINE) & Node.js (CommonJS)
// Part of Thanh Van 2D MMORPG Engine (TVK_ENGINE v2.5)
// ============================================================================

const TVK_Export = (() => {
  function runFullEngineBenchmark() {
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const coreDiag = TVK_Manifest.verifyAllSubsystems();

    // Verify Modules 35..44
    const wbCoord = new TVK_WorldBoss.WorldBossRaidCoordinator();
    const wbHit = wbCoord.applyPlayerHit("p1", "KiemKhach", "ThanhVan", 6500);

    const mail = new TVK_Commerce.MailBoxEngine();
    const ah = new TVK_Commerce.AuctionHouseEngine(mail);
    const l = ah.createListing({
      sellerId: "s1", sellerName: "Tô Vân Ninh",
      item: { uid: "it1", name: "Thanh Vân Tổ Sư Kiếm", rarity: 5, slot: "weapon" },
      startBid: 200, buyoutPrice: 500,
    });
    const buyRes = ah.buyout(l.id, "b1", "Khách Đạo Hữu");
    const inboxClaim = mail.claimAll("b1");

    const trade = new TVK_Commerce.TradeEscrowSession("pA", "pB");
    trade.setOffer("pA", { gold: 250, items: [] });
    trade.setOffer("pB", { gold: 0, items: [{ name: "Băng Tâm Liên Hoa" }] });
    trade.lock("pA"); trade.lock("pB");
    trade.confirm("pA");
    const tradeDone = trade.confirm("pB");

    const pass = new TVK_LiveOps.SeasonPassEngine();
    pass.addSeasonExp(1600);
    const passClaims = pass.claimAllAvailable();

    const summon = new TVK_LiveOps.RelicSummonEngine(2026);
    const tenPull = summon.pullTen();

    const manuals = new TVK_Manuals.ManualLibraryEngine();
    manuals.learn("man_01", 400); manuals.learn("man_03", 900);
    manuals.equip(0, "man_01"); manuals.equip(1, "man_03");
    const synergies = manuals.getActiveSynergies();

    const atlas = new TVK_WorldAtlas.WorldAtlasEngine();
    atlas.checkDiscovery(896, 1020, 160);

    const speech = new TVK_NpcSpeech.NpcConversationEngine(42);
    const greet = speech.getContextualGreeting("vanbao", { affinity: 110, hour: 22 });

    const tourney = new TVK_Tournament.TournamentBracketEngine("Đại Hội Thanh Vân", 2026);
    tourney.fillWithAiMasters();
    const tourneyRes = tourney.runFullTournament();

    const bonds = new TVK_Bonds.DaoCompanionEngine();
    const cpl = bonds.formBond("hero1", "hero2");
    const dual = bonds.evaluateDualCultivation(cpl.couple.id, { x: 100, y: 100 }, { x: 140, y: 110 }, true);

    const music = new TVK_MusicDirector.AdaptiveMusicDirector();
    music.setBiome(5); music.setCombatIntensity(3);
    const beat = music.update(0.8);

    const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const allOk = Boolean(
      coreDiag.ok &&
      wbHit.ok &&
      buyRes.ok && inboxClaim.items.length === 1 &&
      tradeDone.ok && tradeDone.completed &&
      passClaims.length >= 3 &&
      tenPull.some((x) => x.rarity >= 4) &&
      synergies.length === 1 &&
      greet.text.length > 10 &&
      tourneyRes.finished && tourneyRes.champion &&
      dual.active && dual.qiMultiplier > 1.0 &&
      beat && beat.intensity === 3
    );

    return {
      ok: allOk,
      version: "2.5.0-Xianxia",
      totalModules: 45,
      elapsedMs: Number((t1 - t0).toFixed(2)),
      tournamentChampion: tourneyRes.champion?.name,
      activeSynergy: synergies[0]?.name,
      dualCultivationMult: dual.qiMultiplier,
      worldBossHpLeft: wbHit.hp,
      coreDiagnostics: coreDiag,
    };
  }

  return { runFullEngineBenchmark };
})();

const TVK_ENGINE = {
  version: "2.5.0-Xianxia",
  moduleCount: 45,
  math: TVK_Math,
  core: TVK_Core,
  physics: TVK_Physics,
  ai: TVK_AI,
  renderer: TVK_Renderer,
  vfx: TVK_VFX,
  audio: TVK_Audio,
  input: TVK_Input,
  world: TVK_World,
  combat: TVK_Combat,
  cultivation: TVK_Cultivation,
  economy: TVK_Economy,
  social: TVK_Social,
  narrative: TVK_Narrative,
  network: TVK_Network,
  system: TVK_System,
  dungeon: TVK_Dungeon,
  companions: TVK_Companions,
  skills: TVK_Skills,
  codex: TVK_Codex,
  ui: TVK_UI,
  planner: TVK_Planner,
  security: TVK_Security,
  runtime: TVK_Runtime,
  skillCatalog: TVK_SkillCatalog,
  territoryWar: TVK_TerritoryWar,
  spiritCave: TVK_SpiritCave,
  crafting: TVK_Crafting,
  livingWorld: TVK_LivingWorld,
  novelEngine: TVK_NovelEngine,
  encounters: TVK_Encounters,
  cinematics: TVK_Cinematics,
  balance: TVK_Balance,
  manifest: TVK_Manifest,
  worldBoss: TVK_WorldBoss,
  commerce: TVK_Commerce,
  liveOps: TVK_LiveOps,
  canvasFX: TVK_CanvasFX,
  manuals: TVK_Manuals,
  worldAtlas: TVK_WorldAtlas,
  npcSpeech: TVK_NpcSpeech,
  tournament: TVK_Tournament,
  bonds: TVK_Bonds,
  musicDirector: TVK_MusicDirector,
  bossPatterns: TVK_BossPatterns,
  tutorial: TVK_Tutorial,
  runFullEngineBenchmark: TVK_Export.runFullEngineBenchmark,
  createRuntime: (opts) => new TVK_Runtime.TVKEngineRuntime(opts),
};

  // Register tables & export UMD
  TVK_ENGINE.tables = TVK_Tables;
  TVK_ENGINE.moduleFiles = ["01_math_geometry.js","02_core_ecs.js","03_physics_collision.js","04_pathfinding_ai.js","05_renderer_camera.js","06_particles_vfx.js","07_audio_synth.js","08_input_controls.js","09_world_streaming.js","10_rpg_combat_stats.js","11_cultivation_progression.js","12_inventory_economy.js","13_social_guilds_pvp.js","14_narrative_affinity.js","15_network_sync.js","16_ui_persistence_debug.js","17_dungeon_raid_director.js","18_pet_mount_formation.js","19_skill_script_timeline.js","20_world_codex_bestiary.js","21_ui_layout_widgets.js","22_behavior_planner_economy_ai.js","23_replay_telemetry_anticheat.js","24_engine_runtime_bootstrap.js","25_skill_catalog_30.js","26_sect_territory_war.js","27_housing_spirit_garden.js","28_crafting_talisman_runes.js","29_world_npc_scheduler_weather.js","30_novel_engine_bridge.js","31_world_lore_encounters.js","32_animation_rig_procedural.js","33_balance_simulator_ai.js","34_engine_export_manifest.js","35_world_boss_raid_coordinator.js","36_auction_trade_mail_system.js","37_season_pass_events_gacha.js","38_shader_canvas_pipeline_2d.js","39_martial_arts_manual_library.js","40_world_biomes_landmarks_atlas.js","41_ai_npc_conversation_engine.js","42_cross_realm_tournament.js","43_sect_mentorship_marriage.js","44_world_music_ambience_sequencer.js","44b_boss_pattern_scripting.js","44c_tutorial_director.js","44d_world_boss_loottables_formulas.js","45_game_analytics_export_umd.js"];

  if (typeof module !== "undefined" && module.exports) {
    module.exports = TVK_ENGINE;
  }
  if (globalScope) {
    globalScope.TVK_ENGINE = TVK_ENGINE;
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
