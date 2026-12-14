import * as THREE from 'three'
import type { Act } from '../types'
import { RED } from './constants'
import type { Ripples, Trail } from './effects'
import { buildPacketModel } from './packet-model'
import { growSprite, textSprite } from './text-sprite'
import type { PacketRt, StageContext } from './types'

export class Packets {
  readonly list: PacketRt[] = []

  constructor(
    private ctx: StageContext,
    private trail: Trail,
    private ripples: Ripples,
  ) {}

  anchor(id: string): THREE.Vector3 {
    const a = this.ctx.actors.get(id)!
    return new THREE.Vector3(a.def.at[0], a.built.anchor, a.def.at[2])
  }

  drop() {
    for (const p of this.list) {
      this.ctx.scene.remove(p.obj)
      if (p.label) this.ctx.scene.remove(p.label)
    }
    this.list.length = 0
  }

  spawn(act: Extract<Act, { k: 'send' }>) {
    const { ctx } = this
    const pts: THREE.Vector3[] = []
    for (let i = 0; i < act.path.length; i++) {
      const p = this.anchor(act.path[i])
      if (i > 0) {
        const q = pts[pts.length - 1]
        const mid = q.clone().add(p).multiplyScalar(0.5)
        mid.y += 0.55 + q.distanceTo(p) * 0.05
        pts.push(mid)
      }
      pts.push(p)
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25)
    const color = new THREE.Color(act.color ?? 0x4aa8ff)
    const { group, mats } = buildPacketModel(ctx.kit, color, act.shape ?? 'env')
    ctx.scene.add(group)
    let label: THREE.Sprite | null = null
    if (act.label) {
      const hex = `#${color.getHexString()}`
      const bg = ctx.th.dark ? 'rgba(9,14,20,0.9)' : 'rgba(255,255,255,0.95)'
      label = textSprite(ctx.kit, act.label, undefined, hex, bg, hex, 0.52)
      label.visible = false
      ctx.scene.add(label)
    }
    for (let i = 0; i + 1 < act.path.length; i++) {
      const lk = ctx.links.find(
        (k) =>
          (k.a === act.path[i] && k.b === act.path[i + 1]) ||
          (k.b === act.path[i] && k.a === act.path[i + 1]),
      )
      if (lk) {
        lk.hot = 1
        lk.mat.color.copy(color)
      }
    }
    this.list.push({
      obj: group,
      curve,
      label,
      color,
      t: 0,
      delay: act.delay ?? 0,
      dur: act.dur ?? 1.2,
      lostAt: act.lostAt ?? null,
      to: act.path[act.path.length - 1],
      mats,
      trailAcc: 0,
    })
  }

  growLabels(k: number) {
    for (const p of this.list) if (p.label) growSprite(p.label, k)
  }

  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]
      if (this.step(p, dt)) {
        this.ctx.scene.remove(p.obj)
        if (p.label) this.ctx.scene.remove(p.label)
        for (const m of p.mats) m.dispose()
        this.list.splice(i, 1)
      }
    }
  }

  private step(p: PacketRt, dt: number): boolean {
    if (p.delay > 0) {
      p.delay -= dt
      return false
    }
    p.t += dt
    const u = Math.min(1, p.t / p.dur)
    const lim = p.lostAt ?? 1
    const uu = Math.min(u, lim)
    p.obj.visible = true
    const pos = p.curve.getPointAt(uu)
    p.obj.position.copy(pos)
    const tan = p.curve.getTangentAt(uu)
    p.obj.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2
    p.obj.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.15)
    if (p.label) {
      p.label.visible = true
      p.label.position.set(pos.x, pos.y + 0.95, pos.z)
    }
    p.trailAcc += dt
    if (p.trailAcc > 0.03) {
      p.trailAcc = 0
      this.trail.emit(pos, p.color)
    }
    if (p.lostAt !== null && u >= p.lostAt) {
      this.ripples.burst(pos, RED)
      this.ripples.burst(pos, p.color)
      return true
    }
    if (u >= 1) {
      const a = this.ctx.actors.get(p.to)
      if (a) {
        a.glowT = 1
        a.glowC.copy(p.color)
        const [x, y, z] = a.def.at
        this.ripples.ring(x, y, z, p.color.getHex())
      }
      return true
    }
    return false
  }
}
