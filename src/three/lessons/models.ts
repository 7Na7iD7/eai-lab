import * as THREE from 'three'
import type { Kit } from '../kit'
import type { ActorDef } from './types'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { buildChiller, buildRack, buildStorageCabinet, faceMat } from '../rackgear'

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

function rbox(kit: Kit, w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0, r = 0.03) {
  return mesh(kit, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat, x, y, z)
}

function ctex(kit: Kit, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]): THREE.CanvasTexture {
  const hit = kit.cache.get(key)
  if (hit) return hit
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (rep) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...rep)
  }
  kit.t(t)
  kit.cache.set(key, t)
  return t
}

function hx(c: number) {
  return `#${c.toString(16).padStart(6, '0')}`
}

function browserTex(kit: Kit, accent: number): THREE.CanvasTexture {
  return ctex(kit, `brw|${accent}`, 512, 320, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#0b1624')
    g.addColorStop(1, '#14263b')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#1c2c42'
    c.fillRect(0, 0, w, 30)
    for (const [i, col] of ['#ff5f57', '#febc2e', '#28c840'].entries()) {
      c.fillStyle = col
      c.beginPath()
      c.arc(16 + i * 18, 15, 5, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = '#0d1b2a'
    c.fillRect(90, 7, w - 120, 16)
    c.fillStyle = hx(accent)
    c.fillRect(0, 30, w, 3)
    c.fillStyle = '#e9eef3'
    c.font = 'bold 20px monospace'
    c.fillText('Mobile Bank', 28, 74)
    c.fillStyle = hx(accent)
    c.fillRect(28, 94, 190, 70)
    c.fillStyle = '#0b1624'
    c.font = 'bold 22px monospace'
    c.fillText('2 480 000', 38, 138)
    c.fillStyle = 'rgba(255,255,255,0.55)'
    for (let i = 0; i < 5; i++) c.fillRect(28, 190 + i * 22, 180 + ((i * 47) % 120), 8)
    for (let i = 0; i < 7; i++) {
      c.fillStyle = hx(accent)
      c.globalAlpha = 0.35 + (i % 3) * 0.2
      c.fillRect(268 + i * 30, 250 - (20 + ((i * 37) % 90)), 20, 20 + ((i * 37) % 90))
    }
    c.globalAlpha = 1
  })
}

function keysTex(kit: Kit): THREE.CanvasTexture {
  return ctex(kit, 'keys', 512, 160, (c, w, h) => {
    c.fillStyle = '#1b222a'
    c.fillRect(0, 0, w, h)
    const rows = [14, 14, 13, 12, 8]
    rows.forEach((n, r) => {
      const kw = (w - 20) / n
      for (let i = 0; i < n; i++) {
        const sp = r === 4 && i === 3
        const x = 10 + i * kw
        c.fillStyle = '#2d3844'
        c.fillRect(x + 1.5, 10 + r * 28, kw - 3, 23)
        c.fillStyle = '#3a4756'
        c.fillRect(x + 3, 12 + r * 28, kw - 6, 8)
        void sp
      }
    })
  })
}

function paperTex(kit: Kit, accent: number): THREE.CanvasTexture {
  return ctex(kit, `ppr|${accent}`, 256, 340, (c, w, h) => {
    c.fillStyle = '#f4f2ea'
    c.fillRect(0, 0, w, h)
    c.fillStyle = hx(accent)
    c.fillRect(20, 24, 90, 14)
    c.fillStyle = '#2a3440'
    c.font = 'bold 14px sans-serif'
    c.fillText('MESSAGE.DOC', 20, 62)
    c.fillStyle = '#6b7885'
    for (let i = 0; i < 16; i++) c.fillRect(20, 84 + i * 14, i % 5 === 4 ? 100 : 216, 4)
    c.strokeStyle = hx(accent)
    c.lineWidth = 3
    c.beginPath()
    c.arc(190, 296, 22, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = hx(accent)
    c.font = 'bold 11px sans-serif'
    c.fillText('OK', 182, 300)
  })
}

function cardboardTex(kit: Kit): THREE.CanvasTexture {
  return ctex(kit, 'card', 256, 256, (c, w, h) => {
    c.fillStyle = '#b98a55'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = `rgba(${90 + (i % 40)},${60 + (i % 30)},30,0.12)`
      c.fillRect((i * 37) % w, (i * 91) % h, 2, 1)
    }
    c.fillStyle = '#d8c39a'
    c.fillRect(0, h / 2 - 12, w, 24)
    c.fillStyle = '#fff'
    c.fillRect(150, 150, 90, 70)
    c.fillStyle = '#222'
    for (let i = 0; i < 18; i++) c.fillRect(158 + i * 4, 160, 2 + (i % 3), 30)
    c.fillStyle = '#c24'
    c.fillRect(30, 40, 60, 10)
  })
}

function plasterTex(kit: Kit): THREE.CanvasTexture {
  return ctex(kit, 'plaster', 256, 256, (c, w, h) => {
    c.fillStyle = '#d9d6cf'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 2500; i++) {
      const v = 190 + ((i * 53) % 50)
      c.fillStyle = `rgba(${v},${v - 4},${v - 10},0.18)`
      c.fillRect((i * 31) % w, (i * 67) % h, 3, 2)
    }
  })
}

function pcbTex(kit: Kit): THREE.CanvasTexture {
  return ctex(kit, 'pcb', 256, 256, (c, w, h) => {
    c.fillStyle = '#17633a'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#c8a24a'
    c.lineWidth = 1.5
    for (let i = 0; i < 26; i++) {
      c.beginPath()
      const y = 10 + i * 9
      c.moveTo(0, y)
      c.lineTo(60 + ((i * 29) % 90), y)
      c.lineTo(80 + ((i * 29) % 90), y + 12)
      c.lineTo(w, y + 12)
      c.stroke()
    }
    c.fillStyle = '#c8a24a'
    for (let i = 0; i < 40; i++) {
      c.beginPath()
      c.arc((i * 47) % w, (i * 83) % h, 2.2, 0, Math.PI * 2)
      c.fill()
    }
  })
}

function wallLabel(kit: Kit, text: string, accent: number): THREE.CanvasTexture {
  return ctex(kit, `lbl|${text}|${accent}`, 256, 64, (c, w, h) => {
    c.fillStyle = '#f2f4f6'
    c.fillRect(0, 0, w, h)
    c.fillStyle = hx(accent)
    c.fillRect(0, 0, 10, h)
    c.fillStyle = '#1c2733'
    c.font = 'bold 26px monospace'
    c.fillText(text, 22, 42)
  })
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
  const tex = (c: number, t: THREE.Texture, o: { rough?: number; metal?: number; ei?: number } = {}) => {
    const m = kit.m(c, { rough: o.rough ?? 0.5, metal: o.metal ?? 0.3 })
    m.map = t
    if (o.ei) {
      m.emissive = new THREE.Color(0xffffff)
      m.emissiveMap = t
      m.emissiveIntensity = o.ei
    }
    return m
  }
  const add = <T extends THREE.Object3D>(o: T): T => {
    group.add(o)
    return o
  }
  const tube = (pts: THREE.Vector3[], r: number, mat: THREE.Material) => {
    const m = mesh(kit, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8, false), mat, 0, 0, 0, false)
    group.add(m)
    return m
  }
  const plinth = (w: number, d: number) => {
    const m = rbox(kit, w, 0.08, d, body(acc, { rough: 0.45, metal: 0.4 }), 0, 0.04, 0, 0.03)
    m.receiveShadow = true
    add(m)
  }
  let top = 2
  let anchor = 1

  switch (def.model) {
    case 'client': {
      const casing = kit.m(0x151a20, { rough: 0.32, metal: 0.7 })
      const alu = kit.m(0xaeb8c2, { rough: 0.28, metal: 0.9 })
      add(rbox(kit, 2.5, 0.03, 1.5, kit.m(0x2a323b, { rough: 0.95, metal: 0 }), 0.3, 0.015, 0.35, 0.015))
      add(rbox(kit, 2.0, 1.22, 0.07, casing, 0, 1.38, 0, 0.03))
      const scr = kit.m(0xffffff, { emissive: 0xffffff, ei: 0.85, rough: 0.1, metal: 0 })
      scr.map = browserTex(kit, acc)
      scr.emissiveMap = scr.map
      add(mesh(kit, new THREE.PlaneGeometry(1.86, 1.06), scr, 0, 1.4, 0.037, false))
      add(rbox(kit, 0.16, 0.62, 0.06, alu, 0, 0.62, -0.06, 0.02))
      add(rbox(kit, 0.78, 0.035, 0.46, alu, 0, 0.03, -0.02, 0.02))
      add(rbox(kit, 0.5, 0.07, 0.04, casing, 0, 0.8, -0.04))
      add(rbox(kit, 1.2, 0.05, 0.4, tex(0xffffff, keysTex(kit), { rough: 0.5, metal: 0.2 }), 0, 0.055, 0.8, 0.02)).rotation.x = -0.05
      add(rbox(kit, 0.14, 0.05, 0.22, casing, 1.05, 0.05, 0.82, 0.04))
      add(rbox(kit, 1.6, 0.012, 0.65, kit.m(0x10151a, { rough: 0.9, metal: 0 }), 0.2, 0.034, 0.9, 0.006))
      add(rbox(kit, 0.52, 1.18, 0.92, casing, 1.7, 0.6, -0.1, 0.04))
      const panel = kit.m(0x0c1013, { rough: 0.18, metal: 0.8, opacity: 0.55 })
      add(rbox(kit, 0.02, 1.0, 0.76, panel, 1.45, 0.62, -0.1, 0.01))
      const vent = ctex(kit, 'pcvent', 128, 256, (c, w, h) => {
        c.fillStyle = '#10151a'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#05080a'
        for (let y = 14; y < h - 14; y += 12) for (let x = 12; x < w - 12; x += 12) c.fillRect(x, y, 7, 7)
      })
      add(mesh(kit, new THREE.PlaneGeometry(0.46, 1.0), tex(0xffffff, vent, { rough: 0.6, metal: 0.6 }), 1.7, 0.6, 0.364, false))
      add(cyl(kit, 0.04, 0.02, led(0x4be08a), 1.7, 1.02, 0.37, 14).rotateX(Math.PI / 2))
      add(box(kit, 0.3, 0.06, 0.02, kit.m(0x06090b), 1.7, 0.2, 0.37))
      add(box(kit, 0.3, 0.015, 0.016, led(acc), 1.7, 0.1, 0.372))
      tube([new THREE.Vector3(0.0, 0.75, -0.1), new THREE.Vector3(0.4, 0.1, -0.5), new THREE.Vector3(1.0, 0.04, -0.4), new THREE.Vector3(1.44, 0.45, -0.3)], 0.022, casing)
      tube([new THREE.Vector3(0.0, 0.05, 0.62), new THREE.Vector3(0.3, 0.04, 0.2), new THREE.Vector3(0.9, 0.04, -0.2), new THREE.Vector3(1.44, 0.2, -0.25)], 0.014, casing)
      top = 2.1
      anchor = 1.3
      break
    }
    case 'server': {
      const r = buildRack(kit, acc, { seed: 3, open: true })
      r.group.scale.setScalar(1.55)
      r.group.position.set(0, 0.06, 0)
      add(r.group)
      blink.push(...r.leds)
      plinth(1.3, 1.3)
      add(rbox(kit, 0.9, 0.05, 0.02, body(acc, { rough: 0.3, metal: 0.4 }), 0, 2.4, 0.55, 0.01))
      top = 2.5
      anchor = 1.2
      break
    }
    case 'db': {
      for (const [x, sd] of [
        [-0.52, 2],
        [0.52, 5],
      ] as [number, number][]) {
        const c = buildStorageCabinet(kit, acc, sd)
        c.group.scale.setScalar(1.55)
        c.group.position.set(x, 0.06, 0)
        add(c.group)
        if (c.mats) blink.push(...c.mats)
      }
      plinth(2.2, 1.2)
      const gl = kit.m(acc, { emissive: acc, ei: 0.7, rough: 0.15, metal: 0.2, opacity: 0.8 })
      glow.push(gl)
      for (let i = 0; i < 3; i++) {
        const d = cyl(kit, 0.46, 0.17, gl, 0, 1.95 + i * 0.22, 0, 40)
        d.castShadow = false
        add(d)
        add(mesh(kit, new THREE.TorusGeometry(0.46, 0.012, 8, 40), body(WHITE, { metal: 0.6 }), 0, 1.865 + i * 0.22, 0, false).rotateX(Math.PI / 2))
      }
      top = 2.7
      anchor = 1.2
      break
    }
    case 'cloud': {
      const w = body(dark ? 0xdfe9f4 : 0xffffff, { rough: 1, metal: 0 })
      const puffs: [number, number, number, number][] = [
        [0, 1.2, 0, 0.82],
        [-0.85, 1.05, 0.05, 0.62],
        [0.9, 1.0, -0.05, 0.66],
        [0.15, 1.75, 0.05, 0.58],
        [-0.45, 0.85, 0.5, 0.5],
        [0.55, 0.85, 0.5, 0.52],
        [-0.5, 1.55, -0.3, 0.5],
        [0.6, 1.55, -0.25, 0.46],
        [-1.25, 0.85, -0.1, 0.4],
        [1.3, 0.85, 0.05, 0.4],
        [0.1, 0.8, -0.5, 0.55],
        [-0.15, 1.2, 0.55, 0.45],
      ]
      for (const [x, y, z, r] of puffs) add(sph(kit, r, w, x, y, z))
      const under = kit.m(acc, { emissive: acc, ei: 0.5, rough: 0.4, metal: 0.2 })
      glow.push(under)
      add(cyl(kit, 0.55, 0.07, under, 0, 0.05, 0, 40))
      add(mesh(kit, new THREE.TorusGeometry(0.95, 0.02, 8, 64), under, 0, 0.1, 0, false).rotateX(Math.PI / 2))
      for (let i = 0; i < 3; i++) {
        const a = mesh(kit, new THREE.TorusGeometry(0.3 + i * 0.18, 0.025, 8, 28, Math.PI * 0.7), under, 0, 2.15, 0, false)
        a.rotation.z = Math.PI * 0.65
        add(a)
      }
      add(cyl(kit, 0.025, 0.7, body(STEEL, { metal: 0.8 }), 0, 0.4, 0.1, 10))
      top = 2.5
      anchor = 1.2
      break
    }
    case 'router': {
      const casing = kit.m(0x1b2128, { rough: 0.35, metal: 0.7 })
      add(rbox(kit, 2.0, 0.3, 1.2, casing, 0, 0.2, 0, 0.05))
      add(rbox(kit, 1.9, 0.2, 0.03, faceMat(kit, 'sw', acc), 0, 0.2, 0.61, 0.01))
      for (let i = 0; i < 9; i++) add(box(kit, 1.5, 0.012, 0.05, kit.m(0x05080a), 0, 0.352, -0.45 + i * 0.1))
      for (const x of [-0.8, 0.8]) for (const z of [-0.45, 0.45]) add(cyl(kit, 0.07, 0.05, kit.m(0x0b0d10, { rough: 0.95, metal: 0 }), x, 0.022, z, 12))
      for (const [i, x] of [-0.72, -0.24, 0.24, 0.72].entries()) {
        const hinge = cyl(kit, 0.07, 0.14, body(0x2c353f, { metal: 0.6 }), x, 0.42, -0.5, 14)
        hinge.rotation.z = Math.PI / 2
        add(hinge)
        const ant = new THREE.Group()
        ant.position.set(x, 0.45, -0.5)
        ant.rotation.z = (i % 2 ? -1 : 1) * 0.12
        ant.rotation.x = -0.12
        ant.add(cyl(kit, 0.035, 0.9, casing, 0, 0.47, 0, 12))
        ant.add(rbox(kit, 0.07, 0.4, 0.07, casing, 0, 1.0, 0, 0.02))
        ant.add(cyl(kit, 0.04, 0.03, body(acc), 0, 0.18, 0, 12))
        add(ant)
      }
      add(cyl(kit, 0.06, 0.02, led(acc), -0.88, 0.352, 0.45, 14))
      add(cyl(kit, 0.06, 0.02, led(0x4be08a), -0.7, 0.352, 0.45, 14))
      tube([new THREE.Vector3(0.95, 0.15, -0.3), new THREE.Vector3(1.4, 0.05, -0.2), new THREE.Vector3(1.7, 0.03, 0.4)], 0.03, kit.m(0x0e1115, { rough: 0.7, metal: 0 }))
      top = 1.6
      anchor = 0.5
      break
    }
    case 'stub': {
      const glass = kit.m(0xcfe9f5, { rough: 0.05, metal: 0, opacity: 0.2 })
      add(mesh(kit, new THREE.BoxGeometry(1.2, 1.2, 1.2), glass, 0, 0.7, 0, false))
      const frame = body(acc, { rough: 0.3, metal: 0.6 })
      for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) add(box(kit, 0.06, 1.24, 0.06, frame, x, 0.7, z))
      for (const y of [0.09, 1.31]) {
        add(box(kit, 1.26, 0.06, 0.06, frame, 0, y, 0.6))
        add(box(kit, 1.26, 0.06, 0.06, frame, 0, y, -0.6))
        add(box(kit, 0.06, 0.06, 1.26, frame, 0.6, y, 0))
        add(box(kit, 0.06, 0.06, 1.26, frame, -0.6, y, 0))
      }
      add(rbox(kit, 1.3, 0.08, 1.3, body(0x2b3640, { metal: 0.6 }), 0, 0.04, 0, 0.03))
      add(rbox(kit, 0.95, 0.04, 0.95, tex(0xffffff, pcbTex(kit), { rough: 0.45, metal: 0.2 }), 0, 0.42, 0, 0.01))
      const chip = kit.m(0x0b0e12, { rough: 0.3, metal: 0.4 })
      for (const [x, z, s] of [
        [-0.2, -0.15, 0.3],
        [0.22, 0.2, 0.22],
        [-0.25, 0.25, 0.16],
      ] as [number, number, number][]) {
        add(rbox(kit, s, 0.05, s, chip, x, 0.48, z, 0.01))
        for (let i = 0; i < 6; i++) {
          add(box(kit, 0.012, 0.01, s + 0.06, kit.m(0xc9c9c9, { metal: 1, rough: 0.3 }), x - s / 2 + 0.04 + i * (s / 6), 0.46, z))
        }
      }
      for (let i = 0; i < 10; i++) add(box(kit, 0.34, 0.2, 0.014, body(acc, { metal: 0.9, rough: 0.3 }), 0.26, 0.58, -0.28 + i * 0.026))
      for (let i = 0; i < 6; i++) add(cyl(kit, 0.04, 0.09, kit.m(i % 2 ? 0x2a4f9a : 0x1a1d22, { rough: 0.4, metal: 0.3 }), -0.38 + i * 0.1, 0.5, -0.38, 12))
      add(box(kit, 0.5, 0.025, 0.07, kit.m(0xc9a23a, { metal: 1, rough: 0.25 }), 0, 0.43, 0.48))
      add(box(kit, 0.05, 0.03, 0.05, led(0x4be08a), 0.4, 0.46, 0.4))
      add(box(kit, 1.3, 0.05, 1.3, body(WHITE, { metal: 0.3 }), 0, 1.35, 0))
      top = 1.6
      anchor = 0.75
      break
    }
    case 'orb': {
      const lathe = [new THREE.Vector2(0.9, 0), new THREE.Vector2(0.92, 0.08), new THREE.Vector2(0.78, 0.14), new THREE.Vector2(0.5, 0.2), new THREE.Vector2(0.3, 0.45), new THREE.Vector2(0.26, 0.8), new THREE.Vector2(0.34, 0.9)]
      const pl = mesh(kit, new THREE.LatheGeometry(lathe, 40), body(dark ? 0x3a4a5b : 0xb4bec9, { metal: 0.7, rough: 0.3 }), 0, 0, 0)
      add(pl)
      const core = kit.m(acc, { emissive: acc, ei: 1.0, rough: 0.15, metal: 0.1 })
      glow.push(core)
      add(sph(kit, 0.46, core, 0, 1.45, 0))
      const wire = mesh(kit, new THREE.IcosahedronGeometry(0.66, 1), new THREE.MeshBasicMaterial({ color: acc, wireframe: true, transparent: true, opacity: 0.45 }), 0, 1.45, 0, false)
      add(wire)
      spin.push({ o: wire, s: 0.4 })
      const metal = kit.m(0xcfd6dd, { rough: 0.22, metal: 0.95 })
      const mk = (rad: number, tilt: number, s: number, sat: number) => {
        const ring = new THREE.Group()
        ring.position.set(0, 1.45, 0)
        ring.rotation.x = tilt
        const t = mesh(kit, new THREE.TorusGeometry(rad, 0.05, 14, 72), metal, 0, 0, 0)
        t.rotation.x = Math.PI / 2
        ring.add(t)
        ring.add(sph(kit, 0.09, core, rad, 0, 0))
        ring.add(sph(kit, 0.06, body(WHITE, { metal: 0.6 }), -rad, 0, 0))
        add(ring)
        spin.push({ o: ring, s })
        void sat
      }
      mk(1.0, 0.2, 0.9, 1)
      mk(0.8, 1.1, -1.3, 1)
      mk(0.62, -0.7, 1.7, 1)
      top = 2.6
      anchor = 1.4
      break
    }
    case 'socket': {
      add(rbox(kit, 1.5, 1.9, 0.3, tex(0xffffff, plasterTex(kit), { rough: 0.95, metal: 0 }), 0, 0.95, 0, 0.02))
      add(rbox(kit, 1.8, 0.1, 0.9, body(STEEL, { metal: 0.8 }), 0, 0.05, 0.1, 0.03))
      add(rbox(kit, 1.5, 0.12, 0.34, kit.m(0x2a323b, { rough: 0.6, metal: 0.3 }), 0, 0.06, 0, 0.02))
      add(rbox(kit, 0.9, 0.9, 0.05, kit.m(0xf2f4f6, { rough: 0.35, metal: 0.05 }), 0, 1.15, 0.17, 0.04))
      const ringM = kit.m(acc, { emissive: acc, ei: 0.35, metal: 0.4, rough: 0.3 })
      glow.push(ringM)
      add(mesh(kit, new THREE.TorusGeometry(0.4, 0.035, 12, 48), ringM, 0, 1.15, 0.2, false))
      add(rbox(kit, 0.46, 0.4, 0.24, kit.m(0x0a0d10, { rough: 0.6, metal: 0.2 }), 0, 1.15, 0.2, 0.02))
      const gold = kit.m(0xd4af37, { rough: 0.22, metal: 1 })
      for (let i = 0; i < 8; i++) add(box(kit, 0.012, 0.1, 0.02, gold, -0.15 + i * 0.043, 1.1, 0.325))
      add(box(kit, 0.06, 0.05, 0.02, kit.m(0x0a0d10), 0, 1.3, 0.325))
      add(cyl(kit, 0.04, 0.02, led(0x4be08a), -0.28, 1.45, 0.215, 12).rotateX(Math.PI / 2))
      add(cyl(kit, 0.04, 0.02, led(0xffb020), -0.18, 1.45, 0.215, 12).rotateX(Math.PI / 2))
      add(mesh(kit, new THREE.PlaneGeometry(0.62, 0.15), tex(0xffffff, wallLabel(kit, 'TCP:443', acc), { rough: 0.6, metal: 0 }), 0, 0.78, 0.2, false))
      add(rbox(kit, 0.3, 0.2, 0.16, kit.m(0x1c4fa8, { rough: 0.3, metal: 0.1, opacity: 0.9 }), 0.0, 1.0, 0.58, 0.03))
      add(rbox(kit, 0.12, 0.08, 0.12, gold, 0, 1.0, 0.45, 0.01))
      tube([new THREE.Vector3(0, 1.0, 0.68), new THREE.Vector3(0.2, 0.7, 0.95), new THREE.Vector3(0.8, 0.12, 0.9), new THREE.Vector3(1.4, 0.1, 0.5)], 0.045, kit.m(0x1c4fa8, { rough: 0.45, metal: 0 }))
      top = 2.1
      anchor = 1.1
      break
    }
    case 'file': {
      add(rbox(kit, 1.4, 0.1, 1.0, body(dark ? 0x4a5d72 : 0x8a99a8, { metal: 0.7 }), 0, 0.05, 0, 0.03))
      for (const s of [-1, 1]) add(rbox(kit, 0.06, 0.5, 1.0, body(dark ? 0x4a5d72 : 0x8a99a8, { metal: 0.7 }), s * 0.68, 0.3, 0, 0.02))
      const pt = tex(0xffffff, paperTex(kit, acc), { rough: 0.85, metal: 0 })
      const plain = kit.m(0xf4f2ea, { rough: 0.9, metal: 0 })
      for (let i = 0; i < 8; i++) {
        const sh = box(kit, 0.9, 0.012, 1.2, i === 7 ? pt : plain, ((i * 37) % 7) * 0.008 - 0.02, 0.12 + i * 0.013, 0)
        sh.rotation.y = 0.12 + ((i * 53) % 9) * 0.01
        add(sh)
      }
      const doc = mesh(kit, new THREE.PlaneGeometry(0.95, 1.25), pt, 0, 1.15, 0, true)
      doc.material = pt
      doc.rotation.y = 0.25
      doc.position.z = 0.0
      add(doc)
      const clip = mesh(kit, new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI * 1.6), kit.m(0xc9d1d9, { metal: 1, rough: 0.25 }), 0.38, 1.7, 0.02)
      add(clip)
      add(cyl(kit, 0.1, 0.012, body(acc), -0.3, 0.17, 0.35, 28))
      top = 1.9
      anchor = 1.0
      break
    }
    case 'queue': {
      const frame = kit.m(0x7a8794, { rough: 0.35, metal: 0.85 })
      for (const z of [-0.5, 0.5]) add(rbox(kit, 3.4, 0.1, 0.07, frame, 0, 0.62, z, 0.02))
      for (let i = 0; i < 12; i++) {
        const r = cyl(kit, 0.075, 0.96, kit.m(0xc7d0d8, { rough: 0.25, metal: 0.95 }), -1.55 + i * 0.282, 0.6, 0, 14)
        r.rotation.x = Math.PI / 2
        add(r)
      }
      for (const x of [-1.5, 0, 1.5]) for (const z of [-0.5, 0.5]) {
        add(box(kit, 0.07, 0.58, 0.07, frame, x, 0.3, z))
        add(rbox(kit, 0.2, 0.03, 0.2, kit.m(0x1a1f24, { rough: 0.9, metal: 0 }), x, 0.015, z, 0.01))
      }
      add(rbox(kit, 0.38, 0.42, 0.28, kit.m(0x1f6fb5, { rough: 0.4, metal: 0.3 }), -1.8, 0.3, 0.8, 0.03))
      add(box(kit, 0.2, 0.1, 0.02, kit.m(0x04120a, { emissive: 0x35e07a, ei: 0.6 }), -1.8, 0.4, 0.95))
      add(cyl(kit, 0.025, 0.02, led(0xffb020), -1.9, 0.28, 0.95, 10).rotateX(Math.PI / 2))
      add(cyl(kit, 0.025, 0.02, led(0x4be08a), -1.7, 0.28, 0.95, 10).rotateX(Math.PI / 2))
      for (const x of [-1.2, 1.2]) {
        add(cyl(kit, 0.03, 0.9, frame, x, 1.05, -0.62, 10))
        add(cyl(kit, 0.035, 0.05, led(0xff4d4d), x, 1.5, -0.62, 10))
      }
      const cb = tex(0xffffff, cardboardTex(kit), { rough: 0.9, metal: 0 })
      const cols = [acc, 0xffb020, 0x38e1c6, 0xff7a59]
      for (let i = 0; i < 4; i++) {
        const h = 0.42 + (i % 2) * 0.12
        const bx = rbox(kit, 0.55, h, 0.62, cb, -1.05 + i * 0.7, 0.67 + h / 2, 0, 0.015)
        bx.rotation.y = ((i * 37) % 9) * 0.01 - 0.03
        add(bx)
        const tag = box(kit, 0.2, 0.1, 0.01, body(cols[i], { rough: 0.6, metal: 0.05 }), -1.05 + i * 0.7, 0.67 + h * 0.65, 0.316)
        add(tag)
      }
      top = 1.6
      anchor = 0.95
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
      const fac = kit.m(0xffffff, { rough: 0.4, metal: 0.25 })
      fac.map = facadeTex(kit, acc)
      fac.emissive = new THREE.Color(0xffffff)
      fac.emissiveMap = fac.map
      fac.emissiveIntensity = dark ? 0.35 : 0.1
      glow.push(fac)
      add(rbox(kit, 2.8, 3.0, 2.4, fac, 0, 1.55, 0, 0.03))
      add(rbox(kit, 2.1, 0.9, 1.8, fac, 0, 3.5, -0.1, 0.03))
      add(rbox(kit, 3.0, 0.14, 2.6, body(dark ? 0x42566b : 0x8696a7, { metal: 0.4 }), 0, 3.07, 0, 0.02))
      add(rbox(kit, 2.3, 0.1, 2.0, body(dark ? 0x42566b : 0x8696a7, { metal: 0.4 }), 0, 4.0, -0.1, 0.02))
      const ch = buildChiller(kit)
      ch.group.scale.setScalar(0.6)
      ch.group.position.set(0.5, 4.04, -0.2)
      add(ch.group)
      add(cyl(kit, 0.02, 0.7, body(STEEL, { metal: 0.9 }), -0.7, 4.4, -0.4, 8))
      const dish = mesh(kit, new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), body(WHITE, { metal: 0.3 }), -0.7, 4.25, -0.2)
      dish.rotation.x = Math.PI / 2.5
      add(dish)
      add(rbox(kit, 1.5, 0.08, 0.7, body(acc, { metal: 0.4, rough: 0.35 }), 0, 0.62, 1.55, 0.02))
      for (const x of [-0.7, 0.7]) add(cyl(kit, 0.03, 0.62, body(STEEL, { metal: 0.9 }), x, 0.31, 1.82, 8))
      const dr = kit.m(0x9cc9d6, { rough: 0.05, metal: 0.1, opacity: 0.55 })
      add(box(kit, 0.55, 0.52, 0.04, dr, -0.28, 0.27, 1.22))
      add(box(kit, 0.55, 0.52, 0.04, dr, 0.28, 0.27, 1.22))
      add(box(kit, 1.5, 0.04, 0.9, kit.m(0x6f7780, { rough: 0.9, metal: 0 }), 0, 0.02, 1.7))
      for (const x of [-1.2, 1.2]) {
        add(rbox(kit, 0.34, 0.2, 0.34, kit.m(0x6b4a33, { rough: 0.9, metal: 0 }), x, 0.1, 1.45, 0.02))
        add(sph(kit, 0.2, kit.m(0x3f8a3f, { rough: 1, metal: 0 }), x, 0.32, 1.45))
      }
      top = 4.5
      anchor = 1.6
      break
    }
    case 'person': {
      const skin = kit.m(0xe7b98f, { rough: 0.75, metal: 0 })
      const cloth = body(acc, { rough: 0.7, metal: 0.05 })
      const pants = kit.m(0x2b3441, { rough: 0.8, metal: 0 })
      const torso = mesh(kit, new THREE.CapsuleGeometry(0.3, 0.55, 8, 18), cloth, 0, 1.2, 0)
      add(torso)
      add(sph(kit, 0.25, skin, 0, 1.85, 0))
      const hair = mesh(kit, new THREE.SphereGeometry(0.265, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.m(0x2a1d14, { rough: 0.9, metal: 0 }), 0, 1.89, -0.02)
      add(hair)
      add(cyl(kit, 0.09, 0.12, skin, 0, 1.58, 0, 12))
      for (const s of [-1, 1]) {
        const arm = mesh(kit, new THREE.CapsuleGeometry(0.09, 0.55, 6, 12), cloth, s * 0.42, 1.2, 0.05)
        arm.rotation.z = s * 0.14
        add(arm)
        add(sph(kit, 0.085, skin, s * 0.48, 0.82, 0.07))
        add(mesh(kit, new THREE.CapsuleGeometry(0.12, 0.62, 6, 12), pants, s * 0.15, 0.5, 0))
        add(rbox(kit, 0.2, 0.1, 0.34, kit.m(0x151a20, { rough: 0.6, metal: 0.1 }), s * 0.15, 0.05, 0.06, 0.04))
        add(sph(kit, 0.03, kit.m(0x151a20), s * 0.1, 1.86, 0.22))
      }
      add(rbox(kit, 0.12, 0.17, 0.02, body(WHITE, { metal: 0.1 }), 0, 1.25, 0.3, 0.01))
      add(box(kit, 0.02, 0.3, 0.02, kit.m(0x0f1317), 0, 1.4, 0.3))
      add(cyl(kit, 0.55, 0.05, body(acc, { metal: 0.4, rough: 0.35 }), 0, 0.025, 0, 32))
      top = 2.2
      anchor = 1.0
      break
    }
    case 'door': {
      const fr = kit.m(0xaab4be, { rough: 0.3, metal: 0.9 })
      glow.push(fr)
      for (const x of [-0.78, 0.78]) add(rbox(kit, 0.2, 2.7, 0.36, fr, x, 1.35, 0, 0.03))
      add(rbox(kit, 1.76, 0.24, 0.36, fr, 0, 2.7, 0, 0.03))
      const pn = kit.m(0x38e1c6, { emissive: 0x38e1c6, ei: 0.35, opacity: 0.6, rough: 0.05, metal: 0.1 })
      glow.push(pn)
      const pivot = new THREE.Group()
      pivot.position.set(-0.64, 0, 0.02)
      pivot.rotation.y = -0.7
      pivot.add(box(kit, 1.28, 2.48, 0.07, pn, 0.64, 1.26, 0))
      pivot.add(rbox(kit, 1.34, 0.08, 0.1, fr, 0.64, 0.1, 0, 0.02))
      pivot.add(rbox(kit, 1.34, 0.08, 0.1, fr, 0.64, 2.5, 0, 0.02))
      pivot.add(cyl(kit, 0.03, 0.7, kit.m(0xd5dbe1, { metal: 1, rough: 0.2 }), 1.12, 1.15, 0.1, 12))
      add(pivot)
      for (const y of [0.4, 1.3, 2.2]) add(cyl(kit, 0.045, 0.14, kit.m(0xd5dbe1, { metal: 1, rough: 0.2 }), -0.68, y, 0.02, 12))
      add(rbox(kit, 0.2, 0.3, 0.06, kit.m(0x0c1013, { rough: 0.4, metal: 0.6 }), 1.1, 1.4, 0.22, 0.02))
      add(box(kit, 0.12, 0.08, 0.012, kit.m(0x04120a, { emissive: 0x38e1c6, ei: 0.8 }), 1.1, 1.48, 0.254))
      add(cyl(kit, 0.025, 0.02, led(0x4be08a), 1.1, 1.3, 0.255, 10).rotateX(Math.PI / 2))
      add(rbox(kit, 0.5, 0.07, 0.07, kit.m(0x2a3138, { metal: 0.8, rough: 0.35 }), -0.45, 2.84, 0.1, 0.02))
      add(rbox(kit, 2.2, 0.1, 0.9, body(STEEL, { metal: 0.8 }), 0, 0.05, 0, 0.03))
      top = 3.0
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
