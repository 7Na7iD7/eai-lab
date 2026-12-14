import * as THREE from 'three'
import type { Builder } from './context'

export function buildBreaker(b: Builder): void {
  const { kit, P, group, tint, add, box, cyl, cl } = b
  b.top = 3.6
  box(3.2, 0.1, 2.4, P.concrete, 0, 0.16, 0)
  const tank = tint(cl(P.steelDark))
  tank.color.setHex(0x607264)
  box(1.3, 1.3, 0.9, tank, -0.7, 0.26, -0.3)
  for (let i = 0; i < 7; i++) box(0.04, 1.0, 0.2, tank, -1.28 + i * 0.1, 0.4, 0.28)
  for (let i = 0; i < 3; i++) {
    const x = -1.05 + i * 0.35
    cyl(0.05, 0.05, 0.3, P.steelDark, x, 1.56, -0.3, 8)
    for (let k = 0; k < 4; k++)
      cyl(
        0.12 - k * 0.012,
        0.12 - k * 0.012,
        0.07,
        k % 2 ? P.white : kit.m(0x8a5b3c, { rough: 0.35, metal: 0.1 }),
        x,
        1.8 + k * 0.1,
        -0.3,
        14,
      )
  }
  const swb = box(1.0, 1.9, 0.7, tint(cl(P.steelDark)), 0.9, 0.26, -0.5)
  void swb
  const pivot = new THREE.Group()
  pivot.position.set(0.9, 1.1, 0.0)
  group.add(pivot)
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 10), P.steel, 0, 0.45, 0, pivot)
  add(
    new THREE.SphereGeometry(0.13, 12, 10),
    kit.m(0xff4d5e, { emissive: 0xff4d5e, ei: 0.5 }),
    0,
    0.92,
    0,
    pivot,
  )
  for (const sx of [-1.5, 1.5])
    for (let i = 0; i < 5; i++) box(0.03, 1.0, 0.03, P.steelDark, sx, 0.2, -1.0 + i * 0.5)
  box(3.0, 0.03, 0.03, P.steelDark, 0, 1.15, -1.0)
  const lampMat = kit.b(0x2ee59d)
  cyl(0.03, 0.03, 1.2, P.steel, 1.4, 0.2, 0.9, 8)
  const lamp = add(new THREE.SphereGeometry(0.2, 18, 14), lampMat, 1.4, 1.6, 0.9)
  const green = new THREE.Color(0x2ee59d)
  const redc = new THREE.Color(0xff4d5e)
  const amber = new THREE.Color(0xffb020)
  b.anim = (c) => {
    const st = Math.round(c.breaker)
    const ang = st === 0 ? 0.55 : st === 1 ? -0.55 : 0
    pivot.rotation.z += (ang - pivot.rotation.z) * Math.min(1, c.dt * 8)
    lampMat.color.copy(st === 0 ? green : st === 1 ? redc : amber)
    lamp.scale.setScalar(1 + (st === 1 ? Math.sin(c.t * 8) * 0.12 : 0))
  }
}
