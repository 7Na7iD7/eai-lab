import * as THREE from 'three'
import type { Kit } from '../../kit'

export function ctex(
  kit: Kit,
  key: string,
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
  rep?: [number, number],
): THREE.CanvasTexture {
  const hit = kit.cache.get(key)
  if (hit) return hit
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (rep) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...rep)
  }
  kit.t(t)
  kit.cache.set(key, t)
  return t
}

export function hx(c: number) {
  return `#${c.toString(16).padStart(6, '0')}`
}
export function browserTex(kit: Kit, accent: number): THREE.CanvasTexture {
  return ctex(kit, `brw|${accent}`, 512, 320, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#0b1624')
    g.addColorStop(1, '#14263b')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#1c2c42'
    c.fillRect(0, 0, w, 30)
    for (const [i, col] of ['#ff5f57', '#febc2e', '#28c840'].entries()) {
      c.fillStyle = col
      c.beginPath()
      c.arc(16 + i * 18, 15, 5, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = '#0d1b2a'
    c.fillRect(90, 7, w - 120, 16)
    c.fillStyle = hx(accent)
    c.fillRect(0, 30, w, 3)
    c.fillStyle = '#e9eef3'
    c.font = 'bold 20px monospace'
    c.fillText('Mobile Bank', 28, 74)
    c.fillStyle = hx(accent)
    c.fillRect(28, 94, 190, 70)
    c.fillStyle = '#0b1624'
    c.font = 'bold 22px monospace'
    c.fillText('2 480 000', 38, 138)
    c.fillStyle = 'rgba(255,255,255,0.55)'
    for (let i = 0; i < 5; i++) c.fillRect(28, 190 + i * 22, 180 + ((i * 47) % 120), 8)
    for (let i = 0; i < 7; i++) {
      c.fillStyle = hx(accent)
      c.globalAlpha = 0.35 + (i % 3) * 0.2
      c.fillRect(268 + i * 30, 250 - (20 + ((i * 37) % 90)), 20, 20 + ((i * 37) % 90))
    }
    c.globalAlpha = 1
  })
}

export function keysTex(kit: Kit): THREE.CanvasTexture {
  return ctex(kit, 'keys', 512, 160, (c, w, h) => {
    c.fillStyle = '#1b222a'
    c.fillRect(0, 0, w, h)
    const rows = [14, 14, 13, 12, 8]
    rows.forEach((n, r) => {
      const kw = (w - 20) / n
      for (let i = 0; i < n; i++) {
        const x = 10 + i * kw
        c.fillStyle = '#2d3844'
        c.fillRect(x + 1.5, 10 + r * 28, kw - 3, 23)
        c.fillStyle = '#3a4756'
        c.fillRect(x + 3, 12 + r * 28, kw - 6, 8)
      }
    })
  })
}
