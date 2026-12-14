import type { Kit } from '../kit'
import * as THREE from 'three'
import { Gear } from './types'

export interface RackOpts {
  seed?: number
  open?: boolean
  layout?: string[]
}

export const SLOT: Record<string, number> = { ups: 4, sw: 1, pp: 1, srv: 2, sto: 3, blank: 1 }
export const DEFAULT_LAYOUT = [
  'ups',
  'sw',
  'pp',
  'srv',
  'srv',
  'srv',
  'srv',
  'sto',
  'srv',
  'srv',
  'sw',
  'pp',
  'blank',
]

export interface RackGear extends Gear {
  leds: THREE.MeshStandardMaterial[]
  door: THREE.Group
}

export const RACK = { W: 0.62, D: 0.78, H: 1.5 }

export interface RackCtx {
  kit: Kit
  group: THREE.Group
  mesh: MeshAdder
  accent: number
  seed: number
  dark: THREE.MeshStandardMaterial
}

export type MeshAdder = (
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  parent?: THREE.Object3D,
) => THREE.Mesh
