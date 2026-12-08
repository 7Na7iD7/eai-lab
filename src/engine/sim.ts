import type {
  DropReason,
  EdgeDef,
  Fault,
  Fmt,
  Graph,
  Hop,
  HopStatus,
  KeyRec,
  LogEvent,
  NodeDef,
  NodeStat,
  Payload,
  RunOptions,
  RunResult,
  Sample,
  Verdict,
} from './types'
import { CUSTOMERS, REGIONS, SKUS, Heap, evalWhen, isElse, percentile, rng } from './util'

type Outcome = 'ack' | 'nack' | 'perm' | 'timeout'
type Hook = (o: 'ack' | 'nack' | 'drop') => void

interface Msg {
  key: string
  corr: string
  fmt: Fmt
  payload: Payload
  attempt: number
  tag: number | null
  born: number
  hooks: Hook[]
}

interface Tag {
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

interface QEntry {
  msg: Msg
  attempt: number
  avail: number
}

interface QState {
  store: QEntry[]
  pending: Map<number, QEntry>
  inflight: Map<string, number>
  epoch: number
  rr: number
  kick: number
}

interface SysState {
  busy: number
  waiting: { msg: Msg; t: number }[]
  starts: number[]
}

interface AggBuf {
  parts: Msg[]
  total: number
  emitted: boolean
  timer: boolean
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function num(v: unknown, d: number) {
  return typeof v === 'number' && !isNaN(v) ? v : d
}

export function run(graph: Graph, opts: RunOptions): RunResult {
  const lean = !!opts.lean
  const r = rng(opts.seed)
  const nodes = new Map<string, NodeDef>(graph.nodes.map((n) => [n.id, n]))
  const outs = new Map<string, EdgeDef[]>()
  for (const n of graph.nodes) outs.set(n.id, [])
  for (const e of graph.edges) outs.get(e.from)?.push(e)
  const faults = opts.faults
  const heap = new Heap<() => void>()
  let real = 0
  let now = 0
  const hops: Hop[] = []
  const keys: Record<string, KeyRec> = {}
  const log: LogEvent[] = []
  const samples: Sample[] = []
  const tags = new Map<number, Tag>()
  let tagSeq = 0
  let hopSeq = 0
  let dropEvents = 0
  let dupCount = 0
  let dlqCount = 0
  let rejCount = 0
  let doneCount = 0
  let retries = 0
  const stats: Record<string, NodeStat> = {}
  const dropByNode: Record<string, Record<string, number>> = {}
  const dropReasons: Record<string, number> = {}
  const dupByNode: Record<string, number> = {}
  const latencies: number[] = []
  let effects = 0
  let firstBorn = Infinity
  let lastDone = 0
  let logDrops = 0

  for (const n of graph.nodes) {
    stats[n.id] = { id: n.id, received: 0, sent: 0, processed: 0, dropped: 0, nacks: 0, maxDepth: 0, busyMs: 0, util: 0, extra: {} }
    dropByNode[n.id] = {}
  }

  const sys = new Map<string, SysState>()
  const qs = new Map<string, QState>()
  const aggs = new Map<string, Map<string, AggBuf>>()
  const idems = new Map<string, Map<string, 'inflight' | 'done'>>()
  const brk = new Map<string, { state: 0 | 1 | 2; fails: number; until: number; probing: boolean }>()
  const dlqs = new Map<string, Msg[]>()
  const srcs = new Map<string, { inflight: number; emitted: number }>()
  const restarts = new Map<string, number[]>()
  for (const n of graph.nodes) {
    if (n.kind === 'system') sys.set(n.id, { busy: 0, waiting: [], starts: [] })
    if (n.kind === 'queue') qs.set(n.id, { store: [], pending: new Map(), inflight: new Map(), epoch: 0, rr: 0, kick: -1 })
    if (n.kind === 'aggregator') aggs.set(n.id, new Map())
    if (n.kind === 'idem') idems.set(n.id, new Map())
    if (n.kind === 'breaker') brk.set(n.id, { state: 0, fails: 0, until: 0, probing: false })
    if (n.kind === 'dlq') dlqs.set(n.id, [])
    if (n.kind === 'source') srcs.set(n.id, { inflight: 0, emitted: 0 })
  }
  for (const f of faults) if (f.kind === 'restart' && f.node) restarts.set(f.node, [...(restarts.get(f.node) ?? []), f.t0])

  const at = (t: number, fn: () => void) => {
    real++
    heap.push(Math.max(t, now), () => {
      real--
      fn()
    })
  }

  const say = (node: string, text: string, level: LogEvent['level']) => {
    if (lean) return
    if (log.length < 500) log.push({ t: now, node, text, level })
  }

  const isDown = (id: string, t: number) => faults.some((f) => f.kind === 'down' && f.node === id && t >= f.t0 && t < f.t1)
  const downDuring = (id: string, a: number, b: number) =>
    faults.some((f) => f.kind === 'down' && f.node === id && f.t0 < b && f.t1 > a) || (restarts.get(id) ?? []).some((t) => t > a && t <= b)
  const slow = (id: string, t: number) => {
    let k = 1
    for (const f of faults) if (f.kind === 'slow' && f.node === id && t >= f.t0 && t < f.t1) k = Math.max(k, f.factor)
    return k
  }
  const lossExtra = (e: EdgeDef, t: number) => {
    let k = 0
    for (const f of faults) if (f.kind === 'lossy' && f.edge === e.id && t >= f.t0 && t < f.t1) k = Math.max(k, f.factor)
    return k
  }

  const rec = (m: Msg): KeyRec => {
    let k = keys[m.key]
    if (!k) {
      k = {
        key: m.key,
        root: m.payload.orderId,
        born: m.born,
        processed: {},
        firstDone: -1,
        dlq: false,
        filtered: false,
        deduped: false,
        absorbed: false,
        rejected: false,
        drops: [],
        attempts: 1,
      }
      keys[m.key] = k
    }
    return k
  }

  const hop = (m: Msg, from: string, to: string, t0: number, t1: number, kind: Hop['kind'], status: HopStatus) => {
    if (lean) return
    hops.push({ id: hopSeq++, key: m.key, from, to, t0, t1, kind, status, fmt: m.fmt, attempt: m.attempt })
  }

  const runHooks = (m: Msg, o: 'ack' | 'nack' | 'drop') => {
    const hs = m.hooks
    m.hooks = []
    for (const h of hs) h(o)
  }

  const dropMsg = (m: Msg, reason: DropReason, node: string) => {
    const k = rec(m)
    k.drops.push(reason)
    dropEvents++
    stats[node].dropped++
    dropByNode[node][reason] = (dropByNode[node][reason] ?? 0) + 1
    dropReasons[reason] = (dropReasons[reason] ?? 0) + 1
    runHooks(m, 'drop')
    if (logDrops < 40) {
      logDrops++
      const why: Record<DropReason, string> = {
        link: 'در مسیر شبکه گم شد',
        'receiver-down': 'گیرنده خاموش بود و پیام بدون ذخیره دور ریخته شد',
        crash: 'هنگام پردازش سیستم از کار افتاد',
        restart: 'با راه‌اندازی مجدد واسط، حافظه‌ی ناپایدار پاک شد',
        overflow: 'ظرفیت صف پر بود',
        exhausted: 'تلاش‌ها تمام شد و صف مرده‌ای نبود',
        inbox: 'ورودی سیستم پر بود',
        'no-route': 'مسیری برای پیام پیدا نشد',
      }
      say(node, `پیام ${m.key}: ${why[reason]}`, 'bad')
    }
  }

  const openTag = (custodian: string, m: Msg, e: EdgeDef, attempt: number, entry?: QEntry): Msg => {
    const id = ++tagSeq
    const c = nodes.get(custodian)!
    const timeout = c.kind === 'queue' ? num(c.cfg.vis, 1200) : c.kind === 'source' ? num(c.cfg.timeout, 1500) : 1500
    const tg: Tag = {
      id,
      custodian,
      remaining: 1,
      done: new Set(),
      settled: false,
      soft: false,
      perm: false,
      edge: e,
      attempt,
      epoch: c.kind === 'queue' ? qs.get(custodian)!.epoch : 0,
      msg: m,
      entry,
    }
    tags.set(id, tg)
    at(now + timeout, () => {
      if (!tg.settled) {
        tg.settled = true
        settle(tg, 'timeout')
      }
    })
    return { ...m, tag: id, attempt: attempt + 1 }
  }

  const terminal = (m: Msg, outcome: Outcome, node: string, soft = false) => {
    runHooks(m, outcome === 'ack' ? 'ack' : 'nack')
    if (outcome !== 'ack') stats[node].nacks++
    if (m.tag === null) return
    const tg = tags.get(m.tag)
    if (!tg || tg.settled) return
    if (outcome === 'ack') {
      if (tg.done.has(m.key)) return
      tg.done.add(m.key)
      tg.remaining--
      if (tg.remaining > 0) return
    } else {
      tg.soft = soft
      tg.perm = outcome === 'perm'
    }
    tg.settled = true
    const back = Math.max(1, r.jitter(tg.edge.lat, 0.2))
    const lost = r.chance(Math.min(1, tg.edge.loss + lossExtra(tg.edge, now)))
    hop(m, node, tg.custodian, now, now + back, outcome === 'ack' ? 'ack' : 'nack', lost ? 'lost' : 'ok')
    if (lost) {
      tg.settled = false
      return
    }
    at(now + back, () => settle(tg, outcome))
  }

  const settle = (tg: Tag, outcome: Outcome) => {
    const c = nodes.get(tg.custodian)!
    tags.set(tg.id, tg)
    if (c.kind === 'source') {
      const s = srcs.get(c.id)!
      if (outcome === 'ack') {
        s.inflight--
        return
      }
      const max = num(c.cfg.retries, 0)
      if (outcome !== 'perm' && tg.attempt < max) {
        retries++
        const k = rec(tg.msg)
        k.attempts++
        const delay = r.jitter(100 * Math.pow(2, tg.attempt), 0.3)
        at(now + delay, () => sendTracked(c, tg.edge, { ...tg.msg, hooks: [] }, tg.attempt + 1))
        return
      }
      s.inflight--
      const k = rec(tg.msg)
      if (!Object.keys(k.processed).length) {
        k.rejected = true
        rejCount++
        say(c.id, `سفارش ${tg.msg.payload.orderId} با خطا به کاربر برگشت`, 'warn')
      }
      return
    }
    if (c.kind === 'queue') {
      const q = qs.get(c.id)!
      const entry = tg.entry!
      if (tg.epoch !== q.epoch) return
      q.pending.delete(tg.id)
      q.inflight.set(tg.edge.id, Math.max(0, (q.inflight.get(tg.edge.id) ?? 1) - 1))
      if (outcome === 'ack') {
        dispatch(c)
        return
      }
      if (!tg.soft) entry.attempt++
      const maxA = num(c.cfg.attempts, 5)
      if (tg.perm || entry.attempt >= maxA) {
        toDead(c, entry, tg.perm ? 'پیام مسموم یا نامعتبر' : 'تلاش‌ها تمام شد')
        dispatch(c)
        return
      }
      retries++
      rec(entry.msg).attempts++
      const base = num(c.cfg.backoff, 150)
      entry.avail = now + Math.min(2000, r.jitter(base * Math.pow(2, Math.max(0, entry.attempt - 1)), 0.25) * (tg.soft ? 2 : 1))
      q.store.push(entry)
      kickAt(c, entry.avail)
      dispatch(c)
      return
    }
    if (c.kind === 'aggregator' || c.kind === 'system') {
      if (outcome === 'ack') return
      if (tg.attempt < 3) {
        retries++
        at(now + 120 * Math.pow(2, tg.attempt), () => sendTracked(c, tg.edge, { ...tg.msg, hooks: [] }, tg.attempt + 1))
      } else dropMsg(tg.msg, 'exhausted', c.id)
    }
  }

  const sendTracked = (c: NodeDef, e: EdgeDef, m: Msg, attempt: number) => {
    const t = openTag(c.id, m, e, attempt)
    deliver(c.id, e, t)
  }

  const deliver = (from: string, e: EdgeDef, m: Msg) => {
    stats[from].sent++
    rec(m)
    const lat = Math.max(0.5, r.jitter(e.lat, 0.2))
    const t1 = now + lat
    if (r.chance(Math.min(1, e.loss + lossExtra(e, now)))) {
      hop(m, from, e.to, now, t1, 'msg', 'lost')
      dropMsg(m, 'link', e.id.includes('>') ? e.from : from)
      return
    }
    hop(m, from, e.to, now, t1, 'msg', 'ok')
    at(t1, () => arrive(e.to, m, e))
    if (e.dup > 0 && r.chance(e.dup)) {
      const d = { ...m, hooks: [] }
      hop(d, from, e.to, now, t1 + 2, 'msg', 'dup')
      at(t1 + 2, () => arrive(e.to, d, e))
    }
  }

  const refuse = (node: NodeDef, m: Msg, e: EdgeDef, reason: DropReason) => {
    if (m.tag !== null) {
      terminal(m, 'nack', node.id)
      return
    }
    dropMsg(m, reason, node.id)
    void e
  }

  const forward = (node: NodeDef, m: Msg, delay: number) => {
    const es = outs.get(node.id)!
    if (!es.length) {
      rec(m)
      terminal(m, 'perm', node.id)
      return
    }
    const send = (e: EdgeDef, mm: Msg, i: number) => {
      at(now + delay, () => deliverOnward(node, e, mm, i))
    }
    if (es.length === 1) {
      send(es[0], m, -1)
      return
    }
    if (m.tag !== null) {
      const tg = tags.get(m.tag)
      if (tg) tg.remaining += es.length - 1
    }
    es.forEach((e, i) => {
      const c: Msg = { ...m, key: `${m.key}~${i + 1}`, hooks: m.hooks.slice() }
      rec(m).absorbed = true
      send(e, c, i)
    })
  }

  const deliverOnward = (node: NodeDef, e: EdgeDef, m: Msg, _i: number) => {
    void _i
    if (e.mode === 'fire' && m.tag !== null) {
      const tg = tags.get(m.tag)
      const mm: Msg = { ...m }
      if (tg && !tg.settled) terminal(mm, 'ack', node.id)
      deliver(node.id, e, { ...m, tag: null })
      return
    }
    deliver(node.id, e, m)
  }

  const arrive = (id: string, m: Msg, e: EdgeDef) => {
    const node = nodes.get(id)
    if (!node) return
    const st = stats[id]
    st.received++
    if (node.kind !== 'dlq' && isDown(id, now)) {
      hop(m, e.from, id, now, now, 'nack', 'refused')
      refuse(node, m, e, 'receiver-down')
      return
    }
    switch (node.kind) {
      case 'system':
        return onSystem(node, m)
      case 'queue':
        return onQueue(node, m)
      case 'dlq':
        return onDlq(node, m)
      case 'router':
        return onRouter(node, m)
      case 'topic':
        rec(m).absorbed = outs.get(id)!.length > 1 || rec(m).absorbed
        return forward(node, m, 1)
      case 'splitter':
        return onSplit(node, m)
      case 'aggregator':
        return onAgg(node, m)
      case 'translator':
        st.processed++
        return forward(node, { ...m, fmt: String(node.cfg.to) as Fmt }, num(node.cfg.cost, 6) * slow(id, now))
      case 'enricher': {
        st.processed++
        const vip = hash(m.payload.customer) % 100 < 30
        return forward(node, { ...m, payload: { ...m.payload, vip } }, num(node.cfg.cost, 8) * slow(id, now))
      }
      case 'filter': {
        if (evalWhen(String(node.cfg.when), m.payload)) {
          st.processed++
          return forward(node, m, 1)
        }
        rec(m).filtered = true
        st.dropped++
        terminal(m, 'ack', id)
        return
      }
      case 'idem':
        return onIdem(node, m)
      case 'breaker':
        return onBreaker(node, m)
      default:
        return
    }
  }

  const onSystem = (node: NodeDef, m: Msg) => {
    const s = sys.get(node.id)!
    const accepts = String(node.cfg.accepts)
    if (accepts !== 'any' && accepts !== m.fmt) {
      say(node.id, `قالب ${m.fmt.toUpperCase()} را نمی‌فهمم، فقط ${accepts.toUpperCase()}`, 'bad')
      terminal(m, 'perm', node.id)
      stats[node.id].dropped++
      return
    }
    const c = num(node.cfg.c, 4)
    if (s.busy >= c) {
      if (s.waiting.length >= num(node.cfg.inbox, 30)) {
        if (m.tag !== null) terminal(m, 'nack', node.id, true)
        else dropMsg(m, 'inbox', node.id)
        return
      }
      s.waiting.push({ msg: m, t: now })
      stats[node.id].maxDepth = Math.max(stats[node.id].maxDepth, s.waiting.length)
      return
    }
    startService(node, s, m)
  }

  const startService = (node: NodeDef, s: SysState, m: Msg) => {
    s.busy++
    const start = now
    const mean = num(node.cfg.ms, 40) * slow(node.id, now)
    const dur = Math.max(1, r.jitter(mean, 0.35))
    at(now + dur, () => {
      s.busy--
      stats[node.id].busyMs += dur
      if (downDuring(node.id, start, now)) {
        dropMsg(m, 'crash', node.id)
      } else if (m.payload.bad) {
        terminal(m, 'perm', node.id)
      } else if (r.chance(num(node.cfg.err, 0))) {
        terminal(m, 'nack', node.id)
      } else {
        const k = rec(m)
        k.processed[node.id] = (k.processed[node.id] ?? 0) + 1
        stats[node.id].processed++
        effects++
        if (k.processed[node.id] === 2) {
          dupCount++
          dupByNode[node.id] = (dupByNode[node.id] ?? 0) + 1
          say(node.id, `پیام ${m.key} بار دوم اجرا شد، اثر تکراری`, 'bad')
        }
        if (k.firstDone < 0) {
          k.firstDone = now
          doneCount++
          latencies.push(now - k.born)
          lastDone = Math.max(lastDone, now)
        }
        terminal(m, 'ack', node.id)
        const es = outs.get(node.id)!
        es.forEach((e, i) => {
          const fm: Msg = { ...m, key: `${m.key}>${es.length > 1 ? i + 1 : ''}`, tag: null, hooks: [], attempt: 0 }
          rec(fm)
          at(now + 1, () => {
            if (e.mode === 'sync') sendTracked(node, e, fm, 0)
            else deliver(node.id, e, fm)
          })
        })
      }
      const nx = s.waiting.shift()
      if (nx) startService(node, s, nx.msg)
    })
  }

  const onQueue = (node: NodeDef, m: Msg) => {
    const q = qs.get(node.id)!
    const cap = num(node.cfg.capacity, 5000)
    const depth = q.store.length + q.pending.size
    if (depth >= cap) {
      if (m.tag !== null) terminal(m, 'nack', node.id, true)
      else dropMsg(m, 'overflow', node.id)
      return
    }
    const kept: Msg = { ...m, tag: null, hooks: [] }
    q.store.push({ msg: kept, attempt: 0, avail: now })
    stats[node.id].maxDepth = Math.max(stats[node.id].maxDepth, q.store.length + q.pending.size)
    stats[node.id].processed++
    terminal(m, 'ack', node.id)
    dispatch(node)
  }

  const kickAt = (node: NodeDef, t: number) => {
    const q = qs.get(node.id)!
    if (q.kick >= now && q.kick <= t) return
    q.kick = t
    at(t, () => dispatch(node))
  }

  const deadEdge = (node: NodeDef) => outs.get(node.id)!.find((e) => nodes.get(e.to)?.kind === 'dlq')

  const toDead = (node: NodeDef, entry: QEntry, why: string) => {
    const de = deadEdge(node)
    const m = entry.msg
    if (!de) {
      dropMsg(m, 'exhausted', node.id)
      return
    }
    say(node.id, `پیام ${m.key} به صف مرده رفت: ${why}`, 'warn')
    deliver(node.id, de, { ...m, tag: null, hooks: [] })
  }

  const dispatch = (node: NodeDef) => {
    const q = qs.get(node.id)!
    if (isDown(node.id, now)) return
    const consumers = outs.get(node.id)!.filter((e) => nodes.get(e.to)?.kind !== 'dlq')
    if (!consumers.length) return
    const pre = num(node.cfg.prefetch, 4)
    for (;;) {
      const idx = q.store.findIndex((x) => x.avail <= now)
      if (idx < 0) {
        const nxt = q.store.reduce((a, x) => Math.min(a, x.avail), Infinity)
        if (isFinite(nxt)) kickAt(node, nxt)
        return
      }
      let best: EdgeDef | null = null
      for (let k = 0; k < consumers.length; k++) {
        const e = consumers[(q.rr + k) % consumers.length]
        const f = q.inflight.get(e.id) ?? 0
        if (f < pre && (!best || f < (q.inflight.get(best.id) ?? 0))) best = e
      }
      if (!best) return
      q.rr++
      const [entry] = q.store.splice(idx, 1)
      q.inflight.set(best.id, (q.inflight.get(best.id) ?? 0) + 1)
      const out = openTag(node.id, entry.msg, best, entry.attempt, entry)
      q.pending.set(out.tag!, entry)
      deliver(node.id, best, out)
    }
  }

  const onDlq = (node: NodeDef, m: Msg) => {
    const k = rec(m)
    k.dlq = true
    dlqCount++
    dlqs.get(node.id)!.push(m)
    stats[node.id].processed++
    stats[node.id].maxDepth = dlqs.get(node.id)!.length
    terminal(m, 'ack', node.id)
  }

  const onRouter = (node: NodeDef, m: Msg) => {
    const es = outs.get(node.id)!
    const hit = es.find((e) => !isElse(e) && evalWhen(e.when, m.payload)) ?? es.find((e) => isElse(e))
    stats[node.id].processed++
    if (!hit) {
      dropMsg(m, 'no-route', node.id)
      terminal(m, 'perm', node.id)
      return
    }
    at(now + 1, () => deliverOnward(node, hit, m, -1))
  }

  const onSplit = (node: NodeDef, m: Msg) => {
    const items = m.payload.items.length ? m.payload.items : [{ sku: SKUS[0], qty: 1 }]
    stats[node.id].processed++
    if (items.length === 1 && !m.payload.part) {
      forward(node, m, num(node.cfg.cost, 2))
      return
    }
    rec(m).absorbed = true
    if (m.tag !== null) {
      const tg = tags.get(m.tag)
      if (tg) tg.remaining += items.length - 1
    }
    const es = outs.get(node.id)!
    const e = es[0]
    items.forEach((it, i) => {
      const child: Msg = {
        ...m,
        key: `${m.key}.${i + 1}`,
        payload: { ...m.payload, items: [it], part: i + 1, of: items.length },
        hooks: m.hooks.slice(),
      }
      if (!e) {
        terminal(child, 'perm', node.id)
        return
      }
      at(now + num(node.cfg.cost, 2) * (i + 1), () => deliverOnward(node, e, child, i))
    })
  }

  const onAgg = (node: NodeDef, m: Msg) => {
    const bufs = aggs.get(node.id)!
    const corr = m.payload.orderId
    let b = bufs.get(corr)
    if (!b) {
      b = { parts: [], total: m.payload.of ?? 1, emitted: false, timer: false }
      bufs.set(corr, b)
    }
    stats[node.id].processed++
    rec(m).absorbed = true
    if (b.emitted || b.parts.some((p) => p.key === m.key)) {
      terminal(m, 'ack', node.id)
      return
    }
    b.parts.push(m)
    terminal(m, 'ack', node.id)
    stats[node.id].maxDepth = Math.max(stats[node.id].maxDepth, [...bufs.values()].filter((x) => !x.emitted).length)
    if (b.parts.length >= b.total) emitAgg(node, b)
    else if (!b.timer) {
      b.timer = true
      at(now + num(node.cfg.timeout, 1500), () => {
        if (!b!.emitted) emitAgg(node, b!, true)
      })
    }
  }

  const emitAgg = (node: NodeDef, b: AggBuf, partial = false) => {
    b.emitted = true
    const first = b.parts[0]
    const items = b.parts.flatMap((p) => p.payload.items)
    const born = Math.min(...b.parts.map((p) => p.born))
    const out: Msg = {
      key: `agg:${first.payload.orderId}`,
      corr: first.corr,
      fmt: first.fmt,
      payload: { ...first.payload, items, part: undefined, of: undefined },
      attempt: 0,
      tag: null,
      born,
      hooks: [],
    }
    if (partial) {
      stats[node.id].extra.partial = (stats[node.id].extra.partial ?? 0) + 1
      say(node.id, `سفارش ${first.payload.orderId} ناقص تجمیع شد (${b.parts.length} از ${b.total})`, 'warn')
    }
    const e = outs.get(node.id)![0]
    rec(out)
    if (!e) return
    at(now + num(node.cfg.cost, 2), () => {
      if (e.mode === 'sync') sendTracked(node, e, out, 0)
      else deliver(node.id, e, out)
    })
  }

  const onIdem = (node: NodeDef, m: Msg) => {
    const store = idems.get(node.id)!
    const st = store.get(m.key)
    stats[node.id].processed++
    if (st === 'done') {
      rec(m).deduped = true
      stats[node.id].extra.dedup = (stats[node.id].extra.dedup ?? 0) + 1
      say(node.id, `پیام ${m.key} تکراری بود و دور انداخته شد`, 'good')
      terminal(m, 'ack', node.id)
      return
    }
    if (st === 'inflight') {
      terminal(m, 'nack', node.id, true)
      return
    }
    store.set(m.key, 'inflight')
    const mm: Msg = { ...m, hooks: [...m.hooks, (o) => (o === 'ack' ? store.set(m.key, 'done') : store.delete(m.key))] }
    forward(node, mm, 1)
  }

  const onBreaker = (node: NodeDef, m: Msg) => {
    const b = brk.get(node.id)!
    stats[node.id].processed++
    if (b.state === 1 && now >= b.until) {
      b.state = 2
      b.probing = false
      say(node.id, 'قطع‌کن نیمه‌باز شد و یک پیام آزمایشی می‌فرستد', 'info')
    }
    if (b.state === 1 || (b.state === 2 && b.probing)) {
      stats[node.id].extra.fast = (stats[node.id].extra.fast ?? 0) + 1
      terminal(m, 'nack', node.id, true)
      return
    }
    if (b.state === 2) b.probing = true
    const thr = num(node.cfg.threshold, 4)
    const cool = num(node.cfg.cooldown, 1500)
    const mm: Msg = {
      ...m,
      hooks: [
        ...m.hooks,
        (o) => {
          if (o === 'ack') {
            if (b.state === 2) say(node.id, 'قطع‌کن بسته شد، سیستم سالم است', 'good')
            b.fails = 0
            b.state = 0
            b.probing = false
            return
          }
          b.fails++
          if (b.state === 2 || b.fails >= thr) {
            if (b.state !== 1) {
              stats[node.id].extra.opens = (stats[node.id].extra.opens ?? 0) + 1
              say(node.id, 'قطع‌کن مدار باز شد، فشار از روی سیستم خراب برداشته شد', 'warn')
            }
            b.state = 1
            b.until = now + cool
            b.probing = false
          }
        },
      ],
    }
    forward(node, mm, 1)
  }

  const sendTrackedOrFire = (n: NodeDef, e: EdgeDef, m: Msg) => {
    if (e.mode === 'sync') {
      const s = srcs.get(n.id)!
      if (s.inflight >= num(n.cfg.window, 12)) {
        const k = rec(m)
        k.rejected = true
        rejCount++
        say(n.id, `سفارش ${m.payload.orderId} رد شد: ظرفیت درخواست‌های منتظر پر است`, 'warn')
        return
      }
      s.inflight++
      sendTracked(n, e, m, 0)
    } else deliver(n.id, e, m)
  }

  let emitEnd = 0
  let seq = 0
  for (const n of graph.nodes.filter((x) => x.kind === 'source')) {
    const count = Math.round(num(n.cfg.count, 100))
    const rate = Math.max(0.1, num(n.cfg.rate, 20))
    const burst = Math.min(1, Math.max(0, num(n.cfg.burst, 0)))
    const gap = 1000 / rate
    let t = 50
    const nBurst = Math.floor(count * burst)
    for (let i = 0; i < count; i++) {
      if (i < nBurst) t = 50 + (i / Math.max(1, nBurst)) * 150
      else if (i === nBurst) t = Math.max(t, 400)
      else t += r.jitter(gap, 0.5)
      const at0 = t
      const idx = ++seq
      const poison = r.chance(num(n.cfg.poison, 0))
      const ic = num(n.cfg.items, 1) <= 1 ? 1 : 2 + r.int(Math.max(1, num(n.cfg.items, 1) - 1))
      const payload: Payload = {
        orderId: `ORD-${String(idx).padStart(4, '0')}`,
        customer: r.pick(CUSTOMERS),
        amount: Math.round(r.range(50, 3000)) * 1000,
        region: r.pick(REGIONS),
        type: 'order',
        items: Array.from({ length: ic }, (_, j) => ({ sku: SKUS[(idx + j) % SKUS.length], qty: 1 + r.int(4) })),
        bad: poison || undefined,
      }
      const fmt = String(n.cfg.fmt) as Fmt
      emitEnd = Math.max(emitEnd, at0)
      at(at0, () => {
        const es = outs.get(n.id)!
        firstBorn = Math.min(firstBorn, now)
        const base: Msg = { key: payload.orderId, corr: payload.orderId, fmt, payload, attempt: 0, tag: null, born: now, hooks: [] }
        if (!es.length) {
          rec(base)
          return
        }
        es.forEach((e, j) => {
          const m = es.length > 1 ? { ...base, key: `${base.key}#${j + 1}` } : base
          rec(m)
          sendTrackedOrFire(n, e, m)
        })
      })
    }
  }

  const sampleEvery = opts.sample ?? 100
  const lastFault = faults.reduce((a, f) => Math.max(a, f.t1), 0)
  const hardEnd = Math.max(emitEnd, lastFault) + (opts.tail ?? 20000)
  for (const f of faults) {
    if (f.kind === 'restart' && f.node) {
      at(f.t0, () => {
        const node = nodes.get(f.node!)
        if (!node) return
        say(node.id, 'راه‌اندازی مجدد', 'warn')
        if (node.kind === 'queue') {
          const q = qs.get(node.id)!
          if (!node.cfg.durable) {
            q.epoch++
            for (const en of q.store) dropMsg(en.msg, 'restart', node.id)
            for (const en of q.pending.values()) dropMsg(en.msg, 'restart', node.id)
            q.store = []
            q.pending.clear()
            q.inflight.clear()
          }
        }
        if (node.kind === 'system') {
          const s = sys.get(node.id)!
          for (const w of s.waiting) dropMsg(w.msg, 'crash', node.id)
          s.waiting = []
        }
        if (node.kind === 'aggregator') aggs.get(node.id)!.clear()
        if (node.kind === 'idem' && !node.cfg.durable) idems.get(node.id)!.clear()
      })
    }
    if (f.kind === 'down' && f.node) {
      at(f.t0, () => say(f.node!, 'از کار افتاد', 'bad'))
      at(f.t1, () => {
        say(f.node!, 'دوباره برقرار شد', 'good')
        for (const n of graph.nodes) if (n.kind === 'queue') dispatch(n)
      })
    }
    if (f.kind === 'slow' && f.node) at(f.t0, () => say(f.node!, `کند شد (×${f.factor})`, 'warn'))
    if (f.kind === 'lossy' && f.edge) at(f.t0, () => say(f.edge!.split('>')[0], `گم‌شدن بسته روی لینک ${Math.round(f.factor * 100)}٪`, 'warn'))
  }

  const takeSample = (t: number) => {
    const depth: Record<string, number> = {}
    const busy: Record<string, number> = {}
    const down: Record<string, number> = {}
    const breaker: Record<string, number> = {}
    for (const n of graph.nodes) {
      if (isDown(n.id, t)) down[n.id] = 1
      if (n.kind === 'queue') {
        const q = qs.get(n.id)!
        depth[n.id] = q.store.length + q.pending.size
        busy[n.id] = q.pending.size
        stats[n.id].maxDepth = Math.max(stats[n.id].maxDepth, depth[n.id])
      } else if (n.kind === 'system') {
        const s = sys.get(n.id)!
        depth[n.id] = s.waiting.length
        busy[n.id] = s.busy / Math.max(1, num(n.cfg.c, 4))
      } else if (n.kind === 'dlq') {
        depth[n.id] = dlqs.get(n.id)!.length
      } else if (n.kind === 'aggregator') {
        depth[n.id] = [...aggs.get(n.id)!.values()].filter((x) => !x.emitted).length
      } else if (n.kind === 'source') {
        const s = srcs.get(n.id)!
        busy[n.id] = s.inflight / Math.max(1, num(n.cfg.window, 12))
      } else if (n.kind === 'breaker') breaker[n.id] = brk.get(n.id)!.state
    }
    samples.push({ t, depth, busy, down, breaker, done: doneCount, lost: dropEvents, dup: dupCount, rejected: rejCount, dlq: dlqCount })
  }

  let sampleT = 0
  const sampleTick = () => {
    if (!lean) takeSample(sampleT)
    sampleT += sampleEvery
    if (sampleT <= hardEnd) heap.push(sampleT, sampleTick)
  }
  heap.push(0, sampleTick)

  let endT = 0
  for (;;) {
    const ev = heap.pop()
    if (!ev) break
    now = ev.t
    if (now > hardEnd) break
    ev.v()
    endT = now
    if (real === 0 && now >= Math.max(emitEnd, lastFault)) break
  }
  if (!lean) {
    takeSample(Math.ceil(endT / sampleEvery) * sampleEvery + sampleEvery)
  }

  const verdicts: Record<string, Verdict> = {}
  const dupKeys: string[] = []
  const lostKeys: string[] = []
  let delivered = 0
  let lost = 0
  let rejected = 0
  let dlqN = 0
  let filtered = 0
  let deduped = 0
  let created = 0
  for (const k of Object.values(keys)) {
    if (k.absorbed) continue
    created++
    const done = Object.keys(k.processed).length > 0
    if (done) delivered++
    if (k.dlq) dlqN++
    if (k.filtered) filtered++
    if (k.deduped) deduped++
    let v: Verdict
    if (done || k.dlq || k.filtered || k.deduped) v = 'ok'
    else if (k.rejected) v = 'rejected'
    else v = 'lost'
    verdicts[k.key] = v
    if (v === 'lost') {
      lost++
      lostKeys.push(k.key)
    }
    if (v === 'rejected') rejected++
    if (Object.values(k.processed).some((c) => c > 1)) dupKeys.push(k.key)
  }
  for (const n of graph.nodes) {
    const st = stats[n.id]
    if (n.kind === 'system') st.util = Math.min(1, st.busyMs / Math.max(1, num(n.cfg.c, 4) * Math.max(1, endT)))
  }
  latencies.sort((a, b) => a - b)
  const span = Math.max(1, lastDone - (isFinite(firstBorn) ? firstBorn : 0))
  return {
    graph,
    seed: opts.seed,
    faults,
    hops,
    keys,
    nodes: stats,
    samples,
    log,
    totals: {
      created,
      delivered,
      lost,
      duplicated: dupKeys.length,
      dlq: dlqN,
      rejected,
      filtered,
      deduped,
      retries,
      p50: percentile(latencies, 0.5),
      p95: percentile(latencies, 0.95),
      p99: percentile(latencies, 0.99),
      throughput: (delivered / span) * 1000,
      end: endT,
      effects,
    },
    verdicts,
    dupKeys,
    lostKeys,
    dropReasons,
    dropByNode,
    dupByNode,
    end: endT,
  }
}
