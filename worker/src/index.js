import { DurableObject } from "cloudflare:workers";

const ROOM_CODE_RE = /^[a-z0-9]{6}$/;
const STAGES = ["sky", "forest", "volcano", "pyramid", "fungus", "abyss"];
const VOTE_DURATION_MS = 20000;
const COUNTDOWN_DURATION_MS = 5000;
const BACK_LOBBY_DURATION_MS = 5000;
const ALL_VOTE_GRACE_MS = 650;
const MAX_PLAYERS = 4;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Upgrade, Connection, Sec-WebSocket-Key, Sec-WebSocket-Version, Sec-WebSocket-Protocol"
};

function sanitizeName(raw) {
  if (typeof raw !== "string") return "GUEST";
  const cleaned = Array.from(raw.trim()).slice(0, 5).join("");
  return cleaned || "GUEST";
}

function clampInt(val, min, max, fallback) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function pickRandomIndex(len) {
  if (len <= 1) return 0;
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % len;
}

function safeClose(ws, code, reason) {
  try {
    if (
      typeof code === "number" &&
      code >= 1000 &&
      code < 5000 &&
      ![1004, 1005, 1006, 1015].includes(code)
    ) {
      ws.close(code, typeof reason === "string" ? reason.slice(0, 120) : "");
    } else {
      ws.close();
    }
  } catch (_) {
    // Socket may already be closed
  }
}

function safeSend(ws, objOrStr) {
  try {
    ws.send(typeof objOrStr === "string" ? objOrStr : JSON.stringify(objOrStr));
  } catch (_) {
    // Ignore disconnected sockets
  }
}

export class CoopRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this._meta = null;
  }

  async loadMeta(roomFallback) {
    if (this._meta) return this._meta;
    let stored = await this.ctx.storage.get("meta");
    if (!stored || typeof stored !== "object") {
      stored = {
        room: roomFallback || "",
        phase: "lobby", // lobby | voting | countdown | playing
        voteDeadline: 0,
        selectedStage: "sky",
        startAt: 0,
        backLobbyDeadline: 0
      };
      await this.ctx.storage.put("meta", stored);
    } else if (roomFallback && !stored.room) {
      stored.room = roomFallback;
      await this.ctx.storage.put("meta", stored);
    }
    this._meta = stored;
    return stored;
  }

  async saveMeta(meta) {
    this._meta = meta;
    await this.ctx.storage.put("meta", meta);
  }

  getPeerEntries() {
    const sockets = this.ctx.getWebSockets();
    const list = [];
    for (let i = 0; i < sockets.length; i++) {
      const ws = sockets[i];
      let att = null;
      try {
        att = ws.deserializeAttachment();
      } catch (_) {
        att = null;
      }
      if (att && att.slot >= 1 && att.slot <= MAX_PLAYERS) {
        list.push({ ws, att });
      }
    }
    list.sort((a, b) => a.att.slot - b.att.slot);
    return list;
  }

  getHostSlot(entries) {
    const list = entries || this.getPeerEntries();
    return list.length > 0 ? list[0].att.slot : 0;
  }

  getVoteList(entries) {
    const list = entries || this.getPeerEntries();
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const a = list[i].att;
      out.push({
        slot: a.slot,
        color: a.color,
        name: a.name,
        stage: a.vote || null
      });
    }
    return out;
  }

  buildSnapshot(meta, entries) {
    const list = entries || this.getPeerEntries();
    const players = [];
    for (let i = 0; i < list.length; i++) {
      const a = list[i].att;
      players.push({
        slot: a.slot,
        name: a.name,
        color: a.color,
        design: a.design,
        ready: !!a.ready,
        vote: a.vote || null,
        alive: a.alive !== false
      });
    }
    return {
      room: meta.room,
      phase: meta.phase,
      hostSlot: list.length > 0 ? list[0].att.slot : 0,
      voteDeadline: meta.voteDeadline || 0,
      selectedStage: meta.selectedStage || "sky",
      startAt: meta.startAt || 0,
      backLobbyDeadline: meta.backLobbyDeadline || 0,
      players
    };
  }

  broadcast(payload, exceptWs) {
    const text = typeof payload === "string" ? payload : JSON.stringify(payload);
    const list = this.getPeerEntries();
    for (let i = 0; i < list.length; i++) {
      if (list[i].ws !== exceptWs) {
        safeSend(list[i].ws, text);
      }
    }
  }

  async checkLobbyTransition(meta) {
    if (meta.phase !== "lobby") return;
    const entries = this.getPeerEntries();
    if (entries.length >= 2 && entries.every((e) => !!e.att.ready)) {
      meta.phase = "voting";
      meta.voteDeadline = Date.now() + VOTE_DURATION_MS;
      meta.selectedStage = "sky";
      meta.startAt = 0;
      for (let i = 0; i < entries.length; i++) {
        entries[i].att.vote = null;
        entries[i].ws.serializeAttachment(entries[i].att);
      }
      await this.saveMeta(meta);
      await this.ctx.storage.setAlarm(meta.voteDeadline);
      this.broadcast({
        t: "voteStart",
        deadline: meta.voteDeadline,
        serverNow: Date.now(),
        state: this.buildSnapshot(meta, entries)
      });
    }
  }

  async executeLobbyReset(meta, entries) {
    const list = entries || this.getPeerEntries();
    meta.phase = "lobby";
    meta.voteDeadline = 0;
    meta.startAt = 0;
    meta.backLobbyDeadline = 0;
    await this.ctx.storage.deleteAlarm();
    await this.saveMeta(meta);
    for (let i = 0; i < list.length; i++) {
      list[i].att.ready = false;
      list[i].att.vote = null;
      list[i].att.alive = true;
      list[i].att.backLobby = false;
      list[i].ws.serializeAttachment(list[i].att);
    }
    this.broadcast({
      t: "lobbyReset",
      serverNow: Date.now(),
      state: this.buildSnapshot(meta, list)
    });
  }

  async finalizeStageVote(meta) {
    if (meta.phase !== "voting") return;
    const entries = this.getPeerEntries();
    if (entries.length === 0) {
      meta.phase = "lobby";
      meta.voteDeadline = 0;
      meta.startAt = 0;
      await this.saveMeta(meta);
      await this.ctx.storage.deleteAlarm();
      return;
    }

    const counts = {};
    for (let i = 0; i < STAGES.length; i++) counts[STAGES[i]] = 0;
    let totalVotes = 0;
    for (let i = 0; i < entries.length; i++) {
      const v = entries[i].att.vote;
      if (v && counts[v] !== undefined) {
        counts[v]++;
        totalVotes++;
      }
    }

    let chosen = "sky";
    if (totalVotes === 0) {
      chosen = STAGES[pickRandomIndex(STAGES.length)];
    } else {
      let maxVotes = 0;
      for (let i = 0; i < STAGES.length; i++) {
        const c = counts[STAGES[i]];
        if (c > maxVotes) maxVotes = c;
      }
      const tied = STAGES.filter((s) => counts[s] === maxVotes);
      chosen = tied[pickRandomIndex(tied.length)];
    }

    meta.phase = "countdown";
    meta.selectedStage = chosen;
    meta.voteDeadline = 0;
    meta.backLobbyDeadline = 0;
    meta.startAt = Date.now() + COUNTDOWN_DURATION_MS;
    for (let i = 0; i < entries.length; i++) {
      entries[i].att.alive = true;
      entries[i].att.backLobby = false;
      entries[i].ws.serializeAttachment(entries[i].att);
    }
    await this.saveMeta(meta);
    await this.ctx.storage.setAlarm(meta.startAt);
    this.broadcast({
      t: "stageDecided",
      stage: chosen,
      startAt: meta.startAt,
      serverNow: Date.now(),
      counts,
      state: this.buildSnapshot(meta, entries)
    });
  }

  async fetch(request) {
    const url = new URL(request.url);
    const room = (url.searchParams.get("room") || "").trim();
    const rawName = url.searchParams.get("name") || "GUEST";

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    const meta = await this.loadMeta(room);
    const entries = this.getPeerEntries();

    if (entries.length === 0 && meta.phase !== "lobby") {
      meta.phase = "lobby";
      meta.voteDeadline = 0;
      meta.startAt = 0;
      meta.backLobbyDeadline = 0;
      await this.saveMeta(meta);
      await this.ctx.storage.deleteAlarm();
    }

    // Accept socket via Hibernation API first so structured error frames can be sent cleanly
    this.ctx.acceptWebSocket(server);

    if (meta.phase === "playing" || meta.phase === "countdown") {
      safeSend(server, {
        t: "err",
        code: "IN_PROGRESS",
        msg: "このルームはすでにゲーム進行中です"
      });
      safeClose(server, 4002, "IN_PROGRESS");
      return new Response(null, { status: 101, webSocket: client });
    }

    const usedSlots = new Set(entries.map((e) => e.att.slot));
    let slot = 0;
    for (let s = 1; s <= MAX_PLAYERS; s++) {
      if (!usedSlots.has(s)) {
        slot = s;
        break;
      }
    }

    if (slot === 0) {
      safeSend(server, {
        t: "err",
        code: "ROOM_FULL",
        msg: "このルームは満員です（最大4人）"
      });
      safeClose(server, 4001, "ROOM_FULL");
      return new Response(null, { status: 101, webSocket: client });
    }

    const att = {
      slot,
      name: sanitizeName(rawName),
      color: slot - 1, // 1P:赤(0), 2P:青(1), 3P:緑(2), 4P:金(3)
      design: 0,       // 0:STRIKER, 1:VANGUARD, 2:PHANTOM
      ready: false,
      vote: null,
      alive: true,
      backLobby: false
    };
    server.serializeAttachment(att);

    const updatedEntries = this.getPeerEntries();
    const snap = this.buildSnapshot(meta, updatedEntries);

    safeSend(server, {
      t: "welcome",
      slot,
      hostSlot: snap.hostSlot,
      room: meta.room,
      serverNow: Date.now(),
      state: snap
    });

    this.broadcast({
      t: "room",
      serverNow: Date.now(),
      state: snap
    }, server);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string") return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (_) {
      return;
    }
    if (!msg || typeof msg !== "object" || typeof msg.t !== "string") return;

    let att = null;
    try {
      att = ws.deserializeAttachment();
    } catch (_) {
      att = null;
    }
    if (!att || !att.slot) return;

    const meta = await this.loadMeta("");

    switch (msg.t) {
      case "ping": {
        safeSend(ws, { t: "pong", c: msg.c || 0, s: Date.now() });
        return;
      }

      case "name": {
        att.name = sanitizeName(msg.name);
        ws.serializeAttachment(att);
        this.broadcast({
          t: "room",
          serverNow: Date.now(),
          state: this.buildSnapshot(meta)
        });
        return;
      }

      case "skin": {
        if (meta.phase !== "lobby") return;
        att.color = clampInt(msg.color, 0, 6, att.color);
        att.design = clampInt(msg.design, 0, 2, att.design);
        ws.serializeAttachment(att);
        this.broadcast({
          t: "room",
          serverNow: Date.now(),
          state: this.buildSnapshot(meta)
        });
        return;
      }

      case "ready": {
        if (meta.phase !== "lobby") return;
        att.ready = !!msg.ready;
        ws.serializeAttachment(att);
        this.broadcast({
          t: "room",
          serverNow: Date.now(),
          state: this.buildSnapshot(meta)
        });
        await this.checkLobbyTransition(meta);
        return;
      }

      case "vote": {
        if (meta.phase !== "voting") return;
        if (!STAGES.includes(msg.stage)) return;
        att.vote = msg.stage;
        ws.serializeAttachment(att);
        const entries = this.getPeerEntries();
        this.broadcast({
          t: "votes",
          votes: this.getVoteList(entries),
          serverNow: Date.now()
        });
        if (entries.length >= 1 && entries.every((e) => !!e.att.vote)) {
          const soon = Math.min(meta.voteDeadline || Infinity, Date.now() + ALL_VOTE_GRACE_MS);
          await this.ctx.storage.setAlarm(soon);
        }
        return;
      }

      case "backLobby": {
        const entries = this.getPeerEntries();
        if (meta.phase === "playing" || meta.phase === "countdown") {
          att.backLobby = true;
          ws.serializeAttachment(att);
          const votedSlots = [];
          for (let i = 0; i < entries.length; i++) {
            if (entries[i].att.backLobby) votedSlots.push(entries[i].att.slot);
          }
          if (entries.length > 0 && votedSlots.length >= entries.length) {
            await this.executeLobbyReset(meta, entries);
            return;
          }
          const now = Date.now();
          if (!meta.backLobbyDeadline || meta.backLobbyDeadline <= now) {
            meta.backLobbyDeadline = now + BACK_LOBBY_DURATION_MS;
            await this.saveMeta(meta);
            await this.ctx.storage.setAlarm(meta.backLobbyDeadline);
          }
          this.broadcast({
            t: "backLobbyWait",
            deadline: meta.backLobbyDeadline,
            slots: votedSlots,
            total: entries.length,
            serverNow: now
          });
        } else {
          att.ready = false;
          att.vote = null;
          att.alive = true;
          att.backLobby = false;
          ws.serializeAttachment(att);
          this.broadcast({
            t: "room",
            serverNow: Date.now(),
            state: this.buildSnapshot(meta)
          });
        }
        return;
      }

      case "snap":
      case "ebolt":
      case "wave": {
        const entries = this.getPeerEntries();
        if (att.slot !== this.getHostSlot(entries)) return;
        msg.s = att.slot;
        this.broadcast(msg, ws);
        return;
      }

      case "hit": {
        const entries = this.getPeerEntries();
        if (entries.length === 0) return;
        msg.s = att.slot;
        const hostEntry = entries[0];
        if (hostEntry.ws !== ws) {
          safeSend(hostEntry.ws, msg);
        }
        return;
      }

      case "p":
      case "act":
      case "crys":
      case "ekill":
      case "over": {
        msg.s = att.slot;
        this.broadcast(msg, ws);
        return;
      }

      case "pstat": {
        att.alive = msg.alive !== false;
        ws.serializeAttachment(att);
        msg.s = att.slot;
        this.broadcast(msg, ws);
        if (!att.alive && meta.phase === "playing") {
          const entries = this.getPeerEntries();
          if (entries.length > 0 && entries.every((e) => e.att.alive === false)) {
            this.broadcast({
              t: "over",
              v: false,
              r: msg.r || "hp"
            });
          }
        }
        return;
      }

      default:
        return;
    }
  }

  async alarm() {
    const meta = await this.loadMeta("");
    if ((meta.phase === "playing" || meta.phase === "countdown") && meta.backLobbyDeadline > 0) {
      const entries = this.getPeerEntries();
      if (entries.length === 0) {
        meta.phase = "lobby";
        meta.startAt = 0;
        meta.backLobbyDeadline = 0;
        await this.saveMeta(meta);
        return;
      }
      await this.executeLobbyReset(meta, entries);
      return;
    }
    if (meta.phase === "voting") {
      await this.finalizeStageVote(meta);
    } else if (meta.phase === "countdown") {
      const entries = this.getPeerEntries();
      if (entries.length === 0) {
        meta.phase = "lobby";
        meta.startAt = 0;
        meta.backLobbyDeadline = 0;
        await this.saveMeta(meta);
        return;
      }
      meta.phase = "playing";
      meta.backLobbyDeadline = 0;
      await this.saveMeta(meta);
      this.broadcast({
        t: "gameStart",
        stage: meta.selectedStage,
        serverNow: Date.now(),
        state: this.buildSnapshot(meta, entries)
      });
    }
  }

  async handleDisconnect(ws) {
    let departed = null;
    try {
      departed = ws.deserializeAttachment();
      ws.serializeAttachment(null);
    } catch (_) {
      departed = null;
    }

    const meta = await this.loadMeta("");
    const entries = this.getPeerEntries();

    if (entries.length === 0) {
      meta.phase = "lobby";
      meta.voteDeadline = 0;
      meta.startAt = 0;
      meta.backLobbyDeadline = 0;
      await this.saveMeta(meta);
      await this.ctx.storage.deleteAlarm();
      return;
    }

    const snap = this.buildSnapshot(meta, entries);
    this.broadcast({
      t: "peerLeft",
      slot: departed ? departed.slot : 0,
      hostSlot: snap.hostSlot,
      serverNow: Date.now(),
      state: snap
    });

    if ((meta.phase === "playing" || meta.phase === "countdown") && meta.backLobbyDeadline > 0) {
      const votedSlots = [];
      for (let i = 0; i < entries.length; i++) {
        if (entries[i].att.backLobby) votedSlots.push(entries[i].att.slot);
      }
      if (votedSlots.length >= entries.length) {
        await this.executeLobbyReset(meta, entries);
        return;
      }
      this.broadcast({
        t: "backLobbyWait",
        deadline: meta.backLobbyDeadline,
        slots: votedSlots,
        total: entries.length,
        serverNow: Date.now()
      });
    }

    if (meta.phase === "playing" && entries.every((e) => e.att.alive === false)) {
      this.broadcast({
        t: "over",
        v: false,
        r: "hp"
      });
    }

    if (meta.phase === "lobby") {
      await this.checkLobbyTransition(meta);
    } else if (meta.phase === "voting" && entries.every((e) => !!e.att.vote)) {
      await this.finalizeStageVote(meta);
    }
  }

  async webSocketClose(ws, code, reason) {
    await this.handleDisconnect(ws);
    safeClose(ws, code, reason);
  }

  async webSocketError(ws) {
    await this.handleDisconnect(ws);
    safeClose(ws);
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    if (url.pathname === "/health" || url.pathname === "/") {
      return new Response(
        JSON.stringify({ ok: true, service: "sky-core-coop", ts: Date.now() }),
        {
          status: 200,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
        }
      );
    }

    if (url.pathname === "/ws") {
      const room = (url.searchParams.get("room") || "").trim();
      if (!ROOM_CODE_RE.test(room)) {
        return new Response(
          JSON.stringify({ ok: false, error: "Invalid 6-character room code ([a-z0-9]{6})" }),
          {
            status: 400,
            headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
          }
        );
      }

      const upgrade = request.headers.get("Upgrade");
      if (!upgrade || upgrade.toLowerCase() !== "websocket") {
        return new Response(
          JSON.stringify({ ok: false, error: "Expected WebSocket upgrade" }),
          {
            status: 426,
            headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
          }
        );
      }

      const id = env.COOP_ROOM.idFromName(room);
      const stub = env.COOP_ROOM.get(id);
      return stub.fetch(request);
    }

    return new Response("Not Found", { status: 404, headers: CORS_HEADERS });
  }
};
