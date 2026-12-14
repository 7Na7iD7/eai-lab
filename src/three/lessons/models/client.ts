import * as THREE from 'three'
import { mesh, box, cyl, rbox } from './primitives'
import { browserTex, keysTex, ctex } from './device-textures'
import type { Dims, ModelCtx } from './types'

export function buildClient(ctx: ModelCtx): Dims {
  const { kit, acc, led, tex, add, tube } = ctx
  const casing = kit.m(0x151a20, { rough: 0.32, metal: 0.7 })
  const alu = kit.m(0xaeb8c2, { rough: 0.28, metal: 0.9 })
  add(rbox(kit, 2.5, 0.03, 1.5, kit.m(0x2a323b, { rough: 0.95, metal: 0 }), 0.3, 0.015, 0.35, 0.015))
  add(rbox(kit, 2.0, 1.22, 0.07, casing, 0, 1.38, 0, 0.03))
  const scr = kit.m(0xffffff, { emissive: 0xffffff, ei: 0.85, rough: 0.1, metal: 0 })
  scr.map = browserTex(kit, acc)
  scr.emissiveMap = scr.map
  add(mesh(kit, new THREE.PlaneGeometry(1.86, 1.06), scr, 0, 1.4, 0.037, false))
  add(rbox(kit, 0.16, 0.62, 0.06, alu, 0, 0.62, -0.06, 0.02))
  add(rbox(kit, 0.78, 0.035, 0.46, alu, 0, 0.03, -0.02, 0.02))
  add(rbox(kit, 0.5, 0.07, 0.04, casing, 0, 0.8, -0.04))
  add(
    rbox(kit, 1.2, 0.05, 0.4, tex(0xffffff, keysTex(kit), { rough: 0.5, metal: 0.2 }), 0, 0.055, 0.8, 0.02),
  ).rotation.x = -0.05
  add(rbox(kit, 0.14, 0.05, 0.22, casing, 1.05, 0.05, 0.82, 0.04))
  add(rbox(kit, 1.6, 0.012, 0.65, kit.m(0x10151a, { rough: 0.9, metal: 0 }), 0.2, 0.034, 0.9, 0.006))
  add(rbox(kit, 0.52, 1.18, 0.92, casing, 1.7, 0.6, -0.1, 0.04))
  const panel = kit.m(0x0c1013, { rough: 0.18, metal: 0.8, opacity: 0.55 })
  add(rbox(kit, 0.02, 1.0, 0.76, panel, 1.45, 0.62, -0.1, 0.01))
  const vent = ctex(kit, 'pcvent', 128, 256, (c, w, h) => {
    c.fillStyle = '#10151a'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#05080a'
    for (let y = 14; y < h - 14; y += 12) for (let x = 12; x < w - 12; x += 12) c.fillRect(x, y, 7, 7)
  })
  add(
    mesh(
      kit,
      new THREE.PlaneGeometry(0.46, 1.0),
      tex(0xffffff, vent, { rough: 0.6, metal: 0.6 }),
      1.7,
      0.6,
      0.364,
      false,
    ),
  )
  add(cyl(kit, 0.04, 0.02, led(0x4be08a), 1.7, 1.02, 0.37, 14).rotateX(Math.PI / 2))
  add(box(kit, 0.3, 0.06, 0.02, kit.m(0x06090b), 1.7, 0.2, 0.37))
  add(box(kit, 0.3, 0.015, 0.016, led(acc), 1.7, 0.1, 0.372))
  tube(
    [
      new THREE.Vector3(0.0, 0.75, -0.1),
      new THREE.Vector3(0.4, 0.1, -0.5),
      new THREE.Vector3(1.0, 0.04, -0.4),
      new THREE.Vector3(1.44, 0.45, -0.3),
    ],
    0.022,
    casing,
  )
  tube(
    [
      new THREE.Vector3(0.0, 0.05, 0.62),
      new THREE.Vector3(0.3, 0.04, 0.2),
      new THREE.Vector3(0.9, 0.04, -0.2),
      new THREE.Vector3(1.44, 0.2, -0.25),
    ],
    0.014,
    casing,
  )
  return { top: 2.1, anchor: 1.3 }
}
