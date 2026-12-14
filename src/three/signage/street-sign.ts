import * as THREE from 'three'
import { FONT, type Kit } from '../kit'
import { canvasMat, fit, hex } from './canvas-mat'

export function buildStreetSign(kit: Kit, a: string, b: string): THREE.Group {
  const group = new THREE.Group()
  const metal = kit.m(0x8e98a3, { metal: 0.9, rough: 0.35 })
  const pole = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.045, 0.05, 3.2, 10)), metal)
  pole.position.y = 1.6
  pole.castShadow = true
  group.add(pole)
  const mk = (text: string, y: number, rot: number) => {
    const m = canvasMat(
      kit,
      `st|${text}`,
      512,
      128,
      (c) => {
        c.fillStyle = '#0c5a3a'
        c.fillRect(0, 0, 512, 128)
        c.strokeStyle = '#f4f7f2'
        c.lineWidth = 6
        c.strokeRect(8, 8, 496, 112)
        c.fillStyle = '#f4f7f2'
        fit(c, text, 450, 72, 700)
        c.fillText(text, 256, 68)
      },
      { rough: 0.6 },
    )
    const side = kit.m(0xd9dee3, { metal: 0.6, rough: 0.5 })
    const s = new THREE.Mesh(kit.g(new THREE.BoxGeometry(1.2, 0.3, 0.03)), [side, side, side, side, m, side])
    s.position.set(0, y, 0.08)
    const g = new THREE.Group()
    g.rotation.y = rot
    g.add(s)
    group.add(g)
  }
  mk(a, 3.0, 0)
  mk(b, 2.62, Math.PI / 2)
  return group
}
