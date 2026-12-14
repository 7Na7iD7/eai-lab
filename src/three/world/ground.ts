import * as THREE from 'three'
import type { Kit } from '../kit'
import { asphaltTex, grassTex, plazaTex } from '../materials'

export function createGround(kit: Kit): THREE.Mesh {
  const gt = grassTex(kit)
  gt.repeat.set(70, 70)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(700, 700),
    new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95, metalness: 0 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.04
  ground.receiveShadow = true
  return ground
}

export function createPlaza(kit: Kit): THREE.Mesh {
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({ map: plazaTex(kit), roughness: 0.78, metalness: 0.02 }),
  )
  plaza.rotation.x = -Math.PI / 2
  plaza.position.y = 0.0
  plaza.receiveShadow = true
  return plaza
}

export function createCurb(kit: Kit): THREE.Mesh {
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.12, 1),
    new THREE.MeshStandardMaterial({ map: asphaltTex(kit), roughness: 0.9 }),
  )
  curb.position.y = -0.03
  curb.receiveShadow = true
  return curb
}

export function layoutPlaza(
  plaza: THREE.Mesh,
  curb: THREE.Mesh,
  cx: number,
  cz: number,
  w: number,
  d: number,
) {
  plaza.scale.set(w, d, 1)
  plaza.position.set(cx, 0.005, cz)
  const pt = plaza.material as THREE.MeshStandardMaterial
  if (pt.map) pt.map.repeat.set(Math.max(1, w / 14), Math.max(1, d / 14))
  curb.scale.set(w + 1.6, 1, d + 1.6)
  curb.position.set(cx, -0.09, cz)
}
