import type { Kit } from '../kit'
import { canvasMat } from './canvas-mat'
import { hex, rnd, plateBase } from './helpers'

export function storageMat(kit: Kit, accent: number, seed: number) {
  return canvasMat(kit, `sto${accent}${seed}`, 512, 120, (g, w, h) => {
    const r = rnd(seed * 31 + 7)
    plateBase(g, w, h, '#2e3b48', '#17212a')
    for (let ry = 0; ry < 3; ry++) {
      for (let cx = 0; cx < 12; cx++) {
        const x = 18 + cx * 39
        const y = 10 + ry * 36
        g.fillStyle = '#080d11'
        g.fillRect(x, y, 34, 30)
        g.fillStyle = '#3a4a59'
        g.fillRect(x + 2, y + 2, 30, 26)
        g.fillStyle = '#1a252f'
        for (let k = 0; k < 4; k++) g.fillRect(x + 5, y + 6 + k * 5, 24, 2)
        g.fillStyle = r() > 0.15 ? hex(accent) : '#ff5a5a'
        g.fillRect(x + 26, y + 4, 4, 3)
      }
    }
  })
}

export function upsMat(kit: Kit) {
  return canvasMat(kit, 'ups', 512, 160, (g, w, h) => {
    plateBase(g, w, h, '#2a3744', '#141c24')
    g.fillStyle = '#04120d'
    g.fillRect(40, 30, 190, 80)
    g.fillStyle = '#35e07a'
    g.font = 'bold 22px monospace'
    g.fillText('ONLINE  98%', 54, 62)
    g.font = '14px monospace'
    g.fillText('LOAD 41%   230V', 54, 92)
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i < 7 ? '#35e07a' : '#1a3a2a'
      g.fillRect(270 + i * 24, 40, 18, 60)
    }
    g.fillStyle = '#0a1016'
    for (let i = 0; i < 14; i++) g.fillRect(270 + i * 15, 120, 8, 24)
  })
}

export function blankMat(kit: Kit) {
  return canvasMat(kit, 'blank', 256, 24, (g, w, h) => {
    plateBase(g, w, h, '#1f2a33', '#10171d')
    g.fillStyle = '#080c10'
    for (let i = 0; i < 22; i++) g.fillRect(14 + i * 11, 8, 6, 8)
  })
}
