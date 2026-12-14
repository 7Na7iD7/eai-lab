import * as THREE from 'three'
import { levelFromDepth, stackSlot } from '../math'
import { Badge } from '../kit'
import { buildStorageCabinet } from '../rackgear'
import { corrugatedTex } from '../materials'
import { truthy } from './values'
import type { Builder } from './context'

export function buildQueue(b: Builder): void {
  const { kit, accent, seed, P, group, def, tint, glowMat, add, box, cyl, place } = b
  const durable = truthy(def.cfg.durable, true)
  b.top = 3.0
  const wallTex = corrugatedTex(kit, durable ? '#6f8394' : '#8a8f96')
  wallTex.repeat.set(3, 1)
  const wallMat = durable
    ? new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.55, metalness: 0.5 })
    : new THREE.MeshStandardMaterial({
        color: accent,
        transparent: true,
        opacity: 0.3,
        roughness: 0.1,
        emissive: accent,
        emissiveIntensity: 0.12,
      })
  kit.list.push(wallMat)
  if (durable) tint(wallMat)
  box(3.4, 1.5, 1.9, wallMat, 0, 0.16, -0.85)
  const shape = new THREE.Shape()
  shape.moveTo(-1.05, 0)
  shape.lineTo(1.05, 0)
  shape.lineTo(0, 0.55)
  shape.closePath()
  const eg = new THREE.ExtrudeGeometry(shape, { depth: 3.6, bevelEnabled: false })
  eg.translate(0, 0, -1.8)
  eg.rotateY(Math.PI / 2)
  add(eg, durable ? P.roof : kit.m(accent, { opacity: 0.4, emissive: accent, ei: 0.2 }), 0, 1.66, -0.85)
  if (durable) {
    for (let i = 0; i < 3; i++) {
      const dx = -1.0 + i * 1.0
      box(0.8, 1.0, 0.05, P.steel, dx, 0.2, 0.12)
      for (let k = 0; k < 6; k++) box(0.8, 0.012, 0.055, P.steelDark, dx, 0.28 + k * 0.16, 0.12)
      box(0.9, 0.06, 0.12, P.yellow, dx, 0.2, 0.2)
    }
    box(0.7, 0.24, 0.05, glowMat(accent, 0.7), 0, 1.38, 0.14)
    for (let i = 0; i < 3; i++) cyl(0.12, 0.12, 0.1, P.steelDark, -1.0 + i * 1.0, 1.6, -0.2, 12)
  } else {
    const edges = new THREE.LineSegments(
      kit.g(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 1.5, 1.9))),
      new THREE.LineBasicMaterial({ color: accent }),
    )
    kit.list.push(edges.material as THREE.Material)
    edges.position.set(0, 0.91, -0.85)
    group.add(edges)
  }
  box(3.3, 0.1, 1.7, P.concrete, 0, 0.16, 1.15)
  if (durable) {
    const st1 = buildStorageCabinet(kit, accent, seed)
    place(st1, 1.95, 0.16, -1.0, -Math.PI / 2, 0.9)
    const st2 = buildStorageCabinet(kit, accent, seed + 4)
    place(st2, 1.95, 0.16, -0.3, -Math.PI / 2, 0.9)
  }
  const crateGeo = kit.g(new THREE.BoxGeometry(0.34, 0.28, 0.34))
  const cmat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0 })
  kit.list.push(cmat)
  const MAXC = 56
  const crates = new THREE.InstancedMesh(crateGeo, cmat, MAXC)
  crates.castShadow = true
  crates.receiveShadow = true
  crates.count = 0
  const d = new THREE.Object3D()
  const palletGeo = kit.g(new THREE.BoxGeometry(0.44, 0.06, 0.44))
  for (let i = 0; i < MAXC; i++) {
    const s = stackSlot(i, 7, 4)
    d.position.set(-1.26 + s.c * 0.42, 0.37 + s.l * 0.3, 0.55 + s.r * 0.4)
    d.rotation.set(0, ((i * 37) % 7) * 0.02, 0)
    d.updateMatrix()
    crates.setMatrixAt(i, d.matrix)
    crates.setColorAt(i, new THREE.Color().setHSL(0.08 + (i % 5) * 0.008, 0.38, 0.5 + (i % 3) * 0.05))
  }
  group.add(crates)
  for (let c = 0; c < 7; c++)
    for (let r = 0; r < 4; r++) {
      const m = new THREE.Mesh(palletGeo, P.wood)
      m.position.set(-1.26 + c * 0.42, 0.29, 0.55 + r * 0.4)
      m.receiveShadow = true
      group.add(m)
    }
  const fork = new THREE.Group()
  fork.position.set(1.9, 0.26, 1.6)
  fork.rotation.y = -0.5
  group.add(fork)
  box(0.5, 0.35, 0.8, P.yellow, 0, 0.1, 0, fork)
  box(0.5, 0.04, 0.5, P.steelDark, 0, 0.5, -0.05, fork)
  box(0.05, 0.9, 0.05, P.steelDark, -0.17, 0.1, 0.45, fork)
  box(0.05, 0.9, 0.05, P.steelDark, 0.17, 0.1, 0.45, fork)
  const badge = (b.badge = new Badge(kit, '#' + accent.toString(16).padStart(6, '0')))
  badge.sprite.position.set(0, 2.75, 0)
  group.add(badge.sprite)
  b.anim = (c) => {
    crates.count = levelFromDepth(c.depth, MAXC)
    badge.set(c.depth)
  }
}
