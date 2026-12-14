import * as THREE from 'three'
import type { Spec } from './types'
import { bar, box, extrude, poly, spline } from './geometry-utils'

function silhouette(sp: Spec): THREE.Shape {
  const h = sp.len / 2
  const ar = sp.r * 1.28
  const fw = sp.wheelBase / 2
  const rw = -sp.wheelBase / 2
  const sh = new THREE.Shape()
  sh.moveTo(-h, 0.1)
  sh.lineTo(-h, sp.trunk * 0.7)
  const top = spline(
    [
      [-h, sp.trunk * 0.7],
      [-h + 0.04, sp.trunk * 0.96],
      [-h + 0.2, sp.trunk],
      [sp.cabA, sp.belt],
    ],
    8,
  )
  for (const p of top.slice(1)) sh.lineTo(p[0], p[1])
  sh.lineTo(sp.cabD + 0.04, sp.belt)
  const hood = spline(
    [
      [sp.cabD + 0.04, sp.belt],
      [sp.cabD + 0.3, sp.hood + 0.02],
      [h - 0.18, sp.hood],
      [h - 0.03, sp.hood - 0.06],
      [h, sp.hood - 0.14],
    ],
    12,
  )
  for (const p of hood.slice(1)) sh.lineTo(p[0], p[1])
  sh.lineTo(h, 0.1)
  sh.lineTo(fw + ar, 0.1)
  sh.lineTo(fw + ar, sp.r)
  sh.absarc(fw, sp.r, ar, 0, Math.PI, false)
  sh.lineTo(fw - ar, 0.1)
  sh.lineTo(rw + ar, 0.1)
  sh.lineTo(rw + ar, sp.r)
  sh.absarc(rw, sp.r, ar, 0, Math.PI, false)
  sh.lineTo(rw - ar, 0.1)
  sh.closePath()
  return sh
}

export function buildBody(sp: Spec, truck: boolean) {
  const h = sp.len / 2
  const bevel = 0.035
  const bodyG = new THREE.ExtrudeGeometry(silhouette(sp), {
    depth: sp.wid - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 14,
  })
  bodyG.translate(0, 0, -(sp.wid - bevel * 2) / 2)
  const body: THREE.BufferGeometry[] = [bodyG.toNonIndexed()]

  const gw = sp.wid * sp.glassScale
  const glassPts: [number, number][] = [
    [sp.cabA + 0.005, sp.belt + 0.01],
    [sp.cabB, sp.roof - 0.03],
    [sp.cabC, sp.roof - 0.03],
    [sp.cabD, sp.belt + 0.01],
  ]
  const glass: THREE.BufferGeometry[] = [extrude(poly(glassPts), gw, 0)]
  body.push(
    box(
      Math.max(0.12, sp.cabC - sp.cabB + 0.08),
      0.04,
      sp.wid * 0.94,
      (sp.cabB + sp.cabC) / 2,
      sp.roof - 0.015,
      0,
    ),
  )
  for (const sz of [-1, 1]) {
    const zz = sz * (gw / 2)
    body.push(bar(sp.cabD, sp.belt, sp.cabC, sp.roof - 0.02, 0.035, zz, 0.035))
    body.push(bar(sp.cabA, sp.belt, sp.cabB, sp.roof - 0.02, 0.04, zz, 0.035))
    const bx = (sp.cabB + sp.cabC) / 2 - 0.02
    body.push(bar(bx, sp.belt, bx, sp.roof - 0.02, 0.03, zz, 0.035))
  }
  if (truck) body.push(box(0.98, 0.8, sp.wid * 0.98, -h + 0.5, 0.52, 0))
  return { body, glass }
}
