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
