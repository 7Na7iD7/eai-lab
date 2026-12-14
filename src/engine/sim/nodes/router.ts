import type { NodeDef } from '../../types'
import type { Ctx } from '../context'
import { dropMsg } from '../drops'
import { deliverOnward } from '../routing'
import { terminal } from '../tracking'
import type { Msg } from '../types'
import { evalWhen, isElse } from '../../util'

export function onRouter(c: Ctx, node: NodeDef, m: Msg) {
  const es = c.outs.get(node.id)!
  const hit = es.find((e) => !isElse(e) && evalWhen(e.when, m.payload)) ?? es.find((e) => isElse(e))
  c.stats[node.id].processed++
  if (!hit) {
    dropMsg(c, m, 'no-route', node.id)
    terminal(c, m, 'perm', node.id)
    return
  }
  c.at(c.now + 1, () => deliverOnward(c, node, hit, m))
}
