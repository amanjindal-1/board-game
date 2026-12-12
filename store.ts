import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";
import type { PlayerColor } from "./features/linebound/player-colors.ts";
import type { Match, PlayerCount } from "./game.ts";

export type RoundScore = { wins: number[]; draws: number };

export type Room = {
  code: string;
  version: number;
  expires: number;
  data: {
    gameId: "linebound";
    status: "waiting" | "playing" | "finished";
    playerCount?: PlayerCount;
    seats: { name: string; hash: string; color?: PlayerColor }[];
    match: Match | null;
    score?: RoundScore;
  };
};
const pgPool = process.env.DATABASE_URL
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL })
  : null;
if (!pgPool && process.env.RENDER) throw Error("Set DATABASE_URL on Render.");
const sqlite = pgPool
  ? null
  : new DatabaseSync(process.env.LOCAL_DB_PATH || "local.sqlite");
sqlite?.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));

export async function get(code: string): Promise<Room | undefined> {
  if (pgPool)
    return (await pgPool.query("SELECT * FROM rooms WHERE code=$1", [code]))
      .rows[0];
  const row = sqlite!.prepare("SELECT * FROM rooms WHERE code=?").get(code);
  return row
    ? ({ ...row, data: JSON.parse(String(row.data)) } as Room)
    : undefined;
}
export async function insert(room: Room) {
  const args = [
    room.code,
    room.version,
    room.expires,
    JSON.stringify(room.data),
  ] as const;
  if (pgPool)
    await pgPool.query("INSERT INTO rooms VALUES ($1,$2,$3,$4)", [...args]);
  else sqlite!.prepare("INSERT INTO rooms VALUES (?,?,?,?)").run(...args);
}
export async function save(room: Room, previous: number) {
  const args = [
    room.version,
    JSON.stringify(room.data),
    room.code,
    previous,
    Date.now(),
  ] as const;
  if (pgPool)
    return (
      (
        await pgPool.query(
          "UPDATE rooms SET version=$1,data=$2 WHERE code=$3 AND version=$4 AND expires>$5",
          [...args],
        )
      ).rowCount === 1
    );
  return (
    sqlite!
      .prepare(
        "UPDATE rooms SET version=?,data=? WHERE code=? AND version=? AND expires>?",
      )
      .run(...args).changes === 1
  );
}
export async function health() {
  if (pgPool) await pgPool.query("SELECT 1 FROM rooms LIMIT 1");
  else sqlite!.prepare("SELECT 1 FROM rooms LIMIT 1").get();
}
