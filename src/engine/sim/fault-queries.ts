import type { EdgeDef, Fault } from '../types'

export function isDownAt(faults: Fault[], id: string, t: number) {
  return faults.some((f) => f.kind === 'down' && f.node === id && t >= f.t0 && t < f.t1)
}

export function downBetween(
  faults: Fault[],
  restarts: Map<string, number[]>,
  id: string,
  a: number,
  b: number,
) {
  return (
    faults.some((f) => f.kind === 'down' && f.node === id && f.t0 < b && f.t1 > a) ||
    (restarts.get(id) ?? []).some((t) => t > a && t <= b)
  )
}

export function slowFactor(faults: Fault[], id: string, t: number) {
  let k = 1
  for (const f of faults)
    if (f.kind === 'slow' && f.node === id && t >= f.t0 && t < f.t1) k = Math.max(k, f.factor)
  return k
}

export function extraLoss(faults: Fault[], e: EdgeDef, t: number) {
  let k = 0
  for (const f of faults)
    if (f.kind === 'lossy' && f.edge === e.id && t >= f.t0 && t < f.t1) k = Math.max(k, f.factor)
  return k
}

export function restartTimes(faults: Fault[]) {
  const restarts = new Map<string, number[]>()
  for (const f of faults)
    if (f.kind === 'restart' && f.node) restarts.set(f.node, [...(restarts.get(f.node) ?? []), f.t0])
  return restarts
}
