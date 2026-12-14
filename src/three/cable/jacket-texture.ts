import * as THREE from 'three'
import type { Kit } from '../kit'
import type { JacketSpec } from './jackets'

const printTex = new WeakMap<Kit, Map<string, THREE.CanvasTexture>>()

export function jacketTexture(kit: Kit, j: JacketSpec): THREE.CanvasTexture {
  let m = printTex.get(kit)
  if (!m || (kit.list.length === 0 && m.size)) {
    m = new Map()
    printTex.set(kit, m)
  }
  const hit = m.get(j.name)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 64
  const g = c.getContext('2d')!
  const base = '#' + j.hex.toString(16).padStart(6, '0')
  g.fillStyle = base
  g.fillRect(0, 0, 1024, 64)
  const img = g.getImageData(0, 0, 1024, 64)
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 1024; x++) {
      const i = (y * 1024 + x) * 4
      const n =
        (Math.sin(x * 0.9 + y * 0.3) * 0.5 + Math.sin(x * 2.3) * 0.3) * 5 +
        (((x * 7 + y * 13) % 11) - 5) * 0.7
      img.data[i] = Math.max(0, Math.min(255, img.data[i] + n))
      img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n))
      img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n))
    }
  }
  g.putImageData(img, 0, 0)
  const lum = (j.hex >> 16) * 0.3 + ((j.hex >> 8) & 255) * 0.59 + (j.hex & 255) * 0.11
  g.fillStyle = lum > 150 ? 'rgba(20,20,20,0.82)' : 'rgba(245,245,245,0.9)'
  g.font = 'bold 15px monospace'
  g.textBaseline = 'middle'
  g.fillText(j.print, 10, 32)
  g.font = '11px monospace'
  g.fillText('▶ ' + '0001'.repeat(1), 10 + g.measureText(j.print).width * 1.0 + 40, 32)
  g.fillStyle = 'rgba(0,0,0,0.12)'
  g.fillRect(0, 0, 1024, 3)
  g.fillRect(0, 61, 1024, 3)
  const t = kit.t(new THREE.CanvasTexture(c))
  t.wrapS = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  m.set(j.name, t)
  return t
}
