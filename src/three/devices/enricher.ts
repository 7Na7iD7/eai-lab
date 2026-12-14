import * as THREE from 'three'
import { clamp } from '../math'
import {
  buildChiller,
  buildContainerDC,
  buildFiber,
  buildGenerator,
  buildRack,
  buildStatusPanel,
} from '../rackgear'
import { num } from './values'
import type { Builder } from './context'

export function buildEnricher(b: Builder): void {
  const { kit, accent, seed, P, group, def, tint, box, cyl, place, cl, quality, gears } = b
  b.top = 3.0
  const hall = tint(cl(P.concrete))
  box(3.2, 1.25, 1.0, hall, 0, 0.16, -1.15)
  box(3.3, 0.08, 1.1, P.steelDark, 0, 1.41, -1.15)
  for (let i = 0; i < 9; i++) box(2.9, 0.012, 0.06, P.steel, 0, 0.34 + i * 0.11, -0.64)
  const roofFans = buildChiller(kit)
  place(roofFans, 0, 1.49, -1.15, 0, 1.2)
  const sp = buildStatusPanel(kit, def.id.toUpperCase(), accent, 1.5, 0.52)
  sp.mesh.position.set(0, 1.0, -0.62)
  group.add(sp.mesh)
  const dc = buildContainerDC(kit, accent, quality >= 1 ? 5 : 3, seed)
  place(dc, 0, 0.16, 0.35)
  const chiller = buildChiller(kit)
  place(chiller, 1.55, 0.16, -0.2, -Math.PI / 2)
  const gen = buildGenerator(kit)
  place(gen, -1.6, 0.16, -0.25, Math.PI / 2)
  const rackOut = buildRack(kit, accent, { seed: seed + 3, open: true })
  place(rackOut, 1.35, 0.16, 1.3, -0.4, 0.8)
  const rackOut2 = buildRack(kit, accent, {
    seed: seed + 5,
    open: false,
    layout: ['sw', 'pp', 'srv', 'srv', 'srv', 'sto', 'srv', 'srv', 'blank'],
  })
  place(rackOut2, -1.35, 0.16, 1.3, 0.4, 0.8)
  const pipeM = P.steel
  cyl(0.04, 0.04, 1.1, pipeM, 1.0, 0.3, 0.05, 8).rotation.z = Math.PI / 2
  cyl(0.04, 0.04, 0.6, pipeM, 0.9, 0.2, -0.2, 8).rotation.x = Math.PI / 2
  if (quality >= 1) {
    const fibers = [
      buildFiber(
        kit,
        [
          new THREE.Vector3(-0.6, 0.62, -0.58),
          new THREE.Vector3(-0.7, 0.9, -0.2),
          new THREE.Vector3(-0.6, 1.3, 0.3),
          new THREE.Vector3(-0.3, 1.34, 0.4),
        ],
        accent,
      ),
      buildFiber(
        kit,
        [
          new THREE.Vector3(0.6, 0.62, -0.58),
          new THREE.Vector3(0.7, 0.8, -0.1),
          new THREE.Vector3(0.9, 0.34, 0.9),
          new THREE.Vector3(1.3, 0.3, 1.2),
        ],
        0x35d6ff,
      ),
      buildFiber(
        kit,
        [
          new THREE.Vector3(-0.5, 0.3, 0.8),
          new THREE.Vector3(-0.9, 0.22, 1.0),
          new THREE.Vector3(-1.2, 0.3, 1.25),
        ],
        0xffc400,
      ),
    ]
    for (const f of fibers) {
      group.add(f.group)
      gears.push({ group: f.group, update: (t, act) => f.update(t, act) })
    }
  }
  const cap = Math.max(1, num(def.cfg.c, 1))
  gears.push({ group: sp.mesh, update: (t) => void t })
  b.anim = (c) => {
    sp.set(c.t, clamp(c.busy / cap, 0, 1), c.depth, c.down > 0)
  }
}
