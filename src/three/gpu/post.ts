import * as THREE from 'three'
import { RenderPipeline, type WebGPURenderer } from 'three/webgpu'
import { luminance, mix, mrt, nodeObject, vec4, output, pass, smoothstep, velocity } from 'three/tsl'
import { bloom, motionBlur, xeGTAO } from 'three-advanced-techniques'
import { FX_DEFAULT, type Fx } from './types'

const highPass = (a: { input: any; threshold: any; smoothWidth: any }) => {
  const v = luminance(a.input.rgb)
  const k = smoothstep(a.threshold, a.threshold.add(a.smoothWidth), v)
  return mix(vec4(0), a.input, k)
}

export class Post {
  private pipe: RenderPipeline
  private color: ReturnType<ReturnType<typeof pass>['getTextureNode']>
  private ao: ReturnType<typeof xeGTAO>
  private glow: ReturnType<typeof bloom>
  private blur: ReturnType<typeof motionBlur>
  private fx: Fx = { ...FX_DEFAULT }

  constructor(renderer: WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    const sp = pass(scene, camera)
    sp.setMRT(mrt({ output, velocity }))
    this.color = sp.getTextureNode('output')
    const depth = sp.getTextureNode('depth')
    const vel = sp.getTextureNode('velocity')
    this.ao = xeGTAO(depth, camera, { radius: 1.4, intensity: 1, power: 1.6, velocityNode: vel })
    this.glow = bloom(this.color, {
      strength: 0.55,
      radius: 0.6,
      threshold: 0.72,
      highPassFn: highPass as never,
    })
    this.blur = motionBlur(this.color, depth, camera, { velocityNode: vel, shutterAngle: 160, samples: 12 })
    this.pipe = new RenderPipeline(renderer)
    this.apply()
  }

  set(fx: Fx) {
    this.fx = { ...fx }
    this.apply()
  }

  get any(): boolean {
    return this.fx.ao || this.fx.bloom || this.fx.blur
  }

  private apply() {
    let c: any = nodeObject((this.fx.blur ? this.blur : this.color) as never)
    if (this.fx.ao) c = c.mul(this.ao.getAONode())
    if (this.fx.bloom) c = c.add(nodeObject(this.glow as never))
    this.pipe.outputNode = c
    this.pipe.needsUpdate = true
  }

  render() {
    this.pipe.render()
  }

  dispose() {
    this.ao.dispose()
    this.glow.dispose()
    this.blur.dispose()
    this.pipe.dispose()
  }
}
