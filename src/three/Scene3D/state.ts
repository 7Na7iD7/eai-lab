import type { Sample } from '../../engine/types'
import type { Cue } from '../cues'
import type { HopIndex } from '../math'
import type { NodeRt } from './types'

export class SceneState {
  dirty = true
  t = 0
  playing = false
  animT = 0
  nodes = new Map<string, NodeRt>()
  cues: Cue[] = []
  idx: HopIndex = { sorted: [], maxDur: 0 }
  samples: Sample[] = []
}
