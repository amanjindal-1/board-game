"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Trophy } from "lucide-react";
import { directions } from "../../../catalog";
import type { Line } from "../../../game";
import type { Room } from "../../rooms/types";
import { CardMark } from "./card-mark";

import { cardName, squareName } from "../utils";
import { Board, type BoardOrientation } from "./board";
import { PlayerChip } from "./player-chip";

export function Linebound({
  room,
  animateMove,
  orientation,
  busy,
  action,
  nextRound,
}: {
  room: Room;
  animateMove: boolean;
  orientation: BoardOrientation;
  busy: boolean;
  action: (data: object) => void;
  nextRound: () => void;
}) {
  const game = room.game!;
  const [selected, setSelected] = useState<number>();
  const [cell, setCell] = useState<number>();
  const [handCardWidth, setHandCardWidth] = useState<number>();
  const measureBoardCard = useCallback((board: HTMLDivElement | null) => {
    const face = board?.querySelector<HTMLImageElement>(".board-card-face");
    if (!face) return;

    const observer = new ResizeObserver(([entry]) => {
      // The unrotated width keeps hand cards upright at the board's scale.
      setHandCardWidth(entry.contentRect.width);
    });
    observer.observe(face);
    return () => observer.disconnect();
  }, []);
  const card = game.hand.find((item) => item.id === selected);
  const choices = cell === undefined ? [] : card?.lines[cell] || [];
  const myTurn = game.result === null && game.turn === room.seat;
  const latest = game.lastMove;
  const winner = typeof game.result === "number" ? game.result : undefined;
  const { wins, draws, roundsCompleted } = room.score;
  const round = roundsCompleted + Number(game.result === null);
  const opponentChipMove =
    latest && "cell" in latest && latest.seat !== room.seat
      ? latest
      : undefined;
  let moveDescription = "";
  if (latest) {
    const name = room.seats[latest.seat];
    if ("cell" in latest) {
      const played = cardName(latest.symbol, game.standardDeck);
      const space = cardName(game.layout[latest.cell], game.standardDeck);
      const square = squareName(latest.cell);
      const change =
        latest.type === "remove" ? "removed a chip from" : "placed a chip on";
      moveDescription = `${name} played ${played} and ${change} ${space} (${square}).`;
      if (latest.line)
        moveDescription += ` Claimed a line starting at ${squareName(latest.line.cells[0])}.`;
    } else {
      moveDescription =
        latest.type === "pass"
          ? `${name} passed.`
          : `${name} exchanged a blocked card.`;
    }
  }
  const status =
    game.result === "draw"
      ? "Draw"
      : game.result !== null
        ? game.result === room.seat
          ? "You win!"
          : room.seats[game.result] + " wins"
        : myTurn
          ? "Your turn"
          : room.seats[game.turn] + "’s turn";
  function play(target: number, line?: Line) {
    action({
      type: "play",
      cardId: selected,
      cell: target,
      lineStart: line?.cells[0],
      direction: line?.direction,
    });
  }
  return (
    <div className="grid gap-6 md:flex-1 md:grid-cols-[minmax(0,1fr)_minmax(16rem,28%)]">
      <Board
        ref={measureBoardCard}
        game={game}
        seats={room.seats}
        seatColors={room.seatColors}
        orientation={orientation}
        targets={myTurn ? card?.cells : undefined}
        cell={cell}
        moveBurst={animateMove ? opponentChipMove : undefined}
        winner={winner}
        celebrateWinner={animateMove && winner !== undefined}
        busy={busy}
        onSelect={(target) => {
          if ((card?.lines[target]?.length || 0) > 1) setCell(target);
          else play(target);
        }}
      />
      <aside className="rounded-xl border border-line bg-panel p-4 sm:p-5">
        <p className="mb-1 text-sm font-semibold text-muted">Round {round}</p>
        <div className={winner === undefined ? "mb-3" : "mb-4 flex items-center gap-3 rounded-lg bg-accent-soft px-3 py-4"}>
          {winner !== undefined && (
            <Trophy aria-hidden="true" className="size-6 shrink-0 text-accent" />
          )}
          <h2
            className="min-w-0 text-xl font-bold tracking-tight wrap-anywhere"
            aria-live="polite"
          >
            {status}
          </h2>
        </div>
        <p
          role="status"
          className={
            opponentChipMove
              ? "sr-only"
              : "rounded-md bg-square p-2 text-sm text-muted empty:hidden"
          }
        >
          {moveDescription}
        </p>
        <p className="mt-3 text-sm text-muted">
          {roundsCompleted} {roundsCompleted === 1 ? "round" : "rounds"} completed · {draws} {draws === 1 ? "draw" : "draws"}
        </p>
        {room.seats.map((name, index) => (
          <div
            className={`flex items-center gap-3 py-2 wrap-anywhere ${index === winner ? "rounded-md bg-accent-soft px-2 font-semibold" : "border-b border-line"}`}
            key={index}
          >
            <PlayerChip seat={index} color={room.seatColors[index]} />
            <span>
              {name}
              {index === room.seat ? " (you)" : ""}
              <small className="block text-muted">
                {game.claims[index]
                  .map((line) => directions[line.direction])
                  .join(" · ") || "No claimed lines"}
              </small>
            </span>
            {index === winner && (
              <span className="text-xs font-semibold text-accent">Winner</span>
            )}
            <span className="ml-auto shrink-0 text-sm font-semibold tabular-nums">
              {wins[index]} {wins[index] === 1 ? "win" : "wins"}
            </span>
          </div>
        ))}
        {game.result !== null ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" disabled={busy} onClick={nextRound}>
              Play next round
            </Button>
            <Button asChild variant="outline">
              <Link href="/games/linebound">Create new room</Link>
            </Button>
          </div>
        ) : (
          <>
            <h3 className="my-3 font-bold">Your hand</h3>
            <div className="mb-4 flex flex-wrap gap-1.5">
              {game.hand.map((item) => (
                <Button
                  type="button"
                  variant="outline"
                  key={item.id}
                  className={`border border-line bg-square font-semibold disabled:opacity-60 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent ${
                    game.standardDeck
                      ? "h-auto w-14 overflow-hidden rounded-sm border-0 p-0 aria-pressed:ring-2 aria-pressed:ring-accent"
                      : "min-h-11 min-w-10 rounded-lg px-2"
                  }`}
                  style={game.standardDeck ? { width: handCardWidth } : undefined}
                  aria-pressed={selected === item.id}
                  disabled={!myTurn || busy}
                  aria-label={
                    cardName(item.symbol, game.standardDeck) +
                    (item.exchange ? ", exchange available" : "")
                  }
                  onClick={() => {
                    setSelected(item.id);
                    setCell(undefined);
                  }}
                >
                  {game.standardDeck || item.symbol < 24 ? (
                    <CardMark
                      id={item.symbol}
                      standardDeck={game.standardDeck}
                    />
                  ) : (
                    cardName(item.symbol, game.standardDeck)
                  )}
                </Button>
              ))}
            </div>
            {card?.exchange && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => action({ type: "exchange", cardId: card.id })}
              >
                Exchange blocked card
              </Button>
            )}
            {game.canPass && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => action({ type: "pass" })}
              >
                Pass turn
              </Button>
            )}
            {cell !== undefined && choices.length > 1 && (
              <div className="space-x-2">
                <h3 className="my-3 font-bold">Choose a line to claim</h3>
                {choices.map((line) => (
                  <Button
                    type="button"
                    variant="outline"
                    key={line.cells.join(",")}
                    disabled={busy}
                    onClick={() => play(cell, line)}
                  >
                    {directions[line.direction]} · {squareName(line.cells[0])}
                  </Button>
                ))}
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
