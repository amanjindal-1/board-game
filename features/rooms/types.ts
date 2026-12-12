import type { catalog } from "../../catalog";
import type { PlayerCount } from "../../game";
import type { RoundScore } from "../../store";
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
  score: RoundScore & { roundsCompleted: number };
  game: LineboundView | null;
};
