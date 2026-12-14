import type * as THREE from 'three'
import type { JacketSpec } from './jackets'
import type { Kit } from '../kit'

export interface CableOpts {
  jacket: JacketSpec
  radius?: number
  detail?: 0 | 1 | 2
  tracer?: THREE.Material | null
  led?: number
  ground?: number
  poles?: boolean
  segs?: number
  label?: string
}

export interface CableRig {
  group: THREE.Group
  setLed(color: number, k: number): void
  update(t: number): void
}

export interface CableCtx {
  kit: Kit
  group: THREE.Group
  curve: THREE.Curve<THREE.Vector3>
  o: CableOpts
  r: number
  detail: number
  len: number
  segs: number
}
