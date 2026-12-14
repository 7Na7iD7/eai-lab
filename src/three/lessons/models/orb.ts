import * as THREE from 'three'
import { mesh, sph } from './primitives'
import { WHITE } from './constants'
import type { Dims, ModelCtx } from './types'

export function buildOrb(ctx: ModelCtx): Dims {
  const { kit, acc, dark, body, add, glow, spin } = ctx
  const lathe = [
    new THREE.Vector2(0.9, 0),
    new THREE.Vector2(0.92, 0.08),
    new THREE.Vector2(0.78, 0.14),
    new THREE.Vector2(0.5, 0.2),
    new THREE.Vector2(0.3, 0.45),
    new THREE.Vector2(0.26, 0.8),
    new THREE.Vector2(0.34, 0.9),
  ]
  const pl = mesh(
    kit,
    new THREE.LatheGeometry(lathe, 40),
    body(dark ? 0x3a4a5b : 0xb4bec9, { metal: 0.7, rough: 0.3 }),
    0,
    0,
    0,
  )
  add(pl)
  const core = kit.m(acc, { emissive: acc, ei: 1.0, rough: 0.15, metal: 0.1 })
  glow.push(core)
  add(sph(kit, 0.46, core, 0, 1.45, 0))
  const wire = mesh(
    kit,
    new THREE.IcosahedronGeometry(0.66, 1),
    new THREE.MeshBasicMaterial({ color: acc, wireframe: true, transparent: true, opacity: 0.45 }),
    0,
    1.45,
    0,
    false,
  )
  add(wire)
  spin.push({ o: wire, s: 0.4 })
  const metal = kit.m(0xcfd6dd, { rough: 0.22, metal: 0.95 })
  const mk = (rad: number, tilt: number, s: number) => {
    const ring = new THREE.Group()
    ring.position.set(0, 1.45, 0)
    ring.rotation.x = tilt
    const t = mesh(kit, new THREE.TorusGeometry(rad, 0.05, 14, 72), metal, 0, 0, 0)
    t.rotation.x = Math.PI / 2
    ring.add(t)
    ring.add(sph(kit, 0.09, core, rad, 0, 0))
    ring.add(sph(kit, 0.06, body(WHITE, { metal: 0.6 }), -rad, 0, 0))
    add(ring)
    spin.push({ o: ring, s })
  }
  mk(1.0, 0.2, 0.9)
  mk(0.8, 1.1, -1.3)
  mk(0.62, -0.7, 1.7)
  return { top: 2.6, anchor: 1.4 }
}
