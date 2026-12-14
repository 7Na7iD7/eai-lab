import * as THREE from 'three'
import { METER_W } from './constants'
import { labelZ } from './layout'
import { textSprite } from './text-sprite'
import type { ActorRt, StageContext } from './types'

export function dropTag(ctx: StageContext, a: ActorRt) {
  if (a.tag) {
    ctx.holder.remove(a.tag)
    a.tag = null
  }
}

export function dropMeter(ctx: StageContext, a: ActorRt) {
  if (a.meter) {
    ctx.holder.remove(a.meter.back, a.meter.bar)
    a.meter = null
  }
}

export function setTag(ctx: StageContext, a: ActorRt, text: string, color?: string) {
  dropTag(ctx, a)
  const { th } = ctx
  const ink = color ?? (th.dark ? '#e7edf3' : '#12202c')
  const bg = th.dark ? 'rgba(9,14,20,0.92)' : 'rgba(255,255,255,0.95)'
  const s = textSprite(ctx.kit, text, undefined, ink, bg, ink, 0.62)
  const sub = a.def.sub ? 0.5 : 0
  s.position.set(a.def.at[0], a.def.at[1] + a.built.top + 1.45 + sub, labelZ(a.def))
  s.visible = !a.hidden
  ctx.holder.add(s)
  a.tag = s
}

export function setMeter(
  ctx: StageContext,
  a: ActorRt,
  v: number,
  color: number | undefined,
  instant: boolean,
) {
  const { kit } = ctx
  const col = new THREE.Color(color ?? 0x4be08a)
  if (!a.meter) {
    const back = new THREE.Mesh(
      kit.g(new THREE.BoxGeometry(METER_W, 0.16, 0.12)),
      kit.b(ctx.th.dark ? 0x0a1118 : 0xc3ccd6, 0.9),
    )
    const fillMat = new THREE.MeshBasicMaterial({ color: col })
    kit.list.push(fillMat)
    const bar = new THREE.Mesh(kit.g(new THREE.BoxGeometry(1, 0.2, 0.14)), fillMat)
    const y = a.def.at[1] + a.built.top + 0.16
    const z = a.def.model === 'layer' ? labelZ(a.def) + 0.3 : a.def.at[2] + 0.2
    back.position.set(a.def.at[0], y, z)
    bar.position.set(a.def.at[0] - METER_W / 2, y, z + 0.02)
    back.renderOrder = 25
    bar.renderOrder = 26
    back.visible = !a.hidden
    bar.visible = !a.hidden
    ctx.holder.add(back, bar)
    a.meter = { back, bar, v: instant ? v : 0, to: v, color: col }
  }
  a.meter.to = v
  a.meter.color.copy(col)
  if (instant) a.meter.v = v
  ;(a.meter.bar.material as THREE.MeshBasicMaterial).color.copy(col)
}
