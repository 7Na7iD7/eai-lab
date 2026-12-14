import * as THREE from 'three'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import { fract, float, smoothstep, step, uniform, uv, vec3 } from 'three/tsl'
import type { EdgeSpec } from './types'

export function edgeMaterial(time: ReturnType<typeof uniform>, s: EdgeSpec): THREE.Material {
  const t = time as unknown as ReturnType<typeof float>
  const x = uv().x.mul(s.len)
  const flow = smoothstep(0, 1, fract(x.mul(0.5).sub(t.mul(0.7))))
    .mul(0.5)
    .add(0.5)
  const dash = step(0.5, fract(x.mul(1.3).sub(t.mul(1.1))))
  const c = new THREE.Color(s.color).lerp(new THREE.Color(1, 0.32, 0.2), s.warn * 0.6)
  const k = s.dark ? flow.mul(0.5).add(0.8) : flow.mul(0.2).add(0.65)
  const a = s.fire ? dash.mul(0.8).add(0.12) : flow.mul(0.35).add(0.5)
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  m.colorNode = vec3(c.r, c.g, c.b).mul(k)
  m.opacityNode = a
  return m
}
