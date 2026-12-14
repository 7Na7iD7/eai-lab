import type { Fmt, Graph } from './graph'
import type { Fault } from './faults'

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
