import * as THREE from 'three'
import { box, cyl, rbox } from './primitives'
import { STEEL } from './constants'
import type { Dims, ModelCtx } from './types'

export function buildDoor(ctx: ModelCtx): Dims {
  const { kit, body, led, add, glow } = ctx
  const fr = kit.m(0xaab4be, { rough: 0.3, metal: 0.9 })
  glow.push(fr)
  for (const x of [-0.78, 0.78]) add(rbox(kit, 0.2, 2.7, 0.36, fr, x, 1.35, 0, 0.03))
  add(rbox(kit, 1.76, 0.24, 0.36, fr, 0, 2.7, 0, 0.03))
  const pn = kit.m(0x38e1c6, { emissive: 0x38e1c6, ei: 0.35, opacity: 0.6, rough: 0.05, metal: 0.1 })
  glow.push(pn)
  const pivot = new THREE.Group()
  pivot.position.set(-0.64, 0, 0.02)
  pivot.rotation.y = -0.7
  pivot.add(box(kit, 1.28, 2.48, 0.07, pn, 0.64, 1.26, 0))
  pivot.add(rbox(kit, 1.34, 0.08, 0.1, fr, 0.64, 0.1, 0, 0.02))
  pivot.add(rbox(kit, 1.34, 0.08, 0.1, fr, 0.64, 2.5, 0, 0.02))
  pivot.add(cyl(kit, 0.03, 0.7, kit.m(0xd5dbe1, { metal: 1, rough: 0.2 }), 1.12, 1.15, 0.1, 12))
  add(pivot)
  for (const y of [0.4, 1.3, 2.2])
    add(cyl(kit, 0.045, 0.14, kit.m(0xd5dbe1, { metal: 1, rough: 0.2 }), -0.68, y, 0.02, 12))
  add(rbox(kit, 0.2, 0.3, 0.06, kit.m(0x0c1013, { rough: 0.4, metal: 0.6 }), 1.1, 1.4, 0.22, 0.02))
  add(box(kit, 0.12, 0.08, 0.012, kit.m(0x04120a, { emissive: 0x38e1c6, ei: 0.8 }), 1.1, 1.48, 0.254))
  add(cyl(kit, 0.025, 0.02, led(0x4be08a), 1.1, 1.3, 0.255, 10).rotateX(Math.PI / 2))
  add(rbox(kit, 0.5, 0.07, 0.07, kit.m(0x2a3138, { metal: 0.8, rough: 0.35 }), -0.45, 2.84, 0.1, 0.02))
  add(rbox(kit, 2.2, 0.1, 0.9, body(STEEL, { metal: 0.8 }), 0, 0.05, 0, 0.03))
  return { top: 3.0, anchor: 1.3 }
}
