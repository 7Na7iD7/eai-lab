import * as THREE from 'three'
import type { Seg } from './types'
import { TRIM, WIDTH } from './constants'

export function trimSegments(segs: Seg[]): { segs: Seg[]; lens: number[] } {
  const out: Seg[] = []
  const lens: number[] = []
  const seen = new Set<string>()
  for (const s of segs) {
    const k = [s.ax, s.az, s.bx, s.bz].map((v) => v.toFixed(1)).join('|')
    const k2 = [s.bx, s.bz, s.ax, s.az].map((v) => v.toFixed(1)).join('|')
    if (seen.has(k) || seen.has(k2)) continue
    seen.add(k)
    const dx = s.bx - s.ax
    const dz = s.bz - s.az
    const len = Math.hypot(dx, dz)
    if (len < TRIM * 2 + 1) continue
    const ux = dx / len
    const uz = dz / len
    out.push({
      ax: s.ax + ux * TRIM,
      az: s.az + uz * TRIM,
      bx: s.bx - ux * TRIM,
      bz: s.bz - uz * TRIM,
    })
    lens.push(len - TRIM * 2)
  }
  return { segs: out, lens }
}

export function buildRoadMeshes(
  segs: Seg[],
  lens: number[],
  mat: THREE.Material,
  roads: THREE.Group,
): THREE.BufferGeometry[] {
  const geos: THREE.BufferGeometry[] = []
  segs.forEach((s, i) => {
    const len = lens[i]
    const geo = new THREE.PlaneGeometry(len, WIDTH)
    const uv = geo.attributes.uv as THREE.BufferAttribute
    for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * (len / 8))
    geos.push(geo)
    const m = new THREE.Mesh(geo, mat)
    m.rotation.set(-Math.PI / 2, 0, 0)
    const pivot = new THREE.Group()
    pivot.position.set((s.ax + s.bx) / 2, 0.012, (s.az + s.bz) / 2)
    pivot.rotation.y = -Math.atan2(s.bz - s.az, s.bx - s.ax)
    pivot.add(m)
    m.receiveShadow = true
    roads.add(pivot)
  })
  return geos
}
