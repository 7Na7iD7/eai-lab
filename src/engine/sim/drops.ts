import type { DropReason } from '../types'
import { DROP_WHY, MAX_DROP_LOGS } from './constants'
import type { Ctx } from './context'
import type { Msg } from './types'

export function dropMsg(c: Ctx, m: Msg, reason: DropReason, node: string) {
  const k = c.rec(m)
  k.drops.push(reason)
  c.dropEvents++
  c.stats[node].dropped++
  c.dropByNode[node][reason] = (c.dropByNode[node][reason] ?? 0) + 1
  c.dropReasons[reason] = (c.dropReasons[reason] ?? 0) + 1
  c.runHooks(m, 'drop')
  if (c.logDrops < MAX_DROP_LOGS) {
    c.logDrops++
    c.say(node, `پیام ${m.key}: ${DROP_WHY[reason]}`, 'bad')
  }
}
