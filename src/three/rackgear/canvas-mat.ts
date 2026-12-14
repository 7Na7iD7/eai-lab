import * as THREE from 'three'
import type { Kit } from '../kit'
import { Draw } from './types'
import { matCache, cached } from './cache'

export function canvasMat(
  kit: Kit,
  key: string,
  w: number,
  h: number,
  draw: Draw,
  o: { metal?: number; rough?: number; alpha?: boolean } = {},
): THREE.MeshStandardMaterial {
  return cached(matCache, kit, key, () => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!, w, h)
    const t = kit.t(new THREE.CanvasTexture(c))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    const m = kit.m(0xffffff, { metal: o.metal ?? 0.55, rough: o.rough ?? 0.42 })
    m.map = t
    if (o.alpha) m.alphaTest = 0.45
    else {
      m.emissive.setHex(0xffffff)
      m.emissiveMap = t
      m.emissiveIntensity = 0.28
    }
    return m
  }) as THREE.MeshStandardMaterial
}
