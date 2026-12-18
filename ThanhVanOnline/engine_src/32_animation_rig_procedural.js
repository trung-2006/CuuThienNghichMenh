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
