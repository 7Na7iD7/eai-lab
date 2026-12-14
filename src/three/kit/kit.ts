import * as THREE from 'three'
import { TexCache } from './tex-cache'
import type { Theme } from './types'

export class Kit {
  list: { dispose(): void }[] = []
  cache: TexCache
  th: Theme

  constructor(th: Theme) {
    this.th = th
    this.cache = new TexCache(th)
  }

  m(
    color: number,
    o: {
      emissive?: number
      ei?: number
      opacity?: number
      metal?: number
      rough?: number
      side?: THREE.Side
    } = {},
  ): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({
      color,
      emissive: o.emissive ?? 0x000000,
      emissiveIntensity: o.ei ?? 1,
      roughness: o.rough ?? 0.55,
      metalness: o.metal ?? 0.25,
      transparent: o.opacity !== undefined && o.opacity < 1,
      opacity: o.opacity ?? 1,
      side: o.side ?? THREE.FrontSide,
    })
    this.list.push(m)
    return m
  }

  b(color: number, opacity = 1, additive = false): THREE.MeshBasicMaterial {
    const m = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1 || additive,
      opacity,
      depthWrite: !additive && opacity >= 1,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
    this.list.push(m)
    return m
  }

  g<T extends THREE.BufferGeometry>(g: T): T {
    this.list.push(g)
    return g
  }

  t(t: THREE.CanvasTexture): THREE.CanvasTexture {
    this.list.push(t)
    return t
  }

  disposeAll() {
    for (const r of this.list) r.dispose()
    this.list = []
    this.cache.clear()
  }
}
