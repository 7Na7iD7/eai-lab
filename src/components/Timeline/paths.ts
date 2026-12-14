import type { Sample } from '../../engine/types'

export interface Paths {
  done: string
  lost: string
  rej: string
  dup: string
  dlq: string
}

export function buildPaths(s: Sample[], end: number): Paths {
  const maxDone = Math.max(1, ...s.map((x) => x.done))
  const maxBad = Math.max(1, ...s.map((x) => Math.max(x.lost, x.rejected, x.dup, x.dlq)))
  const line = (f: (x: Sample) => number, mx: number) =>
    s
      .map(
        (x, i) => `${i ? 'L' : 'M'}${((x.t / end) * 1000).toFixed(1)} ${(60 - (f(x) / mx) * 52).toFixed(1)}`,
      )
      .join(' ')
  return {
    done: line((x) => x.done, maxDone),
    lost: line((x) => x.lost, maxBad),
    rej: line((x) => x.rejected, maxBad),
    dup: line((x) => x.dup, maxBad),
    dlq: line((x) => x.dlq, maxBad),
  }
}
