import type { Finding, Graph, RunResult } from './types'
import { inEdges, insertOnEdge, makeEdge, makeNode, nodeOf, outEdges, clone } from './util'

function addQueueOn(edgeId: string) {
  return (g: Graph) => insertOnEdge(g, edgeId, makeNode('queue', 'صف پایدار', 0, 0, { durable: true, attempts: 20, vis: 600, backoff: 120 }))
}

function addIdemOn(edgeId: string) {
  return (g: Graph) => insertOnEdge(g, edgeId, makeNode('idem', 'حذف تکراری', 0, 0))
}

function addDlqTo(queueId: string) {
  return (g: Graph) => {
    const out = clone(g)
    const q = nodeOf(out, queueId)
    if (!q) return out
    const d = makeNode('dlq', 'صف مرده', q.x, Math.min(520, q.y + 180))
    out.nodes.push(d)
    out.edges.push(makeEdge(queueId, d.id, { mode: 'fire', lat: 3 }))
    return out
  }
}

function setDurable(queueId: string) {
  return (g: Graph) => {
    const out = clone(g)
    const q = nodeOf(out, queueId)
    if (q) q.cfg.durable = true
    return out
  }
}

function addBreakerOn(edgeId: string) {
  return (g: Graph) => insertOnEdge(g, edgeId, makeNode('breaker', 'قطع‌کن مدار', 0, 0))
}

function addTranslatorOn(edgeId: string, to: string) {
  return (g: Graph) => insertOnEdge(g, edgeId, makeNode('translator', `مترجم به ${to.toUpperCase()}`, 0, 0, { to }))
}

export function diagnose(r: RunResult): Finding[] {
  const g = r.graph
  const t = r.totals
  const out: Finding[] = []
  const label = (id: string) => nodeOf(g, id)?.label ?? id
  const used = new Set<string>()

  for (const [nid, reasons] of Object.entries(r.dropByNode)) {
    const node = nodeOf(g, nid)
    if (!node) continue
    for (const [reason, count] of Object.entries(reasons)) {
      if (!count) continue
      if (reason === 'receiver-down') {
        const ie = inEdges(g, nid).find((e) => e.mode === 'fire') ?? inEdges(g, nid)[0]
        out.push({
          id: `rd-${nid}`,
          level: 'bad',
          title: `${count} پیام هنگام خاموشی «${label(nid)}» بی‌صدا گم شد`,
          why: 'ارتباط ناپایدار است: پیام جایی ذخیره نمی‌شود و فرستنده تأیید دریافت نمی‌خواهد. باید پیام تا تأیید گیرنده در یک صف پایدار بماند.',
          fix: ie && !used.has(ie.id) ? { label: `افزودن صف پایدار قبل از «${label(nid)}»`, apply: addQueueOn(ie.id) } : undefined,
        })
        if (ie) used.add(ie.id)
      } else if (reason === 'restart') {
        out.push({
          id: `rs-${nid}`,
          level: 'bad',
          title: `${count} پیام با راه‌اندازی مجدد «${label(nid)}» پاک شد`,
          why: 'صف در حافظه نگه‌داری می‌شد. صف پایدار روی دیسک می‌نویسد و بعد از راه‌اندازی دوباره پیام‌ها را برمی‌گرداند.',
          fix: node.kind === 'queue' ? { label: 'پایدار کردن صف', apply: setDurable(nid) } : undefined,
        })
      } else if (reason === 'exhausted') {
        out.push({
          id: `ex-${nid}`,
          level: 'bad',
          title: `${count} پیام بعد از چند تلاش ناموفق دور ریخته شد`,
          why: 'وقتی تلاش‌ها تمام می‌شود و صف مرده‌ای نیست، پیام ناپدید می‌شود. Dead Letter Channel آن را برای بررسی نگه می‌دارد.',
          fix: node.kind === 'queue' ? { label: 'افزودن صف مرده', apply: addDlqTo(nid) } : undefined,
        })
      } else if (reason === 'link') {
        const e = g.edges.find((x) => x.from === nid && x.mode === 'fire')
        out.push({
          id: `lk-${nid}`,
          level: 'warn',
          title: `${count} بسته در شبکه گم شد`,
          why: 'گم‌شدن بسته در لینک‌های غیرقابل‌اعتماد طبیعی است. فرستنده‌ای که تأیید دریافت نمی‌خواهد از آن بی‌خبر می‌ماند.',
          fix: e && !used.has(e.id) ? { label: 'افزودن صف پایدار روی این لینک', apply: addQueueOn(e.id) } : undefined,
        })
        if (e) used.add(e.id)
      } else if (reason === 'crash') {
        out.push({
          id: `cr-${nid}`,
          level: 'warn',
          title: `${count} پردازش نیمه‌کاره در «${label(nid)}» قطع شد`,
          why: 'سیستم وسط کار خاموش شد. اگر فرستنده تأیید دریافت می‌خواست دوباره می‌فرستاد، وگرنه پیام می‌ماند و گم می‌شود.',
        })
      } else if (reason === 'overflow' || reason === 'inbox') {
        out.push({
          id: `ov-${nid}`,
          level: 'warn',
          title: `ظرفیت «${label(nid)}» پر شد و ${count} پیام رد شد`,
          why: 'ظرفیت یا زمان سرویس کم است. صف بزرگ‌تر یا مصرف‌کننده‌ی بیشتر (Competing Consumers) فشار لحظه‌ای را می‌گیرد.',
        })
      } else if (reason === 'no-route') {
        out.push({
          id: `nr-${nid}`,
          level: 'bad',
          title: `${count} پیام مسیر نداشت`,
          why: 'هیچ شرطی از مسیریاب برقرار نشد. یک مسیر پیش‌فرض (else) اضافه کن.',
        })
      }
    }
  }

  const dupNodes = Object.entries(r.dupByNode)
  for (const [nid, c] of dupNodes) {
    const ie = inEdges(g, nid)[0]
    const hasIdem = g.nodes.some((n) => n.kind === 'idem')
    out.push({
      id: `dup-${nid}`,
      level: 'bad',
      title: `${c} پیام در «${label(nid)}» دو بار اجرا شد`,
      why: 'تحویل حداقل‌یک‌بار وقتی تأیید گم یا دیر شود، پیام را دوباره می‌فرستد. گیرنده‌ای که کلید پیام را به یاد نمی‌آورد کار را دوبار انجام می‌دهد.',
      fix: ie && !hasIdem ? { label: `افزودن حذف‌کننده‌ی تکراری قبل از «${label(nid)}»`, apply: addIdemOn(ie.id) } : undefined,
    })
  }

  if (t.rejected > 0) {
    const src = g.nodes.find((n) => n.kind === 'source')
    const edges = src ? outEdges(g, src.id).filter((e) => e.mode === 'sync') : []
    const worst = edges
      .map((e) => ({ e, n: r.nodes[e.to]?.nacks ?? 0 }))
      .sort((a, b) => b.n - a.n)[0]
    out.push({
      id: 'rej',
      level: 'warn',
      title: `${t.rejected} سفارش با خطا به کاربر برگشت`,
      why: 'فرستنده همگام منتظر پاسخ می‌ماند و وقتی گیرنده خراب است ظرفیت درخواست‌های منتظرش پر می‌شود. صف، فرستنده و گیرنده را از هم جدا می‌کند.',
      fix: worst ? { label: `جداسازی با صف پایدار قبل از «${label(worst.e.to)}»`, apply: addQueueOn(worst.e.id) } : undefined,
    })
  }

  for (const n of g.nodes.filter((x) => x.kind === 'system' && x.cfg.accepts !== 'any')) {
    const st = r.nodes[n.id]
    const ie = inEdges(g, n.id)[0]
    const fixable = ie && nodeOf(g, ie.from)?.kind !== 'translator'
    if (st && st.dropped > 0 && fixable) {
      out.push({
        id: `fmt-${n.id}`,
        level: 'bad',
        title: `«${label(n.id)}» ${st.dropped} پیام را به‌خاطر قالب نامعتبر نپذیرفت`,
        why: 'سیستم فقط قالب خودش را می‌فهمد. Message Translator قالب را بدون تغییر سیستم مقصد عوض می‌کند.',
        fix: { label: `افزودن مترجم به ${String(n.cfg.accepts).toUpperCase()}`, apply: addTranslatorOn(ie.id, String(n.cfg.accepts)) },
      })
    }
  }

  if (t.dlq > 0) {
    out.push({
      id: 'dlq',
      level: 'info',
      title: `${t.dlq} پیام در صف مرده نگه‌داری شد`,
      why: 'این پیام‌ها بعد از چند تلاش ناموفق کنار گذاشته شدند. جریان اصلی ادامه یافت و می‌شود پیام‌ها را بررسی یا بعداً دوباره ارسال کرد.',
    })
  }

  const hasBreaker = g.nodes.some((n) => n.kind === 'breaker')
  if (t.retries > Math.max(40, t.created * 0.6) && !hasBreaker) {
    const q = g.nodes.find((n) => n.kind === 'queue')
    const e = q ? outEdges(g, q.id).find((x) => nodeOf(g, x.to)?.kind !== 'dlq') : undefined
    out.push({
      id: 'storm',
      level: 'warn',
      title: `${t.retries} تلاش مجدد انجام شد`,
      why: 'تلاش مجدد بی‌وقفه به سیستم در حال بهبود فشار می‌آورد. قطع‌کن مدار بعد از چند خطا باز می‌شود و به سیستم فرصت می‌دهد.',
      fix: e ? { label: 'افزودن قطع‌کن مدار', apply: addBreakerOn(e.id) } : undefined,
    })
  }

  for (const n of g.nodes.filter((x) => x.kind === 'breaker')) {
    const o = r.nodes[n.id]?.extra.opens ?? 0
    if (o > 0) {
      out.push({
        id: `brk-${n.id}`,
        level: 'good',
        title: `قطع‌کن مدار ${o} بار باز شد و ${r.nodes[n.id].extra.fast ?? 0} فراخوانی بیهوده را رد کرد`,
        why: 'بجای کوبیدن به سیستم خراب، پیام‌ها زود برگشتند و با تأخیر دوباره تلاش شدند.',
      })
    }
  }

  const partial = g.nodes.filter((n) => n.kind === 'aggregator').reduce((a, n) => a + (r.nodes[n.id]?.extra.partial ?? 0), 0)
  if (partial > 0) {
    out.push({
      id: 'partial',
      level: 'warn',
      title: `${partial} سفارش ناقص تجمیع شد`,
      why: 'بعضی اجزا تا پایان مهلت نرسیدند. مهلت تجمیع‌کننده را زیاد کن یا اجزا را از صف پایدار بگذران.',
    })
  }

  if (!out.some((f) => f.level === 'bad') && t.lost === 0 && t.duplicated === 0) {
    out.unshift({
      id: 'clean',
      level: 'good',
      title: 'هیچ پیامی گم یا تکراری نشد',
      why: `از ${t.created} پیام، ${t.delivered} پیام اثر خود را گذاشت${t.dlq ? ` و ${t.dlq} پیام در صف مرده نگه‌داری شد` : ''}.`,
    })
  }
  return out.slice(0, 8)
}
