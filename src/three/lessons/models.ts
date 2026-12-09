import * as THREE from 'three'
import type { Kit } from '../kit'
import type { ActorDef } from './types'

export interface Built {
  group: THREE.Group
  glow: THREE.MeshStandardMaterial[]
  blink: THREE.MeshStandardMaterial[]
  spin: { o: THREE.Object3D; s: number }[]
  top: number
  anchor: number
  accent: number
  base: Map<THREE.MeshStandardMaterial, { e: number; ei: number; c: number }>
}

const INK = 0x1c2733
const STEEL = 0x8fa1b3
const WHITE = 0xe9eef3

function mesh(kit: Kit, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true): THREE.Mesh {
  const m = new THREE.Mesh(kit.g(geo), mat)
  m.position.set(x, y, z)
  m.castShadow = shadow
  m.receiveShadow = true
  return m
}

function box(kit: Kit, w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  return mesh(kit, new THREE.BoxGeometry(w, h, d), mat, x, y, z)
}

function cyl(kit: Kit, r: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 32) {
  return mesh(kit, new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z)
}

function sph(kit: Kit, r: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  return mesh(kit, new THREE.SphereGeometry(r, 32, 20), mat, x, y, z)
}

function screenTex(kit: Kit, accent: number): THREE.CanvasTexture {
  const key = `scr|${accent}`
  const hit = kit.cache.get(key)
  if (hit) return hit
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 160
  const c = cv.getContext('2d')!
  c.fillStyle = '#0d1b2a'
  c.fillRect(0, 0, 256, 160)
  const col = `#${accent.toString(16).padStart(6, '0')}`
  c.fillStyle = col
  c.fillRect(0, 0, 256, 22)
  c.fillStyle = 'rgba(255,255,255,0.7)'
  for (let i = 0; i < 5; i++) c.fillRect(16, 38 + i * 24, 120 + ((i * 53) % 90), 8)
  c.fillStyle = col
  c.globalAlpha = 0.55
  c.fillRect(170, 38, 70, 92)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  kit.t(t)
  kit.cache.set(key, t)
  return t
}

function facadeTex(kit: Kit, accent: number): THREE.CanvasTexture {
  const key = `fac|${accent}`
  const hit = kit.cache.get(key)
  if (hit) return hit
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 256
  const c = cv.getContext('2d')!
  c.fillStyle = '#c9d2db'
  c.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 4; x++) {
      c.fillStyle = (x * 7 + y * 3) % 5 === 0 ? '#ffe9a8' : '#4b6a86'
      c.fillRect(22 + x * 58, 30 + y * 44, 34, 26)
    }
  c.fillStyle = `#${accent.toString(16).padStart(6, '0')}`
  c.fillRect(0, 232, 256, 24)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  kit.t(t)
  kit.cache.set(key, t)
  return t
}

export function buildModel(def: ActorDef, kit: Kit): Built {
  const group = new THREE.Group()
  const glow: THREE.MeshStandardMaterial[] = []
  const blink: THREE.MeshStandardMaterial[] = []
  const spin: { o: THREE.Object3D; s: number }[] = []
  const acc = def.color ?? 0x4aa8ff
  const dark = kit.th.dark
  const body = (c: number, o: { rough?: number; metal?: number } = {}) => {
    const m = kit.m(c, { rough: o.rough ?? 0.5, metal: o.metal ?? 0.35 })
    glow.push(m)
    return m
  }
  const led = (c: number) => {
    const m = kit.m(c, { emissive: c, ei: 1.6 })
    blink.push(m)
    return m
  }
  let top = 2
  let anchor = 1

  switch (def.model) {
    case 'client': {
      const shell = body(dark ? 0x42566b : 0xc3ccd6)
      group.add(box(kit, 0.9, 0.08, 0.6, shell, 0, 0.04, 0))
      group.add(box(kit, 0.18, 0.7, 0.14, shell, 0, 0.43, -0.05))
      group.add(box(kit, 2.0, 1.25, 0.12, shell, 0, 1.3, 0))
      const scr = kit.m(0xffffff, { emissive: 0xffffff, ei: 0.85 })
      scr.map = screenTex(kit, acc)
      scr.emissiveMap = scr.map
      const sp = mesh(kit, new THREE.PlaneGeometry(1.82, 1.06), scr, 0, 1.3, 0.065, false)
      group.add(sp)
      group.add(box(kit, 1.4, 0.06, 0.46, body(dark ? 0x566a80 : 0xdde3ea), 0, 0.03, 0.95))
      group.add(box(kit, 0.5, 1.2, 0.9, body(dark ? 0x384a5e : 0xb4bec9), 1.6, 0.6, -0.1))
      group.add(box(kit, 0.1, 0.1, 0.04, led(0x4be08a), 1.6, 1.0, 0.36))
      top = 2.1
      anchor = 1.3
      break
    }
    case 'server': {
      group.add(box(kit, 1.3, 2.4, 1.1, body(dark ? 0x3a4d62 : 0x6b7b8c, { metal: 0.6 }), 0, 1.2, 0))
      for (let i = 0; i < 6; i++) {
        group.add(box(kit, 1.08, 0.27, 0.04, body(dark ? 0x566e86 : 0x9aabbb, { metal: 0.5 }), 0, 0.35 + i * 0.37, 0.57))
        group.add(box(kit, 0.07, 0.07, 0.03, led(i % 4 === 3 ? 0xffb020 : 0x4be08a), 0.42, 0.35 + i * 0.37, 0.6))
        group.add(box(kit, 0.5, 0.03, 0.03, kit.m(INK), -0.15, 0.35 + i * 0.37, 0.6))
      }
      group.add(box(kit, 1.36, 0.08, 1.16, body(acc), 0, 2.42, 0))
      top = 2.5
      anchor = 1.2
      break
    }
    case 'db': {
      for (let i = 0; i < 3; i++) {
        group.add(cyl(kit, 0.95, 0.55, body(dark ? 0x587492 : 0xaab9c8, { metal: 0.5 }), 0, 0.3 + i * 0.62, 0))
        group.add(cyl(kit, 0.97, 0.07, body(acc), 0, 0.3 + i * 0.62, 0))
        group.add(box(kit, 0.12, 0.06, 0.03, led(0x4be08a), 0.5, 0.45 + i * 0.62, 0.9))
      }
      group.add(cyl(kit, 0.95, 0.05, body(STEEL), 0, 2.17, 0))
      top = 2.3
      anchor = 1.1
      break
    }
    case 'cloud': {
      const w = body(dark ? 0xdbe6f2 : 0xffffff, { rough: 0.9, metal: 0 })
      for (const [x, y, z, r] of [
        [0, 1.2, 0, 0.85],
        [-0.9, 1.0, 0.1, 0.6],
        [0.9, 1.0, -0.1, 0.65],
        [0.1, 1.7, 0.1, 0.6],
        [-0.4, 0.8, 0.5, 0.5],
        [0.5, 0.8, 0.5, 0.5],
      ])
        group.add(sph(kit, r, w, x, y, z))
      group.add(cyl(kit, 0.5, 0.1, body(acc), 0, 0.05, 0))
      top = 2.4
      anchor = 1.2
      break
    }
    case 'router': {
      group.add(box(kit, 2.0, 0.3, 1.2, body(dark ? 0x3d5268 : 0x9eaebd, { metal: 0.5 }), 0, 0.2, 0))
      for (const x of [-0.7, 0, 0.7]) group.add(cyl(kit, 0.05, 0.95, body(STEEL), x, 0.85, -0.4, 10))
      for (let i = 0; i < 4; i++) group.add(box(kit, 0.1, 0.07, 0.04, led(i === 3 ? 0xffb020 : 0x4be08a), -0.6 + i * 0.28, 0.22, 0.61))
      top = 1.4
      anchor = 0.5
      break
    }
    case 'stub': {
      group.add(box(kit, 1.1, 1.1, 1.1, body(acc, { rough: 0.4, metal: 0.2 }), 0, 0.6, 0))
      group.add(box(kit, 0.4, 0.4, 0.5, body(acc, { rough: 0.4, metal: 0.2 }), 0.75, 0.6, 0))
      group.add(box(kit, 0.42, 0.42, 0.52, kit.m(dark ? 0x0d141c : 0xcad3dc), -0.57, 0.6, 0))
      group.add(box(kit, 1.14, 0.08, 1.14, body(WHITE), 0, 1.18, 0))
      top = 1.5
      anchor = 0.7
      break
    }
    case 'orb': {
      group.add(cyl(kit, 0.85, 0.2, body(dark ? 0x42566b : 0xb4bec9), 0, 0.1, 0))
      const core = kit.m(acc, { emissive: acc, ei: 0.9, rough: 0.2, metal: 0.1 })
      glow.push(core)
      group.add(sph(kit, 0.5, core, 0, 1.3, 0))
      const r1 = mesh(kit, new THREE.TorusGeometry(0.95, 0.07, 12, 64), body(STEEL, { metal: 0.7 }), 0, 1.3, 0)
      const r2 = mesh(kit, new THREE.TorusGeometry(0.75, 0.05, 12, 64), body(acc, { metal: 0.5 }), 0, 1.3, 0)
      r2.rotation.x = Math.PI / 2
      group.add(r1, r2)
      spin.push({ o: r1, s: 0.9 }, { o: r2, s: -1.3 })
      top = 2.5
      anchor = 1.3
      break
    }
    case 'socket': {
      group.add(box(kit, 1.5, 1.9, 0.3, body(dark ? 0x40556b : 0xcdd6df), 0, 0.95, 0))
      group.add(box(kit, 1.8, 0.1, 0.9, body(STEEL), 0, 0.05, 0))
      const ringM = kit.m(acc, { emissive: acc, ei: 0.35, metal: 0.4 })
      glow.push(ringM)
      const ring = mesh(kit, new THREE.TorusGeometry(0.42, 0.09, 12, 40), ringM, 0, 1.15, 0.17)
      group.add(ring)
      group.add(cyl(kit, 0.34, 0.12, kit.m(INK), 0, 1.15, 0.12, 24).rotateX(Math.PI / 2))
      for (const x of [-0.14, 0.14]) group.add(cyl(kit, 0.04, 0.16, body(WHITE), x, 1.15, 0.2, 10).rotateX(Math.PI / 2))
      top = 2.1
      anchor = 1.1
      break
    }
    case 'file': {
      group.add(cyl(kit, 0.7, 0.08, body(dark ? 0x42566b : 0xb4bec9), 0, 0.04, 0))
      const doc = body(WHITE, { rough: 0.8, metal: 0 })
      const d = box(kit, 1.1, 1.5, 0.08, doc, 0, 1.0, 0)
      d.rotation.y = 0.25
      group.add(d)
      for (let i = 0; i < 5; i++) {
        const l = box(kit, i === 4 ? 0.4 : 0.75, 0.05, 0.02, kit.m(i === 0 ? acc : 0x5b6e7d), 0, 1.5 - i * 0.2, 0.05)
        l.rotation.y = 0.25
        group.add(l)
      }
      top = 1.9
      anchor = 1.0
      break
    }
    case 'queue': {
      group.add(box(kit, 3.3, 0.22, 1.1, body(dark ? 0x42566b : 0xaab6c3), 0, 0.5, 0))
      for (let i = 0; i < 7; i++) group.add(cyl(kit, 0.1, 1.06, body(STEEL, { metal: 0.7 }), -1.4 + i * 0.47, 0.64, 0, 12).rotateX(Math.PI / 2))
      for (const x of [-1.4, 1.4]) group.add(box(kit, 0.12, 0.5, 0.9, body(STEEL), x, 0.25, 0))
      const cols = [acc, 0xffb020, 0x38e1c6, 0xff7a59]
      for (let i = 0; i < 4; i++) group.add(box(kit, 0.5, 0.42 + (i % 2) * 0.12, 0.6, body(cols[i], { rough: 0.7, metal: 0.05 }), -1.05 + i * 0.7, 0.9, 0))
      top = 1.4
      anchor = 0.9
      break
    }
    case 'layer': {
      const w = def.w ?? 4
      const d = def.d ?? 2
      const h = def.h ?? 0.3
      const m = kit.m(acc, { opacity: 0.35, rough: 0.3, metal: 0.1, emissive: acc, ei: 0.12 })
      glow.push(m)
      const slab = box(kit, w, h, d, m, 0, 0, 0)
      slab.castShadow = false
      group.add(slab)
      const edges = new THREE.LineSegments(kit.g(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d))), new THREE.LineBasicMaterial({ color: acc }))
      group.add(edges)
      top = h / 2
      anchor = h / 2 + 0.4
      break
    }
    case 'building': {
      const fac = kit.m(0xffffff, { rough: 0.6, metal: 0.1 })
      fac.map = facadeTex(kit, acc)
      fac.emissive = new THREE.Color(0xffffff)
      fac.emissiveMap = fac.map
      fac.emissiveIntensity = dark ? 0.35 : 0.1
      glow.push(fac)
      group.add(box(kit, 2.8, 3.2, 2.4, fac, 0, 1.6, 0))
      group.add(box(kit, 3.0, 0.2, 2.6, body(dark ? 0x42566b : 0x8696a7), 0, 3.3, 0))
      group.add(box(kit, 0.8, 1.1, 0.06, body(acc), 0, 0.55, 1.22))
      top = 3.5
      anchor = 1.6
      break
    }
    case 'person': {
      const skin = body(0xf1c9a5, { rough: 0.8, metal: 0 })
      const cloth = body(acc === 0x4aa8ff ? 0x4aa8ff : acc, { rough: 0.7, metal: 0.05 })
      group.add(cyl(kit, 0.34, 1.0, cloth, 0, 0.9, 0, 16))
      group.add(sph(kit, 0.3, skin, 0, 1.7, 0))
      group.add(box(kit, 0.18, 0.7, 0.18, body(INK), -0.14, 0.35, 0))
      group.add(box(kit, 0.18, 0.7, 0.18, body(INK), 0.14, 0.35, 0))
      top = 2.1
      anchor = 1.0
      break
    }
    case 'door': {
      const fr = body(dark ? 0x566a80 : 0x7d8da0)
      group.add(box(kit, 0.2, 2.6, 0.35, fr, -0.75, 1.3, 0))
      group.add(box(kit, 0.2, 2.6, 0.35, fr, 0.75, 1.3, 0))
      group.add(box(kit, 1.7, 0.22, 0.35, fr, 0, 2.6, 0))
      const pn = kit.m(0x38e1c6, { emissive: 0x38e1c6, ei: 0.5, opacity: 0.8 })
      glow.push(pn)
      const p = box(kit, 1.3, 2.4, 0.08, pn, 0.35, 1.2, 0.05)
      p.rotation.y = -0.7
      group.add(p)
      group.add(box(kit, 2.2, 0.1, 0.9, body(STEEL), 0, 0.05, 0))
      top = 2.9
      anchor = 1.3
      break
    }
  }

  const base = new Map<THREE.MeshStandardMaterial, { e: number; ei: number; c: number }>()
  for (const m of glow) base.set(m, { e: m.emissive.getHex(), ei: m.emissiveIntensity, c: m.color.getHex() })
  group.position.set(...def.at)
  const sc = def.scale ?? 1
  if (def.model !== 'layer') group.scale.setScalar(sc)
  group.rotation.y = def.yaw ?? 0
  return { group, glow, blink, spin, top: top * (def.model === 'layer' ? 1 : sc), anchor: anchor * (def.model === 'layer' ? 1 : sc) + def.at[1], accent: acc, base }
}
