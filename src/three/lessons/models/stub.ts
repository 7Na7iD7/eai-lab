import * as THREE from 'three'
import { mesh, box, cyl, rbox } from './primitives'
import { pcbTex } from './surface-textures'
import { WHITE } from './constants'
import type { Dims, ModelCtx } from './types'

export function buildStub(ctx: ModelCtx): Dims {
  const { kit, acc, body, led, tex, add } = ctx
  const glass = kit.m(0xcfe9f5, { rough: 0.05, metal: 0, opacity: 0.2 })
  add(mesh(kit, new THREE.BoxGeometry(1.2, 1.2, 1.2), glass, 0, 0.7, 0, false))
  const frame = body(acc, { rough: 0.3, metal: 0.6 })
  for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) add(box(kit, 0.06, 1.24, 0.06, frame, x, 0.7, z))
  for (const y of [0.09, 1.31]) {
    add(box(kit, 1.26, 0.06, 0.06, frame, 0, y, 0.6))
    add(box(kit, 1.26, 0.06, 0.06, frame, 0, y, -0.6))
    add(box(kit, 0.06, 0.06, 1.26, frame, 0.6, y, 0))
    add(box(kit, 0.06, 0.06, 1.26, frame, -0.6, y, 0))
  }
  add(rbox(kit, 1.3, 0.08, 1.3, body(0x2b3640, { metal: 0.6 }), 0, 0.04, 0, 0.03))
  add(rbox(kit, 0.95, 0.04, 0.95, tex(0xffffff, pcbTex(kit), { rough: 0.45, metal: 0.2 }), 0, 0.42, 0, 0.01))
  const chip = kit.m(0x0b0e12, { rough: 0.3, metal: 0.4 })
  for (const [x, z, s] of [
    [-0.2, -0.15, 0.3],
    [0.22, 0.2, 0.22],
    [-0.25, 0.25, 0.16],
  ] as [number, number, number][]) {
    add(rbox(kit, s, 0.05, s, chip, x, 0.48, z, 0.01))
    for (let i = 0; i < 6; i++) {
      add(
        box(
          kit,
          0.012,
          0.01,
          s + 0.06,
          kit.m(0xc9c9c9, { metal: 1, rough: 0.3 }),
          x - s / 2 + 0.04 + i * (s / 6),
          0.46,
          z,
        ),
      )
    }
  }
  for (let i = 0; i < 10; i++)
    add(box(kit, 0.34, 0.2, 0.014, body(acc, { metal: 0.9, rough: 0.3 }), 0.26, 0.58, -0.28 + i * 0.026))
  for (let i = 0; i < 6; i++)
    add(
      cyl(
        kit,
        0.04,
        0.09,
        kit.m(i % 2 ? 0x2a4f9a : 0x1a1d22, { rough: 0.4, metal: 0.3 }),
        -0.38 + i * 0.1,
        0.5,
        -0.38,
        12,
      ),
    )
  add(box(kit, 0.5, 0.025, 0.07, kit.m(0xc9a23a, { metal: 1, rough: 0.25 }), 0, 0.43, 0.48))
  add(box(kit, 0.05, 0.03, 0.05, led(0x4be08a), 0.4, 0.46, 0.4))
  add(box(kit, 1.3, 0.05, 1.3, body(WHITE, { metal: 0.3 }), 0, 1.35, 0))
  return { top: 1.6, anchor: 0.75 }
}
