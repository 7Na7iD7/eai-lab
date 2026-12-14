import * as THREE from 'three'
import type { Builder } from './context'

export function buildIdem(b: Builder): void {
  const { accent, P, group, tint, glowMat, add, box, cyl, cl } = b
  b.top = 3.6
  const stone = tint(cl(P.concrete))
  stone.color.setHex(0xe3dfd4)
  for (let i = 0; i < 3; i++) box(3.0 - i * 0.2, 0.1, 2.0 - i * 0.2, stone, 0, 0.16 + i * 0.1, -0.2)
  for (let i = 0; i < 5; i++) cyl(0.14, 0.16, 1.7, stone, -1.12 + i * 0.56, 0.46, 0.35, 18)
  box(2.9, 0.18, 1.5, stone, 0, 2.16, 0.1)
  const sh = new THREE.Shape()
  sh.moveTo(-1.5, 0)
  sh.lineTo(1.5, 0)
  sh.lineTo(0, 0.6)
  sh.closePath()
  const eg = new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false })
  eg.translate(0, 0, -0.7)
  add(eg, stone, 0, 2.34, 0.1)
  box(2.0, 1.5, 0.8, stone, 0, 0.46, -0.55)
  const pad = add(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 28), glowMat(accent, 0.9), 0, 0.72, 1.45)
  cyl(0.55, 0.55, 0.12, P.wood, 0, 0.16, 1.45, 28)
  const stamp = new THREE.Group()
  stamp.position.set(0, 0, 1.45)
  group.add(stamp)
  add(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 24), P.steelDark, 0, 0, 0, stamp)
  add(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 14), P.wood, 0, 0.42, 0, stamp)
  add(new THREE.SphereGeometry(0.24, 18, 14), P.wood, 0, 0.9, 0, stamp)
  b.anim = (c) => {
    const press = c.act > 0.15 ? (Math.sin(c.t * 10) * 0.5 + 0.5) * c.act : 0
    stamp.position.y = 1.35 - press * 0.55
    const pm = pad.material as THREE.MeshStandardMaterial
    pm.emissiveIntensity = 0.3 + press * 1.4 + c.night * 0.5
  }
}
