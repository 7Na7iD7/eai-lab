import { buildRack } from './rack'
import * as THREE from 'three'
import type { Kit } from '../kit'
import { corrugatedTex } from '../materials'
import { Gear } from './types'
import { box } from './cache'
import { RackGear } from './rack-config'

export function buildContainerDC(kit: Kit, accent: number, racks = 4, seed = 1): Gear {
  const group = new THREE.Group()
  const L = racks * 0.36 + 0.2
  const Hh = 0.95
  const Dd = 0.8
  const tex = corrugatedTex(kit, '#3b5368')
  tex.repeat.set(Math.max(1, L), 1)
  const wall = kit.m(0xffffff, { metal: 0.55, rough: 0.5 })
  wall.map = tex
  const inner = kit.m(0x0a1117, { metal: 0.3, rough: 0.7 })
  const mesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = true,
  ) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = cast
    m.receiveShadow = true
    group.add(m)
    return m
  }
  mesh(box(kit, L, 0.04, Dd), kit.m(0x2a3a48, { metal: 0.7, rough: 0.45 }), 0, 0.02, 0)
  mesh(box(kit, L, 0.04, Dd), wall, 0, Hh + 0.12, 0)
  mesh(box(kit, L, Hh, 0.03), wall, 0, Hh / 2 + 0.05, -Dd / 2 + 0.015)
  mesh(box(kit, 0.03, Hh, Dd), wall, -L / 2 + 0.015, Hh / 2 + 0.05, 0)
  mesh(box(kit, 0.03, Hh, Dd), wall, L / 2 - 0.015, Hh / 2 + 0.05, 0)
  mesh(box(kit, L - 0.06, Hh - 0.02, 0.01), inner, 0, Hh / 2 + 0.05, -Dd / 2 + 0.04, false)
  const strip = kit.m(0x111111, { emissive: 0xcfeaff, ei: 1.2 })
  mesh(box(kit, L - 0.2, 0.012, 0.03), strip, 0, Hh + 0.08, 0.1, false)
  const corners = kit.m(0xc0c8d0, { metal: 0.9, rough: 0.3 })
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      mesh(box(kit, 0.05, 0.05, 0.05), corners, sx * (L / 2 - 0.02), 0.025, sz * (Dd / 2 - 0.02), false)
  const rackGears: RackGear[] = []
  const rs = 0.5
  for (let i = 0; i < racks; i++) {
    const r = buildRack(kit, accent, { seed: seed + i, open: i % 2 === 0 })
    r.group.scale.setScalar(rs)
    r.group.position.set(-L / 2 + 0.28 + i * 0.36, 0.05, -Dd / 2 + 0.2 + 0.04)
    group.add(r.group)
    rackGears.push(r)
  }
  const hvacM = kit.m(0xc7d0d8, { metal: 0.6, rough: 0.45 })
  const dark = kit.m(0x1a232b, { metal: 0.6, rough: 0.5 })
  const fans: THREE.Group[] = []
  const nF = Math.max(1, Math.floor(racks / 2))
  for (let i = 0; i < nF; i++) {
    const x = -L / 2 + (L / nF) * (i + 0.5)
    mesh(box(kit, 0.5, 0.14, 0.5), hvacM, x, Hh + 0.21, -0.05)
    const f = new THREE.Group()
    f.position.set(x, Hh + 0.29, -0.05)
    for (let k = 0; k < 4; k++) {
      const b = new THREE.Mesh(box(kit, 0.11, 0.006, 0.035), dark)
      b.position.x = 0.07
      b.rotation.x = 0.3
      const p = new THREE.Group()
      p.rotation.y = (k / 4) * Math.PI * 2
      p.add(b)
      f.add(p)
    }
    group.add(f)
    fans.push(f)
    const ring = new THREE.Mesh(kit.g(new THREE.TorusGeometry(0.13, 0.012, 6, 20)), dark)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, Hh + 0.285, -0.05)
    group.add(ring)
  }
  const ladder = kit.m(0x5b7387, { metal: 0.8, rough: 0.4 })
  mesh(box(kit, L - 0.1, 0.02, 0.1), ladder, 0, Hh + 0.04, -0.15, false)
  return {
    group,
    update(t, act, down) {
      rackGears.forEach((r) => r.update(t, act, down))
      fans.forEach((f, i) => {
        f.rotation.y += (i % 2 ? 1 : -1) * (down ? 0 : 0.1 + act * 0.25)
      })
      strip.emissive.setHex(down ? 0xff4d5e : 0xcfeaff)
      strip.emissiveIntensity = down ? 0.4 + 0.6 * (Math.sin(t * 6) > 0 ? 1 : 0.2) : 1.1
    },
  }
}
