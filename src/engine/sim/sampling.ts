import type { Graph } from '../types'
import type { Ctx } from './context'
import { num } from './helpers'

export function takeSample(c: Ctx, graph: Graph, t: number) {
  const depth: Record<string, number> = {}
  const busy: Record<string, number> = {}
  const down: Record<string, number> = {}
  const breaker: Record<string, number> = {}
  for (const n of graph.nodes) {
    if (c.isDown(n.id, t)) down[n.id] = 1
    if (n.kind === 'queue') {
      const q = c.qs.get(n.id)!
      depth[n.id] = q.store.length + q.pending.size
      busy[n.id] = q.pending.size
      c.stats[n.id].maxDepth = Math.max(c.stats[n.id].maxDepth, depth[n.id])
    } else if (n.kind === 'system') {
      const s = c.sys.get(n.id)!
      depth[n.id] = s.waiting.length
      busy[n.id] = s.busy / Math.max(1, num(n.cfg.c, 4))
    } else if (n.kind === 'dlq') {
      depth[n.id] = c.dlqs.get(n.id)!.length
    } else if (n.kind === 'aggregator') {
      depth[n.id] = [...c.aggs.get(n.id)!.values()].filter((x) => !x.emitted).length
    } else if (n.kind === 'source') {
      const s = c.srcs.get(n.id)!
      busy[n.id] = s.inflight / Math.max(1, num(n.cfg.window, 12))
    } else if (n.kind === 'breaker') breaker[n.id] = c.brk.get(n.id)!.state
  }
  c.samples.push({
    t,
    depth,
    busy,
    down,
    breaker,
    done: c.doneCount,
    lost: c.dropEvents,
    dup: c.dupCount,
    rejected: c.rejCount,
    dlq: c.dlqCount,
  })
}
