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
