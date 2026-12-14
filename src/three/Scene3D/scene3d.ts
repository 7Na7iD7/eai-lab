import type { Graph, RunResult } from '../../engine/types'
import type { Fx, GPUKit } from '../gpu'
import type { Sound } from '../sound'
import { SceneCore } from './scene-core'
import type { Quality, SmartStyle, ViewName } from './types'

export class Scene3D {
  private core: SceneCore
  private sound: Sound | null = null
  private theme: 'dark' | 'light'
  private orbit = false
  private cinema = false

  static async create(canvas: HTMLCanvasElement, theme: 'dark' | 'light', useGPU: boolean): Promise<Scene3D> {
    if (useGPU) {
      const g = await import('../gpu')
      const kit = await g.createGPU(canvas)
      if (kit) return new Scene3D(canvas, theme, kit)
      throw new Error('GPU_UNAVAILABLE')
    }
    return new Scene3D(canvas, theme, null)
  }

  get isGPU(): boolean {
    return this.gpu !== null
  }

  private constructor(
    canvas: HTMLCanvasElement,
    theme: 'dark' | 'light',
    private gpu: GPUKit | null,
  ) {
    this.theme = theme
    this.core = new SceneCore(canvas, theme, gpu)
  }

  setFx(fx: Fx) {
    this.core.pipe.setFx(fx)
  }

  onPick(cb: (id: string | null) => void) {
    this.core.picking.onPick(cb)
  }

  onContext(cb: (lost: boolean) => void) {
    this.core.loop.onContext(cb)
  }

  highlight(ids: string[]) {
    this.core.picking.highlight(ids)
  }

  resize() {
    this.core.pipe.resize()
  }

  setTheme(theme: 'dark' | 'light') {
    if (theme === this.theme) return
    this.theme = theme
    this.core.world.setHour(theme === 'dark' ? 21.5 : 13)
    this.core.graph.setTheme(theme)
    this.core.st.dirty = true
  }

  setHour(h: number) {
    this.core.world.setHour(h)
    this.core.pipe.bumpSettle(20)
    this.core.st.dirty = true
  }

  setRain(on: boolean) {
    this.core.world.setRain(on)
    this.core.pipe.bumpSettle(20)
    this.core.st.dirty = true
  }

  getHour(): number {
    return this.core.world.hour
  }

  setQuality(q: Quality) {
    this.core.pipe.setQuality(q)
  }

  getStats(): { fps: number; quality: 'high' | 'mid' | 'low' } {
    return this.core.pipe.governor.stats()
  }

  setGraph(g: Graph) {
    this.core.graph.setGraph(g)
  }

  setResult(r: RunResult | null) {
    this.core.setResult(r)
  }

  setSound(s: Sound | null) {
    this.sound?.silence()
    this.sound = s
    this.core.anim.sound = s
  }

  setOrbit(on: boolean) {
    this.orbit = on
    this.core.rig.setAutoRotate(on || this.cinema, 0.7)
  }

  setCinema(on: boolean) {
    this.cinema = on
    this.core.rig.setAutoRotate(on || this.orbit, 0.9)
  }

  setTime(tMs: number, playing: boolean) {
    this.core.advance(tMs, playing, this.sound)
  }

  follow(key: string | null) {
    this.core.rig.follow(key)
  }

  setSmartStyle(s: SmartStyle) {
    this.core.rig.setSmartStyle(s)
  }

  getSmartInfo(): string {
    return this.core.rig.director.info
  }

  setView(v: ViewName) {
    this.core.rig.setView(v)
  }

  focusNode(id: string | null, dist = 1) {
    this.core.rig.focusNode(id, dist)
  }

  dispose() {
    this.sound?.silence()
    this.core.dispose()
  }
}
