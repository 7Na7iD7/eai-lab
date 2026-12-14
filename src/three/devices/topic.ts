import * as THREE from 'three'
import type { Builder } from './context'

export function buildTopic(b: Builder): void {
  const { kit, accent, P, tint, glowMat, add, box, cyl, cl } = b
  b.top = 5.6
  box(1.6, 0.9, 1.4, tint(cl(P.concrete)), 0.0, 0.16, 0.6)
  box(0.4, 0.62, 0.05, P.steelDark, 0, 0.16, 1.32)
  const legs: THREE.Mesh[] = []
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const l = cyl(0.05, 0.07, 4.2, tint(cl(P.steel)), sx * 0.5, 0.16, sz * 0.5 - 0.3, 8)
    l.rotation.set(sz * 0.07, 0, -sx * 0.07)
    legs.push(l)
  }
  for (let i = 0; i < 7; i++) {
    const y = 0.6 + i * 0.58
    const w = 1.0 - i * 0.1
    box(w, 0.035, 0.035, i % 2 ? P.orange : P.white, 0, y, -0.3 + w / 2)
    box(w, 0.035, 0.035, i % 2 ? P.orange : P.white, 0, y, -0.3 - w / 2)
    box(0.035, 0.035, w, i % 2 ? P.orange : P.white, w / 2, y, -0.3)
    box(0.035, 0.035, w, i % 2 ? P.orange : P.white, -w / 2, y, -0.3)
  }
  box(1.0, 0.08, 1.0, P.steelDark, 0, 3.9, -0.3)
  for (const [ax, az, ry] of [
    [0.55, -0.3, Math.PI / 2],
    [-0.55, -0.3, -Math.PI / 2],
    [0, 0.25, 0],
  ]) {
    const dish = add(
      new THREE.SphereGeometry(0.34, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4),
      P.white,
      ax,
      4.15,
      az,
    )
    dish.rotation.set(Math.PI / 2.4, ry, 0)
  }
  cyl(0.025, 0.035, 1.3, P.steel, 0, 3.95, -0.3, 8)
  const orb = add(new THREE.SphereGeometry(0.16, 16, 12), glowMat(0xff3b3b, 1.4), 0, 5.35, -0.3)
  const rs: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const r = add(new THREE.TorusGeometry(0.7, 0.035, 8, 48), kit.b(accent, 0.6, true), 0, 4.3, -0.3)
    r.rotation.x = Math.PI / 2
    rs.push(r)
  }
  b.anim = (c) => {
    orb.scale.setScalar(1 + c.act * 0.8 + Math.sin(c.t * 5) * 0.1)
    rs.forEach((r, i) => {
      const p = (c.t * (0.4 + c.act * 1.2) + i / 3) % 1
      r.scale.setScalar(0.5 + p * 2.8)
      ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (0.2 + c.act * 0.7)
    })
  }
}
