import type { EdgeDef, NodeDef } from '../../types'
import type { Ctx } from '../context'
import { dropMsg } from '../drops'
import { num } from '../helpers'
import { deliver } from '../network'
import { openTag, terminal } from '../tracking'
import type { Msg, Outcome, QEntry, Tag } from '../types'

export function onQueue(c: Ctx, node: NodeDef, m: Msg) {
  const q = c.qs.get(node.id)!
  const cap = num(node.cfg.capacity, 5000)
  const depth = q.store.length + q.pending.size
  if (depth >= cap) {
    if (m.tag !== null) terminal(c, m, 'nack', node.id, true)
    else dropMsg(c, m, 'overflow', node.id)
    return
  }
  const kept: Msg = { ...m, tag: null, hooks: [] }
  q.store.push({ msg: kept, attempt: 0, avail: c.now })
  c.stats[node.id].maxDepth = Math.max(c.stats[node.id].maxDepth, q.store.length + q.pending.size)
  c.stats[node.id].processed++
  terminal(c, m, 'ack', node.id)
  dispatch(c, node)
}

export function kickAt(c: Ctx, node: NodeDef, t: number) {
  const q = c.qs.get(node.id)!
  if (q.kick >= c.now && q.kick <= t) return
  q.kick = t
  c.at(t, () => dispatch(c, node))
}

function toDead(c: Ctx, node: NodeDef, entry: QEntry, why: string) {
  const de = c.outs.get(node.id)!.find((e) => c.nodes.get(e.to)?.kind === 'dlq')
  const m = entry.msg
  if (!de) {
    dropMsg(c, m, 'exhausted', node.id)
    return
  }
  c.say(node.id, `پیام ${m.key} به صف مرده رفت: ${why}`, 'warn')
  deliver(c, node.id, de, { ...m, tag: null, hooks: [] })
}

export function dispatch(c: Ctx, node: NodeDef) {
  const q = c.qs.get(node.id)!
  if (c.isDown(node.id, c.now)) return
  const consumers = c.outs.get(node.id)!.filter((e) => c.nodes.get(e.to)?.kind !== 'dlq')
  if (!consumers.length) return
  const pre = num(node.cfg.prefetch, 4)
  for (;;) {
    const idx = q.store.findIndex((x) => x.avail <= c.now)
    if (idx < 0) {
      const nxt = q.store.reduce((a, x) => Math.min(a, x.avail), Infinity)
      if (isFinite(nxt)) kickAt(c, node, nxt)
      return
    }
    let best: EdgeDef | null = null
    for (let k = 0; k < consumers.length; k++) {
      const e = consumers[(q.rr + k) % consumers.length]
      const f = q.inflight.get(e.id) ?? 0
      if (f < pre && (!best || f < (q.inflight.get(best.id) ?? 0))) best = e
    }
    if (!best) return
    q.rr++
    const [entry] = q.store.splice(idx, 1)
    q.inflight.set(best.id, (q.inflight.get(best.id) ?? 0) + 1)
    const out = openTag(c, node.id, entry.msg, best, entry.attempt, entry)
    q.pending.set(out.tag!, entry)
    deliver(c, node.id, best, out)
  }
}

export function settleQueue(c: Ctx, cn: NodeDef, tg: Tag, outcome: Outcome) {
  const q = c.qs.get(cn.id)!
  const entry = tg.entry!
  if (tg.epoch !== q.epoch) return
  q.pending.delete(tg.id)
  q.inflight.set(tg.edge.id, Math.max(0, (q.inflight.get(tg.edge.id) ?? 1) - 1))
  if (outcome === 'ack') {
    dispatch(c, cn)
    return
  }
  if (!tg.soft) entry.attempt++
  const maxA = num(cn.cfg.attempts, 5)
  if (tg.perm || entry.attempt >= maxA) {
    toDead(c, cn, entry, tg.perm ? 'پیام مسموم یا نامعتبر' : 'تلاش‌ها تمام شد')
    dispatch(c, cn)
    return
  }
  c.retries++
  c.rec(entry.msg).attempts++
  const base = num(cn.cfg.backoff, 150)
  entry.avail =
    c.now +
    Math.min(2000, c.r.jitter(base * Math.pow(2, Math.max(0, entry.attempt - 1)), 0.25) * (tg.soft ? 2 : 1))
  q.store.push(entry)
  kickAt(c, cn, entry.avail)
  dispatch(c, cn)
}
