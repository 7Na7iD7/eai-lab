import * as THREE from 'three'
import { mesh, box, cyl, sph, rbox } from './primitives'
import { WHITE } from './constants'
import type { Dims, ModelCtx } from './types'

export function buildPerson(ctx: ModelCtx): Dims {
  const { kit, acc, body, add } = ctx
  const skin = kit.m(0xe7b98f, { rough: 0.75, metal: 0 })
  const cloth = body(acc, { rough: 0.7, metal: 0.05 })
  const pants = kit.m(0x2b3441, { rough: 0.8, metal: 0 })
  const torso = mesh(kit, new THREE.CapsuleGeometry(0.3, 0.55, 8, 18), cloth, 0, 1.2, 0)
  add(torso)
  add(sph(kit, 0.25, skin, 0, 1.85, 0))
  const hair = mesh(
    kit,
    new THREE.SphereGeometry(0.265, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    kit.m(0x2a1d14, { rough: 0.9, metal: 0 }),
    0,
    1.89,
    -0.02,
  )
  add(hair)
  add(cyl(kit, 0.09, 0.12, skin, 0, 1.58, 0, 12))
  for (const s of [-1, 1]) {
    const arm = mesh(kit, new THREE.CapsuleGeometry(0.09, 0.55, 6, 12), cloth, s * 0.42, 1.2, 0.05)
    arm.rotation.z = s * 0.14
    add(arm)
    add(sph(kit, 0.085, skin, s * 0.48, 0.82, 0.07))
    add(mesh(kit, new THREE.CapsuleGeometry(0.12, 0.62, 6, 12), pants, s * 0.15, 0.5, 0))
    add(rbox(kit, 0.2, 0.1, 0.34, kit.m(0x151a20, { rough: 0.6, metal: 0.1 }), s * 0.15, 0.05, 0.06, 0.04))
    add(sph(kit, 0.03, kit.m(0x151a20), s * 0.1, 1.86, 0.22))
  }
  add(rbox(kit, 0.12, 0.17, 0.02, body(WHITE, { metal: 0.1 }), 0, 1.25, 0.3, 0.01))
  add(box(kit, 0.02, 0.3, 0.02, kit.m(0x0f1317), 0, 1.4, 0.3))
  add(cyl(kit, 0.55, 0.05, body(acc, { metal: 0.4, rough: 0.35 }), 0, 0.025, 0, 32))
  return { top: 2.2, anchor: 1.0 }
}
