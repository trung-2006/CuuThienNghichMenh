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
