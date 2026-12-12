import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { playingCards } from '../cards.ts'
import { signIn, submitLogin } from './sign-in.mjs'

const port = process.env.TEST_PORT || '3100'
const origin = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, ['server.ts', '--production'], {
  env: {...process.env, PORT: port, DATABASE_URL: '', LOCAL_DB_PATH: ':memory:'},
  stdio: 'inherit',
})
try {
  let healthy = false
  for (let i = 0; i < 80 && !healthy && server.exitCode === null; i++) {
    healthy = await fetch(origin + '/health').then(response => response.ok, () => false)
    if (!healthy) await delay(250)
  }
  assert.ok(healthy, 'production server was healthy')
  const blocked = await fetch(origin + '/games/linebound', {redirect: 'manual'})
  assert.equal(blocked.status, 302)
  assert.equal(blocked.headers.get('location'), '/login?next=%2Fgames%2Flinebound')
  assert.equal((await fetch(origin + '/api/rooms')).status, 401)
  const denied = await submitLogin(origin, 'wrong-password')
  assert.equal(denied.status, 401)
  assert.equal(denied.headers.get('set-cookie'), null)
  const headers = {cookie: await signIn(origin)}
  for (const [path, label] of [['/', 'Play Linebound'], ['/games/linebound', 'Create room']]) {
    const response = await fetch(origin + path, {headers})
    assert.equal(response.status, 200)
    assert.ok((await response.text()).includes(label))
  }
  const artwork = await fetch(origin + '/linebound/symbols.svg', {headers})
  assert.equal(artwork.status, 200)
  assert.match(artwork.headers.get('content-type'), /image\/svg\+xml/)
  assert.equal((await artwork.text()).match(/<symbol id=/g)?.length, 24)
  for (const {rank, suit} of playingCards) {
    const card = await fetch(origin + `/linebound/cards/${rank}-${suit}.svg`, {headers})
    assert.equal(card.status, 200, `${rank} of ${suit}`)
    assert.match(card.headers.get('content-type'), /image\/svg\+xml/)
    assert.match(await card.text(), /<svg\b/)
  }
  process.env.TEST_ORIGIN = origin
  await import('./live.mjs')
} finally {
  server.kill()
}
