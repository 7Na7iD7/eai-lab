import type { Ctx } from './context'
import { settleQueue } from './nodes/queue'
import { settleSource } from './nodes/source'
import { settleRelay } from './nodes/system'
import type { Outcome, Tag } from './types'

export function settle(c: Ctx, tg: Tag, outcome: Outcome) {
  const cn = c.nodes.get(tg.custodian)!
  c.tags.set(tg.id, tg)
  if (cn.kind === 'source') settleSource(c, cn, tg, outcome)
  else if (cn.kind === 'queue') settleQueue(c, cn, tg, outcome)
  else if (cn.kind === 'aggregator' || cn.kind === 'system') settleRelay(c, cn, tg, outcome)
}
