import { percentile, rng } from '../util'
import { addCost, adapterCount, linkCount } from './metrics'
import { brokeredRequest, p2pRequest } from './requests'
import { pool } from './servers'
import { Tally, WINDOW } from './tally'
import type { TopoKind, TopoParams, TopoResult } from './types'

const KIND_SEED: Record<TopoKind, number> = { p2p: 1, hub: 2, bus: 3 }

export function simulateTopology(kind: TopoKind, p: TopoParams): TopoResult {
  const r = rng(p.seed * 31 + KIND_SEED[kind])
  const w = { f0: WINDOW * 0.4, f1: WINDOW * 0.6 }
  const total = Math.round((p.rate * WINDOW) / 1000)
  const systems = Array.from({ length: p.n }, () => pool(2))
  const brokers = kind === 'bus' ? 3 : 1
  const hubs = Array.from({ length: brokers }, () => pool(p.hubC))
  const tally = new Tally()
  const times: number[] = []
  for (let i = 0; i < total; i++) times.push(r.range(0, WINDOW))
  times.sort((a, b) => a - b)
  let rrB = 0
  for (const t of times) {
    const src = r.int(p.n)
    let dst = r.int(p.n)
    if (dst === src) dst = (dst + 1) % p.n
    const dur = Math.max(1, r.jitter(p.svc, 0.4))
    const hubDur = Math.max(0.3, r.jitter(p.hubSvc, 0.4))
    if (kind === 'p2p') {
      p2pRequest(p, w, tally, systems, t, dst, dur)
      continue
    }
    const hubOf = { b: 0, extra: 0 }
    if (kind === 'bus') {
      hubOf.b = rrB++ % brokers
      if (p.failure && t >= w.f0 && t < w.f1 && hubOf.b === 0) {
        hubOf.b = 1 + (rrB % 2)
        hubOf.extra = 120
      }
    }
    brokeredRequest(p, w, tally, systems, hubs, hubOf, t, dst, dur, hubDur, kind === 'hub')
  }
  const maxBacklog = tally.backlog.reduce((a, x) => Math.max(a, x), 0)
  tally.lat.sort((a, b) => a - b)
  const spof = kind === 'p2p' ? 1 / p.n : kind === 'hub' ? 1 : 1 / brokers
  return {
    kind,
    links: linkCount(kind, p.n),
    adapters: adapterCount(kind, p.n),
    addCost: addCost(kind, p.n),
    p50: percentile(tally.lat, 0.5),
    p95: percentile(tally.lat, 0.95),
    completed: tally.lat.length,
    failed: tally.failed,
    blockedAvg: tally.blockedN ? tally.blocked / tally.blockedN : 0,
    spof,
    maxBacklog,
    series: tally.bins,
  }
}

export function compareTopologies(p: TopoParams): TopoResult[] {
  return (['p2p', 'hub', 'bus'] as TopoKind[]).map((k) => simulateTopology(k, p))
}
