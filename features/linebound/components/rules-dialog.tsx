"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { PlayerCount } from "../../../game";

export function LineboundRules({
  legacy = false,
  playerCount,
}: {
  legacy?: boolean;
  playerCount?: PlayerCount;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">How to play</Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        className="max-h-[85dvh] overflow-y-auto rounded-xl p-5 sm:p-6"
      >
        <DialogHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <DialogTitle className="text-2xl font-bold tracking-tight">
            How to play Linebound
          </DialogTitle>
          <DialogClose asChild>
            <Button variant="outline">Close</Button>
          </DialogClose>
        </DialogHeader>
        <div className="space-y-4 leading-relaxed text-muted">
          <section>
            <h3 className="font-semibold text-ink">Play a card</h3>
            <p>
              {playerCount === undefined
                ? "Start with seven cards each in a two-player match or six each in a three-player match."
                : playerCount === 3
                  ? "Start with six cards each."
                  : "Start with seven cards each."}{" "}
              Play a card to place a chip on an empty matching square, then draw
              a replacement. Turns go clockwise.
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-ink">
              {legacy ? "Use Bridge or Break" : "Use a Jack"}
            </h3>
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
              choose one. The first player to claim a line wins.
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-ink">Exchange or pass</h3>
            <p>
              Before playing, you may exchange one regular card if all its
              matching squares are occupied. If you have no legal play, pass.
              The discards are shuffled when the deck runs out. If all players
              pass in a row or the board fills without a winner, the match is a
              draw.
            </p>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
