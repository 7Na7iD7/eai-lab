import * as THREE from 'three'
import type { Spec } from './types'

export function buildWheels(sp: Spec) {
  const fw = sp.wheelBase / 2
  const rw = -sp.wheelBase / 2
  const tire: THREE.BufferGeometry[] = []
  const rim: THREE.BufferGeometry[] = []
  const liner: THREE.BufferGeometry[] = []
  const tcyl = new THREE.CylinderGeometry(sp.r * 1.0, sp.r * 1.0, 0.15, 22)
  tcyl.rotateX(Math.PI / 2)
  const rm = new THREE.CylinderGeometry(sp.r * 0.66, sp.r * 0.66, 0.158, 14)
  rm.rotateX(Math.PI / 2)
  const hub = new THREE.CylinderGeometry(sp.r * 0.22, sp.r * 0.22, 0.17, 10)
  hub.rotateX(Math.PI / 2)
  const spoke = new THREE.BoxGeometry(sp.r * 1.2, sp.r * 0.12, 0.165)
  for (const wx of [rw, fw])
    for (const wz of [-1, 1]) {
      const zz = wz * (sp.wid / 2 - 0.03)
      const a = tcyl.clone()
      a.translate(wx, sp.r, zz)
      tire.push(a.toNonIndexed())
      const b = rm.clone()
      b.translate(wx, sp.r, zz)
      rim.push(b.toNonIndexed())
      for (let k = 0; k < 5; k++) {
        const sp2 = spoke.clone()
        sp2.rotateZ((k * Math.PI * 2) / 5 / 2 + 0.3)
        sp2.translate(wx, sp.r, zz)
        liner.push(sp2.toNonIndexed())
      }
      const hb = hub.clone()
      hb.translate(wx, sp.r, zz)
      liner.push(hb.toNonIndexed())
    }
  return { tire, rim, liner }
}
