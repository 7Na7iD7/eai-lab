import * as THREE from 'three'
import type { Kit, Theme } from '../../kit'
import type { Panel } from '../../rackgear'
import type { Built } from '../models'
import type { ActorDef } from '../types'

export interface Meter {
  back: THREE.Mesh
  bar: THREE.Mesh
  v: number
  to: number
  color: THREE.Color
}

export interface ActorRt {
  def: ActorDef
  built: Built
  label: THREE.Sprite
  tag: THREE.Sprite | null
  meter: Meter | null
  glowT: number
  panel: Panel | null
  glowC: THREE.Color
  dimmed: boolean
  failed: boolean
  hidden: boolean
  ring: number
}

export interface LinkRt {
  a: string
  b: string
  mesh: THREE.Object3D
  mat: THREE.MeshBasicMaterial
  base: THREE.Color
  hot: number
  dash: boolean
}

export interface PacketRt {
  obj: THREE.Object3D
  curve: THREE.CatmullRomCurve3
  label: THREE.Sprite | null
  color: THREE.Color
  t: number
  delay: number
  dur: number
  lostAt: number | null
  to: string
  mats: THREE.Material[]
  trailAcc: number
}

export interface StageContext {
  scene: THREE.Scene
  holder: THREE.Group
  th: Theme
  kit: Kit
  fixed: Kit
  actors: Map<string, ActorRt>
  links: LinkRt[]
  time: number
}
