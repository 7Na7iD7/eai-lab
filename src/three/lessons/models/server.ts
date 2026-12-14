import { buildRack } from '../../rackgear'
import { rbox } from './primitives'
import type { Dims, ModelCtx } from './types'

export function buildServer(ctx: ModelCtx): Dims {
  const { kit, acc, body, add, plinth, blink } = ctx
  const r = buildRack(kit, acc, { seed: 3, open: true })
  r.group.scale.setScalar(1.55)
  r.group.position.set(0, 0.06, 0)
  add(r.group)
  blink.push(...r.leds)
  plinth(1.3, 1.3)
  add(rbox(kit, 0.9, 0.05, 0.02, body(acc, { rough: 0.3, metal: 0.4 }), 0, 2.4, 0.55, 0.01))
  return { top: 2.5, anchor: 1.2 }
}
