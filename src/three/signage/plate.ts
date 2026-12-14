import * as THREE from 'three'
import { FONT, type Kit } from '../kit'
import { canvasMat, fit, hex } from './canvas-mat'

export function buildPlate(kit: Kit, text: string, accent: number, w = 1.0, h = 0.26): THREE.Mesh {
  const m = canvasMat(
    kit,
    `pl|${text}|${accent}`,
    512,
    Math.round((512 * h) / w),
    (c) => {
      c.fillStyle = '#c9d0d6'
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = '#1a2229'
      c.fillRect(6, 6, 500, Math.round((512 * h) / w) - 12)
      c.fillStyle = hex(accent)
      c.fillRect(6, 6, 22, Math.round((512 * h) / w) - 12)
      c.fillStyle = '#eef3f7'
      c.direction = 'ltr'
      fit(c, text, 440, 64, 700)
      c.fillText(text, 270, Math.round((256 * h) / w) + 2)
    },
    { rough: 0.4 },
  )
  return new THREE.Mesh(kit.g(new THREE.PlaneGeometry(w, h)), m)
}
