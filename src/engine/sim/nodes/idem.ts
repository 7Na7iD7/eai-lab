import type { NodeDef } from '../../types'
import type { Ctx } from '../context'
import { forward } from '../routing'
import { terminal } from '../tracking'
import type { Msg } from '../types'

export function onIdem(c: Ctx, node: NodeDef, m: Msg) {
  const store = c.idems.get(node.id)!
  const st = store.get(m.key)
  c.stats[node.id].processed++
  if (st === 'done') {
    c.rec(m).deduped = true
    c.stats[node.id].extra.dedup = (c.stats[node.id].extra.dedup ?? 0) + 1
    c.say(node.id, `پیام ${m.key} تکراری بود و دور انداخته شد`, 'good')
    terminal(c, m, 'ack', node.id)
    return
  }
  if (st === 'inflight') {
    terminal(c, m, 'nack', node.id, true)
    return
  }
  store.set(m.key, 'inflight')
  const mm: Msg = {
    ...m,
    hooks: [...m.hooks, (o) => (o === 'ack' ? store.set(m.key, 'done') : store.delete(m.key))],
  }
  forward(c, node, mm, 1)
}
