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
