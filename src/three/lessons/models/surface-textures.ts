import * as THREE from 'three'
import type { Kit } from '../../kit'
import { ctex, hx } from './device-textures'

export function paperTex(kit: Kit, accent: number): THREE.CanvasTexture {
  return ctex(kit, `ppr|${accent}`, 256, 340, (c, w, h) => {
    c.fillStyle = '#f4f2ea'
    c.fillRect(0, 0, w, h)
    c.fillStyle = hx(accent)
    c.fillRect(20, 24, 90, 14)
    c.fillStyle = '#2a3440'
    c.font = 'bold 14px sans-serif'
    c.fillText('MESSAGE.DOC', 20, 62)
    c.fillStyle = '#6b7885'
    for (let i = 0; i < 16; i++) c.fillRect(20, 84 + i * 14, i % 5 === 4 ? 100 : 216, 4)
    c.strokeStyle = hx(accent)
    c.lineWidth = 3
    c.beginPath()
    c.arc(190, 296, 22, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = hx(accent)
    c.font = 'bold 11px sans-serif'
    c.fillText('OK', 182, 300)
  })
}

export function cardboardTex(kit: Kit): THREE.CanvasTexture {
  return ctex(kit, 'card', 256, 256, (c, w, h) => {
    c.fillStyle = '#b98a55'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = `rgba(${90 + (i % 40)},${60 + (i % 30)},30,0.12)`
      c.fillRect((i * 37) % w, (i * 91) % h, 2, 1)
    }
    c.fillStyle = '#d8c39a'
    c.fillRect(0, h / 2 - 12, w, 24)
    c.fillStyle = '#fff'
    c.fillRect(150, 150, 90, 70)
    c.fillStyle = '#222'
    for (let i = 0; i < 18; i++) c.fillRect(158 + i * 4, 160, 2 + (i % 3), 30)
    c.fillStyle = '#c24'
    c.fillRect(30, 40, 60, 10)
  })
}

export function plasterTex(kit: Kit): THREE.CanvasTexture {
  return ctex(kit, 'plaster', 256, 256, (c, w, h) => {
    c.fillStyle = '#d9d6cf'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 2500; i++) {
      const v = 190 + ((i * 53) % 50)
      c.fillStyle = `rgba(${v},${v - 4},${v - 10},0.18)`
      c.fillRect((i * 31) % w, (i * 67) % h, 3, 2)
    }
  })
}

export function pcbTex(kit: Kit): THREE.CanvasTexture {
  return ctex(kit, 'pcb', 256, 256, (c, w, h) => {
    c.fillStyle = '#17633a'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#c8a24a'
    c.lineWidth = 1.5
    for (let i = 0; i < 26; i++) {
      c.beginPath()
      const y = 10 + i * 9
      c.moveTo(0, y)
      c.lineTo(60 + ((i * 29) % 90), y)
      c.lineTo(80 + ((i * 29) % 90), y + 12)
      c.lineTo(w, y + 12)
      c.stroke()
    }
    c.fillStyle = '#c8a24a'
    for (let i = 0; i < 40; i++) {
      c.beginPath()
      c.arc((i * 47) % w, (i * 83) % h, 2.2, 0, Math.PI * 2)
      c.fill()
    }
  })
}

export function wallLabel(kit: Kit, text: string, accent: number): THREE.CanvasTexture {
  return ctex(kit, `lbl|${text}|${accent}`, 256, 64, (c, w, h) => {
    c.fillStyle = '#f2f4f6'
    c.fillRect(0, 0, w, h)
    c.fillStyle = hx(accent)
    c.fillRect(0, 0, 10, h)
    c.fillStyle = '#1c2733'
    c.font = 'bold 26px monospace'
    c.fillText(text, 22, 42)
  })
}

export function facadeTex(kit: Kit, accent: number): THREE.CanvasTexture {
  const key = `fac|${accent}`
  const hit = kit.cache.get(key)
  if (hit) return hit
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 256
  const c = cv.getContext('2d')!
  c.fillStyle = '#c9d2db'
  c.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 4; x++) {
      c.fillStyle = (x * 7 + y * 3) % 5 === 0 ? '#ffe9a8' : '#4b6a86'
      c.fillRect(22 + x * 58, 30 + y * 44, 34, 26)
    }
  c.fillStyle = `#${accent.toString(16).padStart(6, '0')}`
  c.fillRect(0, 232, 256, 24)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  kit.t(t)
  kit.cache.set(key, t)
  return t
}
