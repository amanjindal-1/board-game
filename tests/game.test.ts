import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, move, targets, view } from '../game.ts'

test('layout and deck have all copies and seven private cards per seat', () => {
  const game = initial()
  for (let s = 0; s < 48; s++) assert.equal(game.layout.filter(symbol => symbol === s).length, 2)
  const cards = [...game.deck, ...game.hands.flat()]
  assert.equal(new Set(cards.map(card => card.id)).size, 104)
  for (let s = 0; s < 52; s++) assert.equal(cards.filter(card => card.symbol === s).length, 2)
  assert.equal(view(game, 0).hand.length, 7)
  assert.equal('deck' in view(game, 0), false)
  assert.equal('hands' in view(game, 0), false)
})

test('Two-eyed Jacks can place anywhere open and claim a corner line', () => {
  const s = initial()
  s.turn = 0
  s.hands[0] = [{id: 109, symbol: 48}]
  for (const cell of [1, 2, 3]) s.board[cell] = 0
  assert.ok(targets(s, 0, s.hands[0][0]).includes(4))
  assert.ok(targets(s, 0, s.hands[0][0]).includes(55))
  assert.equal(targets(s, 0, s.hands[0][0]).includes(0), false)
  const next = move(s, 0, {type: 'play', cardId: 109, cell: 4})
  assert.deepEqual(next.claims[0][0].cells, [0, 1, 2, 3, 4])
  next.turn = 0
  next.hands[0] = [{id: 110, symbol: 49}]
  for (const cell of [15, 25, 35, 45]) next.board[cell] = 0
  assert.equal(move(next, 0, {type: 'play', cardId: 110, cell: 55}).result, 0)
})

test('1v1 accepts parallel lines and allows at most one shared space', () => {
  const s = initial()
  s.turn = 0
  s.hands[0] = [{id: 109, symbol: 48}]
  s.claims[0] = [{cells: [11, 12, 13, 14, 15], direction: 0}]
  for (const cell of [11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24]) s.board[cell] = 0

  assert.equal(move(s, 0, {type: 'play', cardId: 109, cell: 25}).result, 0)
  assert.equal(move(s, 0, {type: 'play', cardId: 109, cell: 18}).result, null)
  s.board[18] = 0
  const options = view(s, 0).hand[0].lines[19]
  assert.deepEqual(options.map(line => line.cells), [[15, 16, 17, 18, 19]])
  assert.equal(move(s, 0, {type: 'play', cardId: 109, cell: 19}).result, 0)
})

test('One-eyed Jacks remove unprotected opponents without adjacency', () => {
  const s = initial()
  s.turn = 0
  const card = {id: 109, symbol: 50}
  s.hands[0] = [card]
  s.board[13] = 0
  for (const cell of [12, 14, 24]) s.board[cell] = 1
  s.claims[1] = [{cells: [14, 15, 16, 17, 18], direction: 0}]
  assert.deepEqual(targets(s, 0, card), [12, 24])
  assert.deepEqual(targets(s, 0, {...card, symbol: 51}), [12, 24])
  assert.equal(move(s, 0, {type: 'play', cardId: 109, cell: 12}).board[12], null)
  assert.throws(() => move(s, 0, {type: 'play', cardId: 109, cell: 14}))
})

test('exchange reshuffles the discard and only one exchange is allowed', () => {
  const s = initial()
  s.turn = 0
  s.hands[0] = [{id: 0, symbol: 0}, {id: 1, symbol: 1}]
  s.layout.forEach((symbol, cell) => { if (symbol === 0 || symbol === 1) s.board[cell] = 1 })
  s.deck = []
  s.discard = [{id: 2, symbol: 2}]
  const next = move(s, 0, {type: 'exchange', cardId: 0})
  assert.deepEqual(next.hands[0].map(card => card.id), [1, 2])
  assert.throws(() => move(next, 0, {type: 'exchange', cardId: 1}))
})

test('select an overlapping line or draw after two forced passes', () => {
  const s = initial()
  s.turn = 0
  s.hands = [[{id: 109, symbol: 48}], []]
  for (const i of [43, 44, 46, 47, 25, 35, 55, 65]) s.board[i] = 0
  assert.throws(() => move(s, 0, {type: 'play', cardId: 109, cell: 45}), /choose a line/i)
  const next = move(s, 0, {type: 'play', cardId: 109, cell: 45, direction: 1, lineStart: 25})
  assert.equal(next.claims[0][0].direction, 1)
  next.hands[0] = []
  assert.equal(move(move(next, 1, {type: 'pass'}), 0, {type: 'pass'}).result, 'draw')
})

test('three seats receive six cards and take turns clockwise', () => {
  const match = initial(3)
  assert.deepEqual(match.hands.map(hand => hand.length), [6, 6, 6])
  assert.equal(match.claims.length, 3)
  match.hands = [[], [], []]
  match.turn = 1
  const second = move(match, 1, {type: 'pass'})
  assert.equal(second.turn, 2)
  const third = move(second, 2, {type: 'pass'})
  assert.equal(third.turn, 0)
  assert.equal(third.result, null)
  assert.equal(move(third, 0, {type: 'pass'}).result, 'draw')
})

test('three-player removal Jack targets either opponent and one line wins', () => {
  const match = initial(3)
  match.turn = 2
  match.board[11] = 0
  match.board[12] = 1
  match.board[13] = 2
  match.board[14] = 1
  match.claims[1] = [{cells: [14, 24, 34, 44, 54], direction: 1}]
  assert.deepEqual(targets(match, 2, {id: 50, symbol: 50}), [11, 12])
  for (const cell of [1, 2, 3]) match.board[cell] = 2
  match.hands[2] = [{id: 48, symbol: 48}]
  assert.equal(move(match, 2, {type: 'play', cardId: 48, cell: 4}).result, 2)
})
