import { makeLabel } from '../kit'
import { buildBillboard, buildFloorText, buildStreetSign, type Sign } from '../signage'
import { KIND_CODE, KIND_FA } from './constants'
import type { Builder } from './context'

export function addSigns(b: Builder): Sign {
  const { def, kit, accent, group, top, badge } = b
  const sub = KIND_FA[def.kind]
  const label = makeLabel(kit, def.label, sub, '#' + accent.toString(16).padStart(6, '0'), 1.3)
  label.position.set(0, top + (badge ? 1.5 : 0.95), 0)
  group.add(label)

  const code = KIND_CODE[def.kind]
  const bb = buildBillboard(kit, def.label, sub, code, accent)
  bb.group.position.set(0, 0, 3.15)
  group.add(bb.group)
  const ft = buildFloorText(kit, def.label, code, accent)
  ft.position.set(0, 0.045, 4.55)
  group.add(ft)
  const sg = buildStreetSign(kit, def.label, sub)
  sg.position.set(-3.1, 0, 3.4)
  group.add(sg)
  return bb
}
