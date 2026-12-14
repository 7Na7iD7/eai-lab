import type { DropReason, EdgeDef, NodeDef } from '../types'
import type { Ctx } from './context'
import { dropMsg } from './drops'
import { deliver } from './network'
import { terminal } from './tracking'
import type { Msg } from './types'

export function refuse(c: Ctx, node: NodeDef, m: Msg, reason: DropReason) {
  if (m.tag !== null) {
    terminal(c, m, 'nack', node.id)
    return
  }
  dropMsg(c, m, reason, node.id)
}

export function deliverOnward(c: Ctx, node: NodeDef, e: EdgeDef, m: Msg) {
  if (e.mode === 'fire' && m.tag !== null) {
    const tg = c.tags.get(m.tag)
    const mm: Msg = { ...m }
    if (tg && !tg.settled) terminal(c, mm, 'ack', node.id)
    deliver(c, node.id, e, { ...m, tag: null })
    return
  }
  deliver(c, node.id, e, m)
}

export function forward(c: Ctx, node: NodeDef, m: Msg, delay: number) {
  const es = c.outs.get(node.id)!
  if (!es.length) {
    c.rec(m)
    terminal(c, m, 'perm', node.id)
    return
  }
  if (es.length === 1) {
    c.at(c.now + delay, () => deliverOnward(c, node, es[0], m))
    return
  }
  if (m.tag !== null) {
    const tg = c.tags.get(m.tag)
    if (tg) tg.remaining += es.length - 1
  }
  es.forEach((e, i) => {
    const copy: Msg = { ...m, key: `${m.key}~${i + 1}`, hooks: m.hooks.slice() }
    c.rec(m).absorbed = true
    c.at(c.now + delay, () => deliverOnward(c, node, e, copy))
  })
}
