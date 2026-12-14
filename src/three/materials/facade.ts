import * as THREE from 'three'
import type { Kit } from '../kit'
import { canvasTex, rnd, speckle } from './helpers'

export interface Facade {
  map: THREE.CanvasTexture
  glow: THREE.CanvasTexture
}

export function facadeTex(
  kit: Kit,
  cols: number,
  rows: number,
  seed: number,
  tint = '#4d6a80',
  frame = '#c9ccd0',
): Facade {
  const W = cols * 48
  const H = rows * 56
  const lit: boolean[] = []
  const r0 = rnd(seed)
  for (let i = 0; i < cols * rows; i++) lit.push(r0() > 0.42)
  const map = canvasTex(kit, `fac${cols}x${rows}${seed}${tint}${frame}`, W, H, (c, w, h) => {
    const r = rnd(seed + 1)
    c.fillStyle = frame
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, 3000, r, 0.1, 0.14, 2)
    const cw = w / cols
    const ch = h / rows
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cw + 6
        const py = y * ch + 7
        const gw = cw - 12
        const gh = ch - 14
        const g = c.createLinearGradient(px, py, px + gw, py + gh)
        g.addColorStop(0, tint)
        g.addColorStop(0.5, '#27384a')
        g.addColorStop(1, tint)
        c.fillStyle = g
        c.fillRect(px, py, gw, gh)
        c.fillStyle = 'rgba(255,255,255,0.1)'
        c.beginPath()
        c.moveTo(px, py + gh)
        c.lineTo(px + gw * 0.55, py)
        c.lineTo(px + gw * 0.8, py)
        c.lineTo(px + gw * 0.25, py + gh)
        c.fill()
        c.strokeStyle = 'rgba(0,0,0,0.5)'
        c.lineWidth = 2
        c.strokeRect(px, py, gw, gh)
        c.beginPath()
        c.moveTo(px + gw / 2, py)
        c.lineTo(px + gw / 2, py + gh)
        c.stroke()
      }
    }
  })
  const glow = canvasTex(
    kit,
    `facg${cols}x${rows}${seed}`,
    W,
    H,
    (c, w, h) => {
      c.fillStyle = '#000'
      c.fillRect(0, 0, w, h)
      const cw = w / cols
      const ch = h / rows
      const r = rnd(seed + 2)
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (!lit[y * cols + x]) continue
          const warm = r() > 0.25
          c.fillStyle = warm
            ? `rgb(255,${200 + Math.floor(r() * 40)},${130 + Math.floor(r() * 50)})`
            : 'rgb(190,225,255)'
          c.fillRect(x * cw + 8, y * ch + 9, cw - 16, ch - 18)
        }
      }
    },
    true,
  )
  return { map, glow }
}
