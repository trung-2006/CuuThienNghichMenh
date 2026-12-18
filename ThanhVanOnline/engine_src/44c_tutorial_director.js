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
