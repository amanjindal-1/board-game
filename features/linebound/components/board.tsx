import type { PlayerColor } from "../player-colors";
import type { LineboundView } from "../types";
import { cardName, squareName } from "../utils";
import { CardMark } from "./card-mark";
import { PlayerChip, playerColorClass } from "./player-chip";

export type BoardOrientation = "auto" | "landscape" | "portrait";

export const orientationClasses: Record<BoardOrientation, string> = {
  auto: "md:landscape-board",
  landscape: "landscape-board",
  portrait: "",
};
const confettiColors = ["currentColor", "#fbbf24", "#fb7185", "#2dd4bf"];

type Props = {
  game: Pick<LineboundView, "layout" | "board" | "claims" | "standardDeck">;
  seats?: string[];
  seatColors?: PlayerColor[];
  orientation?: BoardOrientation;
  targets?: number[];
  cell?: number;
  lastMove?: { cell: number; seat: number };
  animateMove?: boolean;
  winner?: number;
  celebrateWinner?: boolean;
  busy?: boolean;
  onSelect?: (cell: number) => void;
};

export function Board({
  game,
  seats = [],
  seatColors = [],
  orientation = "portrait",
  targets,
  cell,
  lastMove,
  animateMove,
  winner,
  celebrateWinner,
  busy,
  onSelect,
}: Props) {
  const Tile = onSelect ? "button" : "span";
  const winningCells =
    winner === undefined
      ? undefined
      : new Set(game.claims[winner].flatMap((line) => line.cells));
  return (
    <div
      className={`linebound-board relative grid w-full grid-cols-10 self-start rounded-lg bg-table ${orientationClasses[orientation]}`}
      data-standard-deck={game.standardDeck || undefined}
      data-playable={!!onSelect || undefined}
      aria-label="Linebound board"
    >
      {game.layout.map((symbol, i) => {
        const owner = game.board[i];
        const movedHere = lastMove?.cell === i;
        const winning = winningCells?.has(i);
        const claimed = game.claims.some((lines) =>
          lines.some((line) => line.cells.includes(i)),
        );
        const legal = targets?.includes(i) ?? false;
        const tone =
          legal || symbol < 0
            ? "bg-accent-soft text-accent"
            : "bg-square text-muted";
        const frame =
          cell === i
            ? "border-accent"
            : owner !== null
              ? `border-current ${playerColorClass(owner, seatColors[owner])}`
              : "border-transparent";
        return (
          <Tile
            key={i}
            type="button"
            disabled={!legal || busy}
            className={`board-tile relative grid w-full min-w-0 place-items-center rounded-sm border text-sm sm:border-2 sm:text-lg ${tone} ${frame}`}
            aria-label={
              squareName(i) +
              ", " +
              (symbol < 0
                ? "shared corner"
                : cardName(symbol, game.standardDeck)) +
              (owner === null ? "" : ", " + seats[owner]) +
              (winning ? ", winning line" : claimed ? ", claimed line" : "") +
              (movedHere ? ", last move by " + seats[lastMove.seat] : "")
            }
            onClick={onSelect ? () => onSelect(i) : undefined}
          >
            <CardMark id={symbol} standardDeck={game.standardDeck} board />
            {legal && (
              <span aria-hidden="true" className="legal-target-outline" />
            )}
            {!movedHere && owner !== null && (
              <span className="pointer-events-none absolute inset-0 grid place-items-center">
                <PlayerChip
                  seat={owner}
                  color={seatColors[owner]}
                  className={`aspect-square w-[var(--board-chip-width,55%)] border border-white shadow-sm ${claimed ? "ring-2 ring-current" : ""}`}
                />
              </span>
            )}
            {winning && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-sm ring-2 ring-amber-400 ring-inset"
              />
            )}
            {movedHere && (
              <span
                aria-hidden="true"
                className={`move-burst ${playerColorClass(lastMove.seat, seatColors[lastMove.seat])}`}
              >
                <span className="last-move-marker" />
                {animateMove && (
                  <>
                    <span className="move-burst-ring" />
                    <span className="move-burst-ring" />
                  </>
                )}
              </span>
            )}
          </Tile>
        );
      })}
      {celebrateWinner && winner !== undefined && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-lg motion-reduce:hidden ${playerColorClass(winner, seatColors[winner])}`}
        >
          {Array.from({ length: 36 }, (_, piece) => (
            <span
              key={piece}
              className="win-confetti-piece"
              style={{
                left: `${(piece * 37) % 100}%`,
                animationDelay: `${(piece % 9) * 55}ms`,
                backgroundColor: confettiColors[piece % confettiColors.length],
              }}
            />
          ))}
        </span>
      )}
    </div>
  );
}
