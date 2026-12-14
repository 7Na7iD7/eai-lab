import type { V3 } from '../math'
import { impulse } from './audio-buffers'

export class AudioBus {
  readonly ctx: AudioContext
  readonly master: GainNode
  readonly dry: GainNode
  readonly wet: GainNode
  private verb: ConvolverNode
  private an: AnalyserNode
  private buf: Uint8Array<ArrayBuffer>
  private budget = 0
  private lastRefill = 0
  vol = 0.6

  constructor() {
    const AC = (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext) as typeof AudioContext
    this.ctx = new AC()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.vol
    this.dry = this.ctx.createGain()
    this.wet = this.ctx.createGain()
    this.wet.gain.value = 0.28
    this.verb = this.ctx.createConvolver()
    this.verb.buffer = impulse(this.ctx, 1.4)
    this.an = this.ctx.createAnalyser()
    this.an.fftSize = 256
    this.buf = new Uint8Array(new ArrayBuffer(this.an.frequencyBinCount))
    this.dry.connect(this.master)
    this.wet.connect(this.verb)
    this.verb.connect(this.master)
    this.master.connect(this.an)
    this.an.connect(this.ctx.destination)
  }

  setVolume(v: number) {
    this.vol = v
    this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03)
  }

  level(): number {
    this.an.getByteTimeDomainData(this.buf)
    let m = 0
    for (let i = 0; i < this.buf.length; i++) m = Math.max(m, Math.abs(this.buf[i] - 128))
    return Math.min(1, m / 90)
  }

  setListener(p: V3, f: V3) {
    const l = this.ctx.listener
    const t = this.ctx.currentTime
    if (l.positionX) {
      l.positionX.setTargetAtTime(p.x, t, 0.05)
      l.positionY.setTargetAtTime(p.y, t, 0.05)
      l.positionZ.setTargetAtTime(p.z, t, 0.05)
      l.forwardX.setTargetAtTime(f.x, t, 0.05)
      l.forwardY.setTargetAtTime(f.y, t, 0.05)
      l.forwardZ.setTargetAtTime(f.z, t, 0.05)
      l.upX.setTargetAtTime(0, t, 0.05)
      l.upY.setTargetAtTime(1, t, 0.05)
      l.upZ.setTargetAtTime(0, t, 0.05)
    }
  }

  panner(p: V3): PannerNode {
    const n = this.ctx.createPanner()
    n.panningModel = 'HRTF'
    n.distanceModel = 'inverse'
    n.refDistance = 4
    n.rolloffFactor = 1.1
    n.positionX.value = p.x
    n.positionY.value = p.y
    n.positionZ.value = p.z
    return n
  }

  route(n: AudioNode, pan: PannerNode) {
    n.connect(pan)
    pan.connect(this.dry)
    pan.connect(this.wet)
  }

  allow(): boolean {
    const now = this.ctx.currentTime
    this.budget = Math.min(24, this.budget + (now - this.lastRefill) * 40)
    this.lastRefill = now
    if (this.budget < 1) return false
    this.budget -= 1
    return true
  }
}
