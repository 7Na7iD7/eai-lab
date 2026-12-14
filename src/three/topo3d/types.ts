import type * as THREE from 'three'
import type { TopoKind } from '../../engine/topology'
import type { Built } from '../lessons/models'
import type { ActorDef } from '../lessons/types'

export interface TopoView {
  n: number
  fresh: number
  rate: number
  heat: Record<TopoKind, number>
  failT: number | null
  focus: TopoKind | null
  esb: number | null
  summary: Record<TopoKind, number[]> | null
}

export interface Pk {
  a: number
  b: number
  u: number
  v: number
}

export interface Island {
  group: THREE.Group
  nodes: Built[]
  center: Built[]
  links: THREE.Group | null
  pk: Pk[]
}

export interface EsbActor {
  b: Built
  def: ActorDef
}
