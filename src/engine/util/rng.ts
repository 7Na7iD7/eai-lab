export function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    range: (lo: number, hi: number) => lo + (hi - lo) * next(),
    int: (n: number) => Math.floor(next() * n),
    chance: (p: number) => next() < p,
    jitter: (v: number, f: number) => v * (1 + (next() * 2 - 1) * f),
    exp: (mean: number) => -Math.log(1 - next()) * mean,
    pick: <T>(a: T[]) => a[Math.floor(next() * a.length)],
  }
}

export type Rng = ReturnType<typeof rng>
