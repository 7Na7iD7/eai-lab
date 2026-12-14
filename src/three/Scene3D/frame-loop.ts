import type { SceneState } from './state'

export class FrameLoop {
  private raf = 0
  private last = 0
  private lost = false
  private disposed = false
  private ctxCb: (lost: boolean) => void = () => {}

  constructor(
    private canvas: HTMLCanvasElement,
    private st: SceneState,
    private tick: (now: number, dt: number) => void,
  ) {
    canvas.addEventListener('webglcontextlost', this.onLost)
    canvas.addEventListener('webglcontextrestored', this.onRestored)
  }

  onContext(cb: (lost: boolean) => void) {
    this.ctxCb = cb
  }

  start() {
    this.raf = requestAnimationFrame(this.loop)
  }

  private onLost = (e: Event) => {
    e.preventDefault()
    this.lost = true
    cancelAnimationFrame(this.raf)
    this.ctxCb(true)
  }

  private onRestored = () => {
    this.lost = false
    this.st.dirty = true
    this.last = 0
    this.raf = requestAnimationFrame(this.loop)
    this.ctxCb(false)
  }

  private loop = (now: number) => {
    if (this.disposed || this.lost) return
    this.raf = requestAnimationFrame(this.loop)
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0.016
    this.last = now
    this.tick(now, dt)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
  }
}
