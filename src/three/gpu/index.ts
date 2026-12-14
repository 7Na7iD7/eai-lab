import type * as THREE from 'three'
import { WebGPURenderer } from 'three/webgpu'
import { uniform } from 'three/tsl'
import type { EdgeSpec } from './types'
import { edgeMaterial } from './edge-material'
import { Post } from './post'

export { FX_DEFAULT, type EdgeSpec, type Fx } from './types'
export { Post } from './post'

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
  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    forceWebGL: false,
    powerPreference: 'high-performance',
  })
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
