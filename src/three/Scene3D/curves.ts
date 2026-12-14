import type { Hop } from '../../engine/types'
import { NODE_R, edgeControl, trimEndpoints, type V3 } from '../math'
import type { Curve, NodeRt } from './types'

export class CurveBook {
  readonly edgeCurves = new Map<string, Curve>()
  private arcCache = new Map<string, Curve>()

  constructor(private nodes: Map<string, NodeRt>) {}

  clear() {
    this.edgeCurves.clear()
    this.arcCache.clear()
  }

  private arc(from: string, to: string, ack: boolean): Curve | null {
    const k = `${from}>${to}|${ack ? 1 : 0}`
    const c = this.arcCache.get(k)
    if (c) return c
    const A = this.nodes.get(from)
    const B = this.nodes.get(to)
    if (!A || !B) return null
    const [a, b] = trimEndpoints(A.pos, B.pos, NODE_R)
    const cur = { a, b, c: edgeControl(a, b, ack ? 2.6 : 1.3, ack ? 0.7 : 0.4) }
    this.arcCache.set(k, cur)
    return cur
  }

  hopCurve(h: Hop): Curve | null {
    if (h.kind === 'msg') return this.edgeCurves.get(`${h.from}>${h.to}`) ?? this.arc(h.from, h.to, false)
    return this.arc(h.from, h.to, true)
  }

  nodeAnchor(id: string): V3 | null {
    const n = this.nodes.get(id)
    return n ? { x: n.pos.x, y: 1.4, z: n.pos.z } : null
  }
}
