export const WINDOW = 10000
export const FAIL_BLOCK_MS = 800

export class Tally {
  readonly lat: number[] = []
  readonly backlog: number[] = []
  readonly bins = Array.from({ length: 20 }, (_, i) => ({ t: (i * WINDOW) / 20, ok: 0, bad: 0 }))
  failed = 0
  blocked = 0
  blockedN = 0

  mark(t: number, ok: boolean) {
    const b =
      this.bins[Math.min(this.bins.length - 1, Math.max(0, Math.floor((t / WINDOW) * this.bins.length)))]
    if (ok) b.ok++
    else b.bad++
  }

  fail(t: number) {
    this.failed++
    this.blocked += FAIL_BLOCK_MS
    this.blockedN++
    this.mark(t, false)
  }

  succeed(t: number, done: number, block: number) {
    this.lat.push(done - t)
    this.blocked += block
    this.blockedN++
    this.mark(done, true)
  }
}
