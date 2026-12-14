export function levelFromDepth(depth: number, cap: number): number {
  if (depth <= 0) return 0
  return Math.min(cap, Math.max(1, Math.ceil(depth > cap ? cap : depth)))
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
