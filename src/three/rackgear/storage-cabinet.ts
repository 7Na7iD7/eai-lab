import * as THREE from 'three'
import type { Kit } from '../kit'
import { Gear } from './types'
import { box } from './cache'
import { storageMat } from './face-mats-gear'

export function buildStorageCabinet(kit: Kit, accent: number, seed = 2): Gear {
  const group = new THREE.Group()
  const W = 0.62
  const D = 0.7
  const shell = kit.m(0x6b7f92, { metal: 0.55, rough: 0.5 })
  const c = new THREE.Mesh(box(kit, W, 1.1, D), shell)
  c.position.y = 0.55
  c.castShadow = true
  group.add(c)
  const leds = kit.m(0x0a1a10, { emissive: 0x35e07a, ei: 1.5 })
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(box(kit, W - 0.06, 0.24, 0.02), storageMat(kit, accent, seed + i))
    f.position.set(0, 0.2 + i * 0.26, D / 2 + 0.005)
    group.add(f)
    const l = new THREE.Mesh(box(kit, 0.02, 0.01, 0.008), leds)
    l.position.set(W / 2 - 0.05, 0.31 + i * 0.26, D / 2 + 0.02)
    group.add(l)
  }
  const handle = new THREE.Mesh(box(kit, W, 0.04, 0.04), kit.m(0x7d93a5, { metal: 0.9, rough: 0.3 }))
  handle.position.set(0, 1.12, 0)
  group.add(handle)
  return {
    group,
    mats: [leds],
    update(t, act, down) {
      leds.emissive.setHex(down ? 0xff2a3a : 0x35e07a)
      leds.emissiveIntensity = 0.4 + (0.5 + 0.5 * Math.sin(t * (4 + act * 14) + seed)) * 1.8
    },
  }
}
