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
