import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CALL_REFRESH_MS, NOTIFICATION_REFRESH_MS, createReadPool, loadPageData, refreshWhenVisible, retryTime,
} from '../src/utils/requestControl.js'

test('simultaneous reads share work only within the same session and query', async () => {
  let session = 'first'
  let count = 0
  const pool = createReadPool({
    getUri: ({ url, params }) => url + '?' + new URLSearchParams(params),
    get: async () => ++count,
  }, () => session)

  const first = pool.get('/bookings/me')
  assert.equal(pool.get('/bookings/me'), first)
  assert.notEqual(pool.get('/bookings/me', { params: { type: 'past' } }), first)
  session = 'second'
  const second = pool.get('/bookings/me')
  assert.notEqual(second, first)
  pool.clear()
  assert.notEqual(pool.get('/bookings/me'), second)
  await first
  await pool.get('/bookings/me')
  assert.equal(count, 5)
})

test('failed reads do not poison future attempts', async () => {
  let attempts = 0
  const pool = createReadPool({
    getUri: ({ url }) => url,
    get: async () => {
      if (++attempts === 1) throw new Error('429')
      return 'available'
    },
  }, () => null)
  await assert.rejects(pool.get('/classrooms'), /429/)
  assert.equal(await pool.get('/classrooms'), 'available')
})

test('honors server delays with a fallback for headers hidden by CORS', () => {
  const now = Date.UTC(2026, 11, 20)
  assert.equal(retryTime({ 'retry-after': '655' }, now), now + 655000)
  assert.equal(retryTime({ 'ratelimit-reset': '45' }, now), now + 45000)
  assert.equal(retryTime({ 'retry-after': new Date(now + 7000).toUTCString() }, now), now + 7000)
  assert.equal(retryTime({}, now), now + 60000)
})

function mockTab(t) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100000 })
  const tab = new EventTarget()
  globalThis.document = tab
  t.after(() => { delete globalThis.document })
  return (hidden) => {
    tab.hidden = hidden
    tab.dispatchEvent(new Event('visibilitychange'))
  }
}

test('a full 15 minutes on the calls page stays below 40 scheduled reads', async (t) => {
  const hide = mockTab(t)
  let count = 0
  const jobs = [CALL_REFRESH_MS, NOTIFICATION_REFRESH_MS].map((interval) =>
    refreshWhenVisible(async () => ++count, { interval, onData() {} }))
  for (let second = 0; second < 900; second++) {
    t.mock.timers.tick(second === 0 ? 0 : 1000)
    await Promise.resolve()
  }
  assert.equal(count, 38)
  hide(true)
  t.mock.timers.tick(900000)
  assert.equal(count, 38)
  hide(false)
  t.mock.timers.tick(0)
  assert.equal(count, 40)
  jobs.forEach((job) => job.stop())
})

test('one-time dashboard read retries only after the cooldown, then stops', async (t) => {
  mockTab(t)
  let attempts = 0
  const results = []
  let message
  const stop = loadPageData(async () => {
    if (++attempts === 1) throw { retryAt: Date.now() + 65000 }
    return 'loaded'
  }, {
    onData: (data) => results.push(data),
    setError: (text) => { message = text },
  })
  t.mock.timers.tick(0)
  await Promise.resolve()
  assert.match(message, /Automatic retry/)
  t.mock.timers.tick(64999)
  assert.equal(attempts, 1)
  t.mock.timers.tick(1)
  await Promise.resolve()
  assert.deepEqual(results, ['loaded'])
  t.mock.timers.tick(900000)
  assert.equal(attempts, 2)
  assert.equal(message, '')
  stop()
})

test('cleanup cancels mount replays and ignores late results', async (t) => {
  mockTab(t)
  let attempts = 0
  let updates = 0
  const start = () => refreshWhenVisible(async () => ++attempts, {
    interval: 30000,
    onData: () => updates++,
  })
  start().stop()
  const active = start()
  t.mock.timers.tick(0)
  t.mock.timers.tick(90000)
  active.stop()
  await Promise.resolve()
  assert.equal(attempts, 1)
  assert.equal(updates, 0)
})
