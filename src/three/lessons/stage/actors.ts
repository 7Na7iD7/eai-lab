import * as THREE from 'three'
import { buildFloorText } from '../../signage'
import { buildModel } from '../models'
import type { ActorDef } from '../types'
import { dropMeter, dropTag } from './annotations'
import { animateActor } from './actor-anim'
import { KIOSK_MODELS, MODEL_CODE } from './constants'
import { buildKiosk } from './kiosk'
import { labelZ } from './layout'
import { ShadowBlobs } from './shadow-blobs'
import { growSprite, textSprite } from './text-sprite'
import type { ActorRt, StageContext } from './types'

export class ActorManager {
  private blobs = new ShadowBlobs()

  constructor(private ctx: StageContext) {}

  add(d: ActorDef) {
    const { ctx } = this
    const built = buildModel(d, ctx.kit)
    const label = textSprite(ctx.kit, d.label, d.sub, ctx.th.labelInk, ctx.th.labelBg, ctx.th.labelSub, 0.8)
    const isLayer = d.model === 'layer'
    label.position.set(d.at[0], d.at[1] + built.top + (isLayer ? 0.55 : 0.75 + (d.sub ? 0.25 : 0)), labelZ(d))
    ctx.holder.add(built.group, label)
    if (!isLayer) this.blobs.add(ctx, d, built)
    const rt: ActorRt = {
      def: d,
      built,
      label,
      tag: null,
      meter: null,
      glowT: 0,
      panel: null,
      glowC: new THREE.Color(built.accent),
      dimmed: false,
      failed: false,
      hidden: !!d.hidden,
      ring: 0,
    }
    if (!isLayer) this.addSignage(rt)
    ctx.actors.set(d.id, rt)
    this.setVisible(rt)
  }

  private addSignage(rt: ActorRt) {
    const { ctx } = this
    const { def: d, built } = rt
    const sc = d.scale ?? 1
    const ft = buildFloorText(ctx.kit, d.label, MODEL_CODE[d.model] ?? 'EAI', built.accent)
    ft.scale.setScalar(0.5)
    ft.position.set(d.at[0], d.at[1] + 0.03, d.at[2] + (d.model === 'queue' ? 2.6 : 2.2) * sc)
    ctx.holder.add(ft)
    built.group.userData.floorText = ft
    if (KIOSK_MODELS.includes(d.model)) rt.panel = buildKiosk(ctx, d, built)
  }

  setVisible(a: ActorRt) {
    const v = !a.hidden
    a.built.group.visible = v
    a.label.visible = v
    if (a.tag) a.tag.visible = v
    const ud = a.built.group.userData
    if (ud.floorText) ud.floorText.visible = v
    if (ud.kiosk) ud.kiosk.visible = v
    if (a.meter) {
      a.meter.back.visible = v
      a.meter.bar.visible = v
    }
  }

  resetState() {
    for (const a of this.ctx.actors.values()) {
      a.hidden = !!a.def.hidden
      a.dimmed = false
      a.failed = false
      a.glowT = 0
      dropTag(this.ctx, a)
      dropMeter(this.ctx, a)
      this.setVisible(a)
    }
    for (const k of this.ctx.links) k.hot = 0
  }

  clear() {
    const { ctx } = this
    for (const a of ctx.actors.values()) ctx.holder.remove(a.built.group, a.label)
    ctx.holder.clear()
    ctx.actors.clear()
    ctx.links.length = 0
  }

  update(dt: number, k: number) {
    for (const a of this.ctx.actors.values()) {
      growSprite(a.label, k)
      if (a.tag) growSprite(a.tag, k)
      animateActor(a, dt, this.ctx.time)
    }
  }
}
