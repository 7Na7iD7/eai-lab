import type { Hop } from '../../engine/types'

export interface V3 {
  x: number
  y: number
  z: number
}

export interface HopIndex {
  sorted: Hop[]
  maxDur: number
}
