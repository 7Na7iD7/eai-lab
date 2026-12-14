import * as THREE from 'three'
import type { Builder } from './context'

export function buildRouter(b: Builder): void {
  const { kit, P, group, tint, glowMat, add, box, cyl } = b
  b.top = 3.0
  const asph = tint(P.concreteDark.clone())
  kit.list.push(asph)
  asph.color.setHex(0x4b4e52)
  cyl(1.8, 1.9, 0.1, asph, 0, 0.14, 0, 48)
  const mark = kit.b(0xf5f5f0, 0.85)
  const ringM = add(new THREE.TorusGeometry(1.5, 0.025, 6, 64), mark, 0, 0.26, 0)
  ringM.rotation.x = Math.PI / 2
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const dash = add(
      new THREE.BoxGeometry(0.28, 0.01, 0.06),
      mark,
      Math.cos(a) * 1.0,
      0.27,
      Math.sin(a) * 1.0,
    )
    dash.rotation.y = -a
  }
  const grass = kit.m(0x4c7a3a, { rough: 0.95, metal: 0 })
  cyl(0.62, 0.7, 0.16, grass, 0, 0.18, 0, 28)
  cyl(0.05, 0.06, 2.0, P.steel, 0, 0.3, 0, 8)
  const sign = new THREE.Group()
  sign.position.y = 2.1
  group.add(sign)
  cyl(0.55, 0.55, 0.06, kit.m(0x1a5fb4, { rough: 0.5, metal: 0.1 }), 0, 0, 0, 32, sign).rotation.x =
    Math.PI / 2
  const cone = add(new THREE.ConeGeometry(0.2, 0.5, 3), glowMat(0xffffff, 0.5), 0, 0.1, 0.06, sign)
  cone.rotation.x = Math.PI / 2
  cone.rotation.z = Math.PI / 2
  box(0.1, 0.1, 0.1, P.steelDark, 0, -0.55, 0, sign)
  b.anim = (c) => {
    sign.rotation.y += c.dt * (0.7 + c.act * 6)
    sign.position.y = 2.1 + Math.sin(c.t * 2) * 0.04
  }
}
