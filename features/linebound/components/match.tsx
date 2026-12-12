"use client";

import Link from "next/link";
import { useState } from "react";
import { directions } from "../../../catalog";
import type { Line } from "../../../game";
import type { Room } from "../../rooms/types";
import { CardMark } from "./card-mark";

import { cardName, squareName } from "../utils";
import { Board } from "./board";
import { PlayerChip } from "./player-chip";

export function Linebound({
  room,
  animateMove,
  busy,
  action,
}: {
  room: Room;
  animateMove: boolean;
  busy: boolean;
  action: (data: object) => void;
}) {
  const game = room.game!;
  const [selected, setSelected] = useState<number>();
  const [cell, setCell] = useState<number>();
  const card = game.hand.find((item) => item.id === selected);
  const choices = cell === undefined ? [] : card?.lines[cell] || [];
  const myTurn = game.result === null && game.turn === room.seat;
  const latest = game.lastMove;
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
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_18rem] lg:gap-10">
      <Board
        game={game}
        seats={room.seats}
        seatColors={room.seatColors}
        targets={myTurn ? card?.cells : undefined}
        cell={cell}
        moveBurst={animateMove ? opponentChipMove : undefined}
        busy={busy}
        onSelect={(target) => {
          if ((card?.lines[target]?.length || 0) > 1) setCell(target);
          else play(target);
        }}
      />
      <aside className="rounded-xl border border-line bg-panel p-4 sm:p-5">
        <h2
          className="mb-3 text-xl font-bold tracking-tight"
          aria-live="polite"
        >
          {status}
        </h2>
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
        {room.seats.map((name, index) => (
          <div
            className="flex items-center gap-3 border-b border-line py-2 wrap-anywhere"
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
          </div>
        ))}
        {game.result !== null ? (
          <Link className="button" href="/games/linebound">
            Create new room
          </Link>
        ) : (
          <>
            <h3 className="my-3 font-bold">Your hand</h3>
            <div className="mb-4 flex flex-wrap gap-1.5">
              {game.hand.map((item) => (
                <button
                  key={item.id}
                  className="min-h-11 min-w-10 rounded-lg border border-line bg-square px-2 font-semibold disabled:opacity-60 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent"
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
                </button>
              ))}
            </div>
            {card?.exchange && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() => action({ type: "exchange", cardId: card.id })}
              >
                Exchange blocked card
              </button>
            )}
            {game.canPass && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() => action({ type: "pass" })}
              >
                Pass turn
              </button>
            )}
            {cell !== undefined && choices.length > 1 && (
              <div className="space-x-2">
                <h3 className="my-3 font-bold">Choose a line to claim</h3>
                {choices.map((line) => (
                  <button
                    key={line.cells.join(",")}
                    className="secondary"
                    disabled={busy}
                    onClick={() => play(cell, line)}
                  >
                    {directions[line.direction]} · {squareName(line.cells[0])}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
