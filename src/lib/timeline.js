// Builds a chronological staff-action timeline for an order from recorded events,
// falling back to the stored timestamps for older/seed orders (actors unknown there).
const FALLBACK = [
  ['createdAt', 'requested', 'Order requested', 'Customer'], ['createdAt', 'received', 'Order received by the restaurant', 'System'],
  ['verifiedAt', 'verified', 'Verified and sent to kitchen', 'Waiter'], ['acceptedAt', 'accepted', 'Accepted the order', 'Chef'],
  ['preparingAt', 'preparing', 'Started preparing', 'Chef'], ['readyAt', 'ready', 'Marked ready', 'Chef'], ['deliveredAt', 'served', 'Served / delivered', 'Waiter'],
]
export function buildTimeline(o) {
  const ev = (o.events || []).map((e) => ({ ...e }))
  const have = new Set(ev.map((e) => e.key))
  for (const [field, key, text, by] of FALLBACK) if (o[field] && !have.has(key)) ev.push({ at: o[field], key, text, by: o[field.replace('At', 'By')] || by })
  ev.sort((a, b) => a.at - b.at)
  return ev.map((e, i) => ({ ...e, sincePrev: i ? e.at - ev[i - 1].at : 0 }))
}
export const fmtDuration = (ms) => { const m = Math.round(ms / 60000); return m < 1 ? '<1 min' : m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m` }
export function orderTimes(o, estimatedMin = 20) {
  const t = buildTimeline(o); const at = (k) => t.find((e) => e.key === k)?.at
  const start = at('preparing') || at('accepted'); const ready = at('ready'); const end = at('served') || ready || (t.length ? t[t.length - 1].at : o.createdAt)
  return { prep: start && ready ? ready - start : null, total: end - o.createdAt, estimatedMin, estimatedDone: (at('verified') || o.createdAt) + estimatedMin * 60000, done: !!at('served') }
}
export const channelOf = (o) => (o.source === 'web-delivery' ? 'delivery' : o.source === 'web-pickup' ? 'pickup' : o.source === 'qr' ? 'qr' : 'pos')
export const CHANNELS = [['all', 'All channels'], ['delivery', 'Home Delivery'], ['pickup', 'Restaurant Pickup'], ['qr', 'Dine-in QR'], ['pos', 'POS / Dine-in staff']]
