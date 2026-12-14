import * as THREE from 'three'
import { buildCable, JACKETS } from '../cable'
import type { TopoKind } from '../../engine/topology'
import type { Kit } from '../kit'
import { buildModel, type Built } from '../lessons/models'
import type { ActorDef } from '../lessons/types'
import { COL } from './constants'
import { ang } from './helpers'
import type { Island } from './types'

function makeModel(
  kit: Kit,
  model: ActorDef['model'],
  x: number,
  z: number,
  scale: number,
  color: number,
  yaw = 0,
): Built {
  const b = buildModel({ id: 'n', model, at: [x, 0, z], label: '', scale, color, yaw }, kit)
  b.group.userData.s = scale
  return b
}

export function clearIsland(isl: Island) {
  for (const b of [...isl.nodes, ...isl.center]) isl.group.remove(b.group)
  if (isl.links) {
    isl.group.remove(isl.links)
  }
  isl.nodes = []
  isl.center = []
  isl.links = null
}

export function buildIsland(k: TopoKind, isl: Island, kit: Kit, n: number, fresh: number) {
  const linkGroup = new THREE.Group()
  const detail: 0 | 1 = n > 7 ? 0 : 1
  const push = (a: THREE.Vector3, b: THREE.Vector3, fr: boolean, op = 1) => {
    const len = a.distanceTo(b)
    const mid = a.clone().lerp(b, 0.5)
    mid.y = Math.max(0.1, mid.y - Math.min(0.18, len * 0.03))
    const q1 = a.clone().lerp(b, 0.25)
    q1.y = Math.max(0.1, q1.y - 0.03)
    const q3 = a.clone().lerp(b, 0.75)
    q3.y = Math.max(0.1, q3.y - 0.03)
    const curve = new THREE.CatmullRomCurve3([a, q1, mid, q3, b])
    const jacket = fr
      ? JACKETS[5]
      : k === 'p2p'
        ? JACKETS[4]
        : k === 'hub'
          ? JACKETS[3]
          : JACKETS[op < 0.85 ? 1 : 0]
    const rig = buildCable(kit, curve, {
      jacket,
      radius: k === 'bus' && op >= 0.85 ? 0.055 : 0.04,
      detail,
      segs: 28,
      led: fr ? 0xffb020 : 0x35e07a,
    })
    linkGroup.add(rig.group)
  }
  const isFresh = (i: number) => i >= n - fresh
  const pos = Array.from({ length: n }, (_, i) => ang(i, n))
  for (let i = 0; i < n; i++) {
    const yaw = Math.atan2(-pos[i].x, -pos[i].z)
    const b = makeModel(
      kit,
      i % 3 === 2 ? 'server' : 'client',
      pos[i].x,
      pos[i].z,
      i % 3 === 2 ? 0.45 : 0.5,
      COL[k],
      yaw,
    )
    isl.group.add(b.group)
    isl.nodes.push(b)
  }
  if (k === 'p2p') {
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        push(pos[i].clone().setY(0.35), pos[j].clone().setY(0.35), isFresh(i) || isFresh(j), 0.55)
  } else if (k === 'hub') {
    const h = makeModel(kit, 'router', 0, 0, 1.5, COL.hub)
    isl.group.add(h.group)
    isl.center.push(h)
    for (let i = 0; i < n; i++)
      push(pos[i].clone().setY(0.35), new THREE.Vector3(0, 0.35, 0), isFresh(i), 0.8)
  } else {
    const bp = [0, 1, 2].map((i) => ang(i, 3).multiplyScalar(0.42))
    bp.forEach((p) => {
      const b = makeModel(kit, 'orb', p.x, p.z, 0.55, COL.bus)
      isl.group.add(b.group)
      isl.center.push(b)
    })
    for (let i = 0; i < 3; i++) push(bp[i].clone().setY(0.35), bp[(i + 1) % 3].clone().setY(0.35), false, 0.9)
    for (let i = 0; i < n; i++) push(pos[i].clone().setY(0.35), bp[i % 3].clone().setY(0.35), isFresh(i), 0.8)
  }
  isl.links = linkGroup
  isl.group.add(linkGroup)
  isl.pk = []
}
