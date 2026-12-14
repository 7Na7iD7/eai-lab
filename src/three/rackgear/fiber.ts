import * as THREE from 'three'
import type { Kit } from '../kit'

export interface Fiber {
  group: THREE.Group
  update(t: number, act: number): void
}

export function buildFiber(kit: Kit, points: THREE.Vector3[], color: number, radius = 0.012): Fiber {
  const curve = new THREE.CatmullRomCurve3(points)
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 8
  const g = c.getContext('2d')!
  const gr = g.createLinearGradient(0, 0, 128, 0)
  gr.addColorStop(0, 'rgba(255,255,255,0.08)')
  gr.addColorStop(0.7, 'rgba(255,255,255,0.1)')
  gr.addColorStop(0.9, 'rgba(255,255,255,1)')
  gr.addColorStop(1, 'rgba(255,255,255,0.08)')
  g.fillStyle = gr
  g.fillRect(0, 0, 128, 8)
  const tex = kit.t(new THREE.CanvasTexture(c))
  tex.wrapS = THREE.RepeatWrapping
  tex.repeat.set(Math.max(2, curve.getLength() / 0.35), 1)
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = kit.b(color)
  mat.map = tex
  mat.transparent = true
  mat.toneMapped = false
  const sheath = new THREE.Mesh(
    kit.g(new THREE.TubeGeometry(curve, 40, radius * 1.9, 6, false)),
    kit.m(0x1a232b, { rough: 0.6, metal: 0.1 }),
  )
  const core = new THREE.Mesh(kit.g(new THREE.TubeGeometry(curve, 40, radius, 6, false)), mat)
  const group = new THREE.Group()
  group.add(sheath, core)
  return {
    group,
    update(t, act) {
      tex.offset.x = -t * (0.4 + act * 1.6)
    },
  }
}
