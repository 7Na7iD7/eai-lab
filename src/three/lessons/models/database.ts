import * as THREE from 'three'
import { buildStorageCabinet } from '../../rackgear'
import { mesh, cyl } from './primitives'
import { WHITE } from './constants'
import type { Dims, ModelCtx } from './types'

export function buildDatabase(ctx: ModelCtx): Dims {
  const { kit, acc, body, add, plinth, glow, blink } = ctx
  for (const [x, sd] of [
    [-0.52, 2],
    [0.52, 5],
  ] as [number, number][]) {
    const c = buildStorageCabinet(kit, acc, sd)
    c.group.scale.setScalar(1.55)
    c.group.position.set(x, 0.06, 0)
    add(c.group)
    if (c.mats) blink.push(...c.mats)
  }
  plinth(2.2, 1.2)
  const gl = kit.m(acc, { emissive: acc, ei: 0.7, rough: 0.15, metal: 0.2, opacity: 0.8 })
  glow.push(gl)
  for (let i = 0; i < 3; i++) {
    const d = cyl(kit, 0.46, 0.17, gl, 0, 1.95 + i * 0.22, 0, 40)
    d.castShadow = false
    add(d)
    add(
      mesh(
        kit,
        new THREE.TorusGeometry(0.46, 0.012, 8, 40),
        body(WHITE, { metal: 0.6 }),
        0,
        1.865 + i * 0.22,
        0,
        false,
      ).rotateX(Math.PI / 2),
    )
  }
  return { top: 2.7, anchor: 1.2 }
}
