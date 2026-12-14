import * as THREE from 'three'
import type { Kit } from '../kit'
import { box } from './cache'
import { hex } from './helpers'

export interface Panel {
  mesh: THREE.Group
  set(t: number, util: number, depth: number, down: boolean): void
}

export function buildStatusPanel(kit: Kit, title: string, accent: number, w = 1, h = 0.5): Panel {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = Math.round(256 * (h / w))
  const g = c.getContext('2d')!
  const tex = kit.t(new THREE.CanvasTexture(c))
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = kit.b(0xffffff)
  mat.map = tex
  mat.toneMapped = false
  const frame = new THREE.Group()
  const body = new THREE.Mesh(
    box(kit, w + 0.06, h + 0.06, 0.04),
    kit.m(0x0c1218, { metal: 0.7, rough: 0.35 }),
  )
  frame.add(body)
  const screen = new THREE.Mesh(kit.g(new THREE.PlaneGeometry(w, h)), mat)
  screen.position.z = 0.021
  frame.add(screen)
  let last = -1
  let lastKey = ''
  const draw = (t: number, util: number, depth: number, down: boolean) => {
    const W = c.width
    const H = c.height
    g.fillStyle = down ? '#1a0508' : '#041118'
    g.fillRect(0, 0, W, H)
    g.fillStyle = hex(accent)
    g.fillRect(0, 0, W, 5)
    g.font = 'bold 20px monospace'
    g.fillStyle = down ? '#ff4d5e' : '#d6f3ff'
    g.fillText(title.slice(0, 16), 12, 32)
    g.font = '13px monospace'
    g.fillStyle = '#7fb0cc'
    g.fillText(down ? 'STATUS  DOWN' : 'STATUS  ONLINE', 12, 54)
    g.fillText('DEPTH ' + String(depth).padStart(3, '0'), 12, 74)
    g.fillStyle = '#10222c'
    g.fillRect(12, H - 34, W - 24, 12)
    g.fillStyle = down ? '#ff4d5e' : util > 0.8 ? '#ffb020' : '#35e07a'
    g.fillRect(12, H - 34, (W - 24) * Math.min(1, util), 12)
    g.fillStyle = '#7fb0cc'
    g.fillText('UTIL ' + Math.round(util * 100) + '%', 12, H - 8)
    const bars = 12
    for (let i = 0; i < bars; i++) {
      const v = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.6 + i * 0.9)) * (0.3 + util)
      const bh = Math.min(1, v) * 34
      g.fillStyle = down ? '#4a1018' : hex(accent)
      g.fillRect(W - 12 - (bars - i) * 9, 90 - bh, 6, bh)
    }
    tex.needsUpdate = true
  }
  draw(0, 0, 0, false)
  return {
    mesh: frame,
    set(t, util, depth, down) {
      const slot = Math.floor(t * 4)
      const key = `${Math.round(util * 50)}|${depth}|${down ? 1 : 0}`
      if (slot === last && key === lastKey) return
      last = slot
      lastKey = key
      draw(t, util, depth, down)
    },
  }
}
