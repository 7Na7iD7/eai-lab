import type { Fault, Graph, ProveReport } from './types'
import { run } from './sim'
import { rng } from './util'

function span(g: Graph) {
  let end = 0
  for (const n of g.nodes) {
    if (n.kind !== 'source') continue
    const c = Number(n.cfg.count ?? 100)
    const r = Math.max(0.1, Number(n.cfg.rate ?? 20))
    end = Math.max(end, (c / r) * 1000)
  }
  return Math.max(2000, end)
}

export function randomPlan(g: Graph, seed: number, intensity = 1): Fault[] {
  const r = rng(seed * 7919 + 13)
  const total = span(g)
  const targets = g.nodes.filter(
    (n) => n.kind === 'system' || n.kind === 'queue' || n.kind === 'aggregator' || n.kind === 'idem',
  )
  const sysTargets = g.nodes.filter((n) => n.kind === 'system')
  const links = g.edges.filter((e) => g.nodes.find((n) => n.id === e.to)?.kind !== 'dlq')
  const count = Math.max(1, Math.round(1 + intensity * 2 * r.next()))
  const out: Fault[] = []
  for (let i = 0; i < count; i++) {
    const roll = r.next()
    const t0 = r.range(total * 0.1, total * 0.75)
    if (roll < 0.5 && sysTargets.length) {
      out.push({
        id: `c${i}`,
        kind: 'down',
        node: r.pick(sysTargets).id,
        t0,
        t1: t0 + r.range(900, 3200 * intensity + 600),
        factor: 1,
      })
    } else if (roll < 0.65 && sysTargets.length) {
      out.push({
        id: `c${i}`,
        kind: 'slow',
        node: r.pick(sysTargets).id,
        t0,
        t1: t0 + r.range(1200, 3500),
        factor: r.range(2, 5),
      })
    } else if (roll < 0.85 && links.length) {
      out.push({
        id: `c${i}`,
        kind: 'lossy',
        edge: r.pick(links).id,
        t0,
        t1: t0 + r.range(1500, 4000),
        factor: r.range(0.1, 0.4),
      })
    } else if (targets.length) {
      out.push({ id: `c${i}`, kind: 'restart', node: r.pick(targets).id, t0, t1: t0 + 10, factor: 1 })
    }
  }
  return out
}

export function prove(g: Graph, runs = 120, intensity = 1, onProgress?: (i: number) => void): ProveReport {
  let clean = 0
  let lossRuns = 0
  let dupRuns = 0
  let rejectRuns = 0
  let worst: { seed: number; score: number; plan: Fault[]; kind: 'lost' | 'dup' } | null = null
  let sl = 0
  let sd = 0
  let sr = 0
  let sp = 0
  const perSeed: ProveReport['perSeed'] = []
  for (let s = 1; s <= runs; s++) {
    const plan = randomPlan(g, s, intensity)
    const res = run(g, { seed: s, faults: plan, lean: true })
    const t = res.totals
    if (t.lost === 0 && t.duplicated === 0) clean++
    if (t.lost > 0) lossRuns++
    if (t.duplicated > 0) dupRuns++
    if (t.rejected > 0) rejectRuns++
    sl += t.lost
    sd += t.duplicated
    sr += t.rejected
    sp += t.p95
    perSeed.push({ seed: s, lost: t.lost, dup: t.duplicated, rejected: t.rejected })
    const score = t.lost * 3 + t.duplicated
    if (score > 0 && (!worst || score > worst.score))
      worst = { seed: s, score, plan, kind: t.lost >= t.duplicated ? 'lost' : 'dup' }
    if (onProgress) onProgress(s)
  }
  return {
    runs,
    clean,
    lossRuns,
    dupRuns,
    rejectRuns,
    worstSeed: worst ? worst.seed : null,
    worstPlan: worst ? worst.plan : [],
    worstKind: worst ? worst.kind : 'none',
    avgLost: sl / runs,
    avgDup: sd / runs,
    avgRejected: sr / runs,
    avgP95: sp / runs,
    perSeed,
  }
}
