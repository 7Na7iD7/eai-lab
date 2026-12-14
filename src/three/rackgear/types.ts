import * as THREE from 'three'

export interface Gear {
  group: THREE.Group
  update(t: number, act: number, down: boolean): void
  mats?: THREE.MeshStandardMaterial[]
}

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void
