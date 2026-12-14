import * as THREE from 'three'
import { box } from './cache'
import { blankMat, storageMat, upsMat } from './face-mats-gear'
import { patchMat, serverMat, switchMat } from './face-mats-rack'
import { DEFAULT_LAYOUT, RACK, SLOT, type RackCtx } from './rack-config'

export const SLOT_BOTTOM = 0.05
export const SLOT_FRONT_Z = RACK.D / 2 - 0.07

function expandLayout(base: string[], maxSlots: number): string[] {
  const layout = [...base]
  let total = base.reduce((a, k) => a + (SLOT[k] ?? 1), 0)
  const fill = ['srv', 'sw', 'srv', 'pp', 'sto']
  for (let i = 0; total < maxSlots; i++) {
    const k = fill[i % fill.length]
    if (total + SLOT[k] > maxSlots) break
    layout.splice(layout.length - (i % 2), 0, k)
    total += SLOT[k]
  }
  return layout
}

export function addSlots(
  { kit, mesh, accent, seed, dark }: RackCtx,
  leds: THREE.MeshStandardMaterial[],
  base: string[] | undefined,
): void {
  const { W, D, H } = RACK
  const ledGeo = box(kit, 0.012, 0.008, 0.006)
  const slotH = 0.04
  const bottom = SLOT_BOTTOM
  const maxSlots = Math.floor((H - 0.1) / slotH)
  const layout = expandLayout(base ?? DEFAULT_LAYOUT, maxSlots)
  let used = 0
  const zf = SLOT_FRONT_Z
  const innerW = W - 0.08
  layout.forEach((kind, idx) => {
    const n = SLOT[kind] ?? 1
    if (used + n > maxSlots) return
    const h = n * slotH - 0.004
    const y = bottom + used * slotH + h / 2
    let mat: THREE.Material
    if (kind === 'srv') mat = serverMat(kit, accent, (seed + idx) % 4)
    else if (kind === 'sw') mat = switchMat(kit, accent)
    else if (kind === 'pp') mat = patchMat(kit)
    else if (kind === 'sto') mat = storageMat(kit, accent, (seed + idx) % 3)
    else if (kind === 'ups') mat = upsMat(kit)
    else mat = blankMat(kit)
    const plate = mesh(box(kit, innerW, h, 0.03), mat, 0, y, zf)
    plate.castShadow = false
    const body = mesh(box(kit, innerW - 0.02, h - 0.004, D - 0.2), dark, 0, y, zf - (D - 0.2) / 2 - 0.0)
    body.castShadow = false
    if (kind === 'srv' || kind === 'sto') {
      for (let k = 0; k < 2; k++)
        mesh(ledGeo, leds[(idx + k) % 3], innerW / 2 - 0.05 - k * 0.025, y + h / 2 - 0.012, zf + 0.018)
    }
    used += n
  })
  mesh(
    box(kit, 0.04, (used + 1) * slotH, 0.05),
    kit.m(0x151d24, { metal: 0.4, rough: 0.5 }),
    W / 2 - 0.045,
    bottom + (used * slotH) / 2,
    -D / 2 + 0.07,
  )
}
