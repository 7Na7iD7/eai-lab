import type { Fault, Graph, LogEvent, RunResult } from '../engine/types'

export type CueKind =
  | 'deliver'
  | 'lost'
  | 'dup'
  | 'refused'
  | 'ack'
  | 'nack'
  | 'down'
  | 'up'
  | 'dlq'
  | 'retry'

export interface Cue {
  t: number
  kind: CueKind
  node: string
  from?: string
  key?: string
}

export function buildCues(r: RunResult): Cue[] {
  const out: Cue[] = []
  for (const h of r.hops) {
    if (h.kind === 'ack') {
      out.push({ t: h.t1, kind: 'ack', node: h.to, from: h.from, key: h.key })
      continue
    }
    if (h.kind === 'nack') {
      out.push({ t: h.t1, kind: 'nack', node: h.to, from: h.from, key: h.key })
      continue
    }
    if (h.status === 'lost') out.push({ t: h.t1, kind: 'lost', node: h.to, from: h.from, key: h.key })
    else if (h.status === 'refused')
      out.push({ t: h.t1, kind: 'refused', node: h.to, from: h.from, key: h.key })
    else if (h.status === 'dup') out.push({ t: h.t1, kind: 'dup', node: h.to, from: h.from, key: h.key })
    else out.push({ t: h.t1, kind: 'deliver', node: h.to, from: h.from, key: h.key })
    if (h.attempt > 1) out.push({ t: h.t0, kind: 'retry', node: h.from, key: h.key })
  }
  for (const f of r.faults) {
    if (f.kind === 'down' || f.kind === 'restart') {
      const id = f.node ?? ''
      if (!id) continue
      out.push({ t: f.t0, kind: 'down', node: id })
      out.push({ t: f.t1, kind: 'up', node: id })
    }
  }
  for (const l of r.log) {
    if (/dlq|مرده/i.test(l.text) && l.level !== 'info') out.push({ t: l.t, kind: 'dlq', node: l.node })
  }
  out.sort((a, b) => a.t - b.t)
  return out
}

export function cuesBetween(cues: Cue[], a: number, b: number): Cue[] {
  if (!cues.length || b <= a) return []
  let lo = 0
  let hi = cues.length
  while (lo < hi) {
    const m = (lo + hi) >> 1
    if (cues[m].t <= a) lo = m + 1
    else hi = m
  }
  const res: Cue[] = []
  for (let i = lo; i < cues.length && cues[i].t <= b; i++) res.push(cues[i])
  return res
}

export interface StoryStep {
  t: number
  title: string
  text: string
  node: string | null
  level: 'info' | 'warn' | 'bad' | 'good'
}

function labelOf(g: Graph, id: string | undefined): string {
  if (!id) return ''
  return g.nodes.find((n) => n.id === id)?.label ?? id
}

function faultText(f: Fault, g: Graph): string {
  const who = labelOf(g, f.node)
  if (f.kind === 'down')
    return `${who} از کار می‌افتد. پیام‌هایی که به آن می‌رسند یا منتظر می‌مانند یا گم می‌شوند.`
  if (f.kind === 'restart') return `${who} ناگهان راه‌اندازی مجدد می‌شود و حافظه‌ی ناپایدارش پاک می‌شود.`
  if (f.kind === 'slow') return `${who} کند می‌شود و صف جلوی آن بزرگ می‌شود.`
  return `لینک دچار خطای تصادفی می‌شود.`
}

export function buildStory(r: RunResult): StoryStep[] {
  const g = r.graph
  const steps: StoryStep[] = []
  const first = r.hops.find((h) => h.kind === 'msg')
  const src = first?.from ?? g.nodes[0]?.id ?? null
  steps.push({
    t: 0,
    title: 'شروع',
    text: `${r.totals.created} پیام از ${labelOf(g, src ?? undefined)} وارد شبکه می‌شود. هر نقطه‌ی رنگی یک پیام است.`,
    node: src,
    level: 'info',
  })
  const faults = [...r.faults].filter((f) => f.node).sort((a, b) => a.t0 - b.t0)
  for (const f of faults.slice(0, 2)) {
    steps.push({ t: f.t0, title: 'خرابی', text: faultText(f, g), node: f.node ?? null, level: 'bad' })
  }
  const firstLost = r.hops.find((h) => h.kind === 'msg' && h.status === 'lost')
  if (firstLost) {
    steps.push({
      t: firstLost.t1,
      title: 'اولین پیام گم‌شده',
      text: `پیام ${firstLost.key} به ${labelOf(g, firstLost.to)} نمی‌رسد. اگر ثبت دوام‌پذیر نباشد، برای همیشه از دست می‌رود.`,
      node: firstLost.to,
      level: 'bad',
    })
  }
  const firstDup = r.hops.find((h) => h.kind === 'msg' && h.status === 'dup')
  if (firstDup) {
    steps.push({
      t: firstDup.t1,
      title: 'پیام تکراری',
      text: `${labelOf(g, firstDup.to)} همان پیام را دوباره می‌گیرد. گیرنده‌ی یکتا (Idempotent) جلوی اثر دوم را می‌گیرد.`,
      node: firstDup.to,
      level: 'warn',
    })
  }
  const dl: LogEvent | undefined = r.log.find((l) => /dlq|مرده/i.test(l.text) && l.level !== 'info')
  if (dl) steps.push({ t: dl.t, title: 'صف پیام مرده', text: dl.text, node: dl.node, level: 'warn' })
  const tt = r.totals
  steps.push({
    t: Math.max(r.end * 0.92, 1),
    title: 'نتیجه',
    text: `${tt.delivered} پیام تحویل شد، ${tt.lost} گم شد، ${tt.duplicated} تکراری و ${tt.rejected} رد شد. تأخیر p95 برابر ${Math.round(tt.p95)} میلی‌ثانیه.`,
    node: null,
    level: tt.lost > 0 ? 'bad' : 'good',
  })
  steps.sort((a, b) => a.t - b.t)
  return steps
}

export function stepAt(steps: StoryStep[], t: number): number {
  let k = -1
  for (let i = 0; i < steps.length; i++) if (steps[i].t <= t) k = i
  return k
}
