export function weakDevice(): boolean {
  const n = navigator as Navigator & { deviceMemory?: number }
  return (n.hardwareConcurrency || 8) <= 4 || (n.deviceMemory ?? 8) <= 4
}

export class Governor {
  pr: number
  private avg = 16
  private n = 0
  private cool = 0

  constructor(
    private max: number,
    private min = 0.7,
  ) {
    this.pr = max
  }

  get starved() {
    return this.pr <= this.min && this.avg > 30
  }

  tick(dtMs: number): number | null {
    if (dtMs > 250) return null
    this.avg += (dtMs - this.avg) * 0.08
    this.n++
    if (this.cool > 0) {
      this.cool--
      return null
    }
    if (this.n < 24) return null
    this.n = 0
    if (this.avg > 26 && this.pr > this.min) {
      this.pr = Math.max(this.min, +(this.pr - 0.25).toFixed(2))
      this.cool = 60
      return this.pr
    }
    if (this.avg < 14.5 && this.pr < this.max) {
      this.pr = Math.min(this.max, +(this.pr + 0.25).toFixed(2))
      this.cool = 90
      return this.pr
    }
    return null
  }
}
