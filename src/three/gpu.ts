import * as THREE from 'three'
import { MeshBasicNodeMaterial, RenderPipeline, WebGPURenderer } from 'three/webgpu'
import { fract, float, luminance, mix, mrt, nodeObject, vec4, output, pass, smoothstep, step, uniform, uv, vec3, velocity } from 'three/tsl'
import { bloom, motionBlur, xeGTAO } from 'three-advanced-techniques'

export interface Fx {
  ao: boolean
  bloom: boolean
  blur: boolean
}

export const FX_DEFAULT: Fx = { ao: true, bloom: true, blur: true }

export interface EdgeSpec {
  color: number
  fire: boolean
  warn: number
  len: number
  dark: boolean
}

export interface GPUKit {
  renderer: WebGPURenderer
  time: { value: number }
  edge(spec: EdgeSpec): THREE.Material
  post(scene: THREE.Scene, camera: THREE.PerspectiveCamera): Post
}

export async function gpuAvailable(): Promise<boolean> {
  try {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu
    if (!gpu) return false
    return !!(await gpu.requestAdapter())
  } catch {
    return false
  }
}

export async function createGPU(canvas: HTMLCanvasElement): Promise<GPUKit | null> {
  if (!(await gpuAvailable())) return null
  const renderer = new WebGPURenderer({ canvas, antialias: true, forceWebGL: false, powerPreference: 'high-performance' })
  await renderer.init()
  const be = renderer.backend as unknown as { isWebGPUBackend?: boolean }
  if (!be.isWebGPUBackend) {
    renderer.dispose()
    return null
  }
  const time = uniform(0)
  return {
    renderer,
    time: time as unknown as { value: number },
    edge: (s) => edgeMaterial(time, s),
    post: (scene, camera) => new Post(renderer, scene, camera),
  }
}

function edgeMaterial(time: ReturnType<typeof uniform>, s: EdgeSpec): THREE.Material {
  const t = time as unknown as ReturnType<typeof float>
  const x = uv().x.mul(s.len)
  const flow = smoothstep(0, 1, fract(x.mul(0.5).sub(t.mul(0.7)))).mul(0.5).add(0.5)
  const dash = step(0.5, fract(x.mul(1.3).sub(t.mul(1.1))))
  const c = new THREE.Color(s.color).lerp(new THREE.Color(1, 0.32, 0.2), s.warn * 0.6)
  const k = s.dark ? flow.mul(0.5).add(0.8) : flow.mul(0.2).add(0.65)
  const a = s.fire ? dash.mul(0.8).add(0.12) : flow.mul(0.35).add(0.5)
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  m.colorNode = vec3(c.r, c.g, c.b).mul(k)
  m.opacityNode = a
  return m
}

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
    this.glow = bloom(this.color, { strength: 0.55, radius: 0.6, threshold: 0.72, highPassFn: highPass as never })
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
