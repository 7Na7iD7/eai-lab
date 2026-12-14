import * as THREE from 'three'
import { mesh, cyl, sph } from './primitives'
import { STEEL } from './constants'
import type { Dims, ModelCtx } from './types'

export function buildCloud(ctx: ModelCtx): Dims {
  const { kit, acc, dark, body, add, glow } = ctx
  const w = body(dark ? 0xdfe9f4 : 0xffffff, { rough: 1, metal: 0 })
  const puffs: [number, number, number, number][] = [
    [0, 1.2, 0, 0.82],
    [-0.85, 1.05, 0.05, 0.62],
    [0.9, 1.0, -0.05, 0.66],
    [0.15, 1.75, 0.05, 0.58],
    [-0.45, 0.85, 0.5, 0.5],
    [0.55, 0.85, 0.5, 0.52],
    [-0.5, 1.55, -0.3, 0.5],
    [0.6, 1.55, -0.25, 0.46],
    [-1.25, 0.85, -0.1, 0.4],
    [1.3, 0.85, 0.05, 0.4],
    [0.1, 0.8, -0.5, 0.55],
    [-0.15, 1.2, 0.55, 0.45],
  ]
  for (const [x, y, z, r] of puffs) add(sph(kit, r, w, x, y, z))
  const under = kit.m(acc, { emissive: acc, ei: 0.5, rough: 0.4, metal: 0.2 })
  glow.push(under)
  add(cyl(kit, 0.55, 0.07, under, 0, 0.05, 0, 40))
  add(mesh(kit, new THREE.TorusGeometry(0.95, 0.02, 8, 64), under, 0, 0.1, 0, false).rotateX(Math.PI / 2))
  for (let i = 0; i < 3; i++) {
    const a = mesh(
      kit,
      new THREE.TorusGeometry(0.3 + i * 0.18, 0.025, 8, 28, Math.PI * 0.7),
      under,
      0,
      2.15,
      0,
      false,
    )
    a.rotation.z = Math.PI * 0.65
    add(a)
  }
  add(cyl(kit, 0.025, 0.7, body(STEEL, { metal: 0.8 }), 0, 0.4, 0.1, 10))
  return { top: 2.5, anchor: 1.2 }
}
