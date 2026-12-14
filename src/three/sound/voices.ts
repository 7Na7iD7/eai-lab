import type { V3 } from '../math'
import type { AudioBus } from './bus'
import { noiseBuf } from './audio-buffers'

export class Voices {
  private noise: AudioBuffer

  constructor(private bus: AudioBus) {
    this.noise = noiseBuf(bus.ctx, 0.6)
  }

  tone(freq: number, dur: number, type: OscillatorType, gain: number, p: V3, slide = 0, delay = 0) {
    const ctx = this.bus.ctx
    const t = ctx.currentTime + delay
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g)
    const pan = this.bus.panner(p)
    this.bus.route(g, pan)
    o.start(t)
    o.stop(t + dur + 0.05)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
      pan.disconnect()
    }
  }

  crash(p: V3, gain: number, dur: number, f0: number, f1: number) {
    const ctx = this.bus.ctx
    const t = ctx.currentTime
    const s = ctx.createBufferSource()
    s.buffer = this.noise
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 1.2
    bp.frequency.setValueAtTime(f0, t)
    bp.frequency.exponentialRampToValueAtTime(f1, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(bp)
    bp.connect(g)
    const pan = this.bus.panner(p)
    this.bus.route(g, pan)
    s.start(t)
    s.stop(t + dur + 0.05)
    s.onended = () => {
      s.disconnect()
      bp.disconnect()
      g.disconnect()
      pan.disconnect()
    }
  }
}
