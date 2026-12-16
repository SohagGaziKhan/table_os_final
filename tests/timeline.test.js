import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTimeline, channelOf, fmtDuration, orderTimes } from '../src/lib/timeline.js'

const M = 60000
const B = 1e12 // realistic epoch-ms base (a 0 timestamp is falsy)
test('timeline uses recorded events in order with actors and gaps', () => {
  const o = { createdAt: B, events: [{ at: B, key: 'requested', by: 'Ayesha', text: 'Order requested' }, { at: B + 3 * M, key: 'verified', by: 'Waiter Rafi', text: 'Verified' }, { at: B + 8 * M, key: 'ready', by: 'Chef Karim', text: 'Ready' }] }
  const t = buildTimeline(o)
  assert.equal(t.length, 4) // requested + fallback "received" from createdAt
  assert.equal(t.at(-1).by, 'Chef Karim'); assert.equal(t.at(-1).sincePrev, 5 * M)
})
test('timeline falls back to stored timestamps for older orders', () => {
  const t = buildTimeline({ createdAt: B, verifiedAt: B + 2 * M, readyAt: B + 12 * M })
  assert.deepEqual(t.map((e) => e.key), ['requested', 'received', 'verified', 'ready'])
})
test('order times and helpers', () => {
  const o = { createdAt: B, events: [{ at: B + 5 * M, key: 'preparing', by: 'c', text: '' }, { at: B + 20 * M, key: 'ready', by: 'c', text: '' }, { at: B + 25 * M, key: 'served', by: 'w', text: '' }] }
  const x = orderTimes(o, 20)
  assert.equal(x.prep, 15 * M); assert.equal(x.total, 25 * M); assert.ok(x.done)
  assert.equal(fmtDuration(90 * M), '1h 30m'); assert.equal(fmtDuration(10), '<1 min')
  assert.equal(channelOf({ source: 'web-delivery' }), 'delivery'); assert.equal(channelOf({ source: 'qr' }), 'qr')
})
