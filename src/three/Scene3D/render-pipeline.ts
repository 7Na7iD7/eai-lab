import * as THREE from 'three'
import type { Fx, GPUKit, Post } from '../gpu'
import type { Fx3D } from '../fx'
import { GlPost } from '../glpost'
import type { World } from '../world'
import { TIER_PR } from './constants'
import type { SceneState } from './state'
import { TierGovernor } from './tier-governor'
import type { Tier } from './types'

export function createRenderer(canvas: HTMLCanvasElement, gpu: GPUKit | null): THREE.WebGLRenderer {
  const renderer = (gpu
    ? gpu.renderer
    : new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      })) as unknown as THREE.WebGLRenderer
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, TIER_PR[2]))
  return renderer
}

export class RenderPipeline {
  readonly governor = new TierGovernor()
  private post: Post | null = null
  private glPost: GlPost | null = null
  private fx: Fx = { ao: true, bloom: true, blur: true }
  private settle = 0
  private lastRender = 0
  private disposed = false

  constructor(
    private canvas: HTMLCanvasElement,
    private renderer: THREE.WebGLRenderer,
    private gpu: GPUKit | null,
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
    private st: SceneState,
    private world: World,
    private fx3d: Fx3D,
  ) {
    if (gpu) {
      void import('../gpu').then((m) => {
        if (this.disposed) return
        this.post = new m.Post(gpu.renderer, scene, camera)
        this.post.set(this.fx)
        st.dirty = true
      })
    }
    if (!gpu)
      this.glPost = new GlPost(renderer, scene, camera, {
        strength: 0.32,
        radius: 0.5,
        threshold: 1.0,
        ao: { radius: 1.2, intensity: 0.8 },
      })
    this.resize()
    this.applyTier(2)
  }

  setFx(fx: Fx) {
    this.fx = { ...fx }
    this.post?.set(this.fx)
    this.settle = 60
    this.st.dirty = true
  }

  bumpSettle(n: number) {
    this.settle = n
  }

  resize() {
    const w = Math.max(2, this.canvas.clientWidth || this.canvas.parentElement?.clientWidth || 800)
    const h = Math.max(2, this.canvas.clientHeight || this.canvas.parentElement?.clientHeight || 500)
    this.renderer.setSize(w, h, false)
    this.glPost?.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.st.dirty = true
  }

  setQuality(q: Parameters<TierGovernor['setMode']>[0]) {
    this.applyTier(this.governor.setMode(q))
  }

  private applyTier(t: Tier) {
    this.fx3d.setQuality(t === 2 ? 1 : t === 1 ? 0.6 : 0.3)
    this.governor.tier = t
    this.glPost?.setAO(t === 2)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, TIER_PR[t]))
    this.renderer.setSize(this.canvas.clientWidth || 800, this.canvas.clientHeight || 500, false)
    this.world.setShadows(t === 2 ? 2048 : t === 1 ? 1024 : 512, t > 0)
    this.st.dirty = true
  }

  isActive(moved: boolean): boolean {
    if (this.st.dirty) this.settle = this.post ? 45 : 0
    const active = this.st.playing || moved || this.settle > 0 || this.fx3d.active
    if (this.settle > 0) this.settle--
    return active
  }

  stale(now: number): boolean {
    return now - this.lastRender >= 400
  }

  draw(now: number, active: boolean, dt: number) {
    if (this.post && this.post.any) this.post.render()
    else if (this.glPost) this.glPost.render()
    else this.renderer.render(this.scene, this.camera)
    this.lastRender = now
    this.st.dirty = false
    if (active) {
      const next = this.governor.measure(dt)
      if (next !== null) this.applyTier(next)
    }
  }

  dispose() {
    this.disposed = true
    this.post?.dispose()
    this.glPost?.dispose()
    this.renderer.dispose()
    if (!this.gpu) this.renderer.forceContextLoss()
  }
}
