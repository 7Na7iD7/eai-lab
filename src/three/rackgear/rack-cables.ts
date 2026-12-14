import * as THREE from 'three'
import { RACK, type RackCtx } from './rack-config'
import { SLOT_BOTTOM, SLOT_FRONT_Z } from './rack-slots'

export function addCables({ kit, mesh }: RackCtx): void {
  const { W } = RACK
  const bottom = SLOT_BOTTOM
  const zf = SLOT_FRONT_Z
  const cableCols = [0x2d7dff, 0xffc400, 0x35e07a, 0xff5a5a, 0xe8eef2]
  for (let i = 0; i < 5; i++) {
    const pts = [
      new THREE.Vector3(-0.1 + i * 0.05, bottom + 0.09 * (i + 1), zf + 0.02),
      new THREE.Vector3(0.12 + i * 0.03, bottom + 0.05 * i + 0.1, zf + 0.09 + i * 0.005),
      new THREE.Vector3(W / 2 - 0.03 - i * 0.012, bottom + 0.02, zf + 0.04),
    ]
    const curve = new THREE.CatmullRomCurve3(pts)
    mesh(
      kit.g(new THREE.TubeGeometry(curve, 14, 0.0035, 5, false)),
      kit.m(cableCols[i], { rough: 0.55, metal: 0 }),
      0,
      0,
      0,
    ).castShadow = false
  }
}
