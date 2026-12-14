import type { EdgeDef, Fmt, Payload } from '../types'

export type Outcome = 'ack' | 'nack' | 'perm' | 'timeout'
export type HookOutcome = 'ack' | 'nack' | 'drop'
export type Hook = (o: HookOutcome) => void

export interface Msg {
  key: string
  corr: string
  fmt: Fmt
  payload: Payload
  attempt: number
  tag: number | null
  born: number
  hooks: Hook[]
}

export interface QEntry {
  msg: Msg
  attempt: number
  avail: number
}

export interface Tag {
  id: number
  custodian: string
  remaining: number
  done: Set<string>
  settled: boolean
  soft: boolean
  perm: boolean
  edge: EdgeDef
  attempt: number
  epoch: number
  msg: Msg
  entry?: QEntry
}

export interface QState {
  store: QEntry[]
  pending: Map<number, QEntry>
  inflight: Map<string, number>
  epoch: number
  rr: number
  kick: number
}

export interface SysState {
  busy: number
  waiting: { msg: Msg; t: number }[]
  starts: number[]
}

export interface AggBuf {
  parts: Msg[]
  total: number
  emitted: boolean
  timer: boolean
}

export interface BreakerState {
  state: 0 | 1 | 2
  fails: number
  until: number
  probing: boolean
}

export interface SourceState {
  inflight: number
  emitted: number
}

export type IdemState = 'inflight' | 'done'
