import assert from 'node:assert/strict'

export function submitLogin(origin, password, next = '/') {
  return fetch(origin + '/login?next=' + encodeURIComponent(next), {
    method: 'POST',
    headers: {origin},
    body: new URLSearchParams({username: 'admin', password}),
    redirect: 'manual',
  })
}

export async function signIn(origin) {
  assert.ok(process.env.TEST_APP_PASSWORD, 'Set TEST_APP_PASSWORD to the Sideboard password')
  const response = await submitLogin(origin, process.env.TEST_APP_PASSWORD, '/games/linebound')
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('location'), '/games/linebound')
  const cookie = response.headers.get('set-cookie')
  assert.match(cookie, /; HttpOnly;/)
  return cookie.split(';')[0]
}
