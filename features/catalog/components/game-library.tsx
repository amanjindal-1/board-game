import Link from "next/link";
import { catalog } from "../../../catalog";
import { Board } from "../../linebound/components/board";
import type { LineboundView } from "../../linebound/types";

const preview: Pick<LineboundView, "layout" | "board" | "claims" | "standardDeck"> = {
  standardDeck: true,
  layout: Array.from({ length: 100 }, (_, i) =>
    [0, 9, 90, 99].includes(i) ? -1 : (i * 7 + Math.floor(i / 10)) % 48,
  ),
  board: Array.from({ length: 100 }, (_, i) =>
    [23, 34, 45, 56, 67].includes(i)
      ? 0
      : [27, 37, 47, 57].includes(i)
        ? 1
        : null,
  ),
  claims: [[{ cells: [23, 34, 45, 56, 67], direction: 2 }], []],
};

export function GameLibrary() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10 md:py-16">
      <section className="grid items-center gap-8 md:grid-cols-[4fr_5fr] md:gap-14">
        <div>
          <p className="mb-3 text-sm font-semibold text-muted">
            2 or 3 players · Private rooms
          </p>
          <h1 className="text-6xl font-bold leading-none tracking-tighter lg:text-8xl">
            Linebound
          </h1>
          <p className="mt-4 max-w-xs text-lg leading-relaxed text-muted">
            {catalog.linebound.description}
          </p>
          <Link className="button mt-6" href="/games/linebound">
            Play Linebound
          </Link>
        </div>
        <div
          className="rounded-xl border border-line bg-panel p-3 sm:p-5"
          aria-hidden="true"
        >
          <Board game={preview} />
        </div>
      </section>
    </main>
  );
}
