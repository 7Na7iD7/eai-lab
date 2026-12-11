import * as THREE from 'three'
import type { Kind, NodeDef } from '../engine/types'
import { Badge, Kit, makeLabel } from './kit'
import { buildBillboard, buildFloorText, buildStreetSign } from './signage'
import { clamp, levelFromDepth, stackSlot } from './math'
import { buildChiller, buildContainerDC, buildFiber, buildGenerator, buildRack, buildStatusPanel, buildStorageCabinet, type Gear } from './rackgear'
import { corrugatedTex, facadeTex, palette, panelTex, type Palette } from './materials'

export const KIND_COLOR: Record<Kind, number> = {
  source: 0x38e1c6,
  system: 0x5aa9ff,
  queue: 0xffb020,
  topic: 0xc77dff,
  router: 0xffd166,
  splitter: 0x7bdff2,
  aggregator: 0x8ef0dc,
  translator: 0xff9f68,
  enricher: 0x9ef01a,
  filter: 0xff6b9a,
  idem: 0x4cc9f0,
  breaker: 0xf4a261,
  dlq: 0xff4d5e,
}

export const KIND_CODE: Record<Kind, string> = {
  source: 'SRC',
  system: 'SYS',
  queue: 'MQ',
  topic: 'PUB',
  router: 'RTR',
  splitter: 'SPL',
  aggregator: 'AGG',
  translator: 'XLT',
  enricher: 'ENR',
  filter: 'FLT',
  idem: 'IDM',
  breaker: 'CB',
  dlq: 'DLQ',
}

export const KIND_FA: Record<Kind, string> = {
  source: 'تولیدکننده‌ی پیام',
  system: 'سیستم سازمانی',
  queue: 'صف پیام',
  topic: 'موضوع Pub/Sub',
  router: 'مسیریاب محتوا',
  splitter: 'شکننده',
  aggregator: 'تجمیع‌کننده',
  translator: 'مترجم پیام',
  enricher: 'غنی‌ساز',
  filter: 'فیلتر',
  idem: 'گیرنده‌ی یکتا',
  breaker: 'قطع‌کننده‌ی مدار',
  dlq: 'صف پیام مرده',
}

export interface Ctx {
  depth: number
  busy: number
  down: number
  breaker: number
  act: number
  util: number
  t: number
  dt: number
  mark: number
  night: number
}

export interface NodeVis {
  def: NodeDef
  group: THREE.Group
  pick: THREE.Mesh
  top: number
  update(c: Ctx): void
  setMark(level: number): void
}

interface Body {
  mat: THREE.MeshStandardMaterial
  base: THREE.Color
}

function truthy(v: unknown, dflt: boolean): boolean {
  if (v === undefined) return dflt
  if (typeof v === 'string') return v !== 'false' && v !== '0' && v !== ''
  return Boolean(v)
}

function num(v: unknown, dflt: number): number {
  return typeof v === 'number' && isFinite(v) ? v : dflt
}

function hash(s: string): number {
  let h = 7
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

export function buildNode(def: NodeDef, kit: Kit, quality: number): NodeVis {
  const th = kit.th
  const accent = KIND_COLOR[def.kind]
  const group = new THREE.Group()
  const seed = hash(def.id) % 1000
  const P: Palette = palette(kit)
  const bodies: Body[] = []
  const lights: { mat: THREE.MeshStandardMaterial; k: number }[] = []
  const tint = (m: THREE.MeshStandardMaterial) => {
    bodies.push({ mat: m, base: m.color.clone() })
    return m
  }
  const glowMat = (color: number, k = 1) => {
    const m = kit.m(0x222222, { emissive: color, ei: 1, rough: 0.4, metal: 0.1 })
    lights.push({ mat: m, k })
    return m
  }
  const add = <T extends THREE.BufferGeometry>(geo: T, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(kit.g(geo), mat)
    m.position.set(x, y, z)
    const solid = !Array.isArray(mat) && !(mat as THREE.Material).transparent && !(mat instanceof THREE.MeshBasicMaterial)
    m.castShadow = solid
    m.receiveShadow = true
    parent.add(m)
    return m
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, parent?: THREE.Object3D) => add(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, parent)
  const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 24, parent?: THREE.Object3D) => add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z, parent)

  const rect = def.kind === 'queue'
  const padMat = tint(P.concreteDark.clone())
  kit.list.push(padMat)
  if (rect) box(4.4, 0.16, 4.4, padMat, 0, 0, 0.1)
  else cyl(2.1, 2.2, 0.16, padMat, 0, 0, 0, 48)
  const ringMat = kit.b(accent, 0.9)
  const ring = add(new THREE.TorusGeometry(rect ? 2.15 : 1.98, 0.04, 8, rect ? 4 : 72), ringMat, 0, 0.18, 0)
  ring.rotation.x = Math.PI / 2
  if (rect) ring.rotation.z = Math.PI / 4

  const gears: Gear[] = []
  const place = (g: Gear, x: number, y: number, z: number, ry = 0, sc = 1) => {
    g.group.position.set(x, y, z)
    g.group.rotation.y = ry
    g.group.scale.setScalar(sc)
    g.group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.receiveShadow = true
    })
    group.add(g.group)
    gears.push(g)
    return g
  }
  let top = 3.2
  let anim: (c: Ctx) => void = () => {}
  let badge: Badge | null = null
  const cl = (m: THREE.MeshStandardMaterial) => {
    const c = m.clone()
    kit.list.push(c)
    return c
  }

  if (def.kind === 'source') {
    top = 4.4
    const lobby = tint(cl(P.concrete))
    box(2.8, 1.1, 2.8, lobby, 0, 0.16, 0)
    box(3.0, 0.1, 3.0, P.steelDark, 0, 1.26, 0)
    const fac = facadeTex(kit, 6, 2, seed, '#4a7088')
    const fm = new THREE.MeshStandardMaterial({ map: fac.map, emissiveMap: fac.glow, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.3, metalness: 0.3 })
    kit.list.push(fm)
    lights.push({ mat: fm, k: 0.8 })
    box(2.4, 0.01, 0.01, fm, 0, 0, 0)
    add(new THREE.PlaneGeometry(2.6, 0.8), fm, 0, 0.7, 1.42)
    const shaft = cyl(0.34, 0.5, 2.4, tint(cl(P.white)), 0, 1.36, 0, 24)
    void shaft
    const podGlass = kit.m(0xa9d6e6, { opacity: 0.35, rough: 0.05, metal: 0.2 })
    add(new THREE.SphereGeometry(0.9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), podGlass, 0, 2.8, 0)
    cyl(0.95, 0.95, 0.14, P.steelDark, 0, 2.7, 0, 32)
    const coreMat = kit.b(accent, 0.95, true)
    const coreM = add(new THREE.SphereGeometry(0.32, 20, 16), coreMat, 0, 3.15, 0)
    cyl(0.04, 0.06, 1.3, P.steel, 0, 3.55, 0, 8)
    const tipMat = glowMat(0xff3b3b, 1.4)
    const tip = add(new THREE.SphereGeometry(0.11, 12, 10), tipMat, 0, 4.85, 0)
    const rings: THREE.Mesh[] = []
    for (let i = 0; i < 3; i++) {
      const r = add(new THREE.TorusGeometry(0.6, 0.022, 6, 40), kit.b(accent, 0.5, true), 0, 4.8, 0)
      r.rotation.x = Math.PI / 2
      rings.push(r)
    }
    anim = (c) => {
      coreM.scale.setScalar(1 + c.act * 0.5 + Math.sin(c.t * 4) * 0.08)
      tip.scale.setScalar(1 + c.act * 1.2)
      rings.forEach((r, i) => {
        const p = (c.t * (0.5 + c.act) + i / 3) % 1
        r.scale.setScalar(0.4 + p * 3.2)
        ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (0.15 + c.act * 0.6)
      })
    }
  } else if (def.kind === 'system') {
    top = 5.4
    const fF = facadeTex(kit, 5, 8, seed, '#456a86')
    const fS = facadeTex(kit, 3, 8, seed + 7, '#456a86')
    const mk = (f: { map: THREE.CanvasTexture; glow: THREE.CanvasTexture }) => {
      const m = new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.glow, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.28, metalness: 0.35 })
      kit.list.push(m)
      tint(m)
      lights.push({ mat: m, k: 1 })
      return m
    }
    const mF = mk(fF)
    const mS = mk(fS)
    const roofM = cl(P.roof)
    box(2.4, 4.0, 1.8, [mS, mS, roofM, roofM, mF, mF], 0, 0.9, 0)
    box(3.3, 0.9, 2.5, tint(cl(P.concrete)), 0, 0.16, 0)
    const glassM = P.glass.clone()
    kit.list.push(glassM)
    box(2.0, 0.62, 0.06, glassM, 0, 0.2, 1.27)
    box(2.4, 0.08, 0.7, P.steelDark, 0, 0.9, 1.45)
    cyl(0.025, 0.025, 0.7, P.steel, -1.0, 0.2, 1.7, 8)
    cyl(0.025, 0.025, 0.7, P.steel, 1.0, 0.2, 1.7, 8)
    box(2.6, 0.12, 2.0, P.steelDark, 0, 4.9, 0)
    box(0.8, 0.5, 0.7, P.concrete, -0.7, 5.02, 0.2)
    box(0.6, 0.4, 0.6, P.steel, 0.6, 5.02, -0.4)
    cyl(0.28, 0.28, 0.1, P.steelDark, 0.6, 5.42, -0.4, 16)
    const fan = add(new THREE.BoxGeometry(0.5, 0.03, 0.06), P.steel, 0.6, 5.5, -0.4)
    cyl(0.03, 0.03, 1.2, P.steel, 0.9, 5.02, 0.5, 6)
    const outRack = buildRack(kit, accent, { seed: seed + 9, open: true })
    place(outRack, 1.75, 0.16, 0.9, -0.5, 0.9)
    const panel = buildStatusPanel(kit, def.id.toUpperCase(), accent, 0.9, 0.46)
    panel.mesh.position.set(-1.7, 0.95, 1.05)
    panel.mesh.rotation.y = 0.45
    group.add(panel.mesh)
    const panelPost = cyl(0.03, 0.03, 0.7, P.steelDark, -1.7, 0.16, 1.05, 8)
    panelPost.castShadow = true
    const roofChiller = buildChiller(kit)
    place(roofChiller, -0.7, 5.02, 0.2, 0, 0.7)
    const signMat = glowMat(accent, 1)
    box(2.0, 0.16, 0.06, signMat, 0, 4.66, 0.93)
    const cap = Math.max(1, num(def.cfg.c, 1))
    const warnRed = new THREE.Color(0xff2a3a)
    anim = (c) => {
      const util = clamp(c.busy / cap, 0, 1)
      const fl = c.down ? (Math.floor(c.t * 5) % 2 ? 1 : 0.15) : 1
      const base = 0.12 + util * 0.9
      for (const m of [mF, mS]) {
        m.emissiveIntensity = (0.22 + c.night * 1.2) * base * (c.down ? 0.4 : 1) * 1.0
        if (c.down) m.emissive.copy(warnRed).multiplyScalar(fl)
        else m.emissive.setRGB(1, 1, 1)
      }
      fan.rotation.y += c.dt * (3 + util * 18)
      panel.set(c.t, util, c.depth, c.down > 0)
    }
  } else if (def.kind === 'queue') {
    const durable = truthy(def.cfg.durable, true)
    top = 3.0
    const wallTex = corrugatedTex(kit, durable ? '#6f8394' : '#8a8f96')
    wallTex.repeat.set(3, 1)
    const wallMat = durable ? new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.55, metalness: 0.5 }) : new THREE.MeshStandardMaterial({ color: accent, transparent: true, opacity: 0.3, roughness: 0.1, emissive: accent, emissiveIntensity: 0.12 })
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
      const edges = new THREE.LineSegments(kit.g(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 1.5, 1.9))), new THREE.LineBasicMaterial({ color: accent }))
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
    for (let c = 0; c < 7; c++) for (let r = 0; r < 4; r++) {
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
    badge = new Badge(kit, '#' + accent.toString(16).padStart(6, '0'))
    badge.sprite.position.set(0, 2.75, 0)
    group.add(badge.sprite)
    anim = (c) => {
      crates.count = levelFromDepth(c.depth, MAXC)
      badge!.set(c.depth)
    }
  } else if (def.kind === 'topic') {
    top = 5.6
    box(1.6, 0.9, 1.4, tint(cl(P.concrete)), 0.0, 0.16, 0.6)
    box(0.4, 0.62, 0.05, P.steelDark, 0, 0.16, 1.32)
    const legs: THREE.Mesh[] = []
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const l = cyl(0.05, 0.07, 4.2, tint(cl(P.steel)), sx * 0.5, 0.16, sz * 0.5 - 0.3, 8)
      l.rotation.set(sz * 0.07, 0, -sx * 0.07)
      legs.push(l)
    }
    for (let i = 0; i < 7; i++) {
      const y = 0.6 + i * 0.58
      const w = 1.0 - i * 0.1
      box(w, 0.035, 0.035, i % 2 ? P.orange : P.white, 0, y, -0.3 + w / 2)
      box(w, 0.035, 0.035, i % 2 ? P.orange : P.white, 0, y, -0.3 - w / 2)
      box(0.035, 0.035, w, i % 2 ? P.orange : P.white, w / 2, y, -0.3)
      box(0.035, 0.035, w, i % 2 ? P.orange : P.white, -w / 2, y, -0.3)
    }
    box(1.0, 0.08, 1.0, P.steelDark, 0, 3.9, -0.3)
    for (const [ax, az, ry] of [[0.55, -0.3, Math.PI / 2], [-0.55, -0.3, -Math.PI / 2], [0, 0.25, 0]]) {
      const dish = add(new THREE.SphereGeometry(0.34, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), P.white, ax, 4.15, az)
      dish.rotation.set(Math.PI / 2.4, ry, 0)
    }
    cyl(0.025, 0.035, 1.3, P.steel, 0, 3.95, -0.3, 8)
    const orb = add(new THREE.SphereGeometry(0.16, 16, 12), glowMat(0xff3b3b, 1.4), 0, 5.35, -0.3)
    const rs: THREE.Mesh[] = []
    for (let i = 0; i < 3; i++) {
      const r = add(new THREE.TorusGeometry(0.7, 0.035, 8, 48), kit.b(accent, 0.6, true), 0, 4.3, -0.3)
      r.rotation.x = Math.PI / 2
      rs.push(r)
    }
    anim = (c) => {
      orb.scale.setScalar(1 + c.act * 0.8 + Math.sin(c.t * 5) * 0.1)
      rs.forEach((r, i) => {
        const p = (c.t * (0.4 + c.act * 1.2) + i / 3) % 1
        r.scale.setScalar(0.5 + p * 2.8)
        ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (0.2 + c.act * 0.7)
      })
    }
  } else if (def.kind === 'router') {
    top = 3.0
    const asph = tint(P.concreteDark.clone())
    kit.list.push(asph)
    asph.color.setHex(0x4b4e52)
    cyl(1.8, 1.9, 0.1, asph, 0, 0.14, 0, 48)
    const mark = kit.b(0xf5f5f0, 0.85)
    const ringM = add(new THREE.TorusGeometry(1.5, 0.025, 6, 64), mark, 0, 0.26, 0)
    ringM.rotation.x = Math.PI / 2
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const dash = add(new THREE.BoxGeometry(0.28, 0.01, 0.06), mark, Math.cos(a) * 1.0, 0.27, Math.sin(a) * 1.0)
      dash.rotation.y = -a
    }
    const grass = kit.m(0x4c7a3a, { rough: 0.95, metal: 0 })
    cyl(0.62, 0.7, 0.16, grass, 0, 0.18, 0, 28)
    cyl(0.05, 0.06, 2.0, P.steel, 0, 0.3, 0, 8)
    const sign = new THREE.Group()
    sign.position.y = 2.1
    group.add(sign)
    cyl(0.55, 0.55, 0.06, kit.m(0x1a5fb4, { rough: 0.5, metal: 0.1 }), 0, 0, 0, 32, sign).rotation.x = Math.PI / 2
    const cone = add(new THREE.ConeGeometry(0.2, 0.5, 3), glowMat(0xffffff, 0.5), 0, 0.1, 0.06, sign)
    cone.rotation.x = Math.PI / 2
    cone.rotation.z = Math.PI / 2
    box(0.1, 0.1, 0.1, P.steelDark, 0, -0.55, 0, sign)
    anim = (c) => {
      sign.rotation.y += c.dt * (0.7 + c.act * 6)
      sign.position.y = 2.1 + Math.sin(c.t * 2) * 0.04
    }
  } else if (def.kind === 'splitter') {
    top = 3.0
    box(2.8, 0.14, 2.2, P.concrete, 0, 0.16, 0)
    const pipeM = tint(cl(P.steel))
    const inP = add(new THREE.CylinderGeometry(0.2, 0.2, 1.5, 20), pipeM, -1.0, 1.0, 0)
    inP.rotation.z = Math.PI / 2
    add(new THREE.SphereGeometry(0.34, 20, 16), pipeM, -0.2, 1.0, 0)
    const flows: THREE.Mesh[] = []
    const cols = [0xff6b9a, 0xffd166, 0x4cc9f0]
    for (let i = 0; i < 3; i++) {
      const a = ((i - 1) * 34 * Math.PI) / 180
      const L = 1.4
      const pm = add(new THREE.CylinderGeometry(0.15, 0.15, L, 18), pipeM, 0.4 + Math.cos(a) * (L / 2), 1.0 + Math.sin(a) * (L / 2), (i - 1) * 0.05)
      pm.rotation.z = Math.PI / 2 + a
      const inner = add(new THREE.CylinderGeometry(0.075, 0.075, L * 0.92, 10), kit.b(cols[i], 0.7, true), pm.position.x, pm.position.y, pm.position.z)
      inner.rotation.z = pm.rotation.z
      flows.push(inner)
      const fl = add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 18), P.steelDark, 0.4 + Math.cos(a) * L, 1.0 + Math.sin(a) * L, (i - 1) * 0.05)
      fl.rotation.z = Math.PI / 2 + a
    }
    const fin = add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 18), P.steelDark, -1.7, 1.0, 0)
    fin.rotation.z = Math.PI / 2
    const wheel = add(new THREE.TorusGeometry(0.2, 0.03, 8, 20), P.orange, -0.2, 1.6, 0)
    wheel.rotation.x = Math.PI / 2
    cyl(0.03, 0.03, 0.3, P.steelDark, -0.2, 1.3, 0, 8)
    const gauge = add(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20), P.white, 0.8, 1.45, 0.0)
    gauge.rotation.x = Math.PI / 2
    const inb = add(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 10), kit.b(0xffffff, 0.8, true), -1.0, 1.0, 0)
    inb.rotation.z = Math.PI / 2
    anim = (c) => {
      flows.forEach((b, i) => {
        ;(b.material as THREE.MeshBasicMaterial).opacity = 0.25 + c.act * 0.7 + Math.sin(c.t * 4 + i) * 0.08
      })
      ;(inb.material as THREE.MeshBasicMaterial).opacity = 0.3 + c.act * 0.6
      wheel.rotation.z += c.dt * c.act * 3
    }
  } else if (def.kind === 'aggregator') {
    top = 3.6
    const tex = corrugatedTex(kit, '#d9dde0')
    tex.repeat.set(2, 1)
    const silo = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.65 })
    kit.list.push(silo)
    tint(silo)
    for (const sx of [-0.62, 0.62]) {
      cyl(0.55, 0.55, 2.2, silo, sx, 0.8, -0.2, 32)
      add(new THREE.ConeGeometry(0.55, 0.45, 32), silo, sx, 3.25, -0.2)
      cyl(0.55, 0.14, 0.6, silo, sx, 0.16, -0.2, 32).scale.y = 1
    }
    box(1.8, 0.1, 0.5, P.steelDark, 0, 0.9, 0.9)
    box(0.5, 0.36, 1.2, P.steelDark, 0, 0.2, 0.6)
    add(new THREE.CylinderGeometry(1.0, 0.3, 0.8, 32, 1, true), kit.m(accent, { opacity: 0.55, side: THREE.DoubleSide, emissive: accent, ei: 0.2, rough: 0.2 }), 0, 3.5, 0.9)
    const drops: THREE.Mesh[] = []
    const dg = kit.g(new THREE.SphereGeometry(0.09, 10, 8))
    const cols = [0xff6b9a, 0xffd166, 0x4cc9f0]
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(dg, kit.b(cols[i]))
      group.add(m)
      drops.push(m)
    }
    const ladder = box(0.06, 3.2, 0.06, P.steelDark, -1.2, 0.2, -0.2)
    void ladder
    anim = (c) => {
      drops.forEach((m, i) => {
        const p = (c.t * (0.5 + c.act * 1.5) + i / 3) % 1
        const a = i * 2.1 + 0.3
        const r = 0.9 * (1 - p)
        m.position.set(Math.cos(a) * r, 3.9 - p * 1.4, 0.9 + Math.sin(a) * r)
        m.visible = c.act > 0.05 || c.busy > 0
      })
    }
  } else if (def.kind === 'translator') {
    top = 4.2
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
    anim = (c) => {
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
  } else if (def.kind === 'enricher') {
    top = 3.0
    const hall = tint(cl(P.concrete))
    box(3.2, 1.25, 1.0, hall, 0, 0.16, -1.15)
    box(3.3, 0.08, 1.1, P.steelDark, 0, 1.41, -1.15)
    for (let i = 0; i < 9; i++) box(2.9, 0.012, 0.06, P.steel, 0, 0.34 + i * 0.11, -0.64)
    const roofFans = buildChiller(kit)
    place(roofFans, 0, 1.49, -1.15, 0, 1.2)
    const sp = buildStatusPanel(kit, def.id.toUpperCase(), accent, 1.5, 0.52)
    sp.mesh.position.set(0, 1.0, -0.62)
    group.add(sp.mesh)
    const dc = buildContainerDC(kit, accent, quality >= 1 ? 5 : 3, seed)
    place(dc, 0, 0.16, 0.35)
    const chiller = buildChiller(kit)
    place(chiller, 1.55, 0.16, -0.2, -Math.PI / 2)
    const gen = buildGenerator(kit)
    place(gen, -1.6, 0.16, -0.25, Math.PI / 2)
    const rackOut = buildRack(kit, accent, { seed: seed + 3, open: true })
    place(rackOut, 1.35, 0.16, 1.3, -0.4, 0.8)
    const rackOut2 = buildRack(kit, accent, { seed: seed + 5, open: false, layout: ['sw', 'pp', 'srv', 'srv', 'srv', 'sto', 'srv', 'srv', 'blank'] })
    place(rackOut2, -1.35, 0.16, 1.3, 0.4, 0.8)
    const pipeM = P.steel
    cyl(0.04, 0.04, 1.1, pipeM, 1.0, 0.3, 0.05, 8).rotation.z = Math.PI / 2
    cyl(0.04, 0.04, 0.6, pipeM, 0.9, 0.2, -0.2, 8).rotation.x = Math.PI / 2
    if (quality >= 1) {
      const fibers = [
        buildFiber(kit, [new THREE.Vector3(-0.6, 0.62, -0.58), new THREE.Vector3(-0.7, 0.9, -0.2), new THREE.Vector3(-0.6, 1.3, 0.3), new THREE.Vector3(-0.3, 1.34, 0.4)], accent),
        buildFiber(kit, [new THREE.Vector3(0.6, 0.62, -0.58), new THREE.Vector3(0.7, 0.8, -0.1), new THREE.Vector3(0.9, 0.34, 0.9), new THREE.Vector3(1.3, 0.3, 1.2)], 0x35d6ff),
        buildFiber(kit, [new THREE.Vector3(-0.5, 0.3, 0.8), new THREE.Vector3(-0.9, 0.22, 1.0), new THREE.Vector3(-1.2, 0.3, 1.25)], 0xffc400),
      ]
      for (const f of fibers) {
        group.add(f.group)
        gears.push({ group: f.group, update: (t, act) => f.update(t, act) })
      }
    }
    const cap = Math.max(1, num(def.cfg.c, 1))
    gears.push({ group: sp.mesh, update: (t) => void t })
    anim = (c) => {
      sp.set(c.t, clamp(c.busy / cap, 0, 1), c.depth, c.down > 0)
    }
  } else if (def.kind === 'filter') {
    top = 3.4
    box(3.6, 0.1, 2.0, P.roof, 0, 0.16, 0.1)
    const arch = tint(cl(P.steelDark))
    box(0.22, 2.4, 0.5, arch, -1.3, 0.2, 0)
    box(0.22, 2.4, 0.5, arch, 1.3, 0.2, 0)
    box(2.8, 0.3, 0.5, arch, 0, 2.5, 0)
    box(2.4, 0.12, 0.12, P.yellow, 0, 2.15, 0.26)
    const bars: THREE.Mesh[] = []
    const gm: THREE.MeshStandardMaterial[] = []
    for (let i = 0; i < 6; i++) {
      const m = glowMat(accent, 0.6)
      gm.push(m)
      const b = add(new THREE.BoxGeometry(0.07, 1.9, 0.05), m, -1.0 + i * 0.4, 1.15, 0)
      bars.push(b)
    }
    box(0.8, 1.2, 0.8, P.white, -2.0, 0.16, 0.7)
    box(0.84, 0.12, 0.84, P.steelDark, -2.0, 1.36, 0.7)
    box(0.6, 0.5, 0.04, P.glass, -2.0, 0.7, 1.12)
    const boom = new THREE.Group()
    boom.position.set(1.9, 0.9, 0.9)
    group.add(boom)
    box(0.3, 0.9, 0.3, P.concrete, 0, -0.74, 0, boom)
    const stripes = 6
    for (let i = 0; i < stripes; i++) box(2.1 / stripes, 0.1, 0.1, i % 2 ? P.white : P.orange, -((i + 0.5) * 2.1) / stripes, 0, 0, boom)
    boom.rotation.z = 0
    anim = (c) => {
      bars.forEach((m, i) => {
        m.position.y = 1.15 + Math.sin(c.t * 6 + i * 0.9) * 0.05 * c.act
      })
      gm.forEach((m, i) => {
        m.emissiveIntensity = 0.3 + c.act * (1.2 + Math.sin(c.t * 8 + i) * 0.5) + c.night * 0.6
      })
      const want = c.act > 0.1 ? -0.95 : 0
      boom.rotation.z += (want - boom.rotation.z) * Math.min(1, c.dt * 6)
    }
  } else if (def.kind === 'idem') {
    top = 3.6
    const stone = tint(cl(P.concrete))
    stone.color.setHex(0xe3dfd4)
    for (let i = 0; i < 3; i++) box(3.0 - i * 0.2, 0.1, 2.0 - i * 0.2, stone, 0, 0.16 + i * 0.1, -0.2)
    for (let i = 0; i < 5; i++) cyl(0.14, 0.16, 1.7, stone, -1.12 + i * 0.56, 0.46, 0.35, 18)
    box(2.9, 0.18, 1.5, stone, 0, 2.16, 0.1)
    const sh = new THREE.Shape()
    sh.moveTo(-1.5, 0)
    sh.lineTo(1.5, 0)
    sh.lineTo(0, 0.6)
    sh.closePath()
    const eg = new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false })
    eg.translate(0, 0, -0.7)
    add(eg, stone, 0, 2.34, 0.1)
    box(2.0, 1.5, 0.8, stone, 0, 0.46, -0.55)
    const pad = add(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 28), glowMat(accent, 0.9), 0, 0.72, 1.45)
    cyl(0.55, 0.55, 0.12, P.wood, 0, 0.16, 1.45, 28)
    const stamp = new THREE.Group()
    stamp.position.set(0, 0, 1.45)
    group.add(stamp)
    add(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 24), P.steelDark, 0, 0, 0, stamp)
    add(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 14), P.wood, 0, 0.42, 0, stamp)
    add(new THREE.SphereGeometry(0.24, 18, 14), P.wood, 0, 0.9, 0, stamp)
    anim = (c) => {
      const press = c.act > 0.15 ? (Math.sin(c.t * 10) * 0.5 + 0.5) * c.act : 0
      stamp.position.y = 1.35 - press * 0.55
      const pm = pad.material as THREE.MeshStandardMaterial
      pm.emissiveIntensity = 0.3 + press * 1.4 + c.night * 0.5
    }
  } else if (def.kind === 'breaker') {
    top = 3.6
    box(3.2, 0.1, 2.4, P.concrete, 0, 0.16, 0)
    const tank = tint(cl(P.steelDark))
    tank.color.setHex(0x607264)
    box(1.3, 1.3, 0.9, tank, -0.7, 0.26, -0.3)
    for (let i = 0; i < 7; i++) box(0.04, 1.0, 0.2, tank, -1.28 + i * 0.1, 0.4, 0.28)
    for (let i = 0; i < 3; i++) {
      const x = -1.05 + i * 0.35
      cyl(0.05, 0.05, 0.3, P.steelDark, x, 1.56, -0.3, 8)
      for (let k = 0; k < 4; k++) cyl(0.12 - k * 0.012, 0.12 - k * 0.012, 0.07, k % 2 ? P.white : kit.m(0x8a5b3c, { rough: 0.35, metal: 0.1 }), x, 1.8 + k * 0.1, -0.3, 14)
    }
    const swb = box(1.0, 1.9, 0.7, tint(cl(P.steelDark)), 0.9, 0.26, -0.5)
    void swb
    const pivot = new THREE.Group()
    pivot.position.set(0.9, 1.1, 0.0)
    group.add(pivot)
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 10), P.steel, 0, 0.45, 0, pivot)
    add(new THREE.SphereGeometry(0.13, 12, 10), kit.m(0xff4d5e, { emissive: 0xff4d5e, ei: 0.5 }), 0, 0.92, 0, pivot)
    for (const sx of [-1.5, 1.5]) for (let i = 0; i < 5; i++) box(0.03, 1.0, 0.03, P.steelDark, sx, 0.2, -1.0 + i * 0.5)
    box(3.0, 0.03, 0.03, P.steelDark, 0, 1.15, -1.0)
    const lampMat = kit.b(0x2ee59d)
    cyl(0.03, 0.03, 1.2, P.steel, 1.4, 0.2, 0.9, 8)
    const lamp = add(new THREE.SphereGeometry(0.2, 18, 14), lampMat, 1.4, 1.6, 0.9)
    const green = new THREE.Color(0x2ee59d)
    const redc = new THREE.Color(0xff4d5e)
    const amber = new THREE.Color(0xffb020)
    anim = (c) => {
      const st = Math.round(c.breaker)
      const ang = st === 0 ? 0.55 : st === 1 ? -0.55 : 0
      pivot.rotation.z += (ang - pivot.rotation.z) * Math.min(1, c.dt * 8)
      lampMat.color.copy(st === 0 ? green : st === 1 ? redc : amber)
      lamp.scale.setScalar(1 + (st === 1 ? Math.sin(c.t * 8) * 0.12 : 0))
    }
  } else {
    top = 3.0
    const wall = tint(cl(P.concrete))
    wall.color.setHex(0xb8b2a6)
    box(3.0, 1.2, 0.2, wall, 0, 0.16, -1.2)
    box(0.2, 1.2, 2.4, wall, -1.4, 0.16, 0)
    box(0.2, 1.2, 2.4, wall, 1.4, 0.16, 0)
    const skip = tint(cl(P.orange))
    box(1.1, 0.6, 0.8, skip, -0.6, 0.2, -0.6)
    box(1.1, 0.6, 0.8, tint(cl(P.steelDark)), 0.7, 0.2, -0.6)
    for (let i = 0; i < 5; i++) box(0.04, 0.5, 0.82, P.steelDark, -1.0 + i * 0.25, 0.28, -0.6)
    const glowMatD = kit.b(0xff4d5e, 0.4, true)
    const glow = add(new THREE.PlaneGeometry(1.8, 1.4), glowMatD, 0, 1.4, 0.4)
    glow.rotation.x = -Math.PI / 2
    const trashGeo = kit.g(new THREE.BoxGeometry(0.28, 0.2, 0.2))
    const tm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0.1 })
    kit.list.push(tm)
    const trash = new THREE.InstancedMesh(trashGeo, tm, 36)
    trash.castShadow = true
    trash.count = 0
    const d = new THREE.Object3D()
    const junk = [0xc0392b, 0x7f8c8d, 0xd4a017, 0x34495e, 0x8e5a3c]
    for (let i = 0; i < 36; i++) {
      const s = stackSlot(i, 4, 3)
      d.position.set(-0.55 + s.c * 0.36 + (i % 2) * 0.05, 0.4 + s.l * 0.22, 0.15 + s.r * 0.4)
      d.rotation.set(0.3 * ((i % 3) - 1), i * 0.9, 0.2 * ((i % 4) - 1.5))
      d.updateMatrix()
      trash.setMatrixAt(i, d.matrix)
      trash.setColorAt(i, new THREE.Color(junk[i % junk.length]))
    }
    group.add(trash)
    cyl(0.04, 0.04, 1.6, P.steel, 1.2, 0.2, 1.0, 8)
    box(0.7, 0.4, 0.05, glowMat(0xff4d5e, 0.6), 1.2, 1.55, 1.0)
    badge = new Badge(kit, '#ff4d5e')
    badge.sprite.position.set(0, 2.5, 0)
    group.add(badge.sprite)
    anim = (c) => {
      const fill = clamp(c.depth / 20, 0, 1)
      trash.count = levelFromDepth(c.depth, 36)
      glowMatD.opacity = 0.12 + fill * 0.7
      glow.position.y = 0.6 + fill * 0.8
      badge!.set(c.depth)
    }
  }

  const sub = KIND_FA[def.kind]
  const label = makeLabel(kit, def.label, sub, '#' + accent.toString(16).padStart(6, '0'), 1.3)
  label.position.set(0, top + (badge ? 1.5 : 0.95), 0)
  group.add(label)

  const code = KIND_CODE[def.kind]
  const bb = buildBillboard(kit, def.label, sub, code, accent)
  bb.group.position.set(0, 0, 3.15)
  group.add(bb.group)
  const ft = buildFloorText(kit, def.label, code, accent)
  ft.position.set(0, 0.045, 4.55)
  group.add(ft)
  const sg = buildStreetSign(kit, def.label, sub)
  sg.position.set(-3.1, 0, 3.4)
  group.add(sg)

  const smokeGeo = kit.g(new THREE.SphereGeometry(0.28, 10, 8))
  const smokeMat = kit.b(th.dark ? 0x59606b : 0x3c4450, 0.55)
  const puffs: THREE.Mesh[] = []
  const np = quality >= 2 ? 7 : quality === 1 ? 4 : 2
  for (let i = 0; i < np; i++) {
    const p = new THREE.Mesh(smokeGeo, smokeMat)
    p.visible = false
    group.add(p)
    puffs.push(p)
  }
  const beaconMat = kit.b(0xff2038)
  const beacon = add(new THREE.SphereGeometry(0.22, 12, 10), beaconMat, 0, top + 0.3, 0)
  beacon.visible = false

  const selMat = kit.b(0xffffff, 0.9, true)
  const sel = add(new THREE.TorusGeometry(2.55, 0.07, 8, 64), selMat, 0, 0.12, 0)
  sel.rotation.x = Math.PI / 2
  sel.visible = false
  const beamMat = kit.b(accent, 0.18, true)
  const selBeam = add(new THREE.CylinderGeometry(2.4, 2.4, top + 1.2, 40, 1, true), beamMat, 0, (top + 1.2) / 2, 0)
  selBeam.visible = false

  const pickMat = new THREE.MeshBasicMaterial({ visible: false })
  kit.list.push(pickMat)
  const pick = add(new THREE.BoxGeometry(3.8, top + 0.8, 3.8), pickMat, 0, (top + 0.8) / 2, 0)
  pick.userData.nodeId = def.id

  const red = new THREE.Color(0x3a1a18)
  const tmp = new THREE.Color()
  let mark = 0
  const downSmooth = { v: 0 }

  const update = (c: Ctx) => {
    downSmooth.v += (c.down - downSmooth.v) * Math.min(1, c.dt * 6)
    const dv = downSmooth.v
    for (const b of bodies) {
      tmp.copy(b.base).lerp(red, dv * 0.7)
      b.mat.color.copy(tmp)
    }
    for (const l of lights) {
      if (l.mat.emissiveMap) continue
      l.mat.emissiveIntensity = (0.35 + c.night * 1.3) * l.k
    }
    ringMat.color.setHex(c.down ? 0xff4d5e : accent)
    ringMat.opacity = 0.55 + Math.min(1, c.act) * 0.45
    beacon.visible = c.down > 0
    if (c.down) {
      beacon.scale.setScalar(0.8 + Math.abs(Math.sin(c.t * 5)) * 0.7)
      beaconMat.color.setHex(Math.sin(c.t * 10) > 0 ? 0xff2038 : 0x80101c)
    }
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i]
      p.visible = c.down > 0
      if (!c.down) continue
      const ph = (c.t * 0.35 + i / puffs.length) % 1
      p.position.set(Math.sin(i * 2.3 + ph * 3) * 0.35 * (1 + ph), top + 0.3 + ph * 2.6, Math.cos(i * 1.7 + ph * 2) * 0.3)
      p.scale.setScalar(0.5 + ph * 1.8)
    }
    sel.visible = mark > 0
    selBeam.visible = mark > 1
    if (mark > 0) {
      sel.scale.setScalar(1 + Math.sin(c.t * 4) * 0.03)
      selMat.opacity = mark > 1 ? 0.95 : 0.5
    }
    bb.update(c.night, c.down > 0)
    anim(c)
    for (const g of gears) g.update(c.t, c.act, c.down > 0)
  }

  return {
    def,
    group,
    pick,
    top,
    update,
    setMark(l: number) {
      mark = l
    },
  }
}
