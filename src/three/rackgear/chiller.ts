import * as THREE from 'three'
import type { Kit } from '../kit'
import { Gear } from './types'
import { box } from './cache'
import { perfMat } from './perf-mat'

export function buildChiller(kit: Kit): Gear {
  const group = new THREE.Group()
  const bodyM = kit.m(0xb9c4cc, { metal: 0.6, rough: 0.45 })
  const dark = kit.m(0x1a232b, { metal: 0.6, rough: 0.5 })
  const body = new THREE.Mesh(box(kit, 1.0, 0.5, 0.6), bodyM)
  body.position.y = 0.25
  body.castShadow = true
  group.add(body)
  const fans: THREE.Group[] = []
  for (const x of [-0.25, 0.25]) {
    const ring = new THREE.Mesh(kit.g(new THREE.TorusGeometry(0.19, 0.015, 8, 28)), dark)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, 0.52, 0)
    group.add(ring)
    const f = new THREE.Group()
    f.position.set(x, 0.5, 0)
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(box(kit, 0.17, 0.008, 0.045), dark)
      b.position.set(0.1, 0, 0)
      const p = new THREE.Group()
      p.rotation.y = (i / 5) * Math.PI * 2
      b.rotation.x = 0.3
      p.add(b)
      f.add(p)
    }
    const hub = new THREE.Mesh(
      kit.g(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12)),
      kit.m(0x6c7a86, { metal: 0.9, rough: 0.3 }),
    )
    f.add(hub)
    group.add(f)
    fans.push(f)
    const grille = new THREE.Mesh(kit.g(new THREE.CircleGeometry(0.19, 28)), perfMat(kit))
    grille.rotation.x = -Math.PI / 2
    grille.position.set(x, 0.535, 0)
    group.add(grille)
  }
  for (let i = 0; i < 6; i++) {
    const v = new THREE.Mesh(box(kit, 0.02, 0.36, 0.01), dark)
    v.position.set(-0.4 + i * 0.075, 0.25, 0.305)
    group.add(v)
  }
  return {
    group,
    update(t, act, down) {
      const sp = down ? 0 : 5 + act * 14
      fans.forEach((f, i) => {
        f.rotation.y += (i ? 1 : -1) * sp * 0.016
      })
    },
  }
}
