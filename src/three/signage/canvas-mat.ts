import * as THREE from 'three'
import { FONT, type Kit } from '../kit'

export function hex(n: number): string {
  return '#' + n.toString(16).padStart(6, '0')
}

export function fit(
  c: CanvasRenderingContext2D,
  text: string,
  max: number,
  size: number,
  weight = 700,
): number {
  let s = size
  c.font = `${weight} ${s}px ${FONT}`
  while (c.measureText(text).width > max && s > 14) {
    s -= 2
    c.font = `${weight} ${s}px ${FONT}`
  }
  return s
}

export function canvasMat(
  kit: Kit,
  key: string,
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
  o: { emissive?: boolean; rough?: number } = {},
): THREE.MeshStandardMaterial {
  let tex = kit.cache.get(key)
  if (!tex) {
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    const c = cv.getContext('2d')!
    c.direction = 'rtl'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    draw(c)
    tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    kit.t(tex)
    kit.cache.set(key, tex)
  }
  const m = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: o.rough ?? 0.5,
    metalness: 0.1,
    emissiveMap: o.emissive ? tex : null,
    emissive: o.emissive ? 0xffffff : 0x000000,
    emissiveIntensity: 0,
  })
  kit.list.push(m)
  return m
}
