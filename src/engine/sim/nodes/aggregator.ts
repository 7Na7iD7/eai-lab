import type { NodeDef } from '../../types'
import type { Ctx } from '../context'
import { num } from '../helpers'
import { deliver } from '../network'
import { sendTracked, terminal } from '../tracking'
import type { AggBuf, Msg } from '../types'

export function onAgg(c: Ctx, node: NodeDef, m: Msg) {
  const bufs = c.aggs.get(node.id)!
  const corr = m.payload.orderId
  let b = bufs.get(corr)
  if (!b) {
    b = { parts: [], total: m.payload.of ?? 1, emitted: false, timer: false }
    bufs.set(corr, b)
  }
  c.stats[node.id].processed++
  c.rec(m).absorbed = true
  if (b.emitted || b.parts.some((p) => p.key === m.key)) {
    terminal(c, m, 'ack', node.id)
    return
  }
  b.parts.push(m)
  terminal(c, m, 'ack', node.id)
  c.stats[node.id].maxDepth = Math.max(
    c.stats[node.id].maxDepth,
    [...bufs.values()].filter((x) => !x.emitted).length,
  )
  if (b.parts.length >= b.total) emitAgg(c, node, b)
  else if (!b.timer) {
    b.timer = true
    const buf = b
    c.at(c.now + num(node.cfg.timeout, 1500), () => {
      if (!buf.emitted) emitAgg(c, node, buf, true)
    })
  }
}

function emitAgg(c: Ctx, node: NodeDef, b: AggBuf, partial = false) {
  b.emitted = true
  const first = b.parts[0]
  const items = b.parts.flatMap((p) => p.payload.items)
  const born = Math.min(...b.parts.map((p) => p.born))
  const out: Msg = {
    key: `agg:${first.payload.orderId}`,
    corr: first.corr,
    fmt: first.fmt,
    payload: { ...first.payload, items, part: undefined, of: undefined },
    attempt: 0,
    tag: null,
    born,
    hooks: [],
  }
  if (partial) {
    c.stats[node.id].extra.partial = (c.stats[node.id].extra.partial ?? 0) + 1
    c.say(node.id, `سفارش ${first.payload.orderId} ناقص تجمیع شد (${b.parts.length} از ${b.total})`, 'warn')
  }
  const e = c.outs.get(node.id)![0]
  c.rec(out)
  if (!e) return
  c.at(c.now + num(node.cfg.cost, 2), () => {
    if (e.mode === 'sync') sendTracked(c, node, e, out, 0)
    else deliver(c, node.id, e, out)
  })
}
