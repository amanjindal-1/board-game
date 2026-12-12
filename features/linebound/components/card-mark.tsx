import { playingCards } from "../../../cards";

export function CardMark({
  id,
  standardDeck,
  board = false,
}: {
  id: number;
  standardDeck?: boolean;
  board?: boolean;
}) {
  if (standardDeck && id >= 0) {
    const { rank, suit } = playingCards[id];
    return (
      <img
        src={`/linebound/cards/${rank}-${suit}.svg`}
        width={40}
        height={56}
        alt=""
        draggable={false}
        className={
          board
            ? "pointer-events-none absolute inset-0 size-full object-fill"
            : "block h-full max-h-14 w-full object-contain"
        }
      />
    );
  }
  return (
    <svg
      className="inline-block size-[1em] align-middle"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <use href={`/linebound/symbols.svg#symbol-${id < 0 ? 0 : id}`} />
    </svg>
  );
}
