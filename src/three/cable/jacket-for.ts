import * as THREE from 'three'
import { JACKETS, type JacketSpec } from './jackets'

export function jacketFor(color: number): JacketSpec {
  const c = new THREE.Color(color)
  let best = JACKETS[0]
  let d = Infinity
  for (const j of JACKETS) {
    const k = new THREE.Color(j.hex)
    const e = (k.r - c.r) ** 2 + (k.g - c.g) ** 2 + (k.b - c.b) ** 2
    if (e < d) {
      d = e
      best = j
    }
  }
  return best
}
