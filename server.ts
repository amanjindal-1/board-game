import nextEnv from "@next/env";
import next from "next";
import { createHash, randomBytes } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { redirect, sessionExpiry, showLogin, signIn } from "./auth.ts";
import {
  defaultPlayerColors,
  isPlayerColor,
} from "./features/linebound/player-colors.ts";
import type { Seat } from "./game.ts";
import * as linebound from "./game.ts";
import type { Room, RoundScore } from "./store.ts";

const dev = !process.argv.includes("--production");
if (!dev) Object.assign(process.env, { NODE_ENV: "production" });
nextEnv.loadEnvConfig(process.cwd(), dev);
const store = await import("./store.ts");
const games = { linebound };
const port = Number(process.env.PORT || 3000);
const app = next({ dev, webpack: true, hostname: "0.0.0.0", port });
await app.prepare();
const render = app.getRequestHandler();
const sockets = new WebSocketServer({ noServer: true, maxPayload: 1024 });
const peers = new Map<
  WebSocket,
  { code: string; seat: Seat; expires: number; alive: boolean }
>();
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
const cookieName = (code: string) => "seat_" + code;
const seatOf = (room: Room, req: IncomingMessage) => {
  const prefix = cookieName(room.code) + "=";
  const token = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length);
  return token
    ? room.data.seats.findIndex((seat) => seat.hash === hash(token))
    : -1;
};
const originOK = (req: IncomingMessage) => {
  const protocol =
    process.env.RENDER || req.headers["x-forwarded-proto"] === "https"
      ? "https"
      : "http";
  return (
    req.headers.origin ===
    (process.env.APP_ORIGIN || protocol + "://" + req.headers.host)
  );
};
const seatColors = (room: Room) =>
  room.data.seats.map(
    ({ color }, index) => color ?? defaultPlayerColors[index],
  );
function roundScore(room: Room): RoundScore {
  if (room.data.score) return room.data.score;
  // A room saved before rounds were added can contain one completed match.
  const result = room.data.match?.result;
  return {
    wins: room.data.seats.map((_, index) => Number(result === index)),
    draws: Number(result === "draw"),
  };
}
function snapshot(room: Room, seat: number) {
  const score = roundScore(room);
  return {
    code: room.code,
    gameId: room.data.gameId,
    status: room.data.status,
    version: room.version,
    playerCount: room.data.playerCount ?? 2,
    joinedCount: room.data.seats.length,
    seats: seat < 0 ? [] : room.data.seats.map(({ name }) => name),
    seat,
    seatColors: seatColors(room),
    score: {
      ...score,
      roundsCompleted: score.wins.reduce((total, wins) => total + wins, score.draws),
    },
    game:
      seat < 0 || !room.data.match
        ? null
        : games[room.data.gameId].view(room.data.match, seat as Seat),
  };
}
function send(ws: WebSocket, room: Room, seat: Seat) {
  if (ws.readyState === WebSocket.OPEN)
    ws.send(JSON.stringify(snapshot(room, seat)));
}
function publish(room: Room) {
  for (const [socket, peer] of peers)
    if (peer.code === room.code) send(socket, room, peer.seat);
}
function json(res: ServerResponse, status: number, value: unknown) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(value));
}
async function readBody(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4096) throw Error("Request too large.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString();
}
async function body(req: IncomingMessage) {
  const data = JSON.parse(await readBody(req));
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw Error("Invalid request.");
  return data;
}
function setSeat(res: ServerResponse, room: Room, token: string) {
  res.setHeader(
    "Set-Cookie",
    cookieName(room.code) +
      "=" +
      token +
      "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
      Math.ceil((Number(room.expires) - Date.now()) / 1000) +
      (process.env.RENDER || process.env.APP_ORIGIN?.startsWith("https:")
        ? "; Secure"
        : ""),
  );
}
async function request(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || "/", "http://localhost");
  const path = url.pathname;
  if (path === "/health") {
    try {
      await store.health();
      return json(res, 200, { ok: true });
    } catch {
      return json(res, 503, { ok: false });
    }
  }
  if (path === "/login") {
    const next = url.searchParams.get("next");
    if (req.method === "GET") return showLogin(res, next);
    if (req.method !== "POST") return json(res, 405, { error: "Method not allowed." });
    if (!originOK(req)) return json(res, 403, { error: "Invalid origin." });
    if (req.headers["content-type"]?.split(";")[0] !== "application/x-www-form-urlencoded")
      return json(res, 415, { error: "Invalid form encoding." });
    const form = await readBody(req).catch(() => null);
    if (form === null) return json(res, 400, { error: "Invalid sign-in request." });
    const secure = Boolean(process.env.RENDER || process.env.APP_ORIGIN?.startsWith("https:"));
    return signIn(res, new URLSearchParams(form), next, secure);
  }
  if (!sessionExpiry(req)) {
    if (path.startsWith("/api/") || req.method !== "GET" && req.method !== "HEAD")
      return json(res, 401, { error: "Sign in to Sideboard first." });
    return redirect(res, "/login?next=" + encodeURIComponent(path + url.search), 302);
  }
  res.setHeader("Cache-Control", "private, no-store");
  if (!path.startsWith("/api/rooms")) return render(req, res);
  if (req.method === "POST" && !originOK(req))
    return json(res, 403, { error: "Invalid origin." });
  if (path === "/api/rooms" && req.method === "POST") {
    const data = await body(req).catch(() => null);
    const name = typeof data?.name === "string" ? data.name.trim() : "";
    if (!name || name.length > 24 || data.gameId !== "linebound")
      return json(res, 400, {
        error: "Choose a game and enter a name of 1–24 characters.",
      });
    const playerCount = data.playerCount ?? 2;
    if (playerCount !== 2 && playerCount !== 3)
      return json(res, 400, { error: "Choose 2 or 3 players." });
    const color =
      data.color === undefined ? defaultPlayerColors[0] : data.color;
    if (!isPlayerColor(color))
      return json(res, 400, { error: "Choose a valid chip color." });
    const token = randomBytes(32).toString("hex");
    const room: Room = {
      code: randomBytes(9).toString("hex"),
      version: 0,
      expires: Date.now() + 86400000,
      data: {
        gameId: data.gameId,
        playerCount,
        status: "waiting",
        seats: [{ name, hash: hash(token), color }],
        match: null,
      },
    };
    await store.insert(room);
    setSeat(res, room, token);
    return json(res, 201, snapshot(room, 0));
  }
  const route = /^\/api\/rooms\/([a-f0-9]{18})(?:\/(join|action|next-round))?$/.exec(path);
  if (!route) return json(res, 404, { error: "Room not found." });
  const room = await store.get(route[1]);
  if (!room || Number(room.expires) <= Date.now())
    return json(res, 404, { error: "Room not found or expired." });
  const seat = seatOf(room, req);
  if (!route[2] && req.method === "GET") {
    return json(res, 200, snapshot(room, seat));
  }
  if (!route[2] || req.method !== "POST")
    return json(res, 405, { error: "Method not allowed." });
  const data = await body(req).catch(() => null);
  if (!data) return json(res, 400, { error: "Invalid request." });
  if (route[2] === "join" && seat >= 0)
    return json(res, 200, snapshot(room, seat));
  if (route[2] !== "join" && seat < 0)
    return json(res, 403, { error: "Join the room first." });
  if (room.version !== data.version)
    return json(res, 409, { error: "The room changed. Try again." });
  const previous = room.version++;
  let token: string | undefined;
  let responseSeat = seat;
  if (route[2] === "join") {
    if (room.data.status !== "waiting")
      return json(res, 409, { error: "This room is full." });
    const name = typeof data.name === "string" ? data.name.trim() : "";
    if (!name || name.length > 24)
      return json(res, 400, { error: "Enter a name of 1–24 characters." });
    const takenColors = seatColors(room);
    const color =
      data.color === undefined
        ? defaultPlayerColors.find((option) => !takenColors.includes(option))
        : data.color;
    if (!isPlayerColor(color))
      return json(res, 400, { error: "Choose a valid chip color." });
    if (takenColors.includes(color))
      return json(res, 409, {
        error: "That color is taken. Choose another chip color.",
      });
    token = randomBytes(32).toString("hex");
    responseSeat = room.data.seats.length;
    room.data.seats.push({ name, hash: hash(token), color });
    const playerCount = room.data.playerCount ?? 2;
    if (room.data.seats.length === playerCount) {
      room.data.match = games[room.data.gameId].initial(playerCount);
      room.data.status = "playing";
    }
  } else if (route[2] === "next-round") {
    if (room.data.status !== "finished")
      return json(res, 409, { error: "Finish the current round first." });
    room.data.score = roundScore(room);
    room.data.match = games[room.data.gameId].initial(room.data.playerCount ?? 2);
    room.data.status = "playing";
  } else {
    if (!room.data.match || !data.action || typeof data.action !== "object")
      return json(res, 400, { error: "Invalid game action." });
    const score = roundScore(room);
    try {
      room.data.match = games[room.data.gameId].move(
        room.data.match,
        seat as Seat,
        data.action,
      );
    } catch (error) {
      return json(res, 400, { error: (error as Error).message });
    }
    const result = room.data.match.result;
    if (result !== null) {
      if (result === "draw") score.draws++;
      else score.wins[result]++;
      room.data.score = score;
      room.data.status = "finished";
    }
  }
  if (!(await store.save(room, previous)))
    return json(res, 409, { error: "The room changed. Try again." });
  if (token) setSeat(res, room, token);
  publish(room);
  return json(res, 200, snapshot(room, responseSeat));
}
const server = createServer((req, res) => {
  request(req, res).catch((error) => {
    console.error("Request failed", error.code || error.name);
    if (!res.headersSent)
      json(res, 500, { error: "Something went wrong. Try again." });
    else res.end();
  });
});
server.on("upgrade", async (req, socket, head) => {
  const authExpires = sessionExpiry(req);
  if (!authExpires) return socket.destroy();
  const match = /^\/live\/([a-f0-9]{18})$/.exec(req.url || "");
  if (!match) {
    if (dev) return app.getUpgradeHandler()(req, socket, head);
    return socket.destroy();
  }
  try {
    if (!originOK(req)) return socket.destroy();
    const room = await store.get(match[1]);
    if (!room || Number(room.expires) <= Date.now()) return socket.destroy();
    const seat = seatOf(room, req);
    if (seat < 0) return socket.destroy();
    sockets.handleUpgrade(req, socket, head, (ws) => {
      const peer = {
        code: room.code,
        seat: seat as Seat,
        expires: Math.min(Number(room.expires), authExpires),
        alive: true,
      };
      peers.set(ws, peer);
      ws.on("pong", () => {
        peer.alive = true;
      });
      ws.on("error", () => ws.terminate());
      ws.on("close", () => peers.delete(ws));
      // Subscribe before re-reading to avoid missing a write during the handshake.
      store
        .get(room.code)
        .then((latest) => (latest ? send(ws, latest, peer.seat) : ws.close()))
        .catch(() => ws.close());
    });
  } catch {
    socket.destroy();
  }
});
setInterval(() => {
  for (const [socket, peer] of peers) {
    if (!peer.alive) socket.terminate();
    else if (peer.expires <= Date.now()) socket.close(4004, "Room or session expired");
    else {
      peer.alive = false;
      socket.ping();
    }
  }
}, 20000).unref();
server.listen(port, "0.0.0.0", () =>
  console.log("Linebound listening on port", port),
);
