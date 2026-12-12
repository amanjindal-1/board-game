import type { catalog } from "../../catalog";
import type { LineboundView } from "../linebound/types";
import type { PlayerCount } from "../../game";

export type Room = {
  code: string;
  gameId: keyof typeof catalog;
  status: string;
  version: number;
  seat: number;
  playerCount: PlayerCount;
  joinedCount: number;
  seats: string[];
  game: LineboundView | null;
};
