// ============================================================================
// REAL-TIME MULTIPLAYER WEBSOCKET CLIENT (Syncs players, PvP PK, Chat, Market)
// ============================================================================

window.TVK_NET = (() => {
  let ws = null;
  let connected = false;
  let myId = null;
  const handlers = {};

  function on(type, fn) {
    if (!handlers[type]) handlers[type] = [];
    handlers[type].push(fn);
  }
  function emit(type, data) { (handlers[type] || []).forEach((fn) => fn(data)); }

  function connect(initialPlayer) {
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${proto}//${location.host}/ws`;
    try {
      ws = new WebSocket(url);
      ws.onopen = () => {
        connected = true;
        send({ type: "join", player: initialPlayer });
        emit("connected", true);
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === "welcome") myId = msg.id;
          emit(msg.type, msg);
        } catch { /* ignore */ }
      };
      ws.onclose = () => {
        connected = false;
        emit("connected", false);
        setTimeout(() => { if (!connected) connect(initialPlayer); }, 4000);
      };
      ws.onerror = () => {};
    } catch { /* offline fallback */ }
  }

  function send(obj) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try { ws.send(JSON.stringify(obj)); } catch {}
    }
  }

  return {
    get connected() { return connected; },
    get id() { return myId; },
    on, connect, send,
  };
})();
