import * as THREE from 'three'
import type { Kit } from '../../kit'
import type { ActorDef } from '../types'
import { mesh, rbox } from './primitives'
import type { MatOpts, ModelCtx } from './types'

export function createContext(def: ActorDef, kit: Kit): ModelCtx {
  const group = new THREE.Group()
  const glow: THREE.MeshStandardMaterial[] = []
  const blink: THREE.MeshStandardMaterial[] = []
  const spin: { o: THREE.Object3D; s: number }[] = []
  const acc = def.color ?? 0x4aa8ff
  const body = (c: number, o: MatOpts = {}) => {
    const m = kit.m(c, { rough: o.rough ?? 0.5, metal: o.metal ?? 0.35 })
    glow.push(m)
    return m
  }
  const led = (c: number) => {
    const m = kit.m(c, { emissive: c, ei: 1.6 })
    blink.push(m)
    return m
  }
  const tex = (c: number, t: THREE.Texture, o: MatOpts = {}) => {
    const m = kit.m(c, { rough: o.rough ?? 0.5, metal: o.metal ?? 0.3 })
    m.map = t
    if (o.ei) {
      m.emissive = new THREE.Color(0xffffff)
      m.emissiveMap = t
      m.emissiveIntensity = o.ei
    }
    return m
  }
  const add = <T extends THREE.Object3D>(o: T): T => {
    group.add(o)
    return o
  }
  const tube = (pts: THREE.Vector3[], r: number, mat: THREE.Material) => {
    const m = mesh(
      kit,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8, false),
      mat,
      0,
      0,
      0,
      false,
    )
    group.add(m)
    return m
  }
  const plinth = (w: number, d: number) => {
    const m = rbox(kit, w, 0.08, d, body(acc, { rough: 0.45, metal: 0.4 }), 0, 0.04, 0, 0.03)
    m.receiveShadow = true
    add(m)
  }
  return { kit, def, group, glow, blink, spin, acc, dark: kit.th.dark, body, led, tex, add, tube, plinth }
}
