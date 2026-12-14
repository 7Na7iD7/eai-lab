import * as THREE from 'three'
import type { Kit } from '../kit'

export function connector(kit: Kit, jacket: number, r: number): THREE.Group {
  const g = new THREE.Group()
  const rubber = kit.m(0x14181c, { metal: 0.05, rough: 0.75 })
  const brass = kit.m(0xc9a23a, { metal: 1, rough: 0.25 })
  const plastic = kit.m(jacket, { metal: 0, rough: 0.5 })
  const steel = kit.m(0xb4bcc4, { metal: 1, rough: 0.28 })
  const prof = [
    new THREE.Vector2(r * 1.0, 0),
    new THREE.Vector2(r * 1.55, r * 0.5),
    new THREE.Vector2(r * 1.25, r * 1.1),
    new THREE.Vector2(r * 1.55, r * 1.7),
    new THREE.Vector2(r * 1.3, r * 2.3),
    new THREE.Vector2(r * 1.75, r * 3.2),
    new THREE.Vector2(r * 1.75, r * 4.2),
  ]
  const boot = new THREE.Mesh(kit.g(new THREE.LatheGeometry(prof, 18)), rubber)
  boot.rotation.z = -Math.PI / 2
  boot.castShadow = true
  g.add(boot)
  const body = new THREE.Mesh(kit.g(new THREE.BoxGeometry(r * 3.4, r * 3.6, r * 3.6)), plastic)
  body.position.x = r * 5.9
  body.castShadow = true
  g.add(body)
  const latch = new THREE.Mesh(kit.g(new THREE.BoxGeometry(r * 2.2, r * 0.5, r * 2.4)), plastic)
  latch.position.set(r * 5.4, r * 2.0, 0)
  latch.rotation.z = -0.25
  g.add(latch)
  for (const z of [-1, 1]) {
    const f = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(r * 0.55, r * 0.55, r * 2.0, 12)), brass)
    f.rotation.z = Math.PI / 2
    f.position.set(r * 8.4, 0, z * r * 0.9)
    g.add(f)
    const tip = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(r * 0.2, r * 0.2, r * 0.1, 10)), steel)
    tip.rotation.z = Math.PI / 2
    tip.position.set(r * 9.45, 0, z * r * 0.9)
    g.add(tip)
  }
  return g
}
