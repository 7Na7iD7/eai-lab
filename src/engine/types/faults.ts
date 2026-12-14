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

export interface RunOptions {
  seed: number
  faults: Fault[]
  tail?: number
  sample?: number
  lean?: boolean
}
