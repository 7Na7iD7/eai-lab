import type { NodeDef } from '../../engine/types'
import type { Kit } from '../kit'
import { KIND_COLOR } from './constants'
import { addPad, createBuilder } from './context'
import { KIND_BUILDERS } from './dispatch'
import { addEffects } from './effects'
import { addSigns } from './signs'
import type { NodeVis } from './types'
import { createUpdater, type Marker } from './updater'

export function buildNode(def: NodeDef, kit: Kit, quality: number): NodeVis {
  const accent = KIND_COLOR[def.kind]
  const b = createBuilder(def, kit, accent, quality)
  const ringMat = addPad(b)
  KIND_BUILDERS[def.kind](b)
  const bb = addSigns(b)
  const fx = addEffects(b, quality)
  const marker: Marker = { mark: 0 }
  const update = createUpdater(b, ringMat, bb, fx, marker)

  return {
    def,
    group: b.group,
    pick: fx.pick,
    top: b.top,
    update,
    setMark(l: number) {
      marker.mark = l
    },
  }
}
