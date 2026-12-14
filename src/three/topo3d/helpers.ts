import * as THREE from 'three'
import type { Built } from '../lessons/models'
import { R } from './constants'

export function ang(i: number, n: number) {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2
  return new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R)
}

export const WHITE = new THREE.Color(0xffffff)

export function tint(b: Built, c: THREE.Color | null, ei: number, mix = 0) {
  const tmp = new THREE.Color()
  for (const [m, base] of b.base) {
    tmp.setHex(base.c)
    if (c && mix > 0) tmp.lerp(c, mix)
    m.color.copy(tmp)
    if (c) {
      m.emissive.copy(c)
      m.emissiveIntensity = ei
    } else {
      m.emissive.setHex(base.e)
      m.emissiveIntensity = base.ei
    }
  }
}

export function lerp3(a: THREE.Vector3, b: THREE.Vector3, t: number, lift: number, out: THREE.Vector3) {
  const u = Math.max(0, Math.min(1, t))
  out.lerpVectors(a, b, u)
  out.y += Math.sin(u * Math.PI) * lift
  return out
}

export function route(
  k: 'p2p' | 'hub' | 'bus',
  p: { a: number; b: number; u: number },
  pos: THREE.Vector3[],
  bp: THREE.Vector3[],
  out: THREE.Vector3,
) {
  const A = pos[p.a]
  const B = pos[p.b]
  if (k === 'p2p') return out.lerpVectors(A, B, p.u)
  const mid = k === 'hub' ? new THREE.Vector3(0, 0, 0) : bp[p.a % 3]
  if (p.u < 0.5) return out.lerpVectors(A, mid, p.u * 2)
  const mid2 = k === 'hub' ? mid : bp[p.b % 3]
  return out.lerpVectors(mid2, B, (p.u - 0.5) * 2)
}
