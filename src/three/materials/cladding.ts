import * as THREE from 'three'
import type { Kit } from '../kit'
import { canvasTex, rnd, speckle } from './helpers'

export function corrugatedTex(kit: Kit, base: string): THREE.CanvasTexture {
  return canvasTex(kit, 'corr' + base, 256, 256, (c, w, h) => {
    const r = rnd(17)
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    const rib = 16
    for (let x = 0; x < w; x += rib) {
      const g = c.createLinearGradient(x, 0, x + rib, 0)
      g.addColorStop(0, 'rgba(0,0,0,0.28)')
      g.addColorStop(0.5, 'rgba(255,255,255,0.14)')
      g.addColorStop(1, 'rgba(0,0,0,0.28)')
      c.fillStyle = g
      c.fillRect(x, 0, rib, h)
    }
    speckle(c, w, h, 1600, r, 0.08, 0.2, 2)
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(90,50,30,${0.05 + r() * 0.1})`
      c.fillRect(r() * w, r() * h, 2 + r() * 3, 12 + r() * 40)
    }
  })
}

export function panelTex(kit: Kit, base: string): THREE.CanvasTexture {
  return canvasTex(kit, 'panel' + base, 256, 256, (c, w, h) => {
    const r = rnd(9)
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, 2200, r, 0.1, 0.16, 1.5)
    c.strokeStyle = 'rgba(0,0,0,0.35)'
    c.lineWidth = 2
    c.strokeRect(1, 1, w - 2, h - 2)
    c.strokeStyle = 'rgba(255,255,255,0.12)'
    c.strokeRect(5, 5, w - 10, h - 10)
    for (const [x, y] of [
      [12, 12],
      [w - 12, 12],
      [12, h - 12],
      [w - 12, h - 12],
    ]) {
      c.fillStyle = 'rgba(0,0,0,0.35)'
      c.beginPath()
      c.arc(x, y, 3, 0, Math.PI * 2)
      c.fill()
    }
  })
}
