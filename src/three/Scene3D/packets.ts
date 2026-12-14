import type * as THREE from 'three'
import type { Hop } from '../../engine/types'
import {
  NACK_COLOR,
  activeHops,
  bezier,
  bezierTangent,
  clamp,
  fmtColor,
  hopProgress,
  lostFraction,
  type V3,
} from '../math'
import { MAX_DOT } from './constants'
import type { CurveBook } from './curves'
import { PacketBuffers } from './packet-buffers'
import type { SceneState } from './state'

type Bump = (id: string, v: number) => void

export class PacketLayer {
  private buf: PacketBuffers

  constructor(scene: THREE.Scene) {
    this.buf = new PacketBuffers(scene)
  }

  private lostHop(h: Hop, c: { a: V3; c: V3; b: V3 }, t: number, p: number, bob: number, bump: Bump) {
    if (t < h.t0) return
    const color = fmtColor(h.fmt)
    const u = lostFraction(p)
    const q = bezier(c.a, c.c, c.b, u)
    const tan = bezierTangent(c.a, c.c, c.b, u)
    if (t <= h.t1) {
      this.buf.putEnv(q, tan, 1, color, bob)
      if (p < 0.25) bump(h.from, 1 - p / 0.25)
    } else {
      const f = clamp((t - h.t1) / 600, 0, 1)
      if (f >= 1) return
      this.buf.putEnv(q, tan, 1 - f, color, -f * f * 1.6)
      this.buf.putDebris(q, h, f)
    }
  }

  update(st: SceneState, curves: CurveBook): Map<string, number> {
    const t = st.t
    const hops = st.idx.sorted.length ? activeHops(st.idx, t, 700) : []
    const act = new Map<string, number>()
    const bump: Bump = (id, v) => {
      if (v > (act.get(id) ?? 0)) act.set(id, v)
    }
    this.buf.reset()
    for (const h of hops) {
      const c = curves.hopCurve(h)
      if (!c) continue
      const p = hopProgress(h, t)
      if (h.kind !== 'msg') {
        if (t < h.t0 || t > h.t1 + 60 || this.buf.nd >= MAX_DOT) continue
        this.buf.putDot(bezier(c.a, c.c, c.b, p), h)
        if (p > 0.85) bump(h.to, 0.5)
        continue
      }
      const color = fmtColor(h.fmt)
      const bob = Math.sin(h.id * 1.7 + t * 0.012) * 0.04
      if (h.status === 'lost') {
        this.lostHop(h, c, t, p, bob, bump)
        continue
      }
      if (t < h.t0 || t > h.t1 + (h.status === 'refused' ? 300 : 60)) continue
      if (h.status === 'refused') {
        const u = Math.min(p, 1) * 0.93
        const q = bezier(c.a, c.c, c.b, u)
        const tan = bezierTangent(c.a, c.c, c.b, u)
        const pulse = t > h.t1 ? 1 + Math.sin((t - h.t1) * 0.04) * 0.25 : 1
        this.buf.putEnv(q, tan, pulse, p > 0.9 ? NACK_COLOR : color, bob)
      } else {
        const q = bezier(c.a, c.c, c.b, p)
        const tan = bezierTangent(c.a, c.c, c.b, p)
        this.buf.putEnv(q, tan, 1, color, bob)
        if (h.status === 'dup') {
          const u2 = clamp(p - 0.07, 0, 1)
          const q2 = bezier(c.a, c.c, c.b, u2)
          const fl = Math.sin(t * 0.05 + h.id) > -0.2 ? 0.8 : 0.35
          this.buf.putEnv(q2, tan, fl, 0xffffff, bob + 0.12)
        }
      }
      if (p < 0.2) bump(h.from, 1 - p / 0.2)
      if (p > 0.8) bump(h.to, (p - 0.8) / 0.2)
    }
    this.buf.flush()
    return act
  }

  dispose() {
    this.buf.dispose()
  }
}
