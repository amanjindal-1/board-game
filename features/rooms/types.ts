import type { catalog } from "../../catalog";
import type { PlayerCount } from "../../game";
import type { PlayerColor } from "../linebound/player-colors";
import type { LineboundView } from "../linebound/types";

export type Room = {
  code: string;
  gameId: keyof typeof catalog;
  status: string;
  version: number;
  seat: number;
  playerCount: PlayerCount;
  joinedCount: number;
  seats: string[];
  seatColors: PlayerColor[];
  game: LineboundView | null;
};
