import * as THREE from 'three'
import type { Kit } from '../kit'
import { canvasTex, rnd, speckle } from './helpers'

export function plazaTex(kit: Kit): THREE.CanvasTexture {
  return canvasTex(kit, 'plaza3', 1024, 1024, (c, w, h) => {
    const r = rnd(31)
    const n = 4
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = 138 + Math.floor(r() * 26)
        c.fillStyle = `rgb(${v},${v - 2},${v - 9})`
        c.fillRect((x * w) / n, (y * h) / n, w / n, h / n)
        const g = c.createLinearGradient((x * w) / n, (y * h) / n, ((x + 1) * w) / n, ((y + 1) * h) / n)
        g.addColorStop(0, 'rgba(255,255,255,0.05)')
        g.addColorStop(1, 'rgba(0,0,0,0.08)')
        c.fillStyle = g
        c.fillRect((x * w) / n, (y * h) / n, w / n, h / n)
      }
    }
    speckle(c, w, h, 22000, r, 0.1, 0.2, 2)
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = `rgba(40,38,34,${0.08 + r() * 0.1})`
      c.lineWidth = 1 + r() * 1.5
      c.beginPath()
      const x0 = r() * w
      const y0 = r() * h
      c.moveTo(x0, y0)
      c.lineTo(x0 + (r() - 0.5) * 90, y0 + (r() - 0.5) * 90)
      c.stroke()
    }
    for (let i = 0; i < 14; i++) {
      const x0 = r() * w
      const y0 = r() * h
      const gr = c.createRadialGradient(x0, y0, 2, x0, y0, 40 + r() * 60)
      gr.addColorStop(0, 'rgba(20,18,16,0.16)')
      gr.addColorStop(1, 'rgba(20,18,16,0)')
      c.fillStyle = gr
      c.fillRect(x0 - 110, y0 - 110, 220, 220)
    }
    c.strokeStyle = 'rgba(28,26,24,0.7)'
    c.lineWidth = 5
    for (let i = 0; i <= n; i++) {
      c.beginPath()
      c.moveTo((i * w) / n, 0)
      c.lineTo((i * w) / n, h)
      c.moveTo(0, (i * h) / n)
      c.lineTo(w, (i * h) / n)
      c.stroke()
    }
    c.strokeStyle = 'rgba(255,255,255,0.12)'
    c.lineWidth = 2
    for (let i = 0; i <= n; i++) {
      c.beginPath()
      c.moveTo((i * w) / n + 4, 0)
      c.lineTo((i * w) / n + 4, h)
      c.moveTo(0, (i * h) / n + 4)
      c.lineTo(w, (i * h) / n + 4)
      c.stroke()
    }
    c.beginPath()
    c.arc(w * 0.12, h * 0.8, 26, 0, Math.PI * 2)
    c.fillStyle = 'rgba(54,56,60,0.9)'
    c.fill()
    c.strokeStyle = 'rgba(190,194,200,0.8)'
    c.lineWidth = 3
    c.stroke()
    for (let k = -1; k <= 1; k++) {
      c.beginPath()
      c.moveTo(w * 0.12 - 18, h * 0.8 + k * 9)
      c.lineTo(w * 0.12 + 18, h * 0.8 + k * 9)
      c.stroke()
    }
  })
}

export function grassTex(kit: Kit): THREE.CanvasTexture {
  return canvasTex(kit, 'grass', 512, 512, (c, w, h) => {
    const r = rnd(41)
    c.fillStyle = '#4c7437'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 14000; i++) {
      const g = 90 + Math.floor(r() * 80)
      c.fillStyle = `rgba(${40 + Math.floor(r() * 40)},${g},${30 + Math.floor(r() * 30)},0.5)`
      c.fillRect(r() * w, r() * h, 1.5, 3 + r() * 4)
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(${200 + Math.floor(r() * 55)},${180 + Math.floor(r() * 60)},${60 + Math.floor(r() * 120)},0.8)`
      c.fillRect(r() * w, r() * h, 2, 2)
    }
  })
}
