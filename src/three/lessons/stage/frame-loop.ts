import type * as THREE from 'three'
import type { GlPost } from '../../glpost'
import type { Governor } from '../../perf'

export class FrameLoop {
  private raf = 0
  private last = performance.now()
  private stopped = false

  constructor(
    private renderer: THREE.WebGLRenderer,
    private post: GlPost,
    private gov: Governor,
    private onPixelRatio: () => void,
    private onFrame: (dt: number) => void,
  ) {
    this.tick = this.tick.bind(this)
    this.raf = requestAnimationFrame(this.tick)
  }

  stop() {
    this.stopped = true
    cancelAnimationFrame(this.raf)
  }

  private tick() {
    if (this.stopped) return
    this.raf = requestAnimationFrame(this.tick)
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const npr = this.gov.tick(dt * 1000)
    if (npr !== null) {
      this.renderer.setPixelRatio(npr)
      this.onPixelRatio()
    }
    if (this.gov.starved && this.post.aoOn) this.post.setAO(false)
    this.onFrame(dt)
    this.post.render()
  }
}
