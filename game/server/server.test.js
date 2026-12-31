// @vitest-environment node
import { afterAll, beforeAll, expect, test } from 'vitest'
import { makeApp, makeMailer, openDb } from './server.js'

const db = openDb(':memory:')
const app = makeApp(db)
let base
beforeAll(() => new Promise(ok => app.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${app.address().port}/api/`; ok() })))
afterAll(() => app.close())

const call = async (path, body, token, ip = '1.1.1.1') => {
  const r = await fetch(base + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { 'x-real-ip': ip, ...(token && { authorization: `Bearer ${token}` }) } })
  return { status: r.status, ...(await r.json().then(v => (Array.isArray(v) ? { list: v } : v))) }
}
const waiting = () => db.prepare('SELECT * FROM outbox').all()

test('registration checks its fields and turns away young players without keeping anything', async () => {
  const good = { name: 'Ali Khan', email: 'ali@example.com', age: 13 }
  for (const bad of [{ name: '<b>x</b>' }, { name: '12' }, { email: 'nope' }, { email: 'a@b.co, c@d.co' }, { email: 'a@b.co\nBcc: x@y.z' }, { age: '20' }, { age: 0 }])
    expect((await call('register', { ...good, ...bad })).status).toBe(400)
  expect((await call('register', { ...good, age: 12 })).status).toBe(403)
  expect(db.prepare('SELECT count(*) n FROM players').get().n).toBe(0)
  expect(waiting()).toHaveLength(0)
  expect((await call('register', { ...good, name: ' علی  خان ' })).name).toBe('علی خان')
  expect(waiting()[0]).toMatchObject({ reply_to: 'ali@example.com', body: 'Name: علی خان\nEmail: ali@example.com\nAge: 13\n' })
})

test('the awards list ranks players, keeps the best results and never shows an email, age or token', async () => {
  const a = await call('register', { name: 'Aisha', email: 'aisha@example.com', age: 30 })
  const b = await call('register', { name: 'Bilal', email: 'bilal@example.com', age: 40 })
  await call('progress', { stars: [3, 9], best: [500, 1e12], bonus: [7] }, a.token)
  await call('progress', { stars: [1, -5], best: [100, 'x'], bonus: null }, a.token)
  await call('progress', { stars: [2], best: [900] }, b.token)
  const { list } = await call('awards', undefined, b.token)
  expect(list.map(p => [p.name, p.score, p.you])).toEqual([['Aisha', 100_500, false], ['Bilal', 900, true]])
  expect(list[0].stars.slice(0, 3)).toEqual([3, 3, 0])
  expect(Object.keys(list[0]).sort()).toEqual(['bonus', 'name', 'score', 'stars', 'you'])
  expect((await call('progress', { best: [1] }, 'wrong')).status).toBe(401)
})

test('feedback needs a player, carries the asked subject, and is limited', async () => {
  const { token } = await call('register', { name: 'Sara', email: 'sara@example.com', age: 20 })
  expect((await call('feedback', { message: 'Hello there' })).status).toBe(401)
  expect((await call('feedback', { message: 'Great game!' }, token, '2.2.2.2')).status).toBe(200)
  expect(waiting().at(-1)).toMatchObject({ subject: 'HideOut-Havoc Feedback', reply_to: 'sara@example.com' })
  for (let i = 0; i < 9; i++) await call('feedback', { message: 'Again' }, token, '2.2.2.2')
  expect((await call('feedback', { message: 'Again' }, token, '2.2.2.2')).status).toBe(429)
  expect((await call('feedback', { message: 'x'.repeat(9000) }, token)).status).toBe(413)
})

test('an email that fails stays in the queue and goes out later, once', async () => {
  const n = waiting().length, sent = []
  let broken = true
  const flush = makeMailer(db, { sendMail: async m => { if (broken) throw new Error('down'); sent.push(m) } }, 'from', 'to')
  await flush()
  expect(waiting()).toHaveLength(n)
  broken = false
  await flush()
  await flush()
  expect(waiting()).toHaveLength(0)
  expect(sent).toHaveLength(n)
})
