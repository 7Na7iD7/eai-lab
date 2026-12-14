import type { Finding, RunResult } from '../types'
import { nodeOf, outEdges } from '../util'
import { addBreakerOn } from './fixes'

export function runtimeFindings(r: RunResult, out: Finding[]) {
  const g = r.graph
  const t = r.totals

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

  const partial = g.nodes
    .filter((n) => n.kind === 'aggregator')
    .reduce((a, n) => a + (r.nodes[n.id]?.extra.partial ?? 0), 0)
  if (partial > 0) {
    out.push({
      id: 'partial',
      level: 'warn',
      title: `${partial} سفارش ناقص تجمیع شد`,
      why: 'بعضی اجزا تا پایان مهلت نرسیدند. مهلت تجمیع‌کننده را زیاد کن یا اجزا را از صف پایدار بگذران.',
    })
  }
}
