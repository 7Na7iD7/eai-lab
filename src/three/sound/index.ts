import type { CueKind } from '../cues'
import type { V3 } from '../math'
import { AudioBus } from './bus'
import { Voices } from './voices'
import { HumBank } from './hum-bank'
import { playCue } from './cue-player'
import type { HumNode } from './types'

export type { HumNode } from './types'

export class Sound {
  readonly ctx: AudioContext
  private bus = new AudioBus()
  private voices: Voices
  private hums: HumBank

  constructor() {
    this.ctx = this.bus.ctx
    this.voices = new Voices(this.bus)
    this.hums = new HumBank(this.bus)
  }

  resume() {
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  setVolume(v: number) {
    this.bus.setVolume(v)
  }

  level(): number {
    return this.bus.level()
  }

  setListener(p: V3, f: V3) {
    this.bus.setListener(p, f)
  }

  cue(kind: CueKind, p: V3) {
    if (this.ctx.state !== 'running' || !this.bus.allow()) return
    playCue(this.voices, kind, p)
  }

  setHum(list: HumNode[]) {
    this.hums.set(list)
  }

  silence() {
    this.hums.silence()
  }

  dispose() {
    this.hums.dispose()
    void this.ctx.close()
  }
}
