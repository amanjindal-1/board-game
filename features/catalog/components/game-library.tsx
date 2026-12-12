import Link from "next/link";
import { Button } from "@/components/ui/button";
import { standardBoardLayout } from "../../../cards";
import { catalog } from "../../../catalog";
import { Board } from "../../linebound/components/board";
import type { LineboundView } from "../../linebound/types";

const preview: Pick<
  LineboundView,
  "layout" | "board" | "claims" | "standardDeck"
> = {
  standardDeck: true,
  layout: standardBoardLayout,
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
    <main className="flex flex-1 flex-col px-5 py-10 md:py-16">
      <section className="grid items-center gap-8 md:flex-1 md:grid-cols-[minmax(0,4fr)_minmax(0,5fr)] md:gap-14">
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
          <Button asChild className="mt-6">
            <Link href="/games/linebound">Play Linebound</Link>
          </Button>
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
