import { randomInt } from "node:crypto";
import { jackEffect, playingCards, standardBoardLayout } from "./cards.ts";

export type Seat = number;
export type PlayerCount = 2 | 3;
export type Card = { id: number; symbol: number };
export type Line = { cells: number[]; direction: number };
type LastMove =
  | { seat: Seat; type: "pass" | "exchange" }
  | {
      seat: Seat;
      type: "place" | "remove";
      symbol: number;
      cell: number;
      line?: Line;
    };
export type Match = {
  standardDeck?: true;
  lastMove?: LastMove;
  layout: number[];
  board: (Seat | null)[];
  hands: Card[][];
  deck: Card[];
  discard: Card[];
  turn: Seat;
  claims: Line[][];
  exchanged: boolean;
  passes: number;
  result: Seat | "draw" | null;
};
export const corner = (i: number) => [0, 9, 90, 99].includes(i);
function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
export function initial(playerCount: PlayerCount = 2): Match {
  const deck = shuffle(
    Array.from({ length: 104 }, (_, id) => ({
      id,
      symbol: id % playingCards.length,
    })),
  );
  return {
    standardDeck: true,
    layout: [...standardBoardLayout],
    board: Array(100).fill(null),
    hands: Array.from({ length: playerCount }, () =>
      deck.splice(0, playerCount === 3 ? 6 : 7),
    ),
    deck,
    discard: [],
    turn: randomInt(playerCount),
    claims: Array.from({ length: playerCount }, () => []),
    exchanged: false,
    passes: 0,
    result: null,
  };
}
const directions = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];
const index = (r: number, c: number) =>
  r >= 0 && r < 10 && c >= 0 && c < 10 ? r * 10 + c : -1;
function lines(s: Match, seat: Seat, cell: number): Line[] {
  const found: Line[] = [];
  const claimedCells = new Set(s.claims[seat].flatMap((line) => line.cells));
  for (const [direction, [dr, dc]] of directions.entries()) {
    for (let offset = 0; offset < 5; offset++) {
      const cells = Array.from({ length: 5 }, (_, j) =>
        index(
          Math.floor(cell / 10) + (j - offset) * dr,
          (cell % 10) + (j - offset) * dc,
        ),
      );
      if (
        cells.every(
          (i) => i >= 0 && (corner(i) || i === cell || s.board[i] === seat),
        ) &&
        cells.filter((i) => claimedCells.has(i)).length <= 1
      ) {
        found.push({ cells, direction });
      }
    }
  }
  return found;
}
function effect(s: Match, card: Card) {
  if (s.standardDeck) return jackEffect(card.symbol);
  if (card.symbol === 24) return "place";
  if (card.symbol === 25) return "remove";
}
export function targets(s: Match, seat: Seat, card: Card) {
  const special = effect(s, card);
  return s.board.flatMap((owner, i) => {
    if (corner(i)) return [];
    if (!special)
      return owner === null && s.layout[i] === card.symbol ? [i] : [];
    if (
      !s.standardDeck &&
      !s.board.some(
        (token, j) =>
          token === seat &&
          Math.abs(Math.floor(i / 10) - Math.floor(j / 10)) +
            Math.abs((i % 10) - (j % 10)) ===
            1,
      )
    )
      return [];
    if (special === "place") return owner === null ? [i] : [];
    return owner !== null &&
      owner !== seat &&
      !s.claims[owner].some((line) => line.cells.includes(i))
      ? [i]
      : [];
  });
}
function draw(s: Match, seat: Seat) {
  if (!s.deck.length) {
    s.deck = shuffle(s.discard);
    s.discard = [];
  }
  const card = s.deck.pop();
  if (card) s.hands[seat].push(card);
}
export function view(s: Match, seat: Seat) {
  const active = s.turn === seat && s.result === null;
  const hand = s.hands[seat].map((card) => {
    const cells = active ? targets(s, seat, card) : [];
    return {
      ...card,
      cells,
      exchange: active && !s.exchanged && !effect(s, card) && !cells.length,
      lines: Object.fromEntries(
        effect(s, card) === "remove"
          ? []
          : cells.map((i) => [i, lines(s, seat, i)]),
      ),
    };
  });
  return {
    standardDeck: s.standardDeck,
    layout: s.layout,
    board: s.board,
    claims: s.claims,
    turn: s.turn,
    result: s.result,
    hand,
    lastMove: s.lastMove,
    opponentCount: s.hands.reduce(
      (count, hand, index) => (index === seat ? count : count + hand.length),
      0,
    ),
    canPass: active && hand.every((card) => !card.cells.length),
  };
}
export function move(
  original: Match,
  seat: Seat,
  action: Record<string, unknown>,
): Match {
  if (original.result !== null || original.turn !== seat)
    throw Error("It is not your turn.");
  const s = structuredClone(original);
  if (action.type === "pass") {
    if (s.hands[seat].some((card) => targets(s, seat, card).length))
      throw Error("You have a legal play.");
    s.lastMove = { seat, type: "pass" };
    if (++s.passes === s.hands.length) s.result = "draw";
  } else {
    const hand = s.hands[seat];
    const card = hand.find((card) => card.id === action.cardId);
    if (!card) throw Error("Choose a card from your hand.");
    const cells = targets(s, seat, card);
    if (action.type === "exchange") {
      if (s.exchanged || effect(s, card) || cells.length)
        throw Error("That card cannot be exchanged.");
      hand.splice(hand.indexOf(card), 1);
      draw(s, seat);
      s.discard.push(card);
      s.exchanged = true;
      s.lastMove = { seat, type: "exchange" };
      return s;
    }
    const cell = action.cell;
    if (
      action.type !== "play" ||
      typeof cell !== "number" ||
      !cells.includes(cell)
    )
      throw Error("Choose a legal square.");
    if (effect(s, card) === "remove") {
      s.board[cell] = null;
      s.lastMove = { seat, type: "remove", symbol: card.symbol, cell };
    } else {
      const choices = lines(s, seat, cell);
      const line =
        choices.length === 1
          ? choices[0]
          : choices.find(
              (line) =>
                line.cells[0] === action.lineStart &&
                line.direction === action.direction,
            );
      if (choices.length && !line) throw Error("Choose a line to claim.");
      s.board[cell] = seat;
      if (line) s.claims[seat].push(line);
      s.lastMove = { seat, type: "place", symbol: card.symbol, cell, line };
      if (line) s.result = seat;
      else if (s.board.every((owner, i) => owner !== null || corner(i)))
        s.result = "draw";
    }
    hand.splice(hand.indexOf(card), 1);
    s.discard.push(card);
    draw(s, seat);
    s.passes = 0;
  }
  s.turn = (seat + 1) % s.hands.length;
  s.exchanged = false;
  return s;
}
