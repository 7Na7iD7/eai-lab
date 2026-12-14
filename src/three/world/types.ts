import type * as THREE from 'three'

export interface Pt {
  x: number
  z: number
}

export interface Bounds {
  cx: number
  cz: number
  r: number
}

export interface SkyColors {
  top: THREE.Color
  mid: THREE.Color
  hor: THREE.Color
  sun: THREE.Color
  hemiSky: THREE.Color
  hemiGround: THREE.Color
  sunI: number
  hemiI: number
  exposure: number
  fog: THREE.Color
  night: number
}
