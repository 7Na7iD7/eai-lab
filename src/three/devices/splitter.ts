import * as THREE from 'three'
import type { Builder } from './context'

export function buildSplitter(b: Builder): void {
  const { kit, P, tint, add, box, cyl, cl } = b
  b.top = 3.0
  box(2.8, 0.14, 2.2, P.concrete, 0, 0.16, 0)
  const pipeM = tint(cl(P.steel))
  const inP = add(new THREE.CylinderGeometry(0.2, 0.2, 1.5, 20), pipeM, -1.0, 1.0, 0)
  inP.rotation.z = Math.PI / 2
  add(new THREE.SphereGeometry(0.34, 20, 16), pipeM, -0.2, 1.0, 0)
  const flows: THREE.Mesh[] = []
  const cols = [0xff6b9a, 0xffd166, 0x4cc9f0]
  for (let i = 0; i < 3; i++) {
    const a = ((i - 1) * 34 * Math.PI) / 180
    const L = 1.4
    const pm = add(
      new THREE.CylinderGeometry(0.15, 0.15, L, 18),
      pipeM,
      0.4 + Math.cos(a) * (L / 2),
      1.0 + Math.sin(a) * (L / 2),
      (i - 1) * 0.05,
    )
    pm.rotation.z = Math.PI / 2 + a
    const inner = add(
      new THREE.CylinderGeometry(0.075, 0.075, L * 0.92, 10),
      kit.b(cols[i], 0.7, true),
      pm.position.x,
      pm.position.y,
      pm.position.z,
    )
    inner.rotation.z = pm.rotation.z
    flows.push(inner)
    const fl = add(
      new THREE.CylinderGeometry(0.22, 0.22, 0.06, 18),
      P.steelDark,
      0.4 + Math.cos(a) * L,
      1.0 + Math.sin(a) * L,
      (i - 1) * 0.05,
    )
    fl.rotation.z = Math.PI / 2 + a
  }
  const fin = add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 18), P.steelDark, -1.7, 1.0, 0)
  fin.rotation.z = Math.PI / 2
  const wheel = add(new THREE.TorusGeometry(0.2, 0.03, 8, 20), P.orange, -0.2, 1.6, 0)
  wheel.rotation.x = Math.PI / 2
  cyl(0.03, 0.03, 0.3, P.steelDark, -0.2, 1.3, 0, 8)
  const gauge = add(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20), P.white, 0.8, 1.45, 0.0)
  gauge.rotation.x = Math.PI / 2
  const inb = add(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 10), kit.b(0xffffff, 0.8, true), -1.0, 1.0, 0)
  inb.rotation.z = Math.PI / 2
  b.anim = (c) => {
    flows.forEach((b, i) => {
      ;(b.material as THREE.MeshBasicMaterial).opacity = 0.25 + c.act * 0.7 + Math.sin(c.t * 4 + i) * 0.08
    })
    ;(inb.material as THREE.MeshBasicMaterial).opacity = 0.3 + c.act * 0.6
    wheel.rotation.z += c.dt * c.act * 3
  }
}
