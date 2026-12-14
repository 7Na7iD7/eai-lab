import * as THREE from 'three'
import type { Builder } from './context'

export function buildFilter(b: Builder): void {
  const { accent, P, group, tint, glowMat, add, box, cl } = b
  b.top = 3.4
  box(3.6, 0.1, 2.0, P.roof, 0, 0.16, 0.1)
  const arch = tint(cl(P.steelDark))
  box(0.22, 2.4, 0.5, arch, -1.3, 0.2, 0)
  box(0.22, 2.4, 0.5, arch, 1.3, 0.2, 0)
  box(2.8, 0.3, 0.5, arch, 0, 2.5, 0)
  box(2.4, 0.12, 0.12, P.yellow, 0, 2.15, 0.26)
  const bars: THREE.Mesh[] = []
  const gm: THREE.MeshStandardMaterial[] = []
  for (let i = 0; i < 6; i++) {
    const m = glowMat(accent, 0.6)
    gm.push(m)
    const b = add(new THREE.BoxGeometry(0.07, 1.9, 0.05), m, -1.0 + i * 0.4, 1.15, 0)
    bars.push(b)
  }
  box(0.8, 1.2, 0.8, P.white, -2.0, 0.16, 0.7)
  box(0.84, 0.12, 0.84, P.steelDark, -2.0, 1.36, 0.7)
  box(0.6, 0.5, 0.04, P.glass, -2.0, 0.7, 1.12)
  const boom = new THREE.Group()
  boom.position.set(1.9, 0.9, 0.9)
  group.add(boom)
  box(0.3, 0.9, 0.3, P.concrete, 0, -0.74, 0, boom)
  const stripes = 6
  for (let i = 0; i < stripes; i++)
    box(2.1 / stripes, 0.1, 0.1, i % 2 ? P.white : P.orange, -((i + 0.5) * 2.1) / stripes, 0, 0, boom)
  boom.rotation.z = 0
  b.anim = (c) => {
    bars.forEach((m, i) => {
      m.position.y = 1.15 + Math.sin(c.t * 6 + i * 0.9) * 0.05 * c.act
    })
    gm.forEach((m, i) => {
      m.emissiveIntensity = 0.3 + c.act * (1.2 + Math.sin(c.t * 8 + i) * 0.5) + c.night * 0.6
    })
    const want = c.act > 0.1 ? -0.95 : 0
    boom.rotation.z += (want - boom.rotation.z) * Math.min(1, c.dt * 6)
  }
}
