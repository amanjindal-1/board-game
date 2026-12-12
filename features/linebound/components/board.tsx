import type { LineboundView } from "../types";
import { cardName, squareName } from "../utils";
import { CardMark } from "./card-mark";
import { PlayerChip } from "./player-chip";

type Props = {
  game: Pick<LineboundView, "layout" | "board" | "claims" | "standardDeck">;
  seats?: string[];
  targets?: number[];
  cell?: number;
  busy?: boolean;
  onSelect?: (cell: number) => void;
};

export function Board({
  game,
  seats = [],
  targets,
  cell,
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
        return (
          <Tile
            key={i}
            type="button"
            disabled={!legal || busy}
            className={`relative grid aspect-square w-full min-w-0 place-items-center rounded-sm text-sm sm:text-lg ${tone} ${claimed || cell === i ? "inset-ring-2 inset-ring-accent" : ""} ${legal ? "outline-2 -outline-offset-2 outline-dashed outline-accent" : ""}`}
            aria-label={
              squareName(i) +
              ", " +
              (symbol < 0 ? "shared corner" : cardName(symbol, game.standardDeck)) +
              (owner === null ? "" : ", " + seats[owner])
            }
            onClick={onSelect ? () => onSelect(i) : undefined}
          >
            <CardMark id={symbol} standardDeck={game.standardDeck} />
            {owner !== null && (
              <span className="pointer-events-none absolute right-px bottom-px grid size-[34%] place-items-center rounded-full bg-table">
                <PlayerChip seat={owner} className="size-[72%]" />
              </span>
            )}
          </Tile>
        );
      })}
    </div>
  );
}
