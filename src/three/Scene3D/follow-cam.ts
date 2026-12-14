import * as THREE from 'three'
import type { Hop } from '../../engine/types'
import { bezier, followPoint, lostFraction, type V3 } from '../math'
import type { CurveBook } from './curves'
import type { SceneState } from './state'

export class FollowCam {
  on = false
  key: string | null = null
  private hops: Hop[] = []
  private pos = new THREE.Vector3()

  constructor(
    private st: SceneState,
    private curves: CurveBook,
  ) {}

  setKey(key: string | null) {
    this.key = key
    this.hops = key ? this.st.idx.sorted.filter((h) => h.key === key && h.kind === 'msg') : []
  }

  begin(): THREE.Vector3 | null {
    const p = this.pointAt(this.st.t)
    this.on = !!p
    if (!p) return null
    const target = new THREE.Vector3(p.x, p.y, p.z)
    this.pos.copy(target)
    return target
  }

  private pointAt(t: number): V3 | null {
    return followPoint(
      this.hops,
      t,
      (id) => this.curves.nodeAnchor(id),
      (h, u) => {
        const c = this.curves.hopCurve(h)
        return c ? bezier(c.a, c.c, c.b, h.status === 'lost' ? lostFraction(u) : u) : null
      },
    )
  }

  advance(dt: number, camera: THREE.PerspectiveCamera, target: THREE.Vector3): boolean {
    const p = this.pointAt(this.st.t)
    if (!p) return false
    const want = new THREE.Vector3(p.x, p.y, p.z)
    const delta = want
      .clone()
      .sub(this.pos)
      .multiplyScalar(Math.min(1, dt * 6))
    this.pos.add(delta)
    target.add(delta)
    camera.position.add(delta)
    return true
  }
}
