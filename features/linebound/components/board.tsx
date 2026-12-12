import type { PlayerColor } from "../player-colors";
import type { LineboundView } from "../types";
import { cardName, squareName } from "../utils";
import { CardMark } from "./card-mark";
import { PlayerChip, playerColorClass } from "./player-chip";

type Props = {
  game: Pick<LineboundView, "layout" | "board" | "claims" | "standardDeck">;
  seats?: string[];
  seatColors?: PlayerColor[];
  targets?: number[];
  cell?: number;
  moveBurst?: { cell: number; seat: number };
  busy?: boolean;
  onSelect?: (cell: number) => void;
};

export function Board({
  game,
  seats = [],
  seatColors = [],
  targets,
  cell,
  moveBurst,
  busy,
  onSelect,
}: Props) {
  const Tile = onSelect ? "button" : "span";
  return (
    <div
      className="grid grid-cols-10 gap-0.5 rounded-lg bg-table p-1 sm:gap-1 sm:p-2"
      aria-label="Linebound board"
    >
      {game.layout.map((symbol, i) => {
        const owner = game.board[i];
        const claimed = game.claims.some((lines) =>
          lines.some((line) => line.cells.includes(i)),
        );
        const legal = targets?.includes(i) ?? false;
        const tone =
          legal || symbol < 0
            ? "bg-accent-soft text-accent"
            : "bg-square text-muted";
        const frame =
          legal || cell === i
            ? "border-accent border-dashed"
            : owner !== null
              ? `border-current ${playerColorClass(owner, seatColors[owner])}`
              : "border-transparent";
        return (
          <Tile
            key={i}
            type="button"
            disabled={!legal || busy}
            className={`relative grid w-full min-w-0 place-items-center rounded-sm border text-sm sm:border-2 sm:text-lg ${game.standardDeck ? "aspect-[5/7]" : "aspect-square"} ${tone} ${frame}`}
            aria-label={
              squareName(i) +
              ", " +
              (symbol < 0
                ? "shared corner"
                : cardName(symbol, game.standardDeck)) +
              (owner === null ? "" : ", " + seats[owner]) +
              (claimed ? ", claimed line" : "")
            }
            onClick={onSelect ? () => onSelect(i) : undefined}
          >
            <CardMark id={symbol} standardDeck={game.standardDeck} board />
            {owner !== null && (
              <span className="pointer-events-none absolute inset-0 grid place-items-center">
                <PlayerChip
                  seat={owner}
                  color={seatColors[owner]}
                  className={`aspect-square w-[55%] border border-white shadow-sm ${claimed ? "ring-2 ring-current" : ""}`}
                />
              </span>
            )}
            {moveBurst?.cell === i && (
              <span
                aria-hidden="true"
                className={`move-burst ${playerColorClass(moveBurst.seat, seatColors[moveBurst.seat])}`}
              >
                <span className="move-burst-ring" />
                {Array.from({ length: 8 }, (_, spark) => (
                  <span
                    key={spark}
                    className="move-burst-spark"
                    style={{ rotate: `${spark * 45}deg` }}
                  />
                ))}
              </span>
            )}
          </Tile>
        );
      })}
    </div>
  );
}
