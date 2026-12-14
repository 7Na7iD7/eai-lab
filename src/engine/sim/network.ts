import type { EdgeDef } from '../types'
import type { Ctx } from './context'
import { dropMsg } from './drops'
import type { Msg } from './types'

export function deliver(c: Ctx, from: string, e: EdgeDef, m: Msg) {
  c.stats[from].sent++
  c.rec(m)
  const lat = Math.max(0.5, c.r.jitter(e.lat, 0.2))
  const t1 = c.now + lat
  if (c.r.chance(Math.min(1, e.loss + c.lossExtra(e, c.now)))) {
    c.hop(m, from, e.to, c.now, t1, 'msg', 'lost')
    dropMsg(c, m, 'link', e.id.includes('>') ? e.from : from)
    return
  }
  c.hop(m, from, e.to, c.now, t1, 'msg', 'ok')
  c.at(t1, () => c.arrive(e.to, m, e))
  if (e.dup > 0 && c.r.chance(e.dup)) {
    const d = { ...m, hooks: [] }
    c.hop(d, from, e.to, c.now, t1 + 2, 'msg', 'dup')
    c.at(t1 + 2, () => c.arrive(e.to, d, e))
  }
}
