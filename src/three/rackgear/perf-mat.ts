import type { Kit } from '../kit'
import { canvasMat } from './canvas-mat'

export function perfMat(kit: Kit) {
  return canvasMat(
    kit,
    'perf',
    128,
    256,
    (g, w, h) => {
      g.clearRect(0, 0, w, h)
      g.fillStyle = '#18222c'
      g.fillRect(0, 0, w, h)
      g.globalCompositeOperation = 'destination-out'
      for (let y = 6; y < h; y += 9) {
        for (let x = 4 + ((y / 9) % 2) * 4.5; x < w; x += 9) {
          g.beginPath()
          g.arc(x, y, 2.6, 0, Math.PI * 2)
          g.fill()
        }
      }
    },
    { alpha: true, metal: 0.7, rough: 0.5 },
  )
}
