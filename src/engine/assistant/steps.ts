import type { Graph } from '../types'
import { SCENARIOS } from '../scenarios'
import { findNode, numbers } from './find-node'
import { normalize } from './normalize'
import { SC_WORDS } from './scenario-words'
import type { Action } from './types'

export interface Draft {
  actions: Action[]
  say: string[]
}

export function scenarioStep(t: string, d: Draft) {
  const sc = /سناریو|برو به|باز کن|نشان بده|بارگذاری/.test(t)
  if (!sc && !Object.values(SC_WORDS).some((ws) => ws.some((w) => t.includes(normalize(w))))) return
  let best: { id: string; s: number } | null = null
  for (const [id, ws] of Object.entries(SC_WORDS)) {
    const s = ws.reduce((a, w) => a + (t.includes(normalize(w)) ? w.length : 0), 0)
    if (s > 0 && (!best || s > best.s)) best = { id, s }
  }
  if (best && !/قطع|خاموش|کند/.test(t.replace('قطع کن مدار', '').replace('قطع‌کن مدار', ''))) {
    d.actions.push({ type: 'scenario', id: best.id })
    d.say.push(`سناریوی «${SCENARIOS.find((x) => x.id === best!.id)!.title}» بارگذاری شد.`)
  }
}

export function faultStep(t: string, g: Graph, d: Draft) {
  const down = /قطع|خاموش|از کار بنداز|خراب کن|بخوابون|بیفت|down/.test(t) && !/قطع کن مدار/.test(t)
  const slow = /کند|slow/.test(t)
  if (!down && !slow) return
  const node = findNode(g, t)
  const ns = numbers(t)
  if (!node) {
    d.say.push('نفهمیدم کدام سیستم را می‌گویی. نام سیستم را همان‌طور که روی بوم هست بنویس.')
    return
  }
  const t0 = (ns[0] ?? 2) * 1000
  const t1 = (ns[1] ?? (ns[0] !== undefined ? ns[0] + 3 : 5)) * 1000
  const nm = g.nodes.find((n) => n.id === node)!.label
  if (down) {
    d.actions.push({ type: 'down', node, t0, t1: Math.max(t1, t0 + 500) })
    d.say.push(`«${nm}» از ثانیه ${t0 / 1000} تا ${Math.max(t1, t0 + 500) / 1000} از کار می‌افتد.`)
  } else {
    d.actions.push({ type: 'slow', node, t0, t1: Math.max(t1, t0 + 500), factor: 4 })
    d.say.push(`«${nm}» از ثانیه ${t0 / 1000} تا ${Math.max(t1, t0 + 500) / 1000} چهار برابر کند می‌شود.`)
  }
  d.actions.push({ type: 'run' })
}

export function loadStep(t: string, d: Draft) {
  const mc = t.match(/(\d+)\s*(پیام|سفارش)/)
  if (mc) {
    d.actions.push({ type: 'count', n: Math.min(600, Math.max(5, Number(mc[1]))) })
    d.say.push(`تعداد پیام‌ها ${mc[1]} شد.`)
  }
  const mr = t.match(/نرخ\s*(\d+)|(\d+)\s*(در ثانیه|تا در ثانیه)/)
  if (mr) {
    const n = Number(mr[1] ?? mr[2])
    d.actions.push({ type: 'rate', n: Math.min(200, Math.max(1, n)) })
    d.say.push(`نرخ ارسال ${n} پیام در ثانیه شد.`)
  }
}
