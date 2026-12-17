import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(__dirname, "server_data");
const DB_PATH = path.join(DATA_DIR, "db.json");
const PORT = Number(process.env.PORT || 8095);

fs.mkdirSync(DATA_DIR, { recursive: true });

// ==================== PERSISTENT SERVER DATABASE ====================
function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
      return {
        worldSeed: parsed.worldSeed || 1,
        players: parsed.players || {},
        market: Array.isArray(parsed.market) ? parsed.market : defaultMarket(),
      };
    }
  } catch { /* start fresh */ }
  return { worldSeed: 1, players: {}, market: defaultMarket() };
}

function defaultMarket() {
  return [
    {
      id: "mkt_1", seller: "Vạn Bảo Các", price: 280,
      item: { uid: "m_eq1", kind: "equip", slot: "weapon", name: "Thanh Vân Lôi Kiếm", rarity: 4, level: 110, plus: 3, atk: 128, hp: 220, def: 14, icon: "sword", guildTag: "Thanh Vân", genderTag: "Chung" }
    },
    {
      id: "mkt_2", seller: "Tô Thanh Loan", price: 360,
      item: { uid: "m_eq2", kind: "equip", slot: "armor", name: "Huyền Băng Tiên Giáp", rarity: 4, level: 125, plus: 2, atk: 24, hp: 580, def: 48, icon: "armor", guildTag: "Thanh Vân", genderTag: "Chung" }
    },
    {
      id: "mkt_3", seller: "Thiên Cơ Lão Nhân", price: 520,
      item: { uid: "m_eq3", kind: "equip", slot: "relic", name: "Cửu Tiêu Kiếm Ấn [Thần Thoại]", rarity: 5, level: 150, plus: 4, atk: 195, hp: 420, def: 32, icon: "relic", guildTag: "Cửu Thiên", genderTag: "Chung" }
    },
  ];
}

const db = loadDb();
let saveScheduled = false;

// ==================== SHARED SERVER WORLD BOSS STATE ====================
const worldBoss = {
  id: "wb_colong",
  name: "Cổ Long Hỗn Nguyên [WORLD BOSS]",
  realm: "Độ Kiếp Đỉnh Phong • Đỉnh 300",
  hp: 45000,
  maxHp: 45000,
  alive: true,
  respawnAt: 0,
  dmgByPlayer: {}, // name -> total damage
};

function resetWorldBoss() {
  worldBoss.hp = worldBoss.maxHp;
  worldBoss.alive = true;
  worldBoss.respawnAt = 0;
  worldBoss.dmgByPlayer = {};
  broadcast({ type: "worldBossSync", boss: getBossSnapshot() });
  broadcast({ type: "chat", ch: "Hệ thống", who: "", msg: "⚡ [WORLD BOSS] Cổ Long Hỗn Nguyên đã tái sinh tại Cửu Trọng Bí Cảnh! Bấm [F] để khiêu chiến!", color: "#ffbe3b" });
}

function getBossSnapshot() {
  const top = Object.entries(worldBoss.dmgByPlayer)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, dmg]) => ({ name, dmg }));
  return {
    id: worldBoss.id,
    name: worldBoss.name,
    realm: worldBoss.realm,
    hp: worldBoss.hp,
    maxHp: worldBoss.maxHp,
    alive: worldBoss.alive,
    respawnSec: worldBoss.alive ? 0 : Math.max(0, Math.ceil((worldBoss.respawnAt - Date.now()) / 1000)),
    top,
  };
}
function scheduleSave() {
  if (saveScheduled) return;
  saveScheduled = true;
  setTimeout(() => {
    saveScheduled = false;
    try { fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8"); } catch { /* ignore */ }
  }, 800);
}

// ==================== PURE NODE RFC-6455 WEBSOCKET ====================
const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const clients = new Map(); // id -> { id, socket, player }

function wsSend(socket, obj) {
  if (!socket || socket.destroyed) return;
  const payload = Buffer.from(JSON.stringify(obj), "utf8");
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2);
  }
  try { socket.write(Buffer.concat([header, payload])); } catch { /* ignore */ }
}

function broadcast(obj, exceptId = null) {
  for (const [cid, c] of clients.entries()) {
    if (cid !== exceptId) wsSend(c.socket, obj);
  }
}

function getLeaderboard() {
  const list = Object.values(db.players).map((p) => ({
    name: p.name, roleId: p.roleId, level: p.level || 100,
    realm: p.realm || "Phàm Nhân", power: p.power || 1000,
    guild: p.guild || "Tán Tu", pkKills: p.pkKills || 0,
  }));
  // Seed rival top cultivators so leaderboard feels alive even on fresh server
  const npcRanks = [
    { name: "Tô Thanh Loan", roleId: "KiemTu", level: 215, realm: "Kim Đan Sơ Kỳ", power: 48200, guild: "Thanh Vân Tông", pkKills: 18 },
    { name: "Viêm Đế [Ma]", roleId: "DaoTu", level: 340, realm: "Đại La Kim Tiên", power: 92400, guild: "Huyết Sát Minh", pkKills: 42 },
    { name: "Mạc Vô Tình", roleId: "PhapTu", level: 188, realm: "Trúc Cơ Đỉnh Phong", power: 35600, guild: "Huyền Thiên Điện", pkKills: 12 },
    { name: "Đông Hải Long Nữ", roleId: "LinhTu", level: 260, realm: "Nguyên Anh", power: 64100, guild: "Cửu U Ma Giáo", pkKills: 25 },
  ];
  for (const nr of npcRanks) {
    if (!list.some((x) => x.name === nr.name)) list.push(nr);
  }
  return list.sort((a, b) => b.power - a.power).slice(0, 20);
}

function handleWsMessage(client, msg) {
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "join") {
    const p = msg.player || {};
    client.player = {
      id: client.id,
      name: String(p.name || "Khách Đạo Hữu").slice(0, 22),
      roleId: p.roleId || "KiemTu",
      isFemale: Boolean(p.isFemale),
      skinIdx: Number(p.skinIdx || 0),
      guild: p.guild || "",
      guildColor: p.guildColor || "#57e0f5",
      level: Number(p.level || 100),
      realm: p.realm || "Phàm Nhân · Cảm Khí",
      power: Number(p.power || 1000),
      pkMode: Boolean(p.pkMode),
      pkKills: Number(p.pkKills || 0),
      x: Number(p.x || 2576),
      y: Number(p.y || 2610),
      dir: p.dir || "down",
      moving: false,
      meditating: false,
      hasWings: Boolean(p.hasWings),
      hp: Number(p.hp || 460),
      maxHp: Number(p.maxHp || 460),
    };
    db.players[client.player.name] = { ...client.player, updatedAt: Date.now() };
    scheduleSave();

    // Send welcome snapshot to newcomer
    const others = [];
    for (const [cid, c] of clients.entries()) {
      if (cid !== client.id && c.player) others.push(c.player);
    }
    wsSend(client.socket, {
      type: "welcome",
      id: client.id,
      worldSeed: db.worldSeed,
      onlineCount: clients.size,
      players: others,
      market: db.market,
      leaderboard: getLeaderboard(),
      worldBoss: getBossSnapshot(),
      savedProfile: db.players[client.player.name]?.profile || null,
    });
    broadcast({ type: "playerJoin", player: client.player, onlineCount: clients.size }, client.id);
    broadcast({ type: "chat", ch: "Hệ thống", who: "", msg: `Đạo hữu ${client.player.name} vừa bước vào Thanh Vân Hoàng Thành (Khu 1)!`, color: "#ffd45e" });
    return;
  }

  if (msg.type === "state" && client.player) {
    Object.assign(client.player, {
      x: Number(msg.x ?? client.player.x),
      y: Number(msg.y ?? client.player.y),
      dir: msg.dir || client.player.dir,
      moving: Boolean(msg.moving),
      meditating: Boolean(msg.meditating),
      roleId: msg.roleId || client.player.roleId,
      isFemale: msg.isFemale ?? client.player.isFemale,
      skinIdx: msg.skinIdx ?? client.player.skinIdx,
      guild: msg.guild ?? client.player.guild,
      guildColor: msg.guildColor ?? client.player.guildColor,
      level: Number(msg.level ?? client.player.level),
      realm: msg.realm || client.player.realm,
      power: Number(msg.power ?? client.player.power),
      pkMode: Boolean(msg.pkMode),
      pkKills: Number(msg.pkKills ?? client.player.pkKills),
      hasWings: Boolean(msg.hasWings),
      hp: Number(msg.hp ?? client.player.hp),
      maxHp: Number(msg.maxHp ?? client.player.maxHp),
    });
    db.players[client.player.name] = { ...client.player, updatedAt: Date.now() };
    scheduleSave();
    broadcast({ type: "playerState", player: client.player }, client.id);
    return;
  }

  if (msg.type === "skillVfx" && client.player) {
    broadcast({ type: "skillVfx", id: client.id, skillIdx: msg.skillIdx, x: msg.x, y: msg.y, fx: msg.fx, fy: msg.fy, color: msg.color }, client.id);
    return;
  }

  if (msg.type === "pvpHit" && client.player) {
    const target = clients.get(msg.targetId);
    if (target && target.player) {
      wsSend(target.socket, { type: "pvpDamaged", fromId: client.id, fromName: client.player.name, dmg: Number(msg.dmg || 45) });
    }
    return;
  }

  if (msg.type === "chat" && client.player) {
    const text = String(msg.msg || "").trim().slice(0, 140);
    if (!text) return;
    broadcast({
      type: "chat",
      ch: msg.ch || "Thế giới",
      who: client.player.name,
      realm: client.player.realm,
      msg: text,
      color: msg.color || "#69dcff",
    });
    return;
  }

  if (msg.type === "regenWorld") {
    db.worldSeed = (db.worldSeed || 1) + 1;
    scheduleSave();
    broadcast({ type: "worldSeedUpdate", worldSeed: db.worldSeed, by: client.player?.name || "Thiên Cơ" });
    return;
  }

  if (msg.type === "marketList" && client.player && msg.item) {
    const entry = { id: `mkt_${Date.now()}`, seller: client.player.name, price: Math.max(20, Number(msg.price || 150)), item: msg.item };
    db.market.unshift(entry);
    if (db.market.length > 30) db.market.pop();
    scheduleSave();
    broadcast({ type: "marketSync", market: db.market });
    return;
  }

  if (msg.type === "marketBuy" && client.player) {
    const idx = db.market.findIndex((m) => m.id === msg.id);
    if (idx >= 0) {
      const [bought] = db.market.splice(idx, 1);
      scheduleSave();
      wsSend(client.socket, { type: "marketBought", entry: bought });
      broadcast({ type: "marketSync", market: db.market });
    }
    return;
  }

  if (msg.type === "getRankings") {
    wsSend(client.socket, { type: "rankings", leaderboard: getLeaderboard(), onlineCount: clients.size });
    return;
  }

  if (msg.type === "saveProfile" && client.player && msg.profile) {
    if (!db.players[client.player.name]) db.players[client.player.name] = { ...client.player };
    db.players[client.player.name].profile = msg.profile;
    db.players[client.player.name].updatedAt = Date.now();
    scheduleSave();
    return;
  }

  if (msg.type === "worldBossHit" && client.player) {
    if (!worldBoss.alive) {
      wsSend(client.socket, { type: "worldBossSync", boss: getBossSnapshot() });
      return;
    }
    const dmg = Math.max(10, Math.min(25000, Math.round(Number(msg.dmg || 100))));
    worldBoss.hp = Math.max(0, worldBoss.hp - dmg);
    worldBoss.dmgByPlayer[client.player.name] = (worldBoss.dmgByPlayer[client.player.name] || 0) + dmg;
    if (worldBoss.hp <= 0) {
      worldBoss.alive = false;
      worldBoss.respawnAt = Date.now() + 45000;
      const snap = getBossSnapshot();
      broadcast({ type: "worldBossDefeated", killer: client.player.name, boss: snap });
      broadcast({
        type: "chat", ch: "Hệ thống", who: "",
        msg: `🏆 Đạo hữu ${client.player.name} vừa tung đòn kết liễu [Cổ Long Hỗn Nguyên]! Mọi đạo hữu tham chiến nhận Rương Thần Thoại!`,
        color: "#ffbe3b",
      });
      setTimeout(resetWorldBoss, 45000);
    } else {
      broadcast({ type: "worldBossSync", boss: getBossSnapshot() });
    }
  }
}

function attachWebSocket(server) {
  server.on("upgrade", (req, socket) => {
    const key = req.headers["sec-websocket-key"];
    if (!key) { socket.destroy(); return; }
    const accept = crypto.createHash("sha1").update(key + WS_GUID).digest("base64");
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\n" +
      "Upgrade: websocket\r\n" +
      "Connection: Upgrade\r\n" +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    );

    const cid = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const client = { id: cid, socket, player: null };
    clients.set(cid, client);

    let buf = Buffer.alloc(0);
    socket.on("data", (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (buf.length >= 2) {
        const b0 = buf[0], b1 = buf[1];
        const opcode = b0 & 0x0f;
        const masked = (b1 & 0x80) !== 0;
        let len = b1 & 0x7f;
        let offset = 2;
        if (len === 126) {
          if (buf.length < 4) return;
          len = buf.readUInt16BE(2);
          offset = 4;
        } else if (len === 127) {
          if (buf.length < 10) return;
          len = Number(buf.readBigUInt64BE(2));
          offset = 10;
        }
        const maskLen = masked ? 4 : 0;
        if (buf.length < offset + maskLen + len) return;

        const mask = masked ? buf.subarray(offset, offset + 4) : null;
        const data = Buffer.from(buf.subarray(offset + maskLen, offset + maskLen + len));
        buf = buf.subarray(offset + maskLen + len);

        if (masked) {
          for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
        }
        if (opcode === 0x8) { socket.end(); return; }
        if (opcode === 0x9) { // Ping -> Pong
          try { socket.write(Buffer.concat([Buffer.from([0x8a, data.length]), data])); } catch {}
          continue;
        }
        if (opcode === 0x1) {
          try { handleWsMessage(client, JSON.parse(data.toString("utf8"))); } catch { /* ignore bad json */ }
        }
      }
    });

    const cleanup = () => {
      if (!clients.has(cid)) return;
      clients.delete(cid);
      broadcast({ type: "playerLeave", id: cid, onlineCount: clients.size });
    };
    socket.on("close", cleanup);
    socket.on("error", cleanup);
  });
}

// ==================== STATIC FILE HTTP SERVER ====================
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const ASSET_ROUTES = [
  { prefix: "/assets/sprites/", dir: path.join(ROOT_DIR, "Assets", "Resources", "CharacterSprites") },
  { prefix: "/assets/portraits/", dir: path.join(ROOT_DIR, "Assets", "Resources", "Portraits") },
  { prefix: "/assets/ui/", dir: path.join(ROOT_DIR, "Assets", "Resources", "UI") },
  { prefix: "/assets/maps/", dir: path.join(ROOT_DIR, "Assets", "_Project", "Art", "Maps") },
];

function resolvePath(cleanUrl) {
  for (const r of ASSET_ROUTES) {
    if (cleanUrl.startsWith(r.prefix)) {
      const full = path.resolve(r.dir, cleanUrl.slice(r.prefix.length));
      return full.startsWith(path.resolve(r.dir)) ? full : null;
    }
  }
  if (cleanUrl === "/hd" || cleanUrl.startsWith("/hd/")) {
    const dir = path.join(ROOT_DIR, "Web2D");
    const full = path.resolve(dir, cleanUrl.replace(/^\/hd\/?/, "") || "index.html");
    return full.startsWith(path.resolve(dir)) ? full : null;
  }
  const rel = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
  const full = path.resolve(PUBLIC_DIR, rel);
  return full.startsWith(path.resolve(PUBLIC_DIR)) ? full : null;
}

const server = http.createServer((req, res) => {
  const cleanUrl = decodeURIComponent((req.url || "/").split("?")[0]);
  if (cleanUrl === "/api/status") {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ status: "online", worldSeed: db.worldSeed, onlinePlayers: clients.size, marketItems: db.market.length, worldBossHp: worldBoss.hp, worldBossAlive: worldBoss.alive }));
    return;
  }
  const fullPath = resolvePath(cleanUrl);
  if (!fullPath || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404); res.end("Not found"); return;
  }
  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(fullPath).pipe(res);
});

attachWebSocket(server);
server.listen(PORT, () => {
  console.log(`\n⚔️  THANH VÂN KÝ ONLINE (HD-2D PIXEL MMORPG + WEBSOCKET) đang chạy tại: http://localhost:${PORT}\n`);
});
