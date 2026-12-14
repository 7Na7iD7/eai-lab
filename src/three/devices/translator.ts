import * as THREE from 'three'
import type { Builder } from './context'

export function buildTranslator(b: Builder): void {
  const { kit, accent, P, group, tint, add, box, cyl, cl } = b
  b.top = 4.2
  const brickM = tint(cl(P.brick))
  box(2.8, 1.5, 1.8, brickM, -0.1, 0.16, -0.6)
  for (let i = 0; i < 3; i++) {
    const sh = new THREE.Shape()
    sh.moveTo(0, 0)
    sh.lineTo(0.9, 0)
    sh.lineTo(0, 0.5)
    sh.closePath()
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false })
    g.translate(0, 0, -0.9)
    add(g, P.roof, -1.4 + i * 0.93, 1.66, -0.6)
    box(0.04, 0.4, 1.7, P.glass, -1.4 + i * 0.93 + 0.86, 1.68, -0.6)
  }
  cyl(0.28, 0.34, 3.2, brickM, 1.05, 0.16, -1.0, 16)
  cyl(0.32, 0.32, 0.12, P.steelDark, 1.05, 3.36, -1.0, 16)
  const stackM = kit.b(0x9aa0a8, 0.4)
  const puffs: THREE.Mesh[] = []
  const pg = kit.g(new THREE.SphereGeometry(0.22, 10, 8))
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(pg, stackM)
    group.add(m)
    puffs.push(m)
  }
  box(0.5, 0.8, 0.05, P.steelDark, -0.9, 0.16, 0.31)
  const frame = new THREE.Group()
  frame.position.set(0.2, 1.1, 0.75)
  group.add(frame)
  box(2.2, 0.08, 0.7, P.steelDark, 0, -0.9, 0, frame)
  const wrap = new THREE.Group()
  wrap.rotation.x = Math.PI / 2
  frame.add(wrap)
  const mkGear = (r: number, teeth: number, color: THREE.Material) => {
    const g = new THREE.Group()
    add(new THREE.CylinderGeometry(r, r, 0.26, 30), color, 0, 0, 0, g)
    const tg = kit.g(new THREE.BoxGeometry(r * 0.36, 0.26, r * 0.3))
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2
      const t = new THREE.Mesh(tg, color)
      t.position.set(Math.cos(a) * (r + r * 0.1), 0, Math.sin(a) * (r + r * 0.1))
      t.rotation.y = -a
      t.castShadow = true
      g.add(t)
    }
    add(new THREE.CylinderGeometry(r * 0.28, r * 0.28, 0.32, 12), P.steelDark, 0, 0, 0, g)
    return g
  }
  const g1 = mkGear(0.62, 12, kit.m(accent, { rough: 0.35, metal: 0.7 }))
  g1.position.set(-0.55, 0, 0)
  const g2 = mkGear(0.45, 9, P.yellow)
  g2.position.set(0.55, 0, 0)
  wrap.add(g1, g2)
  b.anim = (c) => {
    const w = 0.4 + c.act * 3.5
    g1.rotation.y += c.dt * w
    g2.rotation.y -= c.dt * w * (0.62 / 0.45)
    puffs.forEach((m, i) => {
      const p = (c.t * 0.3 + i / puffs.length) % 1
      m.position.set(1.05 + p * 0.5, 3.5 + p * 1.2, -1.0)
      m.scale.setScalar(0.5 + p * 1.4)
      m.visible = c.act > 0.05 || c.busy > 0
      ;(m.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - p)
    })
  }
}
