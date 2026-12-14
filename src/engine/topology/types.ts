export type TopoKind = 'p2p' | 'hub' | 'bus'

export interface TopoParams {
  n: number
  rate: number
  svc: number
  hubSvc: number
  hubC: number
  failure: boolean
  seed: number
}

export interface TopoResult {
  kind: TopoKind
  links: number
  adapters: number
  addCost: number
  p50: number
  p95: number
  completed: number
  failed: number
  blockedAvg: number
  spof: number
  maxBacklog: number
  series: { t: number; ok: number; bad: number }[]
}
