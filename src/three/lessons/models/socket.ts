import * as THREE from 'three'
import { mesh, box, cyl, rbox } from './primitives'
import { plasterTex, wallLabel } from './surface-textures'
import { STEEL } from './constants'
import type { Dims, ModelCtx } from './types'

export function buildSocket(ctx: ModelCtx): Dims {
  const { kit, acc, body, led, tex, add, tube, glow } = ctx
  add(rbox(kit, 1.5, 1.9, 0.3, tex(0xffffff, plasterTex(kit), { rough: 0.95, metal: 0 }), 0, 0.95, 0, 0.02))
  add(rbox(kit, 1.8, 0.1, 0.9, body(STEEL, { metal: 0.8 }), 0, 0.05, 0.1, 0.03))
  add(rbox(kit, 1.5, 0.12, 0.34, kit.m(0x2a323b, { rough: 0.6, metal: 0.3 }), 0, 0.06, 0, 0.02))
  add(rbox(kit, 0.9, 0.9, 0.05, kit.m(0xf2f4f6, { rough: 0.35, metal: 0.05 }), 0, 1.15, 0.17, 0.04))
  const ringM = kit.m(acc, { emissive: acc, ei: 0.35, metal: 0.4, rough: 0.3 })
  glow.push(ringM)
  add(mesh(kit, new THREE.TorusGeometry(0.4, 0.035, 12, 48), ringM, 0, 1.15, 0.2, false))
  add(rbox(kit, 0.46, 0.4, 0.24, kit.m(0x0a0d10, { rough: 0.6, metal: 0.2 }), 0, 1.15, 0.2, 0.02))
  const gold = kit.m(0xd4af37, { rough: 0.22, metal: 1 })
  for (let i = 0; i < 8; i++) add(box(kit, 0.012, 0.1, 0.02, gold, -0.15 + i * 0.043, 1.1, 0.325))
  add(box(kit, 0.06, 0.05, 0.02, kit.m(0x0a0d10), 0, 1.3, 0.325))
  add(cyl(kit, 0.04, 0.02, led(0x4be08a), -0.28, 1.45, 0.215, 12).rotateX(Math.PI / 2))
  add(cyl(kit, 0.04, 0.02, led(0xffb020), -0.18, 1.45, 0.215, 12).rotateX(Math.PI / 2))
  add(
    mesh(
      kit,
      new THREE.PlaneGeometry(0.62, 0.15),
      tex(0xffffff, wallLabel(kit, 'TCP:443', acc), { rough: 0.6, metal: 0 }),
      0,
      0.78,
      0.2,
      false,
    ),
  )
  add(
    rbox(
      kit,
      0.3,
      0.2,
      0.16,
      kit.m(0x1c4fa8, { rough: 0.3, metal: 0.1, opacity: 0.9 }),
      0.0,
      1.0,
      0.58,
      0.03,
    ),
  )
  add(rbox(kit, 0.12, 0.08, 0.12, gold, 0, 1.0, 0.45, 0.01))
  tube(
    [
      new THREE.Vector3(0, 1.0, 0.68),
      new THREE.Vector3(0.2, 0.7, 0.95),
      new THREE.Vector3(0.8, 0.12, 0.9),
      new THREE.Vector3(1.4, 0.1, 0.5),
    ],
    0.045,
    kit.m(0x1c4fa8, { rough: 0.45, metal: 0 }),
  )
  return { top: 2.1, anchor: 1.1 }
}
