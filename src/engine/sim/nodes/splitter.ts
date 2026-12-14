import type { NodeDef } from '../../types'
import { SKUS } from '../../util'
import type { Ctx } from '../context'
import { num } from '../helpers'
import { deliverOnward, forward } from '../routing'
import { terminal } from '../tracking'
import type { Msg } from '../types'

export function onSplit(c: Ctx, node: NodeDef, m: Msg) {
  const items = m.payload.items.length ? m.payload.items : [{ sku: SKUS[0], qty: 1 }]
  c.stats[node.id].processed++
  if (items.length === 1 && !m.payload.part) {
    forward(c, node, m, num(node.cfg.cost, 2))
    return
  }
  c.rec(m).absorbed = true
  if (m.tag !== null) {
    const tg = c.tags.get(m.tag)
    if (tg) tg.remaining += items.length - 1
  }
  const e = c.outs.get(node.id)![0]
  items.forEach((it, i) => {
    const child: Msg = {
      ...m,
      key: `${m.key}.${i + 1}`,
      payload: { ...m.payload, items: [it], part: i + 1, of: items.length },
      hooks: m.hooks.slice(),
    }
    if (!e) {
      terminal(c, child, 'perm', node.id)
      return
    }
    c.at(c.now + num(node.cfg.cost, 2) * (i + 1), () => deliverOnward(c, node, e, child))
  })
}
