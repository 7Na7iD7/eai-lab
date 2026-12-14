import type * as THREE from 'three'
import type { Kit } from '../../kit'
import type { ActorDef } from '../types'

export interface Built {
  group: THREE.Group
  glow: THREE.MeshStandardMaterial[]
  blink: THREE.MeshStandardMaterial[]
  spin: { o: THREE.Object3D; s: number }[]
  top: number
  anchor: number
  accent: number
  base: Map<THREE.MeshStandardMaterial, { e: number; ei: number; c: number }>
}

export interface Dims {
  top: number
  anchor: number
}

export interface MatOpts {
  rough?: number
  metal?: number
  ei?: number
}

export interface ModelCtx {
  kit: Kit
  def: ActorDef
  group: THREE.Group
  glow: THREE.MeshStandardMaterial[]
  blink: THREE.MeshStandardMaterial[]
  spin: { o: THREE.Object3D; s: number }[]
  acc: number
  dark: boolean
  body: (c: number, o?: MatOpts) => THREE.MeshStandardMaterial
  led: (c: number) => THREE.MeshStandardMaterial
  tex: (c: number, t: THREE.Texture, o?: MatOpts) => THREE.MeshStandardMaterial
  add: <T extends THREE.Object3D>(o: T) => T
  tube: (pts: THREE.Vector3[], r: number, mat: THREE.Material) => THREE.Mesh
  plinth: (w: number, d: number) => void
}
