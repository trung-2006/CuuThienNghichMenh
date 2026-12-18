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
