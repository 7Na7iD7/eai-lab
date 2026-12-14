import type { Graph, NodeStat } from '../types'
import type { AggBuf, BreakerState, IdemState, Msg, QState, SourceState, SysState } from './types'

export function createStats(graph: Graph) {
  const stats: Record<string, NodeStat> = {}
  const dropByNode: Record<string, Record<string, number>> = {}
  for (const n of graph.nodes) {
    stats[n.id] = {
      id: n.id,
      received: 0,
      sent: 0,
      processed: 0,
      dropped: 0,
      nacks: 0,
      maxDepth: 0,
      busyMs: 0,
      util: 0,
      extra: {},
    }
    dropByNode[n.id] = {}
  }
  return { stats, dropByNode }
}

export function createKindStates(graph: Graph) {
  const sys = new Map<string, SysState>()
  const qs = new Map<string, QState>()
  const aggs = new Map<string, Map<string, AggBuf>>()
  const idems = new Map<string, Map<string, IdemState>>()
  const brk = new Map<string, BreakerState>()
  const dlqs = new Map<string, Msg[]>()
  const srcs = new Map<string, SourceState>()
  for (const n of graph.nodes) {
    if (n.kind === 'system') sys.set(n.id, { busy: 0, waiting: [], starts: [] })
    if (n.kind === 'queue')
      qs.set(n.id, { store: [], pending: new Map(), inflight: new Map(), epoch: 0, rr: 0, kick: -1 })
    if (n.kind === 'aggregator') aggs.set(n.id, new Map())
    if (n.kind === 'idem') idems.set(n.id, new Map())
    if (n.kind === 'breaker') brk.set(n.id, { state: 0, fails: 0, until: 0, probing: false })
    if (n.kind === 'dlq') dlqs.set(n.id, [])
    if (n.kind === 'source') srcs.set(n.id, { inflight: 0, emitted: 0 })
  }
  return { sys, qs, aggs, idems, brk, dlqs, srcs }
}
