import type { Kit } from '../kit'
import { canvasMat } from './canvas-mat'
import { hex, rnd, plateBase } from './helpers'

export function serverMat(kit: Kit, accent: number, variant: number) {
  return canvasMat(kit, `srv${accent}${variant}`, 512, 80, (g, w, h) => {
    const r = rnd(variant * 97 + 3)
    plateBase(g, w, h)
    const cols = 8
    const rows = 2
    const x0 = 24
    const bw = 40
    const bh = 24
    for (let ry = 0; ry < rows; ry++) {
      for (let cx = 0; cx < cols; cx++) {
        const x = x0 + cx * (bw + 4)
        const y = 10 + ry * (bh + 8)
        const filled = r() > 0.12
        g.fillStyle = filled ? '#0d151c' : '#06090c'
        g.fillRect(x, y, bw, bh)
        if (filled) {
          g.fillStyle = '#2a3a48'
          g.fillRect(x + 2, y + 2, bw - 4, bh - 4)
          g.fillStyle = '#16212b'
          g.fillRect(x + 4, y + 6, bw - 8, 3)
          g.fillStyle = r() > 0.2 ? '#35e07a' : '#ffb020'
          g.fillRect(x + bw - 8, y + bh - 7, 4, 3)
          g.fillStyle = '#7d93a5'
          g.fillRect(x + 4, y + bh - 8, 10, 4)
        }
      }
    }
    g.fillStyle = '#0a1016'
    for (let i = 0; i < 9; i++) g.fillRect(x0 + cols * (bw + 4) + 16 + i * 6, 12, 3, h - 24)
    g.fillStyle = hex(accent)
    g.beginPath()
    g.arc(w - 36, 20, 7, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#0a1016'
    g.lineWidth = 2
    g.beginPath()
    g.arc(w - 36, 20, 10, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = '#10181f'
    g.fillRect(w - 66, h - 26, 48, 14)
    g.fillStyle = '#7fb0cc'
    g.font = '10px monospace'
    g.fillText('SRV-' + String(10 + variant), w - 62, h - 15)
  })
}

export function switchMat(kit: Kit, accent: number) {
  return canvasMat(kit, `sw${accent}`, 512, 40, (g, w, h) => {
    plateBase(g, w, h, '#2b3947', '#18222b')
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 12; i++) {
        const x = 30 + i * 28
        const y = 6 + row * 15
        g.fillStyle = '#05090c'
        g.fillRect(x, y, 18, 11)
        g.fillStyle = '#c9a43a'
        g.fillRect(x + 4, y + 7, 10, 3)
        g.fillStyle = (i + row) % 3 ? '#35e07a' : '#ffb020'
        g.fillRect(x + 1, y - 3, 3, 2)
      }
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#05090c'
      g.fillRect(w - 124 + i * 26, 12, 20, 14)
      g.fillStyle = hex(accent)
      g.fillRect(w - 122 + i * 26, 14, 16, 3)
    }
  })
}

export function patchMat(kit: Kit) {
  return canvasMat(kit, 'patch', 512, 40, (g, w, h) => {
    plateBase(g, w, h, '#26323d', '#161f27')
    const cols = ['#2d7dff', '#ffc400', '#35e07a', '#ff5a5a', '#e8eef2']
    for (let i = 0; i < 24; i++) {
      const x = 22 + i * 20
      g.fillStyle = '#05090c'
      g.fillRect(x, 8, 15, 14)
      g.fillStyle = cols[i % cols.length]
      g.fillRect(x + 3, 12, 9, 8)
      g.fillStyle = '#7d93a5'
      g.font = '7px monospace'
      g.fillText(String(i + 1), x + 3, 33)
    }
  })
}
