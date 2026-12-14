import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

export interface GlPostOpts {
  strength: number
  radius: number
  threshold: number
  ao?: { radius: number; intensity: number }
}

export class GlPost {
  private composer: EffectComposer
  private bloom: UnrealBloomPass
  private target: THREE.WebGLRenderTarget
  private ao: GTAOPass | null = null

  constructor(
    private renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    o: GlPostOpts,
  ) {
    const size = renderer.getSize(new THREE.Vector2())
    const pr = renderer.getPixelRatio()
    this.target = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, {
      type: THREE.HalfFloatType,
      samples: 4,
    })
    this.composer = new EffectComposer(renderer, this.target)
    this.composer.addPass(new RenderPass(scene, camera))
    if (o.ao) {
      this.ao = new GTAOPass(scene, camera, size.x, size.y)
      this.ao.blendIntensity = o.ao.intensity
      this.ao.updateGtaoMaterial({
        radius: o.ao.radius,
        distanceExponent: 1.4,
        thickness: 1.2,
        scale: 1.1,
        samples: 12,
        distanceFallOff: 1,
        screenSpaceRadius: false,
      })
      this.composer.addPass(this.ao)
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), o.strength, o.radius, o.threshold)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
  }

  setAO(on: boolean) {
    if (this.ao) this.ao.enabled = on
  }

  get aoOn() {
    return !!this.ao && this.ao.enabled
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
