import type { Graph } from '../types'
import { normalize } from './normalize'

const ALIAS: Record<string, string[]> = {
  erp: ['erp', 'مالی', 'سیستم مالی'],
  inv: ['انبار'],
  bill: ['فاکتور', 'صدور'],
  main: ['mainframe', 'مین فریم', 'مین‌فریم', 'قدیمی', 'رزرو mainframe'],
  vip: ['vip', 'ویژه'],
  lab: ['آزمایشگاه'],
  ph: ['داروخانه'],
  fin: ['مالی'],
  ship: ['ارسال'],
  shop: ['فروشگاه'],
  q: ['صف'],
}

export function findNode(g: Graph, text: string): string | null {
  const t = normalize(text)
  let best: { id: string; score: number } | null = null
  for (const n of g.nodes) {
    const lab = normalize(n.label)
    let score = 0
    if (t.includes(lab)) score = 10 + lab.length
    for (const w of lab.split(' ')) if (w.length > 2 && t.includes(w)) score = Math.max(score, w.length)
    for (const a of ALIAS[n.id] ?? [])
      if (t.includes(normalize(a))) score = Math.max(score, normalize(a).length + 1)
    if (t.includes(n.id) && n.id.length > 2) score = Math.max(score, 5)
    if (score > 0 && (!best || score > best.score)) best = { id: n.id, score }
  }
  return best ? best.id : null
}

export function numbers(t: string) {
  return (t.match(/\d+(\.\d+)?/g) ?? []).map(Number)
}
