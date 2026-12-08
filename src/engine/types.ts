export type Fmt = 'json' | 'xml' | 'soap' | 'fixed' | 'csv'

export type Kind =
  | 'source'
  | 'system'
  | 'queue'
  | 'topic'
  | 'router'
  | 'splitter'
  | 'aggregator'
  | 'translator'
  | 'enricher'
  | 'filter'
  | 'idem'
  | 'breaker'
  | 'dlq'

export type Cfg = Record<string, number | string | boolean>

export interface NodeDef {
  id: string
  kind: Kind
  label: string
  x: number
  y: number
  cfg: Cfg
}

export type Mode = 'sync' | 'fire'

export interface EdgeDef {
  id: string
  from: string
  to: string
  mode: Mode
  lat: number
  loss: number
  dup: number
  when?: string
}

export interface Graph {
  nodes: NodeDef[]
  edges: EdgeDef[]
}

export type FaultKind = 'down' | 'slow' | 'lossy' | 'restart'

export interface Fault {
  id: string
  kind: FaultKind
  node?: string
  edge?: string
  t0: number
  t1: number
  factor: number
}

export interface Payload {
  orderId: string
  customer: string
  amount: number
  region: string
  type: string
  items: { sku: string; qty: number }[]
  vip?: boolean
  bad?: boolean
  part?: number
  of?: number
}

export interface RunOptions {
  seed: number
  faults: Fault[]
  tail?: number
  sample?: number
  lean?: boolean
}

export type HopStatus = 'ok' | 'lost' | 'refused' | 'dup'

export interface Hop {
  id: number
  key: string
  from: string
  to: string
  t0: number
  t1: number
  kind: 'msg' | 'ack' | 'nack'
  status: HopStatus
  fmt: Fmt
  attempt: number
}

export type DropReason =
  | 'link'
  | 'receiver-down'
  | 'crash'
  | 'restart'
  | 'overflow'
  | 'exhausted'
  | 'inbox'
  | 'no-route'

export interface KeyRec {
  key: string
  root: string
  born: number
  processed: Record<string, number>
  firstDone: number
  dlq: boolean
  filtered: boolean
  deduped: boolean
  absorbed: boolean
  rejected: boolean
  drops: DropReason[]
  attempts: number
}

export type Verdict = 'ok' | 'lost' | 'rejected'

export interface LogEvent {
  t: number
  node: string
  text: string
  level: 'info' | 'warn' | 'bad' | 'good'
}

export interface NodeStat {
  id: string
  received: number
  sent: number
  processed: number
  dropped: number
  nacks: number
  maxDepth: number
  busyMs: number
  util: number
  extra: Record<string, number>
}

export interface Sample {
  t: number
  depth: Record<string, number>
  busy: Record<string, number>
  down: Record<string, number>
  breaker: Record<string, number>
  done: number
  lost: number
  dup: number
  rejected: number
  dlq: number
}

export interface Totals {
  created: number
  delivered: number
  lost: number
  duplicated: number
  dlq: number
  rejected: number
  filtered: number
  deduped: number
  retries: number
  p50: number
  p95: number
  p99: number
  throughput: number
  end: number
  effects: number
}

export interface RunResult {
  graph: Graph
  seed: number
  faults: Fault[]
  hops: Hop[]
  keys: Record<string, KeyRec>
  nodes: Record<string, NodeStat>
  samples: Sample[]
  log: LogEvent[]
  totals: Totals
  verdicts: Record<string, Verdict>
  dupKeys: string[]
  lostKeys: string[]
  dropReasons: Record<string, number>
  dropByNode: Record<string, Record<string, number>>
  dupByNode: Record<string, number>
  end: number
}

export interface Finding {
  id: string
  level: 'bad' | 'warn' | 'good' | 'info'
  title: string
  why: string
  fix?: { label: string; apply: (g: Graph) => Graph }
}

export interface Scenario {
  id: string
  chapter: string
  title: string
  brief: string
  learn: string[]
  graph: Graph
  faults: Fault[]
  seed: number
}

export interface ProveReport {
  runs: number
  clean: number
  lossRuns: number
  dupRuns: number
  rejectRuns: number
  worstSeed: number | null
  worstPlan: Fault[]
  worstKind: 'lost' | 'dup' | 'none'
  avgLost: number
  avgDup: number
  avgRejected: number
  avgP95: number
  perSeed: { seed: number; lost: number; dup: number; rejected: number }[]
}
