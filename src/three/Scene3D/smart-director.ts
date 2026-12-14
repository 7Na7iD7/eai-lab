import * as THREE from 'three'
import { cuesBetween } from '../cues'
import { CUE_W, SMART_D } from './constants'
import type { SceneState } from './state'
import type { SmartStyle } from './types'

export class SmartDirector {
  style: SmartStyle = 'mid'
  info = ''
  private target = new THREE.Vector3()
  private dist = 15
  private az = 0.9
  private ready = false

  reset() {
    this.ready = false
  }

  step(
    dt: number,
    st: SceneState,
    camera: THREE.PerspectiveCamera,
    controls: { target: THREE.Vector3 },
    base: THREE.Vector3,
  ) {
    const t = st.t
    const win = cuesBetween(st.cues, t - 500, t + 1600)
    let sx = 0
    let sz = 0
    let sw = 0
    const pts: { x: number; z: number; w: number }[] = []
    let top = ''
    let topW = 0
    for (const c of win) {
      const n = st.nodes.get(c.node)
      if (!n) continue
      const dtc = c.t - t
      const fall = dtc < 0 ? Math.exp(dtc / 350) : 1 / (1 + dtc / 700)
      const w = (CUE_W[c.kind] ?? 0.5) * fall
      pts.push({ x: n.pos.x, z: n.pos.z, w })
      sx += n.pos.x * w
      sz += n.pos.z * w
      sw += w
      if (w > topW) {
        topW = w
        top = c.kind
      }
    }
    let tx = base.x
    let tz = base.z
    let spread = 0
    if (sw > 0.01) {
      tx = sx / sw
      tz = sz / sw
      for (const p of pts) spread = Math.max(spread, Math.hypot(p.x - tx, p.z - tz))
    } else {
      const next = st.cues.find((c) => c.t > t && st.nodes.has(c.node))
      if (next) {
        const n = st.nodes.get(next.node)!
        tx = tx * 0.4 + n.pos.x * 0.6
        tz = tz * 0.4 + n.pos.z * 0.6
      }
    }
    this.info = top
    const want = SMART_D[this.style] + Math.min(14, spread * 0.9)
    const k = 1 - Math.exp(-dt * 1.6)
    if (!this.ready) {
      this.target.copy(controls.target)
      this.dist = camera.position.distanceTo(controls.target)
      const off = camera.position.clone().sub(controls.target)
      this.az = Math.atan2(off.x, off.z)
      this.ready = true
    }
    this.target.x += (tx - this.target.x) * k
    this.target.z += (tz - this.target.z) * k
    this.target.y += (1.4 - this.target.y) * k
    this.dist += (want - this.dist) * k
    this.az += dt * 0.05
    const el = 0.62
    const horiz = Math.cos(el) * this.dist
    controls.target.copy(this.target)
    camera.position.set(
      this.target.x + Math.sin(this.az) * horiz,
      this.target.y + Math.sin(el) * this.dist,
      this.target.z + Math.cos(this.az) * horiz,
    )
  }
}
