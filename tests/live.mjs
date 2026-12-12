import assert from 'node:assert/strict'
import { once } from 'node:events'
import WebSocket from 'ws'
import { signIn } from './sign-in.mjs'

const origin = process.env.TEST_ORIGIN || 'http://localhost:3000'
const session = await signIn(origin)
const cookies = seat => seat ? session + '; ' + seat : session
async function request(path, payload, cookie) {
  const response = await fetch(origin + '/api/rooms' + path, {
    method: payload ? 'POST' : 'GET',
    headers: {origin, 'content-type': 'application/json', cookie: cookies(cookie)},
    body: payload && JSON.stringify(payload)
  })
  return {status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0]}
}
for (const playerCount of [2, 3]) await playMatch(playerCount)

async function playMatch(playerCount) {
  const host = await request('', {gameId: 'linebound', name: 'Host', color: 'purple', ...(playerCount === 3 && {playerCount})})
  assert.equal(host.status, 201)
  const path = '/' + host.data.code
  assert.equal((await request(path + '/join', {name: 'Friend', color: 'purple', version: 0})).status, 409)
  const contenders = await Promise.all(['Friend', 'Guest'].map(name => request(path + '/join', {name, color: 'amber', version: 0})))
  const friend = contenders.find(r => r.status === 200)
  assert.ok(friend)
  assert.deepEqual(contenders.map(r => r.status).sort(), [200, 409])
  assert.equal((await request(path)).data.game, null)
  const credentials = [host.cookie, friend.cookie]
  if (playerCount === 3) {
    assert.equal(friend.data.status, 'waiting')
    assert.equal(friend.data.joinedCount, 2)
    const third = await request(path + '/join', {name: 'Third', version: friend.data.version})
    assert.equal(third.status, 200)
    assert.equal(third.data.seat, 2)
    assert.equal(third.data.status, 'playing')
    credentials.push(third.cookie)
  }
  const room = await request(path)
  assert.equal((await request(path + '/join', {name: 'Extra', version: room.data.version})).status, 409)
  const clients = []
  const socketUrl = origin.replace(/^http/, 'ws') + '/live' + path
  const unsigned = new WebSocket(socketUrl, {origin, headers: {cookie: host.cookie}})
  await once(unsigned, 'error')
  async function connect(cookie) {
    const socket = new WebSocket(socketUrl, {origin, headers: {cookie: cookies(cookie)}})
    clients.push(socket)
    return {socket, state: JSON.parse((await once(socket, 'message'))[0])}
  }
  try {
    const sessions = await Promise.all(credentials.map(connect))
    let current = sessions.map(session => session.state)
    for (const {seatColors} of current) {
      assert.deepEqual(seatColors, playerCount === 3 ? ['purple', 'amber', 'teal'] : ['purple', 'amber'])
    }
    for (const {game} of current) assert.equal(game.hand.length, playerCount === 3 ? 6 : 7)
    assert.equal(new Set(current.flatMap(({game}) => game.hand.map(card => card.id))).size, playerCount * (playerCount === 3 ? 6 : 7))
    const wins = Array(playerCount).fill(0)
    let draws = 0
    for (const round of [1, 2]) {
      assert.deepEqual(current[0].score, {wins, draws, roundsCompleted: round - 1})
      assert.equal((await request(path + '/next-round', {version: current[0].version}, credentials[0])).status, 409)
      for (let i = 0; i < 300 && current[0].game.result === null; i++) {
        const turn = current[0].game.turn
        const {game, version} = current[turn]
        const card = game.hand.find(card => card.cells.length) || game.hand.find(card => card.exchange)
        const cell = card?.cells[0]
        const line = card?.lines[cell]?.[0]
        const action = cell !== undefined ? {type: 'play', cardId: card.id, cell, lineStart: line?.cells[0], direction: line?.direction}
          : card ? {type: 'exchange', cardId: card.id} : {type: 'pass'}
        const updates = sessions.map(({socket}) => once(socket, 'message'))
        const response = await request(path + '/action', {version, action}, credentials[turn])
        assert.equal(response.status, 200, JSON.stringify(response.data))
        current = (await Promise.all(updates)).map(([data]) => JSON.parse(data))
        for (const {game: updated} of current) assert.deepEqual(updated.board, current[0].game.board)
        if (action.type !== 'exchange') assert.equal(current[0].game.turn, (turn + 1) % playerCount)
        if (i === 0 || current[0].game.result !== null) {
          assert.equal((await request(path + '/action', {version, action}, credentials[turn])).status, 409)
        }
      }
      const {game: {result}, version, score, seats, seatColors} = current[0]
      assert.notEqual(result, null, 'round finished')
      if (result === 'draw') draws++
      else wins[result]++
      for (const state of current) {
        assert.equal(state.game.result, result)
        assert.deepEqual(state.score, {wins, draws, roundsCompleted: round})
      }
      if (round === 2) break
      assert.equal((await request(path + '/next-round', {version})).status, 403)
      const updates = sessions.map(({socket}) => once(socket, 'message'))
      const starters = await Promise.all(credentials.slice(0, 2).map(cookie => request(path + '/next-round', {version}, cookie)))
      assert.deepEqual(starters.map(response => response.status).sort(), [200, 409])
      current = (await Promise.all(updates)).map(([data]) => JSON.parse(data))
      for (const state of current) {
        assert.equal(state.code, host.data.code)
        assert.equal(state.version, version + 1)
        assert.equal(state.status, 'playing')
        assert.equal(state.game.result, null)
        assert.equal(state.game.lastMove, undefined)
        assert.ok(state.game.board.every(cell => cell === null))
        assert.ok(state.game.claims.every(lines => lines.length === 0))
        assert.equal(state.game.hand.length, playerCount === 3 ? 6 : 7)
        assert.deepEqual(state.seatColors, seatColors)
        assert.deepEqual(state.seats, seats)
        assert.deepEqual(state.score, score)
      }
    }
    const last = playerCount - 1
    sessions[last].socket.close()
    const reconnect = await connect(credentials[last])
    assert.deepEqual(reconnect.state, current[last])
    console.log(playerCount + '-player live rounds, saved scores, next-round race, and reconnect passed.')
  } finally {
    for (const socket of clients) socket.close()
  }
}
