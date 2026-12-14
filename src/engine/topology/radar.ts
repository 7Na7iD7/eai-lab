import type { TopoKind, TopoResult } from './types'

export const RADAR_AXES = ['مقیاس‌پذیری', 'تأخیر', 'تاب‌آوری', 'سهولت تغییر', 'سادگی اتصال']

export function radarScores(res: TopoResult[]): Record<TopoKind, number[]> {
  const lo = (f: (r: TopoResult) => number) => {
    const m = Math.min(...res.map(f))
    return (r: TopoResult) => (f(r) <= 0 ? 1 : Math.min(1, m / f(r)))
  }
  const sc = lo((r) => r.links)
  const lat = lo((r) => r.p95)
  const chg = lo((r) => r.addCost)
  const ad = lo((r) => r.adapters)
  const out = {} as Record<TopoKind, number[]>
  for (const r of res)
    out[r.kind] = [sc(r), lat(r), 1 - r.failed / Math.max(1, r.failed + r.completed), chg(r), ad(r)]
  return out
}
