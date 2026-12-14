import * as THREE from 'three'
import type { Kit } from '../kit'

export type Painter = (c: CanvasRenderingContext2D, w: number, h: number) => void

export function rnd(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function canvasTex(
  kit: Kit,
  key: string,
  w: number,
  h: number,
  paint: Painter,
  srgb = true,
  rx = 1,
  ry = 1,
): THREE.CanvasTexture {
  const hit = kit.cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  if (g) paint(g, w, h)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = 4
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  kit.t(t)
  kit.cache.set(key, t)
  return t
}

export function speckle(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  n: number,
  r: () => number,
  light: number,
  dark: number,
  size = 2,
) {
  for (let i = 0; i < n; i++) {
    const v = r()
    c.fillStyle = v > 0.5 ? `rgba(255,255,255,${light * r()})` : `rgba(0,0,0,${dark * r()})`
    c.fillRect(r() * w, r() * h, size * (0.5 + r()), size * (0.5 + r()))
  }
}
