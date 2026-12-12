const suits = ['clubs', 'diamonds', 'hearts', 'spades']
const ranks = ['ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'queen', 'king']

export const playingCards = [
  ...suits.flatMap(suit => ranks.map(rank => ({rank, suit}))),
  ...suits.map(suit => ({rank: 'jack', suit})),
]

export function jackEffect(card: number) {
  if (card === 48 || card === 49) return 'place'
  if (card === 50 || card === 51) return 'remove'
}
