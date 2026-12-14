import * as THREE from 'three'
import type { Kit } from '../kit'
import { addCables } from './rack-cables'
import { type RackCtx, type RackGear, type RackOpts } from './rack-config'
import { addDoor } from './rack-door'
import { addFrame } from './rack-frame'
import { makeMesher } from './rack-mesh'
import { addSlots } from './rack-slots'

export function buildRack(kit: Kit, accent: number, o: RackOpts = {}): RackGear {
  const seed = o.seed ?? 1
  const group = new THREE.Group()
  const steel = kit.m(0x5a6c7e, { metal: 0.6, rough: 0.45 })
  const dark = kit.m(0x34465a, { metal: 0.4, rough: 0.6 })
  const c: RackCtx = { kit, group, mesh: makeMesher(group), accent, seed, dark }
  addFrame(c, steel)

  const leds: THREE.MeshStandardMaterial[] = [
    kit.m(0x0a1a10, { emissive: 0x35e07a, ei: 1.4, rough: 0.3 }),
    kit.m(0x1a1408, { emissive: 0xffb020, ei: 1.4, rough: 0.3 }),
    kit.m(0x081018, { emissive: accent, ei: 1.4, rough: 0.3 }),
  ]
  addSlots(c, leds, o.layout)
  addCables(c)
  const door = addDoor(c, o.open)

  return {
    group,
    leds,
    door,
    update(t, act, down) {
      const k = 3 + act * 12
      leds[0].emissiveIntensity = down ? 0.05 : 0.5 + (0.5 + 0.5 * Math.sin(t * k + seed)) * 1.6
      leds[1].emissiveIntensity = down ? 0.05 : Math.sin(t * (k * 0.37) + seed * 2) > 0.55 ? 2 : 0.15
      leds[2].emissiveIntensity = down ? 0.05 : 0.4 + (0.5 + 0.5 * Math.sin(t * k * 0.6 + seed * 3)) * 1.4
      if (down) leds[0].emissive.setHex(0xff2a3a)
      else leds[0].emissive.setHex(0x35e07a)
    },
  }
}
