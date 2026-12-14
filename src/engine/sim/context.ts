import type {
  EdgeDef,
  Fault,
  Graph,
  Hop,
  HopStatus,
  KeyRec,
  LogEvent,
  NodeDef,
  RunOptions,
  Sample,
} from '../types'
import { Heap, rng } from '../util'
import { MAX_LOG } from './constants'
import { downBetween, extraLoss, isDownAt, restartTimes, slowFactor } from './fault-queries'
import { newKeyRec } from './records'
import { createKindStates, createStats } from './state'
import type { HookOutcome, Msg, Outcome, Tag } from './types'

export class Ctx {
  readonly lean: boolean
  readonly r: ReturnType<typeof rng>
  readonly nodes: Map<string, NodeDef>
  readonly outs = new Map<string, EdgeDef[]>()
  readonly faults: Fault[]
  readonly heap = new Heap<() => void>()
  readonly restarts: Map<string, number[]>
  readonly hops: Hop[] = []
  readonly keys: Record<string, KeyRec> = {}
  readonly log: LogEvent[] = []
  readonly samples: Sample[] = []
  readonly tags = new Map<number, Tag>()
  readonly stats
  readonly dropByNode
  readonly dropReasons: Record<string, number> = {}
  readonly dupByNode: Record<string, number> = {}
  readonly latencies: number[] = []
  readonly sys
  readonly qs
  readonly aggs
  readonly idems
  readonly brk
  readonly dlqs
  readonly srcs
  real = 0
  now = 0
  tagSeq = 0
  hopSeq = 0
  dropEvents = 0
  dupCount = 0
  dlqCount = 0
  rejCount = 0
  doneCount = 0
  retries = 0
  effects = 0
  firstBorn = Infinity
  lastDone = 0
  logDrops = 0
  arrive!: (id: string, m: Msg, e: EdgeDef) => void
  settle!: (tg: Tag, outcome: Outcome) => void

  constructor(graph: Graph, opts: RunOptions) {
    this.lean = !!opts.lean
    this.r = rng(opts.seed)
    this.nodes = new Map(graph.nodes.map((n) => [n.id, n]))
    for (const n of graph.nodes) this.outs.set(n.id, [])
    for (const e of graph.edges) this.outs.get(e.from)?.push(e)
    this.faults = opts.faults
    const s = createStats(graph)
    this.stats = s.stats
    this.dropByNode = s.dropByNode
    const k = createKindStates(graph)
    this.sys = k.sys
    this.qs = k.qs
    this.aggs = k.aggs
    this.idems = k.idems
    this.brk = k.brk
    this.dlqs = k.dlqs
    this.srcs = k.srcs
    this.restarts = restartTimes(this.faults)
  }

  at(t: number, fn: () => void) {
    this.real++
    this.heap.push(Math.max(t, this.now), () => {
      this.real--
      fn()
    })
  }

  say(node: string, text: string, level: LogEvent['level']) {
    if (this.lean) return
    if (this.log.length < MAX_LOG) this.log.push({ t: this.now, node, text, level })
  }

  isDown(id: string, t: number) {
    return isDownAt(this.faults, id, t)
  }

  downDuring(id: string, a: number, b: number) {
    return downBetween(this.faults, this.restarts, id, a, b)
  }

  slow(id: string, t: number) {
    return slowFactor(this.faults, id, t)
  }

  lossExtra(e: EdgeDef, t: number) {
    return extraLoss(this.faults, e, t)
  }

  rec(m: Msg): KeyRec {
    let k = this.keys[m.key]
    if (!k) {
      k = newKeyRec(m)
      this.keys[m.key] = k
    }
    return k
  }

  hop(m: Msg, from: string, to: string, t0: number, t1: number, kind: Hop['kind'], status: HopStatus) {
    if (this.lean) return
    this.hops.push({
      id: this.hopSeq++,
      key: m.key,
      from,
      to,
      t0,
      t1,
      kind,
      status,
      fmt: m.fmt,
      attempt: m.attempt,
    })
  }

  runHooks(m: Msg, o: HookOutcome) {
    const hs = m.hooks
    m.hooks = []
    for (const h of hs) h(o)
  }
}
