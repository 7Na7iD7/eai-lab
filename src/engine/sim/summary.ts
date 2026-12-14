import type { Graph, RunOptions, RunResult, Verdict } from '../types'
import { percentile } from '../util'
import type { Ctx } from './context'
import { num } from './helpers'

export function summarize(c: Ctx, graph: Graph, opts: RunOptions, endT: number): RunResult {
  const verdicts: Record<string, Verdict> = {}
  const dupKeys: string[] = []
  const lostKeys: string[] = []
  let delivered = 0
  let lost = 0
  let rejected = 0
  let dlqN = 0
  let filtered = 0
  let deduped = 0
  let created = 0
  for (const k of Object.values(c.keys)) {
    if (k.absorbed) continue
    created++
    const done = Object.keys(k.processed).length > 0
    if (done) delivered++
    if (k.dlq) dlqN++
    if (k.filtered) filtered++
    if (k.deduped) deduped++
    let v: Verdict
    if (done || k.dlq || k.filtered || k.deduped) v = 'ok'
    else if (k.rejected) v = 'rejected'
    else v = 'lost'
    verdicts[k.key] = v
    if (v === 'lost') {
      lost++
      lostKeys.push(k.key)
    }
    if (v === 'rejected') rejected++
    if (Object.values(k.processed).some((n) => n > 1)) dupKeys.push(k.key)
  }
  for (const n of graph.nodes) {
    const st = c.stats[n.id]
    if (n.kind === 'system')
      st.util = Math.min(1, st.busyMs / Math.max(1, num(n.cfg.c, 4) * Math.max(1, endT)))
  }
  c.latencies.sort((a, b) => a - b)
  const span = Math.max(1, c.lastDone - (isFinite(c.firstBorn) ? c.firstBorn : 0))
  return {
    graph,
    seed: opts.seed,
    faults: c.faults,
    hops: c.hops,
    keys: c.keys,
    nodes: c.stats,
    samples: c.samples,
    log: c.log,
    totals: {
      created,
      delivered,
      lost,
      duplicated: dupKeys.length,
      dlq: dlqN,
      rejected,
      filtered,
      deduped,
      retries: c.retries,
      p50: percentile(c.latencies, 0.5),
      p95: percentile(c.latencies, 0.95),
      p99: percentile(c.latencies, 0.99),
      throughput: (delivered / span) * 1000,
      end: endT,
      effects: c.effects,
    },
    verdicts,
    dupKeys,
    lostKeys,
    dropReasons: c.dropReasons,
    dropByNode: c.dropByNode,
    dupByNode: c.dupByNode,
    end: endT,
  }
}
