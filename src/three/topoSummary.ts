import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { TopoKind } from '../engine/topology'
import { RADAR_AXES } from '../engine/topology'
import { Kit, type Theme } from './kit'
import { buildModel, type Built } from './lessons/models'
import { textSprite } from './lessons/stage'
import type { ActorDef } from './lessons/types'

const KINDS: TopoKind[] = ['p2p', 'hub', 'bus']
const COL: Record<TopoKind, number> = { p2p: 0xff7a59, hub: 0xffb020, bus: 0x38e1c6 }
const NAME: Record<TopoKind, string> = { p2p: 'نقطه‌به‌نقطه', hub: 'هاب و پره', bus: 'باس پیام' }
const MODEL: Record<TopoKind, ActorDef['model']> = { p2p: 'client', hub: 'router', bus: 'orb' }
const RR = 6.2
const RX = -9.5
const PX = 9.5

function css(c: number) {
  return `#${c.toString(16).padStart(6, '0')}`
}

function ease(t: number) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
}

export class SummaryScene {
  group = new THREE.Group()
  private fixed: Kit
  private dyn: Kit
  private radar = new THREE.Group()
  private prisms = new THREE.Group()
  private pod = new THREE.Group()
  private key = ''
  private intro = 0
  private builts: Built[] = []
  private star: THREE.Object3D | null = null
  private beam: THREE.Mesh | null = null
  private pillars: { m: THREE.Object3D; k: number; base: number }[] = []

  constructor(private th: Theme) {
    this.fixed = new Kit(th)
    this.dyn = new Kit(th)
    this.group.visible = false
    this.buildStatic()
    this.group.add(this.radar, this.pod)
    this.radar.position.x = RX
    this.pod.position.x = PX
    this.radar.add(this.prisms)
  }

  private buildStatic() {
    const dark = this.th.dark
    const f = this.fixed
    const tex = f.t(
      (() => {
        const c = document.createElement('canvas')
        c.width = c.height = 512
        const g = c.getContext('2d')!
        g.fillStyle = dark ? '#16222f' : '#dde6ee'
        g.fillRect(0, 0, 512, 512)
        g.strokeStyle = dark ? 'rgba(120,170,220,0.16)' : 'rgba(40,70,100,0.14)'
        g.lineWidth = 2
        for (let i = 0; i <= 8; i++) {
          g.beginPath()
          g.moveTo(i * 64, 0)
          g.lineTo(i * 64, 512)
          g.moveTo(0, i * 64)
          g.lineTo(512, i * 64)
          g.stroke()
        }
        const t = new THREE.CanvasTexture(c)
        t.colorSpace = THREE.SRGBColorSpace
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        t.anisotropy = 8
        return t
      })(),
    )
    tex.repeat.set(2, 2)
    const discMat = f.m(0xffffff, { rough: 0.35, metal: 0.4 })
    discMat.map = tex
    for (const grp of [this.radar, this.pod]) {
      const disc = new THREE.Mesh(f.g(new THREE.CylinderGeometry(7.8, 8.1, 0.4, 72)), discMat)
      disc.position.y = -0.45
      disc.receiveShadow = true
      grp.add(disc)
      const rim = new THREE.Mesh(f.g(new THREE.TorusGeometry(7.95, 0.07, 10, 120)), f.b(dark ? 0x4aa8ff : 0x2b78c9, 1))
      rim.rotation.x = Math.PI / 2
      rim.position.y = -0.25
      grp.add(rim)
    }
    const n = RADAR_AXES.length
    const pt = (i: number, v: number): [number, number] => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2
      return [Math.cos(a) * RR * v, Math.sin(a) * RR * v]
    }
    const lineM = new THREE.LineBasicMaterial({ color: dark ? 0x6f8fb0 : 0x4d6b88, transparent: true, opacity: 0.55 })
    f.list.push(lineM)
    for (const g of [0.25, 0.5, 0.75, 1]) {
      const pts = RADAR_AXES.map((_, i) => {
        const [x, z] = pt(i, g)
        return new THREE.Vector3(x, -0.2, z)
      })
      const ring = new THREE.LineLoop(f.g(new THREE.BufferGeometry().setFromPoints(pts)), lineM)
      this.radar.add(ring)
      const [x, z] = pt(0, g)
      const tag = textSprite(f, `${Math.round(g * 100)}٪`, undefined, dark ? '#9fb4c8' : '#4b6076', 'rgba(0,0,0,0)', '#9fb4c8', 0.42)
      tag.position.set(x + 0.55, -0.05, z)
      this.radar.add(tag)
    }
    RADAR_AXES.forEach((a, i) => {
      const [x, z] = pt(i, 1)
      const spoke = new THREE.Line(f.g(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(x, -0.2, z)])), lineM)
      this.radar.add(spoke)
      const [lx, lz] = pt(i, 1.27)
      const lab = textSprite(f, a, undefined, this.th.labelInk, this.th.labelBg, this.th.labelSub, 0.78)
      lab.position.set(lx, 0.7, lz)
      this.radar.add(lab)
    })
    const title = textSprite(f, 'رادار سه‌بعدی معیارها', 'بالاتر = بهتر', this.th.labelInk, this.th.labelBg, this.th.labelSub, 0.9)
    title.position.set(0, 4.4, 0)
    this.radar.add(title)
    const pt2 = textSprite(f, 'سکوی برندگان', 'میانگین هر ۵ معیار', this.th.labelInk, this.th.labelBg, this.th.labelSub, 0.9)
    pt2.position.set(0, 7.2, -2)
    this.pod.add(pt2)
  }

  private overall(scores: Record<TopoKind, number[]>) {
    const o = {} as Record<TopoKind, number>
    for (const k of KINDS) o[k] = scores[k].reduce((a, b) => a + b, 0) / scores[k].length
    return o
  }

  set(scores: Record<TopoKind, number[]> | null) {
    this.group.visible = scores !== null
    if (!scores) {
      this.key = ''
      return
    }
    const key = KINDS.map((k) => scores[k].map((v) => v.toFixed(3)).join(',')).join('|')
    if (key === this.key) return
    this.key = key
    this.intro = 0
    this.rebuild(scores)
  }

  private rebuild(scores: Record<TopoKind, number[]>) {
    const d = this.dyn
    this.dyn.disposeAll()
    this.prisms.clear()
    this.pod.children.filter((c) => c.userData.dyn).forEach((c) => this.pod.remove(c))
    this.builts = []
    this.pillars = []
    this.star = null
    this.beam = null
    const n = RADAR_AXES.length
    const depth: Record<TopoKind, number> = { p2p: 0.7, hub: 1.2, bus: 1.7 }
    for (const k of KINDS) {
      const vals = scores[k].map((v) => Math.max(0.05, v))
      const shape = new THREE.Shape()
      vals.forEach((v, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2
        const x = Math.cos(a) * RR * v
        const y = Math.sin(a) * RR * v
        if (i === 0) shape.moveTo(x, y)
        else shape.lineTo(x, y)
      })
      shape.closePath()
      const geo = d.g(new THREE.ExtrudeGeometry(shape, { depth: depth[k], bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }))
      geo.rotateX(Math.PI / 2)
      const m = d.m(COL[k], { rough: 0.2, metal: 0.2, opacity: 0.45, emissive: COL[k], ei: 0.28 })
      const prism = new THREE.Group()
      const body = new THREE.Mesh(geo, m)
      body.position.y = depth[k] - 0.2
      body.castShadow = true
      prism.add(body)
      const edges = new THREE.LineSegments(d.g(new THREE.EdgesGeometry(geo, 20)), new THREE.LineBasicMaterial({ color: COL[k] }))
      d.list.push(edges.material as THREE.Material)
      edges.position.y = depth[k] - 0.2
      prism.add(edges)
      vals.forEach((v, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2
        const x = Math.cos(a) * RR * v
        const z = Math.sin(a) * RR * v
        const h = 0.4 + v * 2.6
        const pil = new THREE.Mesh(d.g(new THREE.CylinderGeometry(0.1, 0.1, h, 14)), d.m(COL[k], { rough: 0.15, metal: 0.8, emissive: COL[k], ei: 0.35 }))
        pil.position.set(x, -0.2 + h / 2, z)
        pil.castShadow = true
        prism.add(pil)
        const cap = new THREE.Mesh(d.g(new THREE.SphereGeometry(0.22, 18, 14)), d.m(COL[k], { rough: 0.1, metal: 0.1, emissive: COL[k], ei: 1.5 }))
        cap.position.set(x, -0.2 + h + 0.1, z)
        prism.add(cap)
        const bestHere = KINDS.every((o) => scores[o][i] <= scores[k][i] + 1e-9)
        if (!bestHere) {
          this.pillars.push({ m: pil, k: v, base: h })
          this.pillars.push({ m: cap, k: v, base: h })
          return
        }
        const val = textSprite(d, `${Math.round(scores[k][i] * 100)}`, undefined, css(COL[k]), this.th.labelBg, css(COL[k]), 0.36)
        val.position.set(x, -0.2 + h + 0.7, z)
        prism.add(val)
        this.pillars.push({ m: pil, k: v, base: h })
        this.pillars.push({ m: cap, k: v, base: h })
        this.pillars.push({ m: val, k: v, base: h })
      })
      this.prisms.add(prism)
    }
    const ov = this.overall(scores)
    const order = [...KINDS].sort((a, b) => ov[b] - ov[a])
    const slots = [
      { x: 0, h: 3.4, medal: 0xf5c542, rank: '۱' },
      { x: -4.1, h: 2.4, medal: 0xc9d1d9, rank: '۲' },
      { x: 4.1, h: 1.6, medal: 0xcd7f32, rank: '۳' },
    ]
    order.forEach((k, i) => {
      const s = slots[i]
      const g = new THREE.Group()
      g.userData.dyn = true
      g.position.x = s.x
      const block = new THREE.Mesh(d.g(new RoundedBoxGeometry(3.4, s.h, 3.4, 4, 0.12)), d.m(COL[k], { rough: 0.3, metal: 0.55 }))
      block.position.y = s.h / 2 - 0.25
      block.castShadow = true
      block.receiveShadow = true
      g.add(block)
      const plate = (() => {
        const c = document.createElement('canvas')
        c.width = c.height = 128
        const gg = c.getContext('2d')!
        gg.fillStyle = css(s.medal)
        gg.beginPath()
        gg.arc(64, 64, 58, 0, Math.PI * 2)
        gg.fill()
        gg.fillStyle = '#1b222b'
        gg.font = 'bold 74px sans-serif'
        gg.textAlign = 'center'
        gg.textBaseline = 'middle'
        gg.fillText(s.rank, 64, 70)
        const t = new THREE.CanvasTexture(c)
        t.colorSpace = THREE.SRGBColorSpace
        d.t(t)
        return t
      })()
      const pm = new THREE.MeshStandardMaterial({ map: plate, transparent: true, roughness: 0.3, metalness: 0.6 })
      d.list.push(pm)
      const badge = new THREE.Mesh(d.g(new THREE.PlaneGeometry(1.5, 1.5)), pm)
      badge.position.set(0, s.h / 2 - 0.25, 1.73)
      g.add(badge)
      const def: ActorDef = { id: k, model: MODEL[k], at: [0, s.h - 0.25, 0], label: NAME[k], scale: k === 'p2p' ? 0.8 : k === 'bus' ? 0.85 : 0.95, color: COL[k], yaw: k === 'p2p' ? 0 : 0 }
      const b = buildModel(def, d)
      g.add(b.group)
      this.builts.push(b)
      const lab = textSprite(d, NAME[k], `${Math.round(ov[k] * 100)}٪`, css(COL[k]), this.th.labelBg, this.th.labelSub, 0.88)
      lab.position.set(0, s.h + 2.3, 0)
      g.add(lab)
      if (i === 0) {
        const cup = new THREE.Group()
        const gold = d.m(0xf5c542, { rough: 0.18, metal: 1 })
        const prof = [new THREE.Vector2(0.01, 0), new THREE.Vector2(0.4, 0), new THREE.Vector2(0.42, 0.08), new THREE.Vector2(0.14, 0.3), new THREE.Vector2(0.12, 0.75), new THREE.Vector2(0.5, 1.05), new THREE.Vector2(0.62, 1.55), new THREE.Vector2(0.52, 1.55), new THREE.Vector2(0.3, 1.2), new THREE.Vector2(0.01, 1.1)]
        const lathe = new THREE.Mesh(d.g(new THREE.LatheGeometry(prof, 36)), gold)
        lathe.castShadow = true
        cup.add(lathe)
        cup.position.set(0, s.h + 0.1, 2.2)
        cup.scale.setScalar(0.9)
        g.add(cup)
        const star = new THREE.Mesh(d.g(new THREE.OctahedronGeometry(0.34, 0)), d.m(0xfff1a8, { rough: 0.1, metal: 0.3, emissive: 0xffd24a, ei: 1.6 }))
        star.position.set(0, s.h + 2.4, 2.2)
        g.add(star)
        this.star = star
        const beam = new THREE.Mesh(
          d.g(new THREE.ConeGeometry(2.6, 9, 36, 1, true)),
          new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
        )
        d.list.push(beam.material as THREE.Material)
        beam.position.set(0, s.h + 4, 0)
        g.add(beam)
        this.beam = beam
      }
      this.pod.add(g)
    })
  }

  update(t: number, dt: number, mx: number) {
    if (!this.group.visible) return
    this.intro = Math.min(1.4, this.intro + dt)
    const e = ease(this.intro / 1.2)
    this.prisms.scale.set(1, Math.max(0.001, e), 1)
    this.prisms.position.y = -0.2 * (1 - e)
    for (const p of this.pillars) {
      const o = p.m
      o.visible = e > 0.85 || !(o instanceof THREE.Sprite)
    }
    this.radar.rotation.y = Math.sin(t * 0.22) * 0.5 + mx * 0.25
    if (this.star) {
      this.star.rotation.y = t * 1.6
      this.star.position.y += Math.sin(t * 2.4) * 0.004
    }
    if (this.beam) (this.beam.material as THREE.MeshBasicMaterial).opacity = 0.08 + 0.04 * Math.sin(t * 1.5)
    for (const b of this.builts) {
      for (const s of b.spin) s.o.rotation.y += s.s * dt
      for (const m of b.blink) m.emissiveIntensity = 1 + Math.sin(t * 7 + m.id) * 0.6
    }
  }

  dispose() {
    this.fixed.disposeAll()
    this.dyn.disposeAll()
  }
}
