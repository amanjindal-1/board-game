import { playingCards } from "../../cards";
import { symbols } from "../../catalog";

export function cardName(symbol: number, standardDeck?: boolean) {
  if (!standardDeck)
    return symbol === 24 ? "Bridge" : symbol === 25 ? "Break" : symbols[symbol];
  const { rank, suit } = playingCards[symbol];
  return rank[0].toUpperCase() + rank.slice(1) + " of " + suit;
}
export const squareName = (cell: number) =>
  String.fromCharCode(65 + Math.floor(cell / 10)) + ((cell % 10) + 1);
