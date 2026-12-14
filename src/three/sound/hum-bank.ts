import type { AudioBus } from './bus'
import type { Hum, HumNode } from './types'

export class HumBank {
  private hums = new Map<string, Hum>()

  constructor(private bus: AudioBus) {}

  private create(n: HumNode): Hum {
    const ctx = this.bus.ctx
    const osc = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const gain = ctx.createGain()
    const lp = ctx.createBiquadFilter()
    const pan = this.bus.panner(n.pos)
    osc.type = 'sawtooth'
    osc2.type = 'sine'
    lp.type = 'lowpass'
    lp.frequency.value = 380
    gain.gain.value = 0
    osc.connect(lp)
    osc2.connect(lp)
    lp.connect(gain)
    this.bus.route(gain, pan)
    const base = 52 + (this.hums.size % 7) * 7
    osc.frequency.value = base
    osc2.frequency.value = base * 2.01
    osc.start()
    osc2.start()
    return { osc, osc2, gain, lp, pan }
  }

  set(list: HumNode[]) {
    const seen = new Set<string>()
    const t = this.bus.ctx.currentTime
    for (const n of list.slice(0, 14)) {
      seen.add(n.id)
      let h = this.hums.get(n.id)
      if (!h) {
        h = this.create(n)
        this.hums.set(n.id, h)
      }
      const g = n.down ? 0 : 0.012 + Math.min(1, n.load) * 0.05
      h.gain.gain.setTargetAtTime(g, t, 0.15)
      h.lp.frequency.setTargetAtTime(260 + Math.min(1, n.load) * 900, t, 0.2)
      h.osc.frequency.setTargetAtTime(h.osc.frequency.value, t, 0.2)
      h.pan.positionX.setTargetAtTime(n.pos.x, t, 0.05)
      h.pan.positionY.setTargetAtTime(n.pos.y, t, 0.05)
      h.pan.positionZ.setTargetAtTime(n.pos.z, t, 0.05)
    }
    for (const [id, h] of this.hums) {
      if (seen.has(id)) continue
      this.drop(h)
      this.hums.delete(id)
    }
  }

  silence() {
    for (const h of this.hums.values()) h.gain.gain.setTargetAtTime(0, this.bus.ctx.currentTime, 0.05)
  }

  private drop(h: Hum) {
    h.osc.stop()
    h.osc2.stop()
    h.gain.disconnect()
    h.pan.disconnect()
  }

  dispose() {
    for (const h of this.hums.values()) this.drop(h)
    this.hums.clear()
  }
}
