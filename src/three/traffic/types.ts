import type * as THREE from 'three'

export interface Seg {
  ax: number
  az: number
  bx: number
  bz: number
}

export interface Car {
  type: number
  idx: number
  road: number
  t: number
  dir: 1 | -1
  speed: number
  lane: number
}

export interface Spec {
  len: number
  wid: number
  belt: number
  roof: number
  cabA: number
  cabB: number
  cabC: number
  cabD: number
  hood: number
  trunk: number
  wheelBase: number
  r: number
  lampY: number
  glassScale: number
}

export interface Parts {
  body: THREE.BufferGeometry
  glass: THREE.BufferGeometry
  tire: THREE.BufferGeometry
  rim: THREE.BufferGeometry
  trim: THREE.BufferGeometry
  liner: THREE.BufferGeometry
}
