import * as THREE from 'three'
import type { Sign } from '../signage'
import type { Builder } from './context'
import type { Effects } from './effects'
import type { Ctx } from './types'

export interface Marker {
  mark: number
}

export function createUpdater(
  b: Builder,
  ringMat: THREE.MeshBasicMaterial,
  bb: Sign,
  fx: Effects,
  marker: Marker,
): (c: Ctx) => void {
  const { accent, bodies, lights, gears, top } = b
  const { puffs, beacon, beaconMat, sel, selMat, selBeam } = fx
  const red = new THREE.Color(0x3a1a18)
  const tmp = new THREE.Color()
  const downSmooth = { v: 0 }

  const update = (c: Ctx) => {
    downSmooth.v += (c.down - downSmooth.v) * Math.min(1, c.dt * 6)
    const dv = downSmooth.v
    for (const b of bodies) {
      tmp.copy(b.base).lerp(red, dv * 0.7)
      b.mat.color.copy(tmp)
    }
    for (const l of lights) {
      if (l.mat.emissiveMap) continue
      l.mat.emissiveIntensity = (0.35 + c.night * 1.3) * l.k
    }
    ringMat.color.setHex(c.down ? 0xff4d5e : accent)
    ringMat.opacity = 0.55 + Math.min(1, c.act) * 0.45
    beacon.visible = c.down > 0
    if (c.down) {
      beacon.scale.setScalar(0.8 + Math.abs(Math.sin(c.t * 5)) * 0.7)
      beaconMat.color.setHex(Math.sin(c.t * 10) > 0 ? 0xff2038 : 0x80101c)
    }
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i]
      p.visible = c.down > 0
      if (!c.down) continue
      const ph = (c.t * 0.35 + i / puffs.length) % 1
      p.position.set(
        Math.sin(i * 2.3 + ph * 3) * 0.35 * (1 + ph),
        top + 0.3 + ph * 2.6,
        Math.cos(i * 1.7 + ph * 2) * 0.3,
      )
      p.scale.setScalar(0.5 + ph * 1.8)
    }
    sel.visible = marker.mark > 0
    selBeam.visible = marker.mark > 1
    if (marker.mark > 0) {
      sel.scale.setScalar(1 + Math.sin(c.t * 4) * 0.03)
      selMat.opacity = marker.mark > 1 ? 0.95 : 0.5
    }
    bb.update(c.night, c.down > 0)
    b.anim(c)
    for (const g of gears) g.update(c.t, c.act, c.down > 0)
  }
  return update
}
