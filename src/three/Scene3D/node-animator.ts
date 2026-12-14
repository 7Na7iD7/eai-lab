import * as THREE from 'three'
import type { Fx3D } from '../fx'
import { sampleIndex, type V3 } from '../math'
import type { Sound } from '../sound'
import type { World } from '../world'
import type { CurveBook } from './curves'
import type { Picking } from './picking'
import type { SceneState } from './state'

export class NodeAnimator {
  sound: Sound | null = null
  private humAcc = 0
  private fwd = new THREE.Vector3()

  constructor(
    private st: SceneState,
    private world: World,
    private fx3d: Fx3D,
    private picking: Picking,
    private curves: CurveBook,
    private camera: THREE.PerspectiveCamera,
  ) {}

  sync(dt: number, act: Map<string, number>) {
    const st = this.st
    const si = sampleIndex(st.samples, st.t)
    const s = si >= 0 ? st.samples[si] : null
    const snap = !st.playing
    st.nodes.forEach((n, id) => {
      const c = n.ctx
      const tg = act.get(id) ?? 0
      c.act = snap ? tg : Math.max(tg, c.act - dt * 3)
      const depth = s?.depth[id] ?? 0
      const busy = s?.busy[id] ?? 0
      const down = s?.down[id] ? 1 : 0
      c.depth += (depth - c.depth) * (snap ? 1 : Math.min(1, dt * 10))
      c.busy += (busy - c.busy) * (snap ? 1 : Math.min(1, dt * 10))
      c.down = down
      c.breaker = s?.breaker[id] ?? 0
      c.t = st.animT
      c.night = this.world.night
      c.dt = st.playing ? dt : 0
      const mark = this.picking.markOf(id)
      c.mark = mark
      n.vis.setMark(mark)
      n.vis.update(c)
    })
  }

  hum(dt: number) {
    const sound = this.sound
    if (!sound) return
    const st = this.st
    const fw = this.camera.getWorldDirection(this.fwd.set(0, 0, 0))
    sound.setListener(this.camera.position, fw)
    this.humAcc += dt
    if (this.humAcc <= 0.25) return
    this.humAcc = 0
    const list: { id: string; pos: V3; load: number; down: boolean }[] = []
    st.nodes.forEach((n, id) => {
      if (n.vis.def.kind === 'source' && !st.playing) return
      list.push({
        id,
        pos: { x: n.pos.x, y: 1.2, z: n.pos.z },
        load: st.playing ? Math.max(n.ctx.busy, Math.min(1, n.ctx.depth / 12)) : 0,
        down: n.ctx.down > 0,
      })
    })
    sound.setHum(list)
  }

  smoke() {
    this.st.nodes.forEach((n, id) => {
      const a = this.curves.nodeAnchor(id)
      this.fx3d.setSmoke(id, n.ctx.down > 0 && this.st.playing ? a : null)
    })
  }
}
