import * as THREE from 'three'
import type { NodeDef } from '../../engine/types'
import type { Badge, Kit } from '../kit'
import { palette, type Palette } from '../materials'
import type { Gear } from '../rackgear'
import { hash } from './values'
import type { Ctx } from './types'

export interface Body {
  mat: THREE.MeshStandardMaterial
  base: THREE.Color
}

export interface Light {
  mat: THREE.MeshStandardMaterial
  k: number
}

type Mat = THREE.Material | THREE.Material[]

export interface Builder {
  def: NodeDef
  kit: Kit
  quality: number
  accent: number
  seed: number
  P: Palette
  group: THREE.Group
  bodies: Body[]
  lights: Light[]
  gears: Gear[]
  top: number
  anim: (c: Ctx) => void
  badge: Badge | null
  tint(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial
  glowMat(color: number, k?: number): THREE.MeshStandardMaterial
  add<T extends THREE.BufferGeometry>(
    geo: T,
    mat: Mat,
    x?: number,
    y?: number,
    z?: number,
    parent?: THREE.Object3D,
  ): THREE.Mesh
  box(
    w: number,
    h: number,
    d: number,
    mat: Mat,
    x?: number,
    y?: number,
    z?: number,
    parent?: THREE.Object3D,
  ): THREE.Mesh
  cyl(
    rt: number,
    rb: number,
    h: number,
    mat: THREE.Material,
    x?: number,
    y?: number,
    z?: number,
    seg?: number,
    parent?: THREE.Object3D,
  ): THREE.Mesh
  place(g: Gear, x: number, y: number, z: number, ry?: number, sc?: number): Gear
  cl(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial
}

export function createBuilder(def: NodeDef, kit: Kit, accent: number, quality: number): Builder {
  const group = new THREE.Group()
  const b: Builder = {
    def,
    kit,
    quality,
    accent,
    seed: hash(def.id) % 1000,
    P: palette(kit),
    group,
    bodies: [],
    lights: [],
    gears: [],
    top: 3.2,
    anim: () => {},
    badge: null,
    tint(m) {
      b.bodies.push({ mat: m, base: m.color.clone() })
      return m
    },
    glowMat(color, k = 1) {
      const m = kit.m(0x222222, { emissive: color, ei: 1, rough: 0.4, metal: 0.1 })
      b.lights.push({ mat: m, k })
      return m
    },
    add(geo, mat, x = 0, y = 0, z = 0, parent: THREE.Object3D = group) {
      const m = new THREE.Mesh(kit.g(geo), mat)
      m.position.set(x, y, z)
      const solid =
        !Array.isArray(mat) &&
        !(mat as THREE.Material).transparent &&
        !(mat instanceof THREE.MeshBasicMaterial)
      m.castShadow = solid
      m.receiveShadow = true
      parent.add(m)
      return m
    },
    box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
      return b.add(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, parent)
    },
    cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 24, parent) {
      return b.add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z, parent)
    },
    place(g, x, y, z, ry = 0, sc = 1) {
      g.group.position.set(x, y, z)
      g.group.rotation.y = ry
      g.group.scale.setScalar(sc)
      g.group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.receiveShadow = true
      })
      group.add(g.group)
      b.gears.push(g)
      return g
    },
    cl(m) {
      const c = m.clone()
      kit.list.push(c)
      return c
    },
  }
  return b
}

export function addPad(b: Builder): THREE.MeshBasicMaterial {
  const { def, kit, P, accent } = b
  const rect = def.kind === 'queue'
  const padMat = b.tint(P.concreteDark.clone())
  kit.list.push(padMat)
  if (rect) b.box(4.4, 0.16, 4.4, padMat, 0, 0, 0.1)
  else b.cyl(2.1, 2.2, 0.16, padMat, 0, 0, 0, 48)
  const ringMat = kit.b(accent, 0.9)
  const ring = b.add(new THREE.TorusGeometry(rect ? 2.15 : 1.98, 0.04, 8, rect ? 4 : 72), ringMat, 0, 0.18, 0)
  ring.rotation.x = Math.PI / 2
  if (rect) ring.rotation.z = Math.PI / 4
  return ringMat
}
