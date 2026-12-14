import * as THREE from 'three'
import type { CableCtx } from './types'

export function addPoles({ kit, group, curve, r, len, o }: CableCtx): void {
  const ground = o.ground ?? 0
  const post = kit.m(0x8a9097, { metal: 0.15, rough: 0.8 })
  const steel = kit.m(0x9aa3ab, { metal: 0.9, rough: 0.35 })
  const base = kit.m(0x6b7076, { metal: 0.1, rough: 0.9 })
  const n = Math.max(0, Math.floor(len / 3.4) - 1)
  for (let i = 1; i <= n; i++) {
    const u = i / (n + 1)
    const p = curve.getPointAt(u)
    const h = p.y - ground - r * 1.1
    if (h < 0.18) continue
    const pole = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.035, 0.05, h, 10)), post)
    pole.position.set(p.x, ground + h / 2, p.z)
    pole.castShadow = true
    group.add(pole)
    const foot = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.13, 0.15, 0.06, 14)), base)
    foot.position.set(p.x, ground + 0.03, p.z)
    foot.receiveShadow = true
    group.add(foot)
    const cradle = new THREE.Mesh(kit.g(new THREE.TorusGeometry(r * 1.5, r * 0.28, 8, 14, Math.PI)), steel)
    const tan = curve.getTangentAt(u)
    cradle.position.set(p.x, p.y - r * 0.1, p.z)
    cradle.rotation.set(0, Math.atan2(tan.x, tan.z) + Math.PI, 0)
    cradle.rotateZ(Math.PI)
    group.add(cradle)
    const bolt = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 0.05, 6)), steel)
    bolt.position.set(p.x, p.y - r * 1.55, p.z)
    group.add(bolt)
  }
}
