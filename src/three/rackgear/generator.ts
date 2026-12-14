import * as THREE from 'three'
import type { Kit } from '../kit'
import { Gear } from './types'
import { box } from './cache'
import { canvasMat } from './canvas-mat'

export function buildGenerator(kit: Kit): Gear {
  const group = new THREE.Group()
  const shell = kit.m(0xd9a521, { metal: 0.3, rough: 0.55 })
  const dark = kit.m(0x1a232b, { metal: 0.6, rough: 0.5 })
  const b = new THREE.Mesh(box(kit, 0.9, 0.44, 0.45), shell)
  b.position.y = 0.26
  b.castShadow = true
  group.add(b)
  const base = new THREE.Mesh(box(kit, 0.95, 0.06, 0.5), dark)
  base.position.y = 0.03
  group.add(base)
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(box(kit, 0.012, 0.3, 0.01), dark)
    s.position.set(-0.3 + i * 0.07, 0.26, 0.23)
    group.add(s)
  }
  const pipe = new THREE.Mesh(
    kit.g(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 10)),
    kit.m(0x4a5560, { metal: 0.9, rough: 0.4 }),
  )
  pipe.position.set(0.32, 0.68, -0.1)
  group.add(pipe)
  const cap = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.06, 0.04, 0.03, 10)), dark)
  cap.position.set(0.32, 0.88, -0.1)
  group.add(cap)
  const stripe = canvasMat(kit, 'haz', 128, 16, (g, w, h) => {
    g.fillStyle = '#f0c020'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#111'
    for (let x = -h; x < w; x += 24) {
      g.beginPath()
      g.moveTo(x, h)
      g.lineTo(x + 12, h)
      g.lineTo(x + 12 + h, 0)
      g.lineTo(x + h, 0)
      g.fill()
    }
  })
  const hz = new THREE.Mesh(box(kit, 0.6, 0.05, 0.01), stripe)
  hz.position.set(-0.05, 0.12, 0.231)
  group.add(hz)
  const lamp = kit.m(0x201008, { emissive: 0x35e07a, ei: 1.5 })
  const l = new THREE.Mesh(box(kit, 0.04, 0.04, 0.02), lamp)
  l.position.set(0.3, 0.38, 0.235)
  group.add(l)
  return {
    group,
    update(t, act, down) {
      lamp.emissive.setHex(down ? 0xff2a3a : 0x35e07a)
      lamp.emissiveIntensity = 0.5 + 0.9 * (0.5 + 0.5 * Math.sin(t * 2.4))
    },
  }
}
