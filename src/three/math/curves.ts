import { ANCHOR_Y, SCALE } from './constants'
import type { V3 } from './types'

export function worldPos(x: number, y: number): V3 {
  return { x: (x - 500) * SCALE, y: 0, z: (y - 280) * SCALE }
}

export function bezier(a: V3, c: V3, b: V3, u: number): V3 {
  const k = 1 - u
  const w0 = k * k
  const w1 = 2 * k * u
  const w2 = u * u
  return {
    x: w0 * a.x + w1 * c.x + w2 * b.x,
    y: w0 * a.y + w1 * c.y + w2 * b.y,
    z: w0 * a.z + w1 * c.z + w2 * b.z,
  }
}

export function bezierTangent(a: V3, c: V3, b: V3, u: number): V3 {
  const k = 1 - u
  const x = 2 * k * (c.x - a.x) + 2 * u * (b.x - c.x)
  const y = 2 * k * (c.y - a.y) + 2 * u * (b.y - c.y)
  const z = 2 * k * (c.z - a.z) + 2 * u * (b.z - c.z)
  const l = Math.hypot(x, y, z) || 1
  return { x: x / l, y: y / l, z: z / l }
}

export function trimEndpoints(a: V3, b: V3, r: number): [V3, V3] {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const d = Math.hypot(dx, dz)
  if (d < r * 2.2)
    return [
      { ...a, y: ANCHOR_Y },
      { ...b, y: ANCHOR_Y },
    ]
  const ux = dx / d
  const uz = dz / d
  return [
    { x: a.x + ux * r, y: ANCHOR_Y, z: a.z + uz * r },
    { x: b.x - ux * r, y: ANCHOR_Y, z: b.z - uz * r },
  ]
}

export function edgeControl(a: V3, b: V3, lift: number, lateral: number): V3 {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const d = Math.hypot(dx, dz) || 1
  const nx = -dz / d
  const nz = dx / d
  return {
    x: (a.x + b.x) / 2 + nx * lateral,
    y: Math.max(a.y, b.y) + lift + d * 0.04,
    z: (a.z + b.z) / 2 + nz * lateral,
  }
}
