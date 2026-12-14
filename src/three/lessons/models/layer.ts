import * as THREE from 'three'
import { box } from './primitives'
import type { Dims, ModelCtx } from './types'

export function buildLayer(ctx: ModelCtx): Dims {
  const { kit, def, group, acc, glow } = ctx
  const w = def.w ?? 4
  const d = def.d ?? 2
  const h = def.h ?? 0.3
  const m = kit.m(acc, { opacity: 0.35, rough: 0.3, metal: 0.1, emissive: acc, ei: 0.12 })
  glow.push(m)
  const slab = box(kit, w, h, d, m, 0, 0, 0)
  slab.castShadow = false
  group.add(slab)
  const edges = new THREE.LineSegments(
    kit.g(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d))),
    new THREE.LineBasicMaterial({ color: acc }),
  )
  group.add(edges)
  return { top: h / 2, anchor: h / 2 + 0.4 }
}
