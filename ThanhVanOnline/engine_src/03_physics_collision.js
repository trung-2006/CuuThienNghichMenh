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
