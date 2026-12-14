import * as THREE from 'three'
import { RADAR_AXES, type TopoKind } from '../../engine/topology'
import type { Kit, Theme } from '../kit'
import { textSprite } from '../lessons/stage'
import { COL, KINDS, RR } from './constants'
import { css } from './helpers'
import type { Pillar } from './types'

const DEPTH: Record<TopoKind, number> = { p2p: 0.7, hub: 1.2, bus: 1.7 }

function buildBody(d: Kit, k: TopoKind, vals: number[], prism: THREE.Group) {
  const n = RADAR_AXES.length
  const shape = new THREE.Shape()
  vals.forEach((v, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(a) * RR * v
    const y = Math.sin(a) * RR * v
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  })
  shape.closePath()
  const geo = d.g(
    new THREE.ExtrudeGeometry(shape, {
      depth: DEPTH[k],
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    }),
  )
  geo.rotateX(Math.PI / 2)
  const m = d.m(COL[k], { rough: 0.2, metal: 0.2, opacity: 0.45, emissive: COL[k], ei: 0.28 })
  const body = new THREE.Mesh(geo, m)
  body.position.y = DEPTH[k] - 0.2
  body.castShadow = true
  prism.add(body)
  const edges = new THREE.LineSegments(
    d.g(new THREE.EdgesGeometry(geo, 20)),
    new THREE.LineBasicMaterial({ color: COL[k] }),
  )
  d.list.push(edges.material as THREE.Material)
  edges.position.y = DEPTH[k] - 0.2
  prism.add(edges)
}

function buildPillars(
  d: Kit,
  th: Theme,
  k: TopoKind,
  vals: number[],
  scores: Record<TopoKind, number[]>,
  prism: THREE.Group,
  pillars: Pillar[],
) {
  const n = RADAR_AXES.length
  vals.forEach((v, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(a) * RR * v
    const z = Math.sin(a) * RR * v
    const h = 0.4 + v * 2.6
    const pil = new THREE.Mesh(
      d.g(new THREE.CylinderGeometry(0.1, 0.1, h, 14)),
      d.m(COL[k], { rough: 0.15, metal: 0.8, emissive: COL[k], ei: 0.35 }),
    )
    pil.position.set(x, -0.2 + h / 2, z)
    pil.castShadow = true
    prism.add(pil)
    const cap = new THREE.Mesh(
      d.g(new THREE.SphereGeometry(0.22, 18, 14)),
      d.m(COL[k], { rough: 0.1, metal: 0.1, emissive: COL[k], ei: 1.5 }),
    )
    cap.position.set(x, -0.2 + h + 0.1, z)
    prism.add(cap)
    const bestHere = KINDS.every((o) => scores[o][i] <= scores[k][i] + 1e-9)
    if (!bestHere) {
      pillars.push({ m: pil, k: v, base: h })
      pillars.push({ m: cap, k: v, base: h })
      return
    }
    const val = textSprite(
      d,
      `${Math.round(scores[k][i] * 100)}`,
      undefined,
      css(COL[k]),
      th.labelBg,
      css(COL[k]),
      0.36,
    )
    val.position.set(x, -0.2 + h + 0.7, z)
    prism.add(val)
    pillars.push({ m: pil, k: v, base: h })
    pillars.push({ m: cap, k: v, base: h })
    pillars.push({ m: val, k: v, base: h })
  })
}

export function buildPrisms(
  d: Kit,
  th: Theme,
  scores: Record<TopoKind, number[]>,
  prisms: THREE.Group,
): Pillar[] {
  const pillars: Pillar[] = []
  for (const k of KINDS) {
    const vals = scores[k].map((v) => Math.max(0.05, v))
    const prism = new THREE.Group()
    buildBody(d, k, vals, prism)
    buildPillars(d, th, k, vals, scores, prism, pillars)
    prisms.add(prism)
  }
  return pillars
}
