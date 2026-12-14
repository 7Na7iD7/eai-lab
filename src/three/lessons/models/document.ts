import * as THREE from 'three'
import { mesh, box, cyl, rbox } from './primitives'
import { paperTex } from './surface-textures'
import type { Dims, ModelCtx } from './types'

export function buildDocument(ctx: ModelCtx): Dims {
  const { kit, acc, dark, body, tex, add } = ctx
  add(rbox(kit, 1.4, 0.1, 1.0, body(dark ? 0x4a5d72 : 0x8a99a8, { metal: 0.7 }), 0, 0.05, 0, 0.03))
  for (const s of [-1, 1])
    add(rbox(kit, 0.06, 0.5, 1.0, body(dark ? 0x4a5d72 : 0x8a99a8, { metal: 0.7 }), s * 0.68, 0.3, 0, 0.02))
  const pt = tex(0xffffff, paperTex(kit, acc), { rough: 0.85, metal: 0 })
  const plain = kit.m(0xf4f2ea, { rough: 0.9, metal: 0 })
  for (let i = 0; i < 8; i++) {
    const sh = box(
      kit,
      0.9,
      0.012,
      1.2,
      i === 7 ? pt : plain,
      ((i * 37) % 7) * 0.008 - 0.02,
      0.12 + i * 0.013,
      0,
    )
    sh.rotation.y = 0.12 + ((i * 53) % 9) * 0.01
    add(sh)
  }
  const doc = mesh(kit, new THREE.PlaneGeometry(0.95, 1.25), pt, 0, 1.15, 0, true)
  doc.material = pt
  doc.rotation.y = 0.25
  doc.position.z = 0.0
  add(doc)
  const clip = mesh(
    kit,
    new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI * 1.6),
    kit.m(0xc9d1d9, { metal: 1, rough: 0.25 }),
    0.38,
    1.7,
    0.02,
  )
  add(clip)
  add(cyl(kit, 0.1, 0.012, body(acc), -0.3, 0.17, 0.35, 28))
  return { top: 1.9, anchor: 1.0 }
}
