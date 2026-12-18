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
