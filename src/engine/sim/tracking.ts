import type { EdgeDef, NodeDef } from '../types'
import type { Ctx } from './context'
import { num } from './helpers'
import { deliver } from './network'
import type { Msg, Outcome, QEntry, Tag } from './types'

export function openTag(c: Ctx, custodian: string, m: Msg, e: EdgeDef, attempt: number, entry?: QEntry): Msg {
  const id = ++c.tagSeq
  const cn = c.nodes.get(custodian)!
  const timeout =
    cn.kind === 'queue' ? num(cn.cfg.vis, 1200) : cn.kind === 'source' ? num(cn.cfg.timeout, 1500) : 1500
  const tg: Tag = {
    id,
    custodian,
    remaining: 1,
    done: new Set(),
    settled: false,
    soft: false,
    perm: false,
    edge: e,
    attempt,
    epoch: cn.kind === 'queue' ? c.qs.get(custodian)!.epoch : 0,
    msg: m,
    entry,
  }
  c.tags.set(id, tg)
  c.at(c.now + timeout, () => {
    if (!tg.settled) {
      tg.settled = true
      c.settle(tg, 'timeout')
    }
  })
  return { ...m, tag: id, attempt: attempt + 1 }
}

export function terminal(c: Ctx, m: Msg, outcome: Outcome, node: string, soft = false) {
  c.runHooks(m, outcome === 'ack' ? 'ack' : 'nack')
  if (outcome !== 'ack') c.stats[node].nacks++
  if (m.tag === null) return
  const tg = c.tags.get(m.tag)
  if (!tg || tg.settled) return
  if (outcome === 'ack') {
    if (tg.done.has(m.key)) return
    tg.done.add(m.key)
    tg.remaining--
    if (tg.remaining > 0) return
  } else {
    tg.soft = soft
    tg.perm = outcome === 'perm'
  }
  tg.settled = true
  const back = Math.max(1, c.r.jitter(tg.edge.lat, 0.2))
  const lost = c.r.chance(Math.min(1, tg.edge.loss + c.lossExtra(tg.edge, c.now)))
  c.hop(m, node, tg.custodian, c.now, c.now + back, outcome === 'ack' ? 'ack' : 'nack', lost ? 'lost' : 'ok')
  if (lost) {
    tg.settled = false
    return
  }
  c.at(c.now + back, () => c.settle(tg, outcome))
}

export function sendTracked(c: Ctx, n: NodeDef, e: EdgeDef, m: Msg, attempt: number) {
  const t = openTag(c, n.id, m, e, attempt)
  deliver(c, n.id, e, t)
}
