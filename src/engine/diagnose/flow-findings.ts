import type { Finding, RunResult } from '../types'
import { inEdges, nodeOf, outEdges } from '../util'
import { addIdemOn, addQueueOn, addTranslatorOn } from './fixes'
import { labelOf } from './label'

export function flowFindings(r: RunResult, out: Finding[]) {
  const g = r.graph
  const t = r.totals
  const label = (id: string) => labelOf(g, id)

  const dupNodes = Object.entries(r.dupByNode)
  for (const [nid, c] of dupNodes) {
    const ie = inEdges(g, nid)[0]
    const hasIdem = g.nodes.some((n) => n.kind === 'idem')
    out.push({
      id: `dup-${nid}`,
      level: 'bad',
      title: `${c} پیام در «${label(nid)}» دو بار اجرا شد`,
      why: 'تحویل حداقل‌یک‌بار وقتی تأیید گم یا دیر شود، پیام را دوباره می‌فرستد. گیرنده‌ای که کلید پیام را به یاد نمی‌آورد کار را دوبار انجام می‌دهد.',
      fix:
        ie && !hasIdem
          ? { label: `افزودن حذف‌کننده‌ی تکراری قبل از «${label(nid)}»`, apply: addIdemOn(ie.id) }
          : undefined,
    })
  }

  if (t.rejected > 0) {
    const src = g.nodes.find((n) => n.kind === 'source')
    const edges = src ? outEdges(g, src.id).filter((e) => e.mode === 'sync') : []
    const worst = edges.map((e) => ({ e, n: r.nodes[e.to]?.nacks ?? 0 })).sort((a, b) => b.n - a.n)[0]
    out.push({
      id: 'rej',
      level: 'warn',
      title: `${t.rejected} سفارش با خطا به کاربر برگشت`,
      why: 'فرستنده همگام منتظر پاسخ می‌ماند و وقتی گیرنده خراب است ظرفیت درخواست‌های منتظرش پر می‌شود. صف، فرستنده و گیرنده را از هم جدا می‌کند.',
      fix: worst
        ? { label: `جداسازی با صف پایدار قبل از «${label(worst.e.to)}»`, apply: addQueueOn(worst.e.id) }
        : undefined,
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
        fix: {
          label: `افزودن مترجم به ${String(n.cfg.accepts).toUpperCase()}`,
          apply: addTranslatorOn(ie.id, String(n.cfg.accepts)),
        },
      })
    }
  }
}
