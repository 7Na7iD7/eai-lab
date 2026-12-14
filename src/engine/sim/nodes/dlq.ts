import type { NodeDef } from '../../types'
import type { Ctx } from '../context'
import { terminal } from '../tracking'
import type { Msg } from '../types'

export function onDlq(c: Ctx, node: NodeDef, m: Msg) {
  const k = c.rec(m)
  k.dlq = true
  c.dlqCount++
  c.dlqs.get(node.id)!.push(m)
  c.stats[node.id].processed++
  c.stats[node.id].maxDepth = c.dlqs.get(node.id)!.length
  terminal(c, m, 'ack', node.id)
}
