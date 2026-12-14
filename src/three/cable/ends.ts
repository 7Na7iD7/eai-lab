import * as THREE from 'three'
import type { CableCtx } from './types'

import { connector } from './connector'

export function addEnds({ kit, group, curve, o, r, detail }: CableCtx): THREE.MeshStandardMaterial[] {
  const a = curve.getPointAt(0)
  const b = curve.getPointAt(1)
  const ta = curve.getTangentAt(0)
  const tb = curve.getTangentAt(1)
  const ends: [THREE.Vector3, THREE.Vector3, number][] = [
    [a, ta, 1],
    [b, tb, -1],
  ]
  const leds: THREE.MeshStandardMaterial[] = []
  if (detail > 0) {
    for (const [p, tan, dir] of ends) {
      const con = connector(kit, o.jacket.hex, r)
      const d = tan.clone().multiplyScalar(-dir)
      con.position.copy(p)
      con.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d)
      con.scale.setScalar(0.9)
      group.add(con)
      const ledM = kit.m(0x07120a, { emissive: o.led ?? 0x35e07a, ei: 1.6, rough: 0.3 })
      leds.push(ledM)
      const led = new THREE.Mesh(kit.g(new THREE.SphereGeometry(r * 0.42, 10, 8)), ledM)
      led.position
        .copy(p)
        .add(d.clone().multiplyScalar(r * 3.4))
        .add(new THREE.Vector3(0, r * 2.2, 0))
      group.add(led)
    }
  }
  return leds
}
