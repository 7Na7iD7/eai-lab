import * as THREE from 'three'
import { corrugatedTex } from '../materials'
import type { Builder } from './context'

export function buildAggregator(b: Builder): void {
  const { kit, accent, P, group, tint, add, box, cyl } = b
  b.top = 3.6
  const tex = corrugatedTex(kit, '#d9dde0')
  tex.repeat.set(2, 1)
  const silo = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.65 })
  kit.list.push(silo)
  tint(silo)
  for (const sx of [-0.62, 0.62]) {
    cyl(0.55, 0.55, 2.2, silo, sx, 0.8, -0.2, 32)
    add(new THREE.ConeGeometry(0.55, 0.45, 32), silo, sx, 3.25, -0.2)
    cyl(0.55, 0.14, 0.6, silo, sx, 0.16, -0.2, 32).scale.y = 1
  }
  box(1.8, 0.1, 0.5, P.steelDark, 0, 0.9, 0.9)
  box(0.5, 0.36, 1.2, P.steelDark, 0, 0.2, 0.6)
  add(
    new THREE.CylinderGeometry(1.0, 0.3, 0.8, 32, 1, true),
    kit.m(accent, { opacity: 0.55, side: THREE.DoubleSide, emissive: accent, ei: 0.2, rough: 0.2 }),
    0,
    3.5,
    0.9,
  )
  const drops: THREE.Mesh[] = []
  const dg = kit.g(new THREE.SphereGeometry(0.09, 10, 8))
  const cols = [0xff6b9a, 0xffd166, 0x4cc9f0]
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(dg, kit.b(cols[i]))
    group.add(m)
    drops.push(m)
  }
  const ladder = box(0.06, 3.2, 0.06, P.steelDark, -1.2, 0.2, -0.2)
  void ladder
  b.anim = (c) => {
    drops.forEach((m, i) => {
      const p = (c.t * (0.5 + c.act * 1.5) + i / 3) % 1
      const a = i * 2.1 + 0.3
      const r = 0.9 * (1 - p)
      m.position.set(Math.cos(a) * r, 3.9 - p * 1.4, 0.9 + Math.sin(a) * r)
      m.visible = c.act > 0.05 || c.busy > 0
    })
  }
}
