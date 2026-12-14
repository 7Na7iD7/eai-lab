import type * as THREE from 'three'
import type { NodeDef } from '../../engine/types'

export interface Ctx {
  depth: number
  busy: number
  down: number
  breaker: number
  act: number
  util: number
  t: number
  dt: number
  mark: number
  night: number
}

export interface NodeVis {
  def: NodeDef
  group: THREE.Group
  pick: THREE.Mesh
  top: number
  update(c: Ctx): void
  setMark(level: number): void
}
