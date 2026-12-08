import type { CueKind } from './cues'
import type { V3 } from './math'

export interface HumNode {
  id: string
  pos: V3
  load: number
  down: boolean
}

interface Hum {
  osc: OscillatorNode
  osc2: OscillatorNode
  gain: GainNode
  lp: BiquadFilterNode
  pan: PannerNode
}

const NOTE: Record<string, number> = { deliver: 740, ack: 1318, dup: 988 }

export class Sound {
  readonly ctx: AudioContext
  private master: GainNode
  private dry: GainNode
  private wet: GainNode
  private verb: ConvolverNode
  private an: AnalyserNode
  private buf: Uint8Array<ArrayBuffer>
  private hums = new Map<string, Hum>()
  private budget = 0
  private lastRefill = 0
  private vol = 0.6
  private noise: AudioBuffer

  constructor() {
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext) as typeof AudioContext
    this.ctx = new AC()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.vol
    this.dry = this.ctx.createGain()
    this.wet = this.ctx.createGain()
    this.wet.gain.value = 0.28
    this.verb = this.ctx.createConvolver()
    this.verb.buffer = this.impulse(1.4)
    this.an = this.ctx.createAnalyser()
    this.an.fftSize = 256
    this.buf = new Uint8Array(new ArrayBuffer(this.an.frequencyBinCount))
    this.dry.connect(this.master)
    this.wet.connect(this.verb)
    this.verb.connect(this.master)
    this.master.connect(this.an)
    this.an.connect(this.ctx.destination)
    this.noise = this.noiseBuf(0.6)
  }

  private impulse(sec: number): AudioBuffer {
    const n = Math.floor(this.ctx.sampleRate * sec)
    const b = this.ctx.createBuffer(2, n, this.ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6)
    }
    return b
  }

  private noiseBuf(sec: number): AudioBuffer {
    const n = Math.floor(this.ctx.sampleRate * sec)
    const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    return b
  }

  resume() {
    if (this.ctx.state === 'suspended') void this.ctx.resume()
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

  private panner(p: V3): PannerNode {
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

  private route(n: AudioNode, pan: PannerNode) {
    n.connect(pan)
    pan.connect(this.dry)
    pan.connect(this.wet)
  }

  private allow(): boolean {
    const now = this.ctx.currentTime
    this.budget = Math.min(24, this.budget + (now - this.lastRefill) * 40)
    this.lastRefill = now
    if (this.budget < 1) return false
    this.budget -= 1
    return true
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, p: V3, slide = 0, delay = 0) {
    const t = this.ctx.currentTime + delay
    const o = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g)
    const pan = this.panner(p)
    this.route(g, pan)
    o.start(t)
    o.stop(t + dur + 0.05)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
      pan.disconnect()
    }
  }

  private crash(p: V3, gain: number, dur: number, f0: number, f1: number) {
    const t = this.ctx.currentTime
    const s = this.ctx.createBufferSource()
    s.buffer = this.noise
    const bp = this.ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 1.2
    bp.frequency.setValueAtTime(f0, t)
    bp.frequency.exponentialRampToValueAtTime(f1, t + dur)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(bp)
    bp.connect(g)
    const pan = this.panner(p)
    this.route(g, pan)
    s.start(t)
    s.stop(t + dur + 0.05)
    s.onended = () => {
      s.disconnect()
      bp.disconnect()
      g.disconnect()
      pan.disconnect()
    }
  }

  cue(kind: CueKind, p: V3) {
    if (this.ctx.state !== 'running' || !this.allow()) return
    switch (kind) {
      case 'deliver':
        this.tone(NOTE.deliver * (0.92 + Math.random() * 0.16), 0.12, 'sine', 0.2, p)
        break
      case 'ack':
        this.tone(NOTE.ack, 0.07, 'triangle', 0.08, p)
        break
      case 'nack':
        this.tone(320, 0.16, 'square', 0.07, p, 0.7)
        break
      case 'dup':
        this.tone(NOTE.dup, 0.07, 'sine', 0.16, p)
        this.tone(NOTE.dup * 1.5, 0.09, 'sine', 0.13, p, 0, 0.09)
        break
      case 'lost':
        this.crash(p, 0.55, 0.42, 4200, 260)
        this.tone(220, 0.35, 'sawtooth', 0.12, p, 0.35)
        break
      case 'refused':
        this.tone(150, 0.22, 'square', 0.14, p, 0.8)
        break
      case 'retry':
        this.tone(520, 0.05, 'triangle', 0.1, p, 1.4)
        break
      case 'down':
        this.tone(440, 0.9, 'sawtooth', 0.22, p, 0.22)
        this.crash(p, 0.4, 0.7, 1800, 120)
        break
      case 'up':
        this.tone(330, 0.16, 'sine', 0.2, p)
        this.tone(495, 0.16, 'sine', 0.2, p, 0, 0.12)
        this.tone(660, 0.3, 'sine', 0.2, p, 0, 0.24)
        break
      case 'dlq':
        this.tone(262, 1.1, 'sine', 0.22, p)
        this.tone(262 * 2.76, 0.8, 'sine', 0.07, p)
        break
    }
  }

  setHum(list: HumNode[]) {
    const seen = new Set<string>()
    const t = this.ctx.currentTime
    for (const n of list.slice(0, 14)) {
      seen.add(n.id)
      let h = this.hums.get(n.id)
      if (!h) {
        const osc = this.ctx.createOscillator()
        const osc2 = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        const lp = this.ctx.createBiquadFilter()
        const pan = this.panner(n.pos)
        osc.type = 'sawtooth'
        osc2.type = 'sine'
        lp.type = 'lowpass'
        lp.frequency.value = 380
        gain.gain.value = 0
        osc.connect(lp)
        osc2.connect(lp)
        lp.connect(gain)
        this.route(gain, pan)
        const base = 52 + (this.hums.size % 7) * 7
        osc.frequency.value = base
        osc2.frequency.value = base * 2.01
        osc.start()
        osc2.start()
        h = { osc, osc2, gain, lp, pan }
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
      this.dropHum(h)
      this.hums.delete(id)
    }
  }

  silence() {
    for (const h of this.hums.values()) h.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05)
  }

  private dropHum(h: Hum) {
    h.osc.stop()
    h.osc2.stop()
    h.gain.disconnect()
    h.pan.disconnect()
  }

  dispose() {
    for (const h of this.hums.values()) this.dropHum(h)
    this.hums.clear()
    void this.ctx.close()
  }
}
