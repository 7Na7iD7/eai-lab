import * as THREE from 'three'
import type { Kit } from '../kit'
import { addClipsAndTags } from './clips'
import { addEnds } from './ends'
import { addJacket } from './jacket'
import { addPoles } from './poles'
import { addTracer } from './tracer'
import type { CableCtx, CableOpts, CableRig } from './types'

export function buildCable(kit: Kit, curve: THREE.Curve<THREE.Vector3>, o: CableOpts): CableRig {
  const group = new THREE.Group()
  const r = o.radius ?? 0.075
  const detail = o.detail ?? 2
  const len = curve.getLength()
  const segs = o.segs ?? Math.max(24, Math.round(len * 10))
  const c: CableCtx = { kit, group, curve, o, r, detail, len, segs }
  addJacket(c)
  addTracer(c)
  const leds = addEnds(c)
  if (detail > 1) addClipsAndTags(c)
  if (o.poles && detail > 1) addPoles(c)

  return {
    group,
    setLed(color, k) {
      for (const m of leds) {
        m.emissive.setHex(color)
        m.emissiveIntensity = k
      }
    },
    update() {},
  }
}
