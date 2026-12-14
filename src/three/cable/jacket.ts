import * as THREE from 'three'
import type { CableCtx } from './types'

import { jacketTexture } from './jacket-texture'

export function addJacket({ kit, group, curve, o, r, detail, len, segs }: CableCtx): void {
  const tex = jacketTexture(kit, o.jacket).clone()
  kit.t(tex)
  tex.needsUpdate = true
  tex.wrapS = THREE.RepeatWrapping
  tex.repeat.set(Math.max(1, len / 4.2), 1)
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    color: 0xffffff,
    metalness: 0,
    roughness: 0.46,
    clearcoat: detail ? 0.35 : 0,
    clearcoatRoughness: 0.35,
    sheen: detail ? 0.4 : 0,
    sheenRoughness: 0.6,
  })
  kit.list.push(mat)
  const jacket = new THREE.Mesh(kit.g(new THREE.TubeGeometry(curve, segs, r, detail ? 14 : 8, false)), mat)
  jacket.castShadow = detail > 0
  jacket.receiveShadow = true
  group.add(jacket)
}
