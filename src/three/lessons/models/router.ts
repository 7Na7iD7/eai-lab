import * as THREE from 'three'
import { faceMat } from '../../rackgear'
import { box, cyl, rbox } from './primitives'
import type { Dims, ModelCtx } from './types'

export function buildRouter(ctx: ModelCtx): Dims {
  const { kit, acc, body, led, add, tube } = ctx
  const casing = kit.m(0x1b2128, { rough: 0.35, metal: 0.7 })
  add(rbox(kit, 2.0, 0.3, 1.2, casing, 0, 0.2, 0, 0.05))
  add(rbox(kit, 1.9, 0.2, 0.03, faceMat(kit, 'sw', acc), 0, 0.2, 0.61, 0.01))
  for (let i = 0; i < 9; i++) add(box(kit, 1.5, 0.012, 0.05, kit.m(0x05080a), 0, 0.352, -0.45 + i * 0.1))
  for (const x of [-0.8, 0.8])
    for (const z of [-0.45, 0.45])
      add(cyl(kit, 0.07, 0.05, kit.m(0x0b0d10, { rough: 0.95, metal: 0 }), x, 0.022, z, 12))
  for (const [i, x] of [-0.72, -0.24, 0.24, 0.72].entries()) {
    const hinge = cyl(kit, 0.07, 0.14, body(0x2c353f, { metal: 0.6 }), x, 0.42, -0.5, 14)
    hinge.rotation.z = Math.PI / 2
    add(hinge)
    const ant = new THREE.Group()
    ant.position.set(x, 0.45, -0.5)
    ant.rotation.z = (i % 2 ? -1 : 1) * 0.12
    ant.rotation.x = -0.12
    ant.add(cyl(kit, 0.035, 0.9, casing, 0, 0.47, 0, 12))
    ant.add(rbox(kit, 0.07, 0.4, 0.07, casing, 0, 1.0, 0, 0.02))
    ant.add(cyl(kit, 0.04, 0.03, body(acc), 0, 0.18, 0, 12))
    add(ant)
  }
  add(cyl(kit, 0.06, 0.02, led(acc), -0.88, 0.352, 0.45, 14))
  add(cyl(kit, 0.06, 0.02, led(0x4be08a), -0.7, 0.352, 0.45, 14))
  tube(
    [
      new THREE.Vector3(0.95, 0.15, -0.3),
      new THREE.Vector3(1.4, 0.05, -0.2),
      new THREE.Vector3(1.7, 0.03, 0.4),
    ],
    0.03,
    kit.m(0x0e1115, { rough: 0.7, metal: 0 }),
  )
  return { top: 1.6, anchor: 0.5 }
}
