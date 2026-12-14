import * as THREE from 'three'
import { clamp, levelFromDepth, stackSlot } from '../math'
import { Badge } from '../kit'
import type { Builder } from './context'

export function buildDlq(b: Builder): void {
  const { kit, P, group, tint, glowMat, add, box, cyl, cl } = b
  b.top = 3.0
  const wall = tint(cl(P.concrete))
  wall.color.setHex(0xb8b2a6)
  box(3.0, 1.2, 0.2, wall, 0, 0.16, -1.2)
  box(0.2, 1.2, 2.4, wall, -1.4, 0.16, 0)
  box(0.2, 1.2, 2.4, wall, 1.4, 0.16, 0)
  const skip = tint(cl(P.orange))
  box(1.1, 0.6, 0.8, skip, -0.6, 0.2, -0.6)
  box(1.1, 0.6, 0.8, tint(cl(P.steelDark)), 0.7, 0.2, -0.6)
  for (let i = 0; i < 5; i++) box(0.04, 0.5, 0.82, P.steelDark, -1.0 + i * 0.25, 0.28, -0.6)
  const glowMatD = kit.b(0xff4d5e, 0.4, true)
  const glow = add(new THREE.PlaneGeometry(1.8, 1.4), glowMatD, 0, 1.4, 0.4)
  glow.rotation.x = -Math.PI / 2
  const trashGeo = kit.g(new THREE.BoxGeometry(0.28, 0.2, 0.2))
  const tm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0.1 })
  kit.list.push(tm)
  const trash = new THREE.InstancedMesh(trashGeo, tm, 36)
  trash.castShadow = true
  trash.count = 0
  const d = new THREE.Object3D()
  const junk = [0xc0392b, 0x7f8c8d, 0xd4a017, 0x34495e, 0x8e5a3c]
  for (let i = 0; i < 36; i++) {
    const s = stackSlot(i, 4, 3)
    d.position.set(-0.55 + s.c * 0.36 + (i % 2) * 0.05, 0.4 + s.l * 0.22, 0.15 + s.r * 0.4)
    d.rotation.set(0.3 * ((i % 3) - 1), i * 0.9, 0.2 * ((i % 4) - 1.5))
    d.updateMatrix()
    trash.setMatrixAt(i, d.matrix)
    trash.setColorAt(i, new THREE.Color(junk[i % junk.length]))
  }
  group.add(trash)
  cyl(0.04, 0.04, 1.6, P.steel, 1.2, 0.2, 1.0, 8)
  box(0.7, 0.4, 0.05, glowMat(0xff4d5e, 0.6), 1.2, 1.55, 1.0)
  const badge = (b.badge = new Badge(kit, '#ff4d5e'))
  badge.sprite.position.set(0, 2.5, 0)
  group.add(badge.sprite)
  b.anim = (c) => {
    const fill = clamp(c.depth / 20, 0, 1)
    trash.count = levelFromDepth(c.depth, 36)
    glowMatD.opacity = 0.12 + fill * 0.7
    glow.position.y = 0.6 + fill * 0.8
    badge.set(c.depth)
  }
}
