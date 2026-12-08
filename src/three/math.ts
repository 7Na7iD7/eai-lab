import type { Fmt, Hop, Sample } from '../engine/types'

export interface V3 {
  x: number
  y: number
  z: number
}

export const SCALE = 0.06
export const ANCHOR_Y = 0.9
export const NODE_R = 1.75

export function worldPos(x: number, y: number): V3 {
  return { x: (x - 500) * SCALE, y: 0, z: (y - 280) * SCALE }
}

export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v
}

export function ease(u: number): number {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}

export function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u
}

export function bezier(a: V3, c: V3, b: V3, u: number): V3 {
  const k = 1 - u
  const w0 = k * k
  const w1 = 2 * k * u
  const w2 = u * u
  return { x: w0 * a.x + w1 * c.x + w2 * b.x, y: w0 * a.y + w1 * c.y + w2 * b.y, z: w0 * a.z + w1 * c.z + w2 * b.z }
}

export function bezierTangent(a: V3, c: V3, b: V3, u: number): V3 {
  const k = 1 - u
  const x = 2 * k * (c.x - a.x) + 2 * u * (b.x - c.x)
  const y = 2 * k * (c.y - a.y) + 2 * u * (b.y - c.y)
  const z = 2 * k * (c.z - a.z) + 2 * u * (b.z - c.z)
  const l = Math.hypot(x, y, z) || 1
  return { x: x / l, y: y / l, z: z / l }
}

export function trimEndpoints(a: V3, b: V3, r: number): [V3, V3] {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const d = Math.hypot(dx, dz)
  if (d < r * 2.2) return [{ ...a, y: ANCHOR_Y }, { ...b, y: ANCHOR_Y }]
  const ux = dx / d
  const uz = dz / d
  return [
    { x: a.x + ux * r, y: ANCHOR_Y, z: a.z + uz * r },
    { x: b.x - ux * r, y: ANCHOR_Y, z: b.z - uz * r },
  ]
}

export function edgeControl(a: V3, b: V3, lift: number, lateral: number): V3 {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const d = Math.hypot(dx, dz) || 1
  const nx = -dz / d
  const nz = dx / d
  return {
    x: (a.x + b.x) / 2 + nx * lateral,
    y: Math.max(a.y, b.y) + lift + d * 0.04,
    z: (a.z + b.z) / 2 + nz * lateral,
  }
}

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

export const FMT_COLOR: Record<Fmt, number> = {
  json: 0x4cc9f0,
  xml: 0xffb020,
  soap: 0xc77dff,
  fixed: 0xff8fab,
  csv: 0xe0e6ee,
}

export const ACK_COLOR = 0x2ee59d
export const NACK_COLOR = 0xff4d5e

export function fmtColor(f: Fmt): number {
  return FMT_COLOR[f] ?? 0xffffff
}

export interface HopIndex {
  sorted: Hop[]
  maxDur: number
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

export function levelFromDepth(depth: number, cap: number): number {
  if (depth <= 0) return 0
  return Math.min(cap, Math.max(1, Math.ceil(depth > cap ? cap : depth)))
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

export function stackSlot(i: number, cols: number, rows: number): { c: number; r: number; l: number } {
  const per = cols * rows
  const l = Math.floor(i / per)
  const k = i % per
  return { c: k % cols, r: Math.floor(k / cols), l }
}

export function seededOrder(n: number, seed: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i)
  let s = seed >>> 0 || 1
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    const j = s % (i + 1)
    const t = a[i]
    a[i] = a[j]
    a[j] = t
  }
  return a
}
