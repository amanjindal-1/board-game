import Link from "next/link";
import { Button } from "@/components/ui/button";
import { standardBoardLayout } from "../../../cards";
import { catalog } from "../../../catalog";
import { Board } from "../../linebound/components/board";
import type { LineboundView } from "../../linebound/types";
import { JoinRoom } from "../../rooms/components/join-room";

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
    <main className="flex flex-1 flex-col px-5 py-6 md:py-8">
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
          <JoinRoom />
        </div>
        <div
          className="w-full max-w-[max(10rem,calc((100svh_-_20rem)*5/7))] justify-self-center rounded-xl border border-line bg-panel p-3 sm:p-5 md:max-w-[calc((100svh_-_9rem)*5/7)]"
          aria-hidden="true"
        >
          <Board game={preview} />
        </div>
      </section>
    </main>
  );
}
