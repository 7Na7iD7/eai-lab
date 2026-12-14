import { box, cyl, rbox } from './primitives'
import { cardboardTex } from './surface-textures'
import type { Dims, ModelCtx } from './types'

export function buildQueue(ctx: ModelCtx): Dims {
  const { kit, acc, body, led, tex, add } = ctx
  const frame = kit.m(0x7a8794, { rough: 0.35, metal: 0.85 })
  for (const z of [-0.5, 0.5]) add(rbox(kit, 3.4, 0.1, 0.07, frame, 0, 0.62, z, 0.02))
  for (let i = 0; i < 12; i++) {
    const r = cyl(
      kit,
      0.075,
      0.96,
      kit.m(0xc7d0d8, { rough: 0.25, metal: 0.95 }),
      -1.55 + i * 0.282,
      0.6,
      0,
      14,
    )
    r.rotation.x = Math.PI / 2
    add(r)
  }
  for (const x of [-1.5, 0, 1.5])
    for (const z of [-0.5, 0.5]) {
      add(box(kit, 0.07, 0.58, 0.07, frame, x, 0.3, z))
      add(rbox(kit, 0.2, 0.03, 0.2, kit.m(0x1a1f24, { rough: 0.9, metal: 0 }), x, 0.015, z, 0.01))
    }
  add(rbox(kit, 0.38, 0.42, 0.28, kit.m(0x1f6fb5, { rough: 0.4, metal: 0.3 }), -1.8, 0.3, 0.8, 0.03))
  add(box(kit, 0.2, 0.1, 0.02, kit.m(0x04120a, { emissive: 0x35e07a, ei: 0.6 }), -1.8, 0.4, 0.95))
  add(cyl(kit, 0.025, 0.02, led(0xffb020), -1.9, 0.28, 0.95, 10).rotateX(Math.PI / 2))
  add(cyl(kit, 0.025, 0.02, led(0x4be08a), -1.7, 0.28, 0.95, 10).rotateX(Math.PI / 2))
  for (const x of [-1.2, 1.2]) {
    add(cyl(kit, 0.03, 0.9, frame, x, 1.05, -0.62, 10))
    add(cyl(kit, 0.035, 0.05, led(0xff4d4d), x, 1.5, -0.62, 10))
  }
  const cb = tex(0xffffff, cardboardTex(kit), { rough: 0.9, metal: 0 })
  const cols = [acc, 0xffb020, 0x38e1c6, 0xff7a59]
  for (let i = 0; i < 4; i++) {
    const h = 0.42 + (i % 2) * 0.12
    const bx = rbox(kit, 0.55, h, 0.62, cb, -1.05 + i * 0.7, 0.67 + h / 2, 0, 0.015)
    bx.rotation.y = ((i * 37) % 9) * 0.01 - 0.03
    add(bx)
    const tag = box(
      kit,
      0.2,
      0.1,
      0.01,
      body(cols[i], { rough: 0.6, metal: 0.05 }),
      -1.05 + i * 0.7,
      0.67 + h * 0.65,
      0.316,
    )
    add(tag)
  }
  return { top: 1.6, anchor: 0.95 }
}
