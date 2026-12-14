import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Kit } from '../../kit'

export function mesh(
  kit: Kit,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  shadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(kit.g(geo), mat)
  m.position.set(x, y, z)
  m.castShadow = shadow
  m.receiveShadow = true
  return m
}

export function box(kit: Kit, w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  return mesh(kit, new THREE.BoxGeometry(w, h, d), mat, x, y, z)
}

export function cyl(kit: Kit, r: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 32) {
  return mesh(kit, new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z)
}

export function sph(kit: Kit, r: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  return mesh(kit, new THREE.SphereGeometry(r, 32, 20), mat, x, y, z)
}
export function rbox(
  kit: Kit,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  r = 0.03,
) {
  return mesh(kit, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat, x, y, z)
}
