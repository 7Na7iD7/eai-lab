import type { V3 } from '../math'

export interface HumNode {
  id: string
  pos: V3
  load: number
  down: boolean
}

export interface Hum {
  osc: OscillatorNode
  osc2: OscillatorNode
  gain: GainNode
  lp: BiquadFilterNode
  pan: PannerNode
}
