import { DurableObject } from "cloudflare:workers";

// 入口：/ws 走中转服务器，其余返回静态网页
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("需要 WebSocket", { status: 426 });
      return env.HUB.get(env.HUB.idFromName("hub")).fetch(req);
    }
    return env.ASSETS.fetch(req);
  },
};

// 中转站：只按号码转发，不保存任何内容；通讯内容在两端已 AES 加密，服务器无法解读
export class Hub extends DurableObject {
  async fetch(req) {
    let id = new URL(req.url).searchParams.get("id") || "";
    if (!/^\d{6}$/.test(id) || this.ctx.getWebSockets(id).length) id = this.newId();
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [id]);
    server.serializeAttachment({ id });
    server.send(JSON.stringify({ t: "welcome", id }));
    return new Response(null, { status: 101, webSocket: client });
  }
  newId() {
    for (;;) {
      const id = String(100000 + Math.floor(Math.random() * 900000));
      if (!this.ctx.getWebSockets(id).length) return id;
    }
  }
  async webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > 65536) return;
    let o; try { o = JSON.parse(msg); } catch { return; }
    if (o.t === "ping") return ws.send('{"t":"pong"}');
    if (!/^\d{6}$/.test(o.to || "")) return;
    const { id } = ws.deserializeAttachment() || {};
    const targets = this.ctx.getWebSockets(o.to);
    if (!targets.length) return ws.send(JSON.stringify({ t: "offline", to: o.to }));
    const out = JSON.stringify({ from: id, d: o.d });
    for (const t of targets) { try { t.send(out); } catch {} }
  }
  async webSocketClose(ws, code, reason) { try { ws.close(code, reason); } catch {} }
  async webSocketError(ws) { try { ws.close(1011, "error"); } catch {} }
}
