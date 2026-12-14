import type * as THREE from 'three'
import type { Spec } from './types'
import { box } from './geometry-utils'

export function buildTrim(sp: Spec): THREE.BufferGeometry[] {
  const h = sp.len / 2
  const ar = sp.r * 1.28
  const fw = sp.wheelBase / 2
  const rw = -sp.wheelBase / 2
  const trim: THREE.BufferGeometry[] = []
  trim.push(box(0.05, 0.07, sp.wid * 0.96, -h - 0.025, 0.16, 0))
  trim.push(box(0.05, 0.07, sp.wid * 0.96, h + 0.025, 0.16, 0))
  trim.push(box(0.03, 0.06, sp.wid * 0.46, h + 0.04, sp.hood - 0.15, 0))
  trim.push(box(0.03, 0.045, 0.18, h + 0.045, 0.2, 0))
  trim.push(box(0.03, 0.045, 0.18, -h - 0.045, 0.2, 0))
  trim.push(box(0.012, 0.05, 0.19, -h - 0.04, sp.trunk * 0.82, 0))
  for (const sz of [-1, 1]) {
    trim.push(
      box(0.16, 0.012, 0.012, (sp.cabB + sp.cabC) / 2 - 0.12, sp.belt - 0.055, sz * (sp.wid / 2 + 0.04)),
    )
    trim.push(
      box(0.14, 0.012, 0.012, (sp.cabB + sp.cabC) / 2 + 0.2, sp.belt - 0.055, sz * (sp.wid / 2 + 0.04)),
    )
    trim.push(box(0.07, 0.04, 0.05, sp.cabD - 0.02, sp.belt + 0.03, sz * (sp.wid / 2 + 0.05)))
    trim.push(box(0.03, 0.05, 0.12, h + 0.03, 0.2, sz * (sp.wid / 2 - 0.12)))
    trim.push(box(ar * 2.3, 0.006, 0.01, fw, sp.r + ar + 0.005, sz * (sp.wid / 2 + 0.036)))
    trim.push(box(ar * 2.3, 0.006, 0.01, rw, sp.r + ar + 0.005, sz * (sp.wid / 2 + 0.036)))
  }
  trim.push(box(0.012, 0.07, 0.26, h + 0.05, 0.1 + 0.07, 0))
  return trim
}

export function underbody(sp: Spec): THREE.BufferGeometry {
  return box(sp.wheelBase + sp.r * 2.4, 0.06, sp.wid * 0.9, 0, 0.09, 0)
}
