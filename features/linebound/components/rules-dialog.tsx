"use client";

import { useId, useRef } from "react";
import type { PlayerCount } from "../../../game";

export function LineboundRules({ legacy = false, playerCount }: { legacy?: boolean; playerCount?: PlayerCount }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();

  return (
    <>
      <button
        type="button"
        className="secondary"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        How to play
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-line bg-panel p-5 text-ink backdrop:bg-black/55 sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id={title} className="text-2xl font-bold tracking-tight">
            How to play Linebound
          </h2>
          <form method="dialog">
            <button type="submit" className="secondary" autoFocus>
              Close
            </button>
          </form>
        </div>
        <div className="space-y-4 leading-relaxed text-muted">
          <section>
            <h3 className="font-semibold text-ink">Play a card</h3>
            <p>
              {playerCount === undefined
                ? "Start with seven cards each in a two-player match or six each in a three-player match."
                : playerCount === 3 ? "Start with six cards each." : "Start with seven cards each."}
              {" "}Play a card to place a chip on an empty matching square, then draw a replacement. Turns go clockwise.
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-ink">{legacy ? "Use Bridge or Break" : "Use a Jack"}</h3>
            <p>
              {legacy
                ? "Bridge places a chip next to yours. Break removes an unclaimed opponent chip next to yours. Both work horizontally or vertically and exclude shared corners."
                : "Jacks of clubs and diamonds place a chip on any empty playable square. Jacks of hearts and spades remove any opponent chip outside a claimed line."}
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-ink">Claim a line</h3>
            <p>
              Make five in a row across, down, or diagonally. A shared corner
              can count toward the five. If your move completes several lines,
              choose one. Claimed chips are protected from removal.{" "}
              {playerCount === undefined
                ? "Claim two lines to win in 1v1 or one line to win with three players."
                : playerCount === 3 ? "Claim one line to win." : "Claim two lines to win."}
              {playerCount !== 3 && " In 1v1, the lines can run in the same direction and share up to one space."}
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-ink">Exchange or pass</h3>
            <p>
              Before playing, you may exchange one regular card if all its
              matching squares are occupied. If you have no legal play, pass.
              The discards are shuffled when the deck runs out. If all players
              pass in a row or the board fills without a winner, the match is a draw.
            </p>
          </section>
        </div>
      </dialog>
    </>
  );
}
