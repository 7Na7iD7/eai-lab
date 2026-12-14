import type { Graph } from './graph'
import type { Fault } from './faults'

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
