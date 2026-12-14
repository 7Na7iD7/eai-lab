export class Atmosphere {
  rainT = 0
  rainTarget = 0
  flash = 0
  private flashClock = 6

  step(dt: number) {
    this.rainT += (this.rainTarget - this.rainT) * Math.min(1, dt * 1.2)
    if (Math.abs(this.rainT - this.rainTarget) < 0.003) this.rainT = this.rainTarget
  }

  strike(dt: number): number {
    this.flashClock -= dt
    if (this.rainTarget > 0 && this.flashClock <= 0) {
      this.flash = 1
      this.flashClock = 7 + Math.random() * 10
    }
    this.flash = Math.max(0, this.flash - dt * 3.2)
    return this.flash > 0.5 ? this.flash : this.flash * 0.4
  }
}
