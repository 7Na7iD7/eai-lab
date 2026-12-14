import type { Fmt, Graph, NodeDef, Payload } from '../types'
import { CUSTOMERS, REGIONS, SKUS } from '../util'
import type { Ctx } from './context'
import { num } from './helpers'
import { sendFromSource } from './nodes/source'
import type { Msg } from './types'

function makePayload(c: Ctx, n: NodeDef, idx: number): Payload {
  const poison = c.r.chance(num(n.cfg.poison, 0))
  const ic = num(n.cfg.items, 1) <= 1 ? 1 : 2 + c.r.int(Math.max(1, num(n.cfg.items, 1) - 1))
  return {
    orderId: `ORD-${String(idx).padStart(4, '0')}`,
    customer: c.r.pick(CUSTOMERS),
    amount: Math.round(c.r.range(50, 3000)) * 1000,
    region: c.r.pick(REGIONS),
    type: 'order',
    items: Array.from({ length: ic }, (_, j) => ({
      sku: SKUS[(idx + j) % SKUS.length],
      qty: 1 + c.r.int(4),
    })),
    bad: poison || undefined,
  }
}

function emitOrder(c: Ctx, n: NodeDef, payload: Payload, fmt: Fmt) {
  const es = c.outs.get(n.id)!
  c.firstBorn = Math.min(c.firstBorn, c.now)
  const base: Msg = {
    key: payload.orderId,
    corr: payload.orderId,
    fmt,
    payload,
    attempt: 0,
    tag: null,
    born: c.now,
    hooks: [],
  }
  if (!es.length) {
    c.rec(base)
    return
  }
  es.forEach((e, j) => {
    const m = es.length > 1 ? { ...base, key: `${base.key}#${j + 1}` } : base
    c.rec(m)
    sendFromSource(c, n, e, m)
  })
}

export function scheduleEmission(c: Ctx, graph: Graph) {
  let emitEnd = 0
  let seq = 0
  for (const n of graph.nodes.filter((x) => x.kind === 'source')) {
    const count = Math.round(num(n.cfg.count, 100))
    const rate = Math.max(0.1, num(n.cfg.rate, 20))
    const burst = Math.min(1, Math.max(0, num(n.cfg.burst, 0)))
    const gap = 1000 / rate
    let t = 50
    const nBurst = Math.floor(count * burst)
    for (let i = 0; i < count; i++) {
      if (i < nBurst) t = 50 + (i / Math.max(1, nBurst)) * 150
      else if (i === nBurst) t = Math.max(t, 400)
      else t += c.r.jitter(gap, 0.5)
      const at0 = t
      const payload = makePayload(c, n, ++seq)
      const fmt = String(n.cfg.fmt) as Fmt
      emitEnd = Math.max(emitEnd, at0)
      c.at(at0, () => emitOrder(c, n, payload, fmt))
    }
  }
  return emitEnd
}
