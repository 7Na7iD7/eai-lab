import * as THREE from 'three'
import type { TopoKind } from '../../engine/topology'
import { COL, DEAD, MAXP } from './constants'
import { ang, route, tint, WHITE } from './helpers'
import type { Island, TopoView } from './types'

export function animateIsland(
  k: TopoKind,
  isl: Island,
  im: THREE.InstancedMesh,
  tmp: THREE.Object3D,
  v: TopoView,
  failing: boolean,
  pulse: number,
  dt: number,
) {
  const n = isl.nodes.length
  if (n < 2) return
  const pos = isl.nodes.map((b) => b.group.position)
  const bp = [0, 1, 2].map((i) => ang(i, 3).multiplyScalar(0.42))
  const heat = Math.min(1, v.heat[k])
  const hc = new THREE.Color(COL[k]).lerp(new THREE.Color(DEAD), heat)
  isl.group.scale.setScalar(v.focus === null || v.focus === k ? 1 : 0.86)
  isl.group.position.y = v.focus === k ? 0.6 : 0
  const target = Math.min(MAXP, Math.max(6, Math.round(v.rate / (k === 'p2p' ? 6 : 5))))
  while (isl.pk.length < target)
    isl.pk.push({
      a: Math.floor(Math.random() * n),
      b: Math.floor(Math.random() * n),
      u: Math.random(),
      v: 0.25 + Math.random() * 0.4,
    })
  isl.pk.length = target
  isl.center.forEach((b, i) => {
    const dead = failing && (k === 'hub' || (k === 'bus' && i === 0))
    tint(
      b,
      dead ? new THREE.Color(DEAD) : hc,
      dead ? 0.4 + pulse * 0.8 : 0.15 + heat * 0.9 * pulse,
      dead ? 0.6 : 0.3 + heat * 0.4,
    )
    const base = b.group.userData.s as number
    const s = base * (1 + (k === 'hub' ? heat * 0.2 : heat * 0.12) * pulse)
    b.group.scale.setScalar(s)
  })
  isl.nodes.forEach((b, i) => {
    const dead = failing && k === 'p2p' && i === 0
    const fr = i >= n - v.fresh
    const base = b.group.userData.s as number
    if (dead) tint(b, new THREE.Color(DEAD), 0.5 + pulse, 0.6)
    else if (fr) tint(b, WHITE, 0.4 + pulse * 0.4, 0.2)
    else tint(b, new THREE.Color(COL[k]), 0.08, 0.12)
    b.group.scale.setScalar(dead ? base * (1 + pulse * 0.2) : fr ? base * 1.15 : base)
  })
  const col = new THREE.Color()
  const p3 = new THREE.Vector3()
  let c = 0
  for (const p of isl.pk) {
    if (p.a >= n || p.b >= n || p.a === p.b) {
      p.a = Math.floor(Math.random() * n)
      p.b = (p.a + 1) % n
    }
    p.u += dt * p.v * (k === 'p2p' ? 1.4 : 1) * (1 + heat * (k === 'hub' ? -0.6 : 0))
    if (p.u >= 1) {
      p.u = 0
      p.a = Math.floor(Math.random() * n)
      p.b = (p.a + 1 + Math.floor(Math.random() * Math.max(1, n - 1))) % n
    }
    const toDead = failing && ((k === 'p2p' && p.b === 0) || k === 'hub')
    if (toDead && p.u > 0.5) {
      col.set(DEAD)
      route(k, { ...p, u: 0.5 }, pos, bp, p3)
    } else {
      col.set(0xffffff)
      if (k === 'bus' && failing && p.a % 3 === 0) col.set(0x9ff7e6)
      route(k, p, pos, bp, p3)
    }
    tmp.position.copy(p3)
    tmp.position.y += 0.4
    tmp.scale.setScalar(toDead && p.u > 0.5 ? 1.3 : 1)
    tmp.updateMatrix()
    im.setMatrixAt(c, tmp.matrix)
    im.setColorAt(c, col)
    c++
  }
  im.count = c
  im.instanceMatrix.needsUpdate = true
  if (im.instanceColor) im.instanceColor.needsUpdate = true
}
