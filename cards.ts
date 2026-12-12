const suits = ['clubs', 'diamonds', 'hearts', 'spades']
const ranks = ['ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'queen', 'king']

export const playingCards = [
  ...suits.flatMap(suit => ranks.map(rank => ({rank, suit}))),
  ...suits.map(suit => ({rank: 'jack', suit})),
]

const cardCodes = playingCards.map(({rank, suit}) =>
  `${rank === '10' ? rank : rank[0]}${suit[0]}`.toUpperCase(),
)

const printedBoardRows = [
  '-- AC KC QC 10C 9C 8C 7C 6C --',
  'AD 7S 8S 9S 10S QS KS AS 5C 2S',
  'KD 6S 10C 9C 8C 7C 6C 2D 4C 3S',
  'QD 5S QC 8H 7H 6H 5C 3D 3C 4S',
  '10D 4S KC 9H 2H 5H 4C 4D 2C 5S',
  '9D 3S AC 10H 3H 4H 3C 5D AH 6S',
  '8D 2S AD QH KH AH 2C 6D KH 7S',
  '7D 2H KD QD 10D 9D 8D 7D QH 8S',
  '6D 3H 4H 5H 6H 7H 8H 9H 10H 9S',
  '-- 5D 4D 3D 2D AS QS KS 10S --',
].map(row => row.split(' '))

// Read the printed columns from right to left, with each column forming a game row.
export const standardBoardLayout = printedBoardRows.flatMap((_, index, rows) =>
  printedBoardRows.map(row => {
    const code = row[rows.length - 1 - index]
    return code === '--' ? -1 : cardCodes.indexOf(code)
  }),
)

export function jackEffect(card: number) {
  if (card === 48 || card === 49) return 'place'
  if (card === 50 || card === 51) return 'remove'
}
