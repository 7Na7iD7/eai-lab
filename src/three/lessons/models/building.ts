import * as THREE from 'three'
import { buildChiller } from '../../rackgear'
import { mesh, box, cyl, sph, rbox } from './primitives'
import { facadeTex } from './surface-textures'
import { STEEL, WHITE } from './constants'
import type { Dims, ModelCtx } from './types'

export function buildBuilding(ctx: ModelCtx): Dims {
  const { kit, acc, dark, body, add, glow } = ctx
  const fac = kit.m(0xffffff, { rough: 0.4, metal: 0.25 })
  fac.map = facadeTex(kit, acc)
  fac.emissive = new THREE.Color(0xffffff)
  fac.emissiveMap = fac.map
  fac.emissiveIntensity = dark ? 0.35 : 0.1
  glow.push(fac)
  add(rbox(kit, 2.8, 3.0, 2.4, fac, 0, 1.55, 0, 0.03))
  add(rbox(kit, 2.1, 0.9, 1.8, fac, 0, 3.5, -0.1, 0.03))
  add(rbox(kit, 3.0, 0.14, 2.6, body(dark ? 0x42566b : 0x8696a7, { metal: 0.4 }), 0, 3.07, 0, 0.02))
  add(rbox(kit, 2.3, 0.1, 2.0, body(dark ? 0x42566b : 0x8696a7, { metal: 0.4 }), 0, 4.0, -0.1, 0.02))
  const ch = buildChiller(kit)
  ch.group.scale.setScalar(0.6)
  ch.group.position.set(0.5, 4.04, -0.2)
  add(ch.group)
  add(cyl(kit, 0.02, 0.7, body(STEEL, { metal: 0.9 }), -0.7, 4.4, -0.4, 8))
  const dish = mesh(
    kit,
    new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    body(WHITE, { metal: 0.3 }),
    -0.7,
    4.25,
    -0.2,
  )
  dish.rotation.x = Math.PI / 2.5
  add(dish)
  add(rbox(kit, 1.5, 0.08, 0.7, body(acc, { metal: 0.4, rough: 0.35 }), 0, 0.62, 1.55, 0.02))
  for (const x of [-0.7, 0.7]) add(cyl(kit, 0.03, 0.62, body(STEEL, { metal: 0.9 }), x, 0.31, 1.82, 8))
  const dr = kit.m(0x9cc9d6, { rough: 0.05, metal: 0.1, opacity: 0.55 })
  add(box(kit, 0.55, 0.52, 0.04, dr, -0.28, 0.27, 1.22))
  add(box(kit, 0.55, 0.52, 0.04, dr, 0.28, 0.27, 1.22))
  add(box(kit, 1.5, 0.04, 0.9, kit.m(0x6f7780, { rough: 0.9, metal: 0 }), 0, 0.02, 1.7))
  for (const x of [-1.2, 1.2]) {
    add(rbox(kit, 0.34, 0.2, 0.34, kit.m(0x6b4a33, { rough: 0.9, metal: 0 }), x, 0.1, 1.45, 0.02))
    add(sph(kit, 0.2, kit.m(0x3f8a3f, { rough: 1, metal: 0 }), x, 0.32, 1.45))
  }
  return { top: 4.5, anchor: 1.6 }
}
