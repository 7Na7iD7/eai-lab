import * as THREE from 'three'
import { FONT, type Kit } from '../kit'
import { canvasMat, fit, hex } from './canvas-mat'

export function buildFloorText(kit: Kit, title: string, code: string, accent: number): THREE.Mesh {
  const th = kit.th
  const W = 1024
  const H = 320
  const mat = canvasMat(
    kit,
    `ft|${title}|${code}|${accent}|${th.dark}`,
    W,
    H,
    (c) => {
      c.clearRect(0, 0, W, H)
      c.fillStyle = hex(accent)
      c.globalAlpha = 0.92
      c.fillRect(10, 10, W - 20, 14)
      c.fillRect(10, H - 24, W - 20, 14)
      for (let i = 0; i < 18; i++) {
        c.fillStyle = i % 2 ? '#f2c230' : '#1b1b1b'
        c.beginPath()
        c.moveTo(10 + i * 56, 24)
        c.lineTo(10 + i * 56 + 28, 24)
        c.lineTo(10 + i * 56 + 8, 38)
        c.lineTo(10 + i * 56 - 20, 38)
        c.fill()
      }
      c.globalAlpha = 0.95
      c.fillStyle = th.dark ? '#f1f4f7' : '#fbfbf6'
      fit(c, title, W - 340, 150, 800)
      c.fillText(title, W / 2 + 100, 160)
      c.direction = 'ltr'
      c.fillStyle = hex(accent)
      c.font = `800 120px ${FONT}`
      c.fillText(code, 160, 164)
    },
    { rough: 0.9 },
  )
  mat.transparent = true
  mat.depthWrite = false
  mat.polygonOffset = true
  mat.polygonOffsetFactor = -2
  const m = new THREE.Mesh(kit.g(new THREE.PlaneGeometry(4.4, 1.38)), mat)
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.045
  m.receiveShadow = true
  return m
}
