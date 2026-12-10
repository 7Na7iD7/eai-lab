import { Heap, percentile, rng } from './util'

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

export const TOPO_FA: Record<TopoKind, string> = {
  p2p: 'نقطه‌به‌نقطه',
  hub: 'هاب مرکزی',
  bus: 'باس / خوشه‌ی واسط',
}

export function linkCount(kind: TopoKind, n: number) {
  return kind === 'p2p' ? (n * (n - 1)) / 2 : n
}

export function adapterCount(kind: TopoKind, n: number) {
  return kind === 'p2p' ? n * (n - 1) : n
}

export function addCost(kind: TopoKind, n: number) {
  return kind === 'p2p' ? n : 1
}

export const WINDOW = 10000

function pool(c: number) {
  return new Array<number>(c).fill(0)
}

function take(servers: number[], t: number, dur: number) {
  let k = 0
  for (let i = 1; i < servers.length; i++) if (servers[i] < servers[k]) k = i
  const start = Math.max(t, servers[k])
  servers[k] = start + dur
  return { start, end: start + dur }
}

export function simulateTopology(kind: TopoKind, p: TopoParams): TopoResult {
  const r = rng(p.seed * 31 + (kind === 'p2p' ? 1 : kind === 'hub' ? 2 : 3))
  const f0 = WINDOW * 0.4
  const f1 = WINDOW * 0.6
  const total = Math.round((p.rate * WINDOW) / 1000)
  const systems = Array.from({ length: p.n }, () => pool(2))
  const failNode = 0
  const brokers = kind === 'bus' ? 3 : 1
  const hubs = Array.from({ length: brokers }, () => pool(p.hubC))
  const heap = new Heap<number>()
  void heap
  const lat: number[] = []
  const bins = Array.from({ length: 20 }, (_, i) => ({ t: (i * WINDOW) / 20, ok: 0, bad: 0 }))
  let failed = 0
  let blocked = 0
  let blockedN = 0
  let maxBacklog = 0
  const backlog: number[] = []
  const mark = (t: number, ok: boolean) => {
    const b = bins[Math.min(bins.length - 1, Math.max(0, Math.floor((t / WINDOW) * bins.length)))]
    if (ok) b.ok++
    else b.bad++
  }
  const times: number[] = []
  for (let i = 0; i < total; i++) times.push(r.range(0, WINDOW))
  times.sort((a, b) => a - b)
  let rrB = 0
  for (const t of times) {
    const src = r.int(p.n)
    let dst = r.int(p.n)
    if (dst === src) dst = (dst + 1) % p.n
    const dur = Math.max(1, r.jitter(p.svc, 0.4))
    const hubDur = Math.max(0.3, r.jitter(p.hubSvc, 0.4))
    if (kind === 'p2p') {
      const arrive = t + 6
      const down = p.failure && dst === failNode && arrive >= f0 && arrive < f1
      if (down) {
        failed++
        blocked += 800
        blockedN++
        mark(t, false)
        continue
      }
      const s = take(systems[dst], arrive, dur)
      const done = s.end + 6
      lat.push(done - t)
      blocked += done - t
      blockedN++
      mark(done, true)
      backlog.push(s.start - arrive)
      continue
    }
    let b = 0
    let extra = 0
    if (kind === 'bus') {
      b = rrB++ % brokers
      if (p.failure && t >= f0 && t < f1 && b === 0) {
        b = 1 + (rrB % 2)
        extra = 120
      }
    }
    const reach = t + 4 + extra
    if (kind === 'hub' && p.failure && reach >= f0 && reach < f1) {
      failed++
      blocked += 800
      blockedN++
      mark(t, false)
      continue
    }
    const h = take(hubs[b], reach, hubDur)
    backlog.push(h.start - reach)
    let arrive = h.end + 4
    if (p.failure && dst === failNode && arrive >= f0 && arrive < f1) arrive = f1
    const s = take(systems[dst], arrive, dur)
    const done = s.end
    lat.push(done - t)
    blocked += h.end + 4 - t
    blockedN++
    mark(done, true)
    backlog.push(s.start - arrive)
  }
  maxBacklog = backlog.reduce((a, x) => Math.max(a, x), 0)
  lat.sort((a, b) => a - b)
  const spof = kind === 'p2p' ? 1 / p.n : kind === 'hub' ? 1 : 1 / brokers
  return {
    kind,
    links: linkCount(kind, p.n),
    adapters: adapterCount(kind, p.n),
    addCost: addCost(kind, p.n),
    p50: percentile(lat, 0.5),
    p95: percentile(lat, 0.95),
    completed: lat.length,
    failed,
    blockedAvg: blockedN ? blocked / blockedN : 0,
    spof,
    maxBacklog,
    series: bins,
  }
}

export function compareTopologies(p: TopoParams): TopoResult[] {
  return (['p2p', 'hub', 'bus'] as TopoKind[]).map((k) => simulateTopology(k, p))
}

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
  for (const r of res) out[r.kind] = [sc(r), lat(r), 1 - r.failed / Math.max(1, r.failed + r.completed), chg(r), ad(r)]
  return out
}
