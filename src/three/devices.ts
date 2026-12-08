import * as THREE from 'three'
import type { Kind, NodeDef } from '../engine/types'
import { Badge, Kit, makeLabel } from './kit'
import { clamp, levelFromDepth, seededOrder, stackSlot } from './math'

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

function gear(kit: Kit, r: number, teeth: number, color: number, thick: number): THREE.Group {
  const g = new THREE.Group()
  const mat = kit.m(color, { metal: 0.6, rough: 0.35 })
  const body = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(r, r, thick, 28)), mat)
  g.add(body)
  const tg = kit.g(new THREE.BoxGeometry(r * 0.38, thick, r * 0.3))
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    const t = new THREE.Mesh(tg, mat)
    t.position.set(Math.cos(a) * (r + r * 0.12), 0, Math.sin(a) * (r + r * 0.12))
    t.rotation.y = -a
    g.add(t)
  }
  const hole = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(r * 0.3, r * 0.3, thick * 1.2, 14)), kit.m(kit.th.bodyDark))
  g.add(hole)
  return g
}

export function buildNode(def: NodeDef, kit: Kit, quality: number): NodeVis {
  const th = kit.th
  const accent = KIND_COLOR[def.kind]
  const group = new THREE.Group()
  const bodies: Body[] = []
  const body = (color: number, o: Parameters<Kit['m']>[1] = {}) => {
    const mat = kit.m(color, o)
    bodies.push({ mat, base: new THREE.Color(color) })
    return mat
  }
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(kit.g(geo), mat)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }

  const rect = def.kind === 'queue'
  const plinthMat = kit.m(th.bodyDark, { metal: 0.4, rough: 0.7 })
  if (rect) add(new THREE.BoxGeometry(4.2, 0.16, 4.2), plinthMat, 0, 0.08, 0.1)
  else add(new THREE.CylinderGeometry(2.0, 2.12, 0.16, 40), plinthMat, 0, 0.08, 0)
  const ringMat = kit.b(accent, 0.9)
  const ring = add(new THREE.TorusGeometry(rect ? 2.05 : 1.88, 0.045, 8, rect ? 4 : 64), ringMat, 0, 0.17, 0)
  ring.rotation.x = Math.PI / 2
  if (rect) {
    ring.rotation.z = Math.PI / 4
    ring.scale.set(1.0, 1.0, 1.0)
  }

  let top = 3.2
  let anim: (c: Ctx) => void = () => {}
  let badge: Badge | null = null

  if (def.kind === 'source') {
    top = 3.4
    add(new THREE.CylinderGeometry(1.35, 1.45, 0.8, 32), body(th.body), 0, 0.56, 0)
    const glass = kit.m(accent, { opacity: 0.28, rough: 0.08, metal: 0.1, emissive: accent, ei: 0.15 })
    add(new THREE.SphereGeometry(1.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 0.96, 0)
    const core = kit.b(accent, 0.95, true)
    const coreM = add(new THREE.SphereGeometry(0.42, 20, 16), core, 0, 1.45, 0)
    add(new THREE.CylinderGeometry(0.05, 0.07, 1.5, 8), body(th.body, { metal: 0.7 }), 0, 2.55, 0)
    const tip = add(new THREE.SphereGeometry(0.13, 12, 10), kit.b(accent), 0, 3.35, 0)
    const rings: THREE.Mesh[] = []
    for (let i = 0; i < 3; i++) {
      const rm = kit.b(accent, 0.5, true)
      const r = add(new THREE.TorusGeometry(0.6, 0.025, 6, 40), rm, 0, 3.35, 0)
      r.rotation.x = Math.PI / 2
      rings.push(r)
    }
    anim = (c) => {
      const s = 1 + c.act * 0.5 + Math.sin(c.t * 4) * 0.08
      coreM.scale.setScalar(s)
      tip.scale.setScalar(1 + c.act * 1.2)
      rings.forEach((r, i) => {
        const p = (c.t * (0.5 + c.act) + i / 3) % 1
        r.scale.setScalar(0.4 + p * 3.2)
        ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (0.15 + c.act * 0.6)
      })
    }
  } else if (def.kind === 'system') {
    top = 4.0
    add(new THREE.BoxGeometry(2.3, 3.6, 1.7), body(th.body, { metal: 0.45, rough: 0.4 }), 0, 1.98, 0)
    add(new THREE.BoxGeometry(2.5, 0.16, 1.9), kit.m(th.bodyDark), 0, 3.86, 0)
    add(new THREE.BoxGeometry(0.7, 0.5, 0.7), kit.m(th.bodyDark), -0.5, 4.2, 0)
    const winGeo = kit.g(new THREE.PlaneGeometry(0.3, 0.24))
    const wmat = new THREE.MeshBasicMaterial({ color: 0xffffff })
    kit.list.push(wmat)
    const rows = 8
    const colsF = 5
    const colsS = 3
    const n = rows * (colsF + colsS)
    const win = new THREE.InstancedMesh(winGeo, wmat, n)
    const d = new THREE.Object3D()
    let k = 0
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < colsF; c++) {
        d.position.set(-0.9 + c * 0.45, 0.65 + r * 0.42, 0.86)
        d.rotation.set(0, 0, 0)
        d.updateMatrix()
        win.setMatrixAt(k++, d.matrix)
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < colsS; c++) {
        d.position.set(1.16, 0.65 + r * 0.42, -0.5 + c * 0.5)
        d.rotation.set(0, Math.PI / 2, 0)
        d.updateMatrix()
        win.setMatrixAt(k++, d.matrix)
      }
    }
    group.add(win)
    const order = seededOrder(n, 7 + def.id.length * 13)
    const off = new THREE.Color(th.winOff)
    const on = new THREE.Color(th.winOn)
    const red = new THREE.Color(0xff3b4d)
    const dim = new THREE.Color(0x5a1018)
    for (let i = 0; i < n; i++) win.setColorAt(i, off)
    let sig = ''
    const cap = Math.max(1, num(def.cfg.c, 1))
    anim = (c) => {
      const util = clamp(c.busy / cap, 0, 1)
      const lit = c.down ? n : Math.round(6 + util * (n - 6))
      const fl = c.down ? Math.floor(c.t * 5) % 2 : 0
      const s = `${lit}|${c.down}|${fl}`
      if (s === sig) return
      sig = s
      for (let i = 0; i < n; i++) {
        const rank = order[i]
        if (c.down) win.setColorAt(i, rank % 2 === fl ? red : dim)
        else win.setColorAt(i, rank < lit ? on : off)
      }
      if (win.instanceColor) win.instanceColor.needsUpdate = true
    }
  } else if (def.kind === 'queue') {
    const durable = truthy(def.cfg.durable, true)
    top = 2.4
    const wallMat = durable
      ? body(th.dark ? 0x7a8696 : 0xaab6c4, { rough: 0.9, metal: 0.05 })
      : body(accent, { opacity: 0.3, rough: 0.2, emissive: accent, ei: 0.12 })
    add(new THREE.BoxGeometry(3.4, 1.5, 1.9), wallMat, 0, 0.93, -0.85)
    const shape = new THREE.Shape()
    shape.moveTo(-1.0, 0)
    shape.lineTo(1.0, 0)
    shape.lineTo(0, 0.62)
    shape.closePath()
    const eg = new THREE.ExtrudeGeometry(shape, { depth: 3.6, bevelEnabled: false })
    eg.translate(0, 0, -1.8)
    eg.rotateY(Math.PI / 2)
    add(eg, durable ? kit.m(th.bodyDark, { rough: 0.8 }) : kit.m(accent, { opacity: 0.4, emissive: accent, ei: 0.2 }), 0, 1.68, -0.85)
    if (durable) {
      add(new THREE.BoxGeometry(0.5, 0.42, 0.08), kit.m(accent, { emissive: accent, ei: 0.5 }), 0, 1.15, 0.13)
      const sh = add(new THREE.TorusGeometry(0.14, 0.03, 8, 20, Math.PI), kit.m(0xd8dee6, { metal: 0.8 }), 0, 1.36, 0.13)
      sh.rotation.z = 0
    } else {
      const wf = kit.b(accent, 0.8)
      const edges = new THREE.LineSegments(kit.g(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 1.5, 1.9))), new THREE.LineBasicMaterial({ color: accent }))
      kit.list.push(edges.material as THREE.Material)
      edges.position.set(0, 0.93, -0.85)
      group.add(edges)
      void wf
    }
    add(new THREE.BoxGeometry(3.3, 0.08, 1.9), kit.m(th.bodyDark), 0, 0.2, 1.1)
    const belt = add(new THREE.BoxGeometry(3.3, 0.04, 0.3), kit.m(0x222a33), 0, 0.26, 1.95)
    void belt
    const crateGeo = kit.g(new THREE.BoxGeometry(0.34, 0.28, 0.34))
    const cmat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.1 })
    kit.list.push(cmat)
    const MAXC = 56
    const crates = new THREE.InstancedMesh(crateGeo, cmat, MAXC)
    crates.count = 0
    const d = new THREE.Object3D()
    for (let i = 0; i < MAXC; i++) {
      const s = stackSlot(i, 7, 4)
      d.position.set(-1.26 + s.c * 0.42, 0.38 + s.l * 0.3, 0.55 + s.r * 0.4)
      d.updateMatrix()
      crates.setMatrixAt(i, d.matrix)
      crates.setColorAt(i, new THREE.Color().setHSL(0.09 + (i % 5) * 0.012, 0.8, 0.5 + (i % 3) * 0.06))
    }
    group.add(crates)
    badge = new Badge(kit, '#' + accent.toString(16).padStart(6, '0'))
    badge.sprite.position.set(0, 2.55, 0)
    group.add(badge.sprite)
    anim = (c) => {
      crates.count = levelFromDepth(c.depth, MAXC)
      badge!.set(c.depth)
    }
  } else if (def.kind === 'topic') {
    top = 4.2
    add(new THREE.CylinderGeometry(0.9, 1.2, 0.5, 20), body(th.body), 0, 0.42, 0)
    add(new THREE.CylinderGeometry(0.1, 0.22, 3.4, 12), body(th.body, { metal: 0.7 }), 0, 2.2, 0)
    const orb = add(new THREE.SphereGeometry(0.22, 16, 12), kit.b(accent), 0, 4.0, 0)
    const rs: THREE.Mesh[] = []
    for (let i = 0; i < 3; i++) {
      const r = add(new THREE.TorusGeometry(0.7, 0.04, 8, 48), kit.b(accent, 0.6, true), 0, 3.5, 0)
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
    top = 2.2
    add(new THREE.CylinderGeometry(1.5, 1.62, 0.55, 8), body(th.body), 0, 0.45, 0)
    add(new THREE.CylinderGeometry(1.25, 1.25, 0.06, 8), kit.m(th.bodyDark), 0, 0.76, 0)
    const arrow = new THREE.Group()
    arrow.position.y = 1.15
    group.add(arrow)
    const cone = add(new THREE.ConeGeometry(0.4, 1.1, 3), kit.m(accent, { emissive: accent, ei: 0.45 }), 0, 0, 0.35, arrow)
    cone.rotation.x = Math.PI / 2
    add(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 10), kit.m(accent, { emissive: accent, ei: 0.3 }), 0, 0, -0.4, arrow).rotation.x = Math.PI / 2
    anim = (c) => {
      arrow.rotation.y += c.dt * (0.7 + c.act * 6)
      arrow.position.y = 1.15 + Math.sin(c.t * 2) * 0.05
    }
  } else if (def.kind === 'splitter') {
    top = 2.8
    add(new THREE.CylinderGeometry(1.2, 1.35, 0.4, 24), body(th.body), 0, 0.36, 0)
    const prism = add(new THREE.CylinderGeometry(0.75, 0.75, 1.1, 3), kit.m(accent, { opacity: 0.55, rough: 0.1, emissive: accent, ei: 0.35 }), 0, 1.45, 0)
    prism.rotation.z = Math.PI / 2
    prism.rotation.y = Math.PI / 6
    const beams: THREE.Mesh[] = []
    const bg = kit.g(new THREE.BoxGeometry(1.4, 0.06, 0.06))
    for (let i = 0; i < 3; i++) {
      const bm = new THREE.Mesh(bg, kit.b(0xffffff, 0.6, true))
      const a = ((i - 1) * 28 * Math.PI) / 180
      bm.position.set(0.8 + Math.cos(a) * 0.7, 1.45 + Math.sin(a) * 0.7, 0)
      bm.rotation.z = a
      bm.material = kit.b([0xff6b9a, 0xffd166, 0x4cc9f0][i], 0.7, true)
      group.add(bm)
      beams.push(bm)
    }
    const inbeam = add(new THREE.BoxGeometry(0.9, 0.07, 0.07), kit.b(0xffffff, 0.8, true), -0.95, 1.45, 0)
    anim = (c) => {
      beams.forEach((b, i) => {
        ;(b.material as THREE.MeshBasicMaterial).opacity = 0.25 + c.act * 0.7 + Math.sin(c.t * 4 + i) * 0.08
      })
      ;(inbeam.material as THREE.MeshBasicMaterial).opacity = 0.3 + c.act * 0.6
    }
  } else if (def.kind === 'aggregator') {
    top = 2.8
    add(new THREE.CylinderGeometry(1.2, 1.35, 0.4, 24), body(th.body), 0, 0.36, 0)
    add(new THREE.CylinderGeometry(1.45, 0.4, 1.4, 28, 1, true), kit.m(accent, { opacity: 0.6, side: THREE.DoubleSide, emissive: accent, ei: 0.2, rough: 0.2 }), 0, 1.65, 0)
    add(new THREE.CylinderGeometry(0.4, 0.4, 0.7, 16), body(th.body), 0, 0.95, 0)
    const drops: THREE.Mesh[] = []
    const dg = kit.g(new THREE.SphereGeometry(0.1, 10, 8))
    const cols = [0xff6b9a, 0xffd166, 0x4cc9f0]
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(dg, kit.b(cols[i]))
      group.add(m)
      drops.push(m)
    }
    anim = (c) => {
      drops.forEach((m, i) => {
        const p = (c.t * (0.5 + c.act * 1.5) + i / 3) % 1
        const a = i * 2.1 + 0.3
        const r = 1.2 * (1 - p)
        m.position.set(Math.cos(a) * r, 2.3 - p * 1.4, Math.sin(a) * r)
        m.visible = c.act > 0.05 || c.busy > 0
      })
    }
  } else if (def.kind === 'translator') {
    top = 2.6
    add(new THREE.BoxGeometry(2.6, 0.5, 1.2), body(th.body), 0, 0.42, 0)
    const wrap = new THREE.Group()
    wrap.position.set(0, 1.5, 0)
    wrap.rotation.x = Math.PI / 2
    group.add(wrap)
    const g1 = gear(kit, 0.85, 10, accent, 0.3)
    g1.position.set(-0.75, 0, 0)
    const g2 = gear(kit, 0.62, 8, 0xffd166, 0.3)
    g2.position.set(0.72, 0, 0.0)
    wrap.add(g1, g2)
    anim = (c) => {
      const w = 0.4 + c.act * 3.5
      g1.rotation.y += c.dt * w
      g2.rotation.y -= c.dt * w * (0.85 / 0.62)
    }
  } else if (def.kind === 'enricher') {
    top = 2.0
    add(new THREE.BoxGeometry(2.2, 0.3, 2.2), body(th.bodyDark, { metal: 0.5 }), 0, 0.7, 0)
    const pinGeo = kit.g(new THREE.BoxGeometry(0.1, 0.16, 0.34))
    const pinMat = kit.m(0xd8dee6, { metal: 0.9, rough: 0.25 })
    for (let i = 0; i < 6; i++) {
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(pinGeo, pinMat)
        p.position.set(s * 1.25, 0.7, -0.85 + i * 0.34)
        group.add(p)
        const q = new THREE.Mesh(pinGeo, pinMat)
        q.rotation.y = Math.PI / 2
        q.position.set(-0.85 + i * 0.34, 0.7, s * 1.25)
        group.add(q)
      }
    }
    add(new THREE.BoxGeometry(1.3, 0.12, 1.3), body(th.body, { metal: 0.6 }), 0, 0.94, 0)
    const glow = add(new THREE.PlaneGeometry(1.0, 1.0), kit.b(accent, 0.5, true), 0, 1.02, 0)
    glow.rotation.x = -Math.PI / 2
    add(new THREE.BoxGeometry(0.2, 0.6, 0.2), kit.m(0xd8dee6, { metal: 0.9 }), 0, 1.3, 0)
    anim = (c) => {
      ;(glow.material as THREE.MeshBasicMaterial).opacity = 0.25 + c.act * 0.6 + Math.sin(c.t * 3) * 0.05
    }
  } else if (def.kind === 'filter') {
    top = 3.0
    add(new THREE.BoxGeometry(0.28, 2.6, 0.28), body(th.body), -1.35, 1.45, 0)
    add(new THREE.BoxGeometry(0.28, 2.6, 0.28), body(th.body), 1.35, 1.45, 0)
    add(new THREE.BoxGeometry(3.0, 0.28, 0.4), body(th.body), 0, 2.75, 0)
    const bars: THREE.Mesh[] = []
    const bgeo = kit.g(new THREE.BoxGeometry(0.09, 2.2, 0.09))
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(bgeo, kit.m(accent, { emissive: accent, ei: 0.2 }))
      m.position.set(-1.05 + i * 0.35, 1.5, 0)
      group.add(m)
      bars.push(m)
    }
    anim = (c) => {
      bars.forEach((m, i) => {
        const mm = m.material as THREE.MeshStandardMaterial
        mm.emissiveIntensity = 0.15 + c.act * (0.8 + Math.sin(c.t * 8 + i) * 0.4)
        m.position.y = 1.5 + Math.sin(c.t * 6 + i * 0.9) * 0.05 * c.act
      })
    }
  } else if (def.kind === 'idem') {
    top = 2.8
    add(new THREE.CylinderGeometry(1.35, 1.45, 0.3, 28), body(th.body), 0, 0.31, 0)
    const pad = add(new THREE.CylinderGeometry(1.0, 1.0, 0.06, 28), kit.m(accent, { emissive: accent, ei: 0.3 }), 0, 0.5, 0)
    const stamp = new THREE.Group()
    group.add(stamp)
    add(new THREE.CylinderGeometry(0.75, 0.75, 0.22, 24), kit.m(th.bodyDark, { metal: 0.5 }), 0, 0, 0, stamp)
    add(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 14), kit.m(0xb5651d, { rough: 0.5 }), 0, 0.55, 0, stamp)
    add(new THREE.SphereGeometry(0.34, 18, 14), kit.m(0xb5651d, { rough: 0.5 }), 0, 1.15, 0, stamp)
    anim = (c) => {
      const press = c.act > 0.15 ? (Math.sin(c.t * 10) * 0.5 + 0.5) * c.act : 0
      stamp.position.y = 1.6 - press * 1.0
      ;(pad.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + press * 1.2
    }
  } else if (def.kind === 'breaker') {
    top = 3.0
    add(new THREE.BoxGeometry(2.0, 2.2, 0.9), body(th.body, { metal: 0.5 }), 0, 1.25, 0)
    add(new THREE.BoxGeometry(1.5, 1.7, 0.06), kit.m(th.bodyDark), 0, 1.25, 0.48)
    const pivot = new THREE.Group()
    pivot.position.set(0, 1.0, 0.6)
    group.add(pivot)
    add(new THREE.CylinderGeometry(0.07, 0.07, 1.0, 10), kit.m(0xd8dee6, { metal: 0.8 }), 0, 0.5, 0, pivot)
    add(new THREE.SphereGeometry(0.15, 12, 10), kit.m(0xff4d5e, { emissive: 0xff4d5e, ei: 0.4 }), 0, 1.0, 0, pivot)
    const lampMat = kit.b(0x2ee59d)
    const lamp = add(new THREE.SphereGeometry(0.3, 18, 14), lampMat, 0, 2.7, 0)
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
    top = 2.4
    const binMat = body(th.dark ? 0x3d2a30 : 0x9a7078, { rough: 0.7 })
    const bin = add(new THREE.CylinderGeometry(1.3, 0.95, 1.5, 4, 1, true), binMat, 0, 0.95, 0)
    bin.rotation.y = Math.PI / 4
    ;(bin.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide
    add(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 4), kit.m(th.bodyDark), 0, 0.22, 0).rotation.y = Math.PI / 4
    const lid = add(new THREE.BoxGeometry(2.1, 0.1, 1.5), kit.m(th.bodyDark), 0.85, 1.9, 0)
    lid.rotation.z = -0.55
    const glowMat = kit.b(0xff4d5e, 0.4, true)
    const glow = add(new THREE.PlaneGeometry(1.6, 1.6), glowMat, 0, 1.4, 0)
    glow.rotation.x = -Math.PI / 2
    const trashGeo = kit.g(new THREE.BoxGeometry(0.28, 0.2, 0.2))
    const tm = new THREE.MeshStandardMaterial({ color: 0xff4d5e, emissive: 0xff2038, emissiveIntensity: 0.6, roughness: 0.6 })
    kit.list.push(tm)
    const trash = new THREE.InstancedMesh(trashGeo, tm, 36)
    trash.count = 0
    const d = new THREE.Object3D()
    for (let i = 0; i < 36; i++) {
      const s = stackSlot(i, 4, 3)
      d.position.set(-0.55 + s.c * 0.36 + (i % 2) * 0.05, 0.4 + s.l * 0.22, -0.4 + s.r * 0.4)
      d.rotation.set(0.2 * ((i % 3) - 1), i * 0.9, 0.15 * ((i % 4) - 1.5))
      d.updateMatrix()
      trash.setMatrixAt(i, d.matrix)
    }
    group.add(trash)
    badge = new Badge(kit, '#ff4d5e')
    badge.sprite.position.set(0, 2.6, 0)
    group.add(badge.sprite)
    anim = (c) => {
      const fill = clamp(c.depth / 20, 0, 1)
      trash.count = levelFromDepth(c.depth, 36)
      glowMat.opacity = 0.12 + fill * 0.7
      glow.position.y = 0.6 + fill * 0.8
      badge!.set(c.depth)
    }
  }

  const sub = KIND_FA[def.kind]
  const label = makeLabel(kit, def.label, sub, '#' + accent.toString(16).padStart(6, '0'), 1.3)
  label.position.set(0, top + (badge ? 1.5 : 0.95), 0)
  group.add(label)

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
  const sel = add(new THREE.TorusGeometry(2.45, 0.07, 8, 64), selMat, 0, 0.12, 0)
  sel.rotation.x = Math.PI / 2
  sel.visible = false
  const beamMat = kit.b(accent, 0.18, true)
  const selBeam = add(new THREE.CylinderGeometry(2.3, 2.3, top + 1.2, 40, 1, true), beamMat, 0, (top + 1.2) / 2, 0)
  selBeam.visible = false

  const pickMat = new THREE.MeshBasicMaterial({ visible: false })
  kit.list.push(pickMat)
  const pick = add(new THREE.BoxGeometry(3.8, top + 0.8, 3.8), pickMat, 0, (top + 0.8) / 2, 0)
  pick.userData.nodeId = def.id

  const red = new THREE.Color(0x7a1220)
  const tmp = new THREE.Color()
  let mark = 0
  const downSmooth = { v: 0 }

  const update = (c: Ctx) => {
    downSmooth.v += (c.down - downSmooth.v) * Math.min(1, c.dt * 6)
    const dv = downSmooth.v
    for (const b of bodies) {
      tmp.copy(b.base).lerp(red, dv * 0.8)
      b.mat.color.copy(tmp)
      if (b.mat.emissive) b.mat.emissive.setRGB(dv * (0.25 + 0.15 * Math.sin(c.t * 6)), 0, 0)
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
    anim(c)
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
