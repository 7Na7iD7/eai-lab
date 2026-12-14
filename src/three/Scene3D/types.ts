import type * as THREE from 'three'
import type { Ctx, NodeVis } from '../devices'
import type { V3 } from '../math'

export type ViewName = 'overview' | 'top' | 'follow' | 'node' | 'smart'
export type SmartStyle = 'close' | 'mid' | 'wide'
export type Quality = 'high' | 'mid' | 'low' | 'auto'
export type Tier = 0 | 1 | 2

export interface Curve {
  a: V3
  c: V3
  b: V3
}

export interface Tween {
  t0: number
  dur: number
  p0: THREE.Vector3
  p1: THREE.Vector3
  l0: THREE.Vector3
  l1: THREE.Vector3
}

export interface NodeRt {
  vis: NodeVis
  ctx: Ctx
  pos: V3
}
