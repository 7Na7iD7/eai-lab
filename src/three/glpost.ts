import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

export interface GlPostOpts {
  strength: number
  radius: number
  threshold: number
}

export class GlPost {
  private composer: EffectComposer
  private bloom: UnrealBloomPass
  private target: THREE.WebGLRenderTarget

  constructor(private renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, o: GlPostOpts) {
    const size = renderer.getSize(new THREE.Vector2())
    const pr = renderer.getPixelRatio()
    this.target = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples: 4 })
    this.composer = new EffectComposer(renderer, this.target)
    this.composer.addPass(new RenderPass(scene, camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), o.strength, o.radius, o.threshold)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
  }

  set(o: Partial<GlPostOpts>) {
    if (o.strength !== undefined) this.bloom.strength = o.strength
    if (o.radius !== undefined) this.bloom.radius = o.radius
    if (o.threshold !== undefined) this.bloom.threshold = o.threshold
  }

  setSize(w: number, h: number) {
    this.composer.setPixelRatio(this.renderer.getPixelRatio())
    this.composer.setSize(w, h)
  }

  render() {
    this.composer.render()
  }

  dispose() {
    this.composer.dispose()
    this.target.dispose()
  }
}
