import type { EdgeDef, Fmt } from '../types'
import { evalWhen } from '../util'
import type { Ctx } from './context'
import { num, hash } from './helpers'
import { onAgg } from './nodes/aggregator'
import { onBreaker } from './nodes/breaker'
import { onDlq } from './nodes/dlq'
import { onIdem } from './nodes/idem'
import { onQueue } from './nodes/queue'
import { onRouter } from './nodes/router'
import { onSplit } from './nodes/splitter'
import { onSystem } from './nodes/system'
import { forward, refuse } from './routing'
import { terminal } from './tracking'
import type { Msg } from './types'

export function arrive(c: Ctx, id: string, m: Msg, e: EdgeDef) {
  const node = c.nodes.get(id)
  if (!node) return
  const st = c.stats[id]
  st.received++
  if (node.kind !== 'dlq' && c.isDown(id, c.now)) {
    c.hop(m, e.from, id, c.now, c.now, 'nack', 'refused')
    refuse(c, node, m, 'receiver-down')
    return
  }
  switch (node.kind) {
    case 'system':
      return onSystem(c, node, m)
    case 'queue':
      return onQueue(c, node, m)
    case 'dlq':
      return onDlq(c, node, m)
    case 'router':
      return onRouter(c, node, m)
    case 'topic':
      c.rec(m).absorbed = c.outs.get(id)!.length > 1 || c.rec(m).absorbed
      return forward(c, node, m, 1)
    case 'splitter':
      return onSplit(c, node, m)
    case 'aggregator':
      return onAgg(c, node, m)
    case 'translator':
      st.processed++
      return forward(
        c,
        node,
        { ...m, fmt: String(node.cfg.to) as Fmt },
        num(node.cfg.cost, 6) * c.slow(id, c.now),
      )
    case 'enricher': {
      st.processed++
      const vip = hash(m.payload.customer) % 100 < 30
      return forward(
        c,
        node,
        { ...m, payload: { ...m.payload, vip } },
        num(node.cfg.cost, 8) * c.slow(id, c.now),
      )
    }
    case 'filter': {
      if (evalWhen(String(node.cfg.when), m.payload)) {
        st.processed++
        return forward(c, node, m, 1)
      }
      c.rec(m).filtered = true
      st.dropped++
      terminal(c, m, 'ack', id)
      return
    }
    case 'idem':
      return onIdem(c, node, m)
    case 'breaker':
      return onBreaker(c, node, m)
    default:
      return
  }
}
