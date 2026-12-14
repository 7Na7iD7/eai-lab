import * as THREE from 'three'
import { buildPlate } from '../signage'
import { box } from './cache'
import { RACK, type RackCtx } from './rack-config'

export function addFrame({ kit, group, mesh, accent, seed, dark }: RackCtx, steel: THREE.Material): void {
  const { W, D, H } = RACK
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      mesh(box(kit, 0.035, H, 0.035), steel, (sx * (W - 0.035)) / 2, H / 2, (sz * (D - 0.035)) / 2)
  for (const y of [0.02, H - 0.02]) mesh(box(kit, W, 0.04, D), steel, 0, y, 0)
  for (const sx of [-1, 1]) mesh(box(kit, 0.012, H - 0.04, D - 0.04), dark, sx * (W / 2 - 0.006), H / 2, 0)
  mesh(box(kit, W - 0.04, H - 0.04, 0.012), dark, 0, H / 2, -D / 2 + 0.01)

  const rackPlate = buildPlate(kit, 'RACK-' + String(seed).padStart(2, '0') + ' · EAI', accent, 0.5, 0.1)
  rackPlate.position.set(0, H + 0.05, D / 2 + 0.002)
  group.add(rackPlate)
}
