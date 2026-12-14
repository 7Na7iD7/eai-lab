import * as THREE from 'three'
import type { Tween } from './types'
import { ease } from '../math'
import type { NodeRt } from './types'

export function fitView(
  nodes: Map<string, NodeRt>,
  camera: THREE.PerspectiveCamera,
  v: 'overview' | 'top',
): { p: THREE.Vector3; l: THREE.Vector3 } {
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  nodes.forEach((n) => {
    minX = Math.min(minX, n.pos.x)
    maxX = Math.max(maxX, n.pos.x)
    minZ = Math.min(minZ, n.pos.z)
    maxZ = Math.max(maxZ, n.pos.z)
  })
  if (!isFinite(minX)) {
    minX = -10
    maxX = 10
    minZ = -6
    maxZ = 6
  }
  const w = maxX - minX + 7
  const d = maxZ - minZ + 7
  const half = Math.tan((camera.fov * Math.PI) / 360)
  const dist = Math.max(w / camera.aspect, d * 1.35) / (2 * half) + 1
  const cx = (minX + maxX) / 2
  const cz = (minZ + maxZ) / 2
  const l = new THREE.Vector3(cx, 0.6, cz)
  if (v === 'top') return { p: new THREE.Vector3(cx, dist * 1.02, cz + 0.01), l }
  const dir = new THREE.Vector3(0, 0.74, 0.67).normalize()
  return { p: l.clone().add(dir.multiplyScalar(dist)), l }
}

export function tweenPose(
  tw: Tween,
  now: number,
  camera: THREE.PerspectiveCamera,
  target: THREE.Vector3,
): number {
  const u = ease((now - tw.t0) / tw.dur)
  camera.position.lerpVectors(tw.p0, tw.p1, u)
  target.lerpVectors(tw.l0, tw.l1, u)
  return u
}

export function makeTween(
  camera: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  p: THREE.Vector3,
  l: THREE.Vector3,
  dur: number,
): Tween {
  return {
    t0: performance.now(),
    dur: dur * 1000,
    p0: camera.position.clone(),
    p1: p,
    l0: target.clone(),
    l1: l,
  }
}
