import type { Cfg, EdgeDef, Graph, Kind, NodeDef, Payload } from './types'

export function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    range: (lo: number, hi: number) => lo + (hi - lo) * next(),
    int: (n: number) => Math.floor(next() * n),
    chance: (p: number) => next() < p,
    jitter: (v: number, f: number) => v * (1 + (next() * 2 - 1) * f),
    exp: (mean: number) => -Math.log(1 - next()) * mean,
    pick: <T,>(a: T[]) => a[Math.floor(next() * a.length)],
  }
}

export type Rng = ReturnType<typeof rng>

export class Heap<T> {
  private a: { t: number; s: number; v: T }[] = []
  private n = 0
  get size() {
    return this.a.length
  }
  push(t: number, v: T) {
    const e = { t, s: this.n++, v }
    const a = this.a
    a.push(e)
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p].t < e.t || (a[p].t === e.t && a[p].s < e.s)) break
      a[i] = a[p]
      i = p
    }
    a[i] = e
  }
  pop(): { t: number; v: T } | undefined {
    const a = this.a
    if (!a.length) return undefined
    const top = a[0]
    const last = a.pop()!
    if (a.length) {
      let i = 0
      const n = a.length
      for (;;) {
        let c = 2 * i + 1
        if (c >= n) break
        if (c + 1 < n && (a[c + 1].t < a[c].t || (a[c + 1].t === a[c].t && a[c + 1].s < a[c].s))) c++
        if (last.t < a[c].t || (last.t === a[c].t && last.s < a[c].s)) break
        a[i] = a[c]
        i = c
      }
      a[i] = last
    }
    return top
  }
}

export function evalWhen(expr: string | undefined, p: Payload): boolean {
  if (!expr || expr.trim() === '' || expr.trim() === 'else') return true
  const m = expr.trim().match(/^(\w+)\s*(==|!=|>=|<=|>|<)\s*(.+)$/)
  if (!m) return true
  const [, f, op, raw] = m
  const lhs = (p as unknown as Record<string, unknown>)[f]
  let rhs: string | number | boolean = raw.trim().replace(/^["']|["']$/g, '')
  if (rhs === 'true') rhs = true
  else if (rhs === 'false') rhs = false
  else if (rhs !== '' && !isNaN(Number(rhs))) rhs = Number(rhs)
  const l = lhs as string | number | boolean | undefined
  switch (op) {
    case '==':
      return l === rhs || String(l) === String(rhs)
    case '!=':
      return !(l === rhs || String(l) === String(rhs))
    case '>':
      return Number(l) > Number(rhs)
    case '<':
      return Number(l) < Number(rhs)
    case '>=':
      return Number(l) >= Number(rhs)
    default:
      return Number(l) <= Number(rhs)
  }
}

export function isElse(e: EdgeDef) {
  return !e.when || e.when.trim() === '' || e.when.trim() === 'else'
}

export const DEFAULTS: Record<Kind, Cfg> = {
  source: { count: 120, rate: 20, fmt: 'json', window: 12, retries: 0, timeout: 1500, poison: 0, items: 1, burst: 0 },
  system: { ms: 40, c: 4, inbox: 30, accepts: 'any', err: 0 },
  queue: { durable: true, prefetch: 4, vis: 1200, attempts: 5, backoff: 150, capacity: 5000 },
  topic: {},
  router: {},
  splitter: { cost: 2 },
  aggregator: { timeout: 1500, cost: 2 },
  translator: { to: 'xml', cost: 6 },
  enricher: { cost: 8 },
  filter: { when: 'amount>=0' },
  idem: { durable: true },
  breaker: { threshold: 4, cooldown: 1500 },
  dlq: {},
}

export const KIND_FA: Record<Kind, string> = {
  source: 'منبع',
  system: 'سیستم',
  queue: 'صف',
  topic: 'موضوع',
  router: 'مسیریاب',
  splitter: 'تقسیم‌کننده',
  aggregator: 'تجمیع‌کننده',
  translator: 'مترجم',
  enricher: 'غنی‌ساز',
  filter: 'فیلتر',
  idem: 'گیرنده‌ی تکرارناپذیر',
  breaker: 'قطع‌کن مدار',
  dlq: 'صف مرده',
}

export const KIND_HINT: Record<Kind, string> = {
  source: 'تولید پیام‌های سفارش با نرخ و حجم مشخص',
  system: 'برنامه‌ی کاربردی سازمان با زمان سرویس و ظرفیت',
  queue: 'Guaranteed Delivery: ذخیره تا تأیید دریافت، تلاش مجدد با backoff',
  topic: 'Publish-Subscribe: نسخه‌ی پیام برای همه‌ی مشترکین',
  router: 'Content-Based Router: مسیر بر اساس محتوای پیام',
  splitter: 'Splitter: شکستن سفارش چندقلمی به پیام‌های جدا',
  aggregator: 'Aggregator: جمع‌کردن اجزای یک سفارش',
  translator: 'Message Translator: تبدیل قالب پیام',
  enricher: 'Content Enricher: افزودن داده از منبع دیگر',
  filter: 'Message Filter: حذف پیام‌های نامطلوب',
  idem: 'Idempotent Receiver: حذف پیام‌های تکراری',
  breaker: 'Circuit Breaker: جلوگیری از فشار روی سیستم خراب',
  dlq: 'Dead Letter Channel: نگهداری پیام‌های ناموفق',
}

let counter = 0

export function uid(p: string) {
  counter += 1
  return `${p}${Date.now().toString(36).slice(-3)}${counter}`
}

export function makeNode(kind: Kind, label: string, x: number, y: number, cfg: Cfg = {}, id?: string): NodeDef {
  return { id: id ?? uid(kind[0]), kind, label, x, y, cfg: { ...DEFAULTS[kind], ...cfg } }
}

export function makeEdge(from: string, to: string, o: Partial<EdgeDef> = {}): EdgeDef {
  return { id: o.id ?? `${from}>${to}`, from, to, mode: 'sync', lat: 8, loss: 0, dup: 0, ...o }
}

export function clone(g: Graph): Graph {
  return JSON.parse(JSON.stringify(g)) as Graph
}

export function insertOnEdge(g: Graph, edgeId: string, node: NodeDef): Graph {
  const out = clone(g)
  const e = out.edges.find((x) => x.id === edgeId)
  if (!e) return out
  const a = out.nodes.find((n) => n.id === e.from)
  const b = out.nodes.find((n) => n.id === e.to)
  if (a && b) {
    node.x = (a.x + b.x) / 2
    node.y = (a.y + b.y) / 2
  }
  out.nodes.push(node)
  out.edges = out.edges.filter((x) => x.id !== edgeId)
  out.edges.push({ ...e, id: `${e.from}>${node.id}`, to: node.id, mode: 'sync', loss: 0 })
  out.edges.push({ ...e, id: `${node.id}>${e.to}`, from: node.id, when: undefined, mode: 'sync', loss: e.loss, dup: e.dup })
  return out
}

export function outEdges(g: Graph, id: string) {
  return g.edges.filter((e) => e.from === id)
}

export function inEdges(g: Graph, id: string) {
  return g.edges.filter((e) => e.to === id)
}

export function nodeOf(g: Graph, id: string) {
  return g.nodes.find((n) => n.id === id)
}

export function percentile(sorted: number[], p: number) {
  if (!sorted.length) return 0
  const i = Math.min(sorted.length - 1, Math.floor(p * sorted.length))
  return sorted[i]
}

export const CUSTOMERS = ['آرش', 'سارا', 'نیما', 'مهسا', 'کیان', 'لیلا', 'پوریا', 'هلیا', 'بهراد', 'یگانه', 'امیر', 'نگار']
export const REGIONS = ['تهران', 'اصفهان', 'شیراز', 'تبریز', 'مشهد', 'رشت']
export const SKUS = ['SKU-100', 'SKU-200', 'SKU-310', 'SKU-420', 'SKU-555', 'SKU-777']
