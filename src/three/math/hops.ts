import type { Fmt, Hop, Sample } from '../../engine/types'
import { FMT_COLOR } from './constants'
import { clamp } from './scalar'
import type { HopIndex, V3 } from './types'

export function hopProgress(h: { t0: number; t1: number }, t: number): number {
  if (h.t1 <= h.t0) return t >= h.t0 ? 1 : 0
  return clamp((t - h.t0) / (h.t1 - h.t0), 0, 1)
}

export function lostFraction(p: number): number {
  return 0.55 * clamp(p, 0, 1)
}

export function sampleIndex(samples: Sample[], t: number): number {
  if (!samples.length) return -1
  let lo = 0
  let hi = samples.length - 1
  if (t <= samples[0].t) return 0
  if (t >= samples[hi].t) return hi
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (samples[mid].t <= t) lo = mid
    else hi = mid - 1
  }
  return lo
}

export function fmtColor(f: Fmt): number {
  return FMT_COLOR[f] ?? 0xffffff
}

export function buildHopIndex(hops: Hop[]): HopIndex {
  const sorted = hops.slice().sort((a, b) => a.t0 - b.t0 || a.id - b.id)
  let maxDur = 0
  for (const h of sorted) maxDur = Math.max(maxDur, h.t1 - h.t0)
  return { sorted, maxDur }
}

export function activeHops(idx: HopIndex, t: number, pad: number): Hop[] {
  const s = idx.sorted
  let lo = 0
  let hi = s.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (s[mid].t0 <= t + pad * 0.2) lo = mid + 1
    else hi = mid
  }
  const out: Hop[] = []
  const floor = t - idx.maxDur - pad
  for (let i = lo - 1; i >= 0; i--) {
    const h = s[i]
    if (h.t0 < floor) break
    if (h.t1 + pad >= t && h.t0 - pad * 0.2 <= t) out.push(h)
  }
  return out
}

export function followPoint(
  hops: Hop[],
  t: number,
  pos: (id: string) => V3 | null,
  at: (h: Hop, u: number) => V3 | null,
): V3 | null {
  if (!hops.length) return null
  let last: Hop | null = null
  for (const h of hops) {
    if (h.t0 <= t) last = h
    else break
  }
  if (!last) return pos(hops[0].from)
  if (t <= last.t1) return at(last, hopProgress(last, t))
  return pos(last.to)
}
