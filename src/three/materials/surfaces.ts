import * as THREE from 'three'
import type { Kit } from '../kit'
import { canvasTex, rnd, speckle } from './helpers'

export function concreteTex(kit: Kit, tone = '#a39f96'): THREE.CanvasTexture {
  return canvasTex(kit, 'concrete' + tone, 512, 512, (c, w, h) => {
    const r = rnd(11)
    c.fillStyle = tone
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, 9000, r, 0.16, 0.2, 2.2)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `rgba(60,55,50,${0.03 + r() * 0.05})`
      c.beginPath()
      c.ellipse(r() * w, r() * h, 20 + r() * 60, 8 + r() * 26, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    c.strokeStyle = 'rgba(40,38,35,0.32)'
    c.lineWidth = 2
    c.strokeRect(0, 0, w, h)
    c.beginPath()
    c.moveTo(w / 2, 0)
    c.lineTo(w / 2, h)
    c.moveTo(0, h / 2)
    c.lineTo(w, h / 2)
    c.strokeStyle = 'rgba(40,38,35,0.16)'
    c.stroke()
  })
}

export function brickTex(kit: Kit, base = '#8c4a3b'): THREE.CanvasTexture {
  return canvasTex(kit, 'brick' + base, 512, 512, (c, w, h) => {
    const r = rnd(23)
    c.fillStyle = '#b9b1a4'
    c.fillRect(0, 0, w, h)
    const bh = 32
    const bw = 64
    for (let y = 0; y < h / bh; y++) {
      for (let x = -1; x < w / bw + 1; x++) {
        const ox = (y % 2) * (bw / 2)
        const t = r()
        c.fillStyle = base
        c.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4)
        c.fillStyle = `rgba(${t > 0.5 ? '255,210,170' : '30,10,5'},${0.06 + t * 0.14})`
        c.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4)
      }
    }
    speckle(c, w, h, 4000, r, 0.1, 0.18, 1.6)
  })
}

export function asphaltTex(kit: Kit): THREE.CanvasTexture {
  return canvasTex(kit, 'asphalt', 512, 512, (c, w, h) => {
    const r = rnd(5)
    c.fillStyle = '#2b2d30'
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, 16000, r, 0.2, 0.3, 1.6)
    for (let i = 0; i < 12; i++) {
      c.strokeStyle = `rgba(10,10,10,${0.2 + r() * 0.2})`
      c.lineWidth = 1
      c.beginPath()
      let x = r() * w
      let y = r() * h
      c.moveTo(x, y)
      for (let k = 0; k < 6; k++) {
        x += (r() - 0.5) * 60
        y += (r() - 0.5) * 60
        c.lineTo(x, y)
      }
      c.stroke()
    }
  })
}
