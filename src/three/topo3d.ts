import * as THREE from 'three'
import { Governor, weakDevice } from './perf'
import { buildCable, JACKETS } from './cable'
import type { TopoKind } from '../engine/topology'
import { SummaryScene } from './topoSummary'
import { Kit, THEMES, type Theme } from './kit'
import { buildModel, type Built } from './lessons/models'
import { textSprite } from './lessons/stage'
import type { ActorDef } from './lessons/types'

export interface TopoView {
  n: number
  fresh: number
  rate: number
  heat: Record<TopoKind, number>
  failT: number | null
  focus: TopoKind | null
  esb: number | null
  summary: Record<TopoKind, number[]> | null
}

export const ESB_STAGES = ['ارسال پیام', 'امنیت و احراز هویت', 'تبدیل قالب', 'مسیریابی', 'پخش به مقصدها', 'ذخیره و تلاش مجدد']

export function esbStage(phase: number): number {
  if (phase < 0.14) return 0
  if (phase < 0.3) return 1
  if (phase < 0.46) return 2
  if (phase < 0.58) return 3
  if (phase < 0.8) return 4
  return 5
}

const KINDS: TopoKind[] = ['p2p', 'hub', 'bus']
const COL: Record<TopoKind, number> = { p2p: 0xff7a59, hub: 0xffb020, bus: 0x38e1c6 }
const NAME: Record<TopoKind, string> = { p2p: 'نقطه‌به‌نقطه', hub: 'هاب و پره', bus: 'باس پیام' }
const DEAD = 0xff4d5e
const X: Record<TopoKind, number> = { p2p: 15, hub: 0, bus: -15 }
const R = 5.2
const MAXP = 90

interface Pk {
  a: number
  b: number
  u: number
  v: number
}

interface Island {
  group: THREE.Group
  nodes: Built[]
  center: Built[]
  links: THREE.Group | null
  pk: Pk[]
}

interface EsbActor {
  b: Built
  def: ActorDef
}

function ang(i: number, n: number) {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2
  return new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R)
}

const WHITE = new THREE.Color(0xffffff)

function tint(b: Built, c: THREE.Color | null, ei: number, mix = 0) {
  const tmp = new THREE.Color()
  for (const [m, base] of b.base) {
    tmp.setHex(base.c)
    if (c && mix > 0) tmp.lerp(c, mix)
    m.color.copy(tmp)
    if (c) {
      m.emissive.copy(c)
      m.emissiveIntensity = ei
    } else {
      m.emissive.setHex(base.e)
      m.emissiveIntensity = base.ei
    }
  }
}

function lerp3(a: THREE.Vector3, b: THREE.Vector3, t: number, lift: number, out: THREE.Vector3) {
  const u = Math.max(0, Math.min(1, t))
  out.lerpVectors(a, b, u)
  out.y += Math.sin(u * Math.PI) * lift
  return out
}

export class Topo3D {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200)
  private islands = {} as Record<TopoKind, Island>
  private dots: Record<TopoKind, THREE.InstancedMesh>
  private view: TopoView = { n: 8, fresh: 0, rate: 80, heat: { p2p: 0, hub: 0, bus: 0 }, failT: null, focus: null, esb: null, summary: null }
  private builtN = -1
  private builtFresh = -1
  private raf = 0
  private t0 = performance.now()
  private last = performance.now()
  private mx = 0
  private my = 0
  private disposed = false
  private tmp = new THREE.Object3D()
  private th: Theme
  private kit: Kit
  private fixed: Kit
  private esbKit: Kit
  private esbGroup = new THREE.Group()
  private sum: SummaryScene
  private esb: Record<string, EsbActor> = {}
  private esbDots: THREE.Mesh[] = []
  private esbLabels: THREE.Sprite[] = []
  private camBase = { y: 24, z: 22 }
  private gov: Governor
  private cp = new THREE.Vector3(Number.NaN, 0, 0)
  private orbitOn = false
  private orbitA = 0
  private look = new THREE.Vector3(0, 0, 0)

  constructor(private canvas: HTMLCanvasElement, theme: 'dark' | 'light') {
    this.th = THEMES[theme]
    const dark = this.th.dark
    this.kit = new Kit(this.th)
    this.fixed = new Kit(this.th)
    this.esbKit = new Kit(this.th)
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setClearColor(0x000000, 0)
    this.gov = new Governor(Math.min(weakDevice() ? 1.25 : 1.5, window.devicePixelRatio || 1))
    this.renderer.setPixelRatio(this.gov.pr)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = dark ? 1.25 : 1
    this.scene.add(new THREE.HemisphereLight(dark ? 0xb4cbe6 : 0xffffff, dark ? 0x26354a : 0xb9c5d1, dark ? 1.4 : 1.1))
    const d = new THREE.DirectionalLight(0xffffff, dark ? 2 : 1.8)
    d.position.set(10, 24, 14)
    d.castShadow = true
    d.shadow.mapSize.set(2048, 2048)
    const sc = d.shadow.camera
    sc.left = -34
    sc.right = 34
    sc.top = 22
    sc.bottom = -22
    sc.near = 1
    sc.far = 70
    d.shadow.bias = -0.0005
    this.scene.add(d)
    this.dots = {} as Record<TopoKind, THREE.InstancedMesh>
    for (const k of KINDS) {
      const g = new THREE.Group()
      g.position.x = X[k]
      this.scene.add(g)
      const disc = new THREE.Mesh(
        this.fixed.g(new THREE.CylinderGeometry(R + 2.2, R + 2.2, 0.25, 72)),
        this.fixed.m(dark ? 0x1b2a3b : 0xdfe8f1, { rough: 0.85, metal: 0 }),
      )
      disc.position.y = -0.7
      disc.receiveShadow = true
      g.add(disc)
      const ring = new THREE.Mesh(this.fixed.g(new THREE.TorusGeometry(R + 2.2, 0.07, 8, 96)), this.fixed.b(COL[k], 1))
      ring.rotation.x = Math.PI / 2
      ring.position.y = -0.55
      g.add(ring)
      const lab = textSprite(this.fixed, NAME[k], undefined, `#${COL[k].toString(16).padStart(6, '0')}`, this.th.labelBg, this.th.labelSub, 0.95)
      lab.position.set(0, 0.3, R + 3.9)
      g.add(lab)
      const im = new THREE.InstancedMesh(this.fixed.g(new THREE.SphereGeometry(0.2, 10, 10)), this.fixed.b(0xffffff, 1), MAXP)
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3), 3)
      im.count = 0
      im.frustumCulled = false
      g.add(im)
      this.dots[k] = im
      this.islands[k] = { group: g, nodes: [], center: [], links: null, pk: [] }
    }
    this.sum = new SummaryScene(this.th)
    this.scene.add(this.sum.group)
    this.buildEsb()
    this.scene.add(this.esbGroup)
    this.esbGroup.visible = false
    this.camera.position.set(0, 22, 20)
    this.camera.lookAt(0, 0, 0)
    canvas.addEventListener('pointermove', this.onMove)
    this.resize()
    this.loop()
  }

  private onMove = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect()
    this.mx = ((e.clientX - r.left) / r.width - 0.5) * 2
    this.my = ((e.clientY - r.top) / r.height - 0.5) * 2
  }

  set(v: TopoView) {
    const nChanged = v.n !== this.view.n || v.fresh !== this.view.fresh
    this.view = v
    this.sum.set(v.summary)
    if (nChanged || this.builtN < 0) this.rebuild()
  }

  setOrbit(on: boolean) {
    this.orbitOn = on
  }

  resize() {
    const w = this.canvas.clientWidth || 800
    const h = this.canvas.clientHeight || 420
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    const need = 50 / (w / h)
    this.camBase = { y: Math.max(24, need * 1.0), z: Math.max(22, need * 0.9) }
    this.camera.updateProjectionMatrix()
  }

  private clear(isl: Island) {
    for (const b of [...isl.nodes, ...isl.center]) isl.group.remove(b.group)
    if (isl.links) {
      isl.group.remove(isl.links)
    }
    isl.nodes = []
    isl.center = []
    isl.links = null
  }

  private model(model: ActorDef['model'], x: number, z: number, scale: number, color: number, yaw = 0): Built {
    const b = buildModel({ id: 'n', model, at: [x, 0, z], label: '', scale, color, yaw }, this.kit)
    b.group.userData.s = scale
    return b
  }

  private rebuild() {
    const { n, fresh } = this.view
    this.builtN = n
    this.builtFresh = fresh
    for (const k of KINDS) this.clear(this.islands[k])
    this.kit.disposeAll()
    this.kit = new Kit(this.th)
    for (const k of KINDS) {
      const isl = this.islands[k]
      const linkGroup = new THREE.Group()
      const detail: 0 | 1 = n > 7 ? 0 : 1
      const push = (a: THREE.Vector3, b: THREE.Vector3, fr: boolean, op = 1) => {
        const len = a.distanceTo(b)
        const mid = a.clone().lerp(b, 0.5)
        mid.y = Math.max(0.1, mid.y - Math.min(0.18, len * 0.03))
        const q1 = a.clone().lerp(b, 0.25)
        q1.y = Math.max(0.1, q1.y - 0.03)
        const q3 = a.clone().lerp(b, 0.75)
        q3.y = Math.max(0.1, q3.y - 0.03)
        const curve = new THREE.CatmullRomCurve3([a, q1, mid, q3, b])
        const jacket = fr ? JACKETS[5] : k === 'p2p' ? JACKETS[4] : k === 'hub' ? JACKETS[3] : JACKETS[op < 0.85 ? 1 : 0]
        const rig = buildCable(this.kit, curve, { jacket, radius: k === 'bus' && op >= 0.85 ? 0.055 : 0.04, detail, segs: 28, led: fr ? 0xffb020 : 0x35e07a })
        linkGroup.add(rig.group)
      }
      const isFresh = (i: number) => i >= n - fresh
      const pos = Array.from({ length: n }, (_, i) => ang(i, n))
      for (let i = 0; i < n; i++) {
        const yaw = Math.atan2(-pos[i].x, -pos[i].z)
        const b = this.model(i % 3 === 2 ? 'server' : 'client', pos[i].x, pos[i].z, i % 3 === 2 ? 0.45 : 0.5, COL[k], yaw)
        isl.group.add(b.group)
        isl.nodes.push(b)
      }
      if (k === 'p2p') {
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) push(pos[i].clone().setY(0.35), pos[j].clone().setY(0.35), isFresh(i) || isFresh(j), 0.55)
      } else if (k === 'hub') {
        const h = this.model('router', 0, 0, 1.5, COL.hub)
        isl.group.add(h.group)
        isl.center.push(h)
        for (let i = 0; i < n; i++) push(pos[i].clone().setY(0.35), new THREE.Vector3(0, 0.35, 0), isFresh(i), 0.8)
      } else {
        const bp = [0, 1, 2].map((i) => ang(i, 3).multiplyScalar(0.42))
        bp.forEach((p) => {
          const b = this.model('orb', p.x, p.z, 0.55, COL.bus)
          isl.group.add(b.group)
          isl.center.push(b)
        })
        for (let i = 0; i < 3; i++) push(bp[i].clone().setY(0.35), bp[(i + 1) % 3].clone().setY(0.35), false, 0.9)
        for (let i = 0; i < n; i++) push(pos[i].clone().setY(0.35), bp[i % 3].clone().setY(0.35), isFresh(i), 0.8)
      }
      isl.links = linkGroup
      isl.group.add(linkGroup)
      isl.pk = []
    }
  }

  private esbAct(id: string, model: ActorDef['model'], at: [number, number, number], label: string, o: Partial<ActorDef> = {}) {
    const def: ActorDef = { id, model, at, label, ...o }
    const b = buildModel(def, this.esbKit)
    this.esbGroup.add(b.group)
    const dd = def.d ?? 2
    const lab = textSprite(this.esbKit, label, def.sub, this.th.labelInk, this.th.labelBg, this.th.labelSub, 0.85)
    const front = model === 'layer'
    lab.position.set(at[0] + (front ? (def.w ?? 4) / 2 + 2.3 : 0), at[1] + (front ? 0.2 : b.top + 0.75 + (def.sub ? 0.25 : 0)), at[2] + (front ? 0 : 0) + (front ? 0 : 0) * dd)
    this.esbGroup.add(lab)
    this.esbLabels.push(lab)
    this.esb[id] = { b, def }
  }

  private buildEsb() {
    const A = this.esbAct.bind(this)
    A('src', 'client', [-13, 0, 0], 'پرداخت', { sub: 'API · JSON', scale: 0.8, color: 0x4aa8ff, yaw: Math.PI / 2 })
    A('sec', 'layer', [-3, 0.8, 0], 'امنیت و احراز هویت', { w: 5, d: 5, h: 0.3, color: 0xff7a59 })
    A('trf', 'layer', [-3, 2.6, 0], 'تبدیل قالب', { w: 5, d: 5, h: 0.3, color: 0xffb020 })
    A('rte', 'layer', [-3, 4.4, 0], 'مسیریابی پیام', { w: 5, d: 5, h: 0.3, color: 0x38e1c6 })
    A('d1', 'db', [11, 0, -7.5], 'انبار', { sub: 'Oracle قدیمی', scale: 0.7, color: 0xff4d5e })
    A('d2', 'cloud', [11, 0, -2.5], 'SMS ابری', { scale: 0.8 })
    A('d3', 'server', [11, 0, 2.5], 'فاکتور', { sub: 'SAP', scale: 0.75 })
    A('d4', 'building', [11, 0, 7.5], 'اعلان بسته‌بندی', { scale: 0.6, color: 0x4be08a })
    A('q', 'queue', [6.5, 0, -9], 'صف Persist', { scale: 0.8 })
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(this.esbKit.g(new THREE.SphereGeometry(0.3, 16, 12)), new THREE.MeshBasicMaterial({ color: 0x4aa8ff }))
      m.visible = false
      this.esbGroup.add(m)
      this.esbDots.push(m)
    }
  }

  private route(k: TopoKind, p: Pk, pos: THREE.Vector3[], bp: THREE.Vector3[], out: THREE.Vector3) {
    const A = pos[p.a]
    const B = pos[p.b]
    if (k === 'p2p') return out.lerpVectors(A, B, p.u)
    const mid = k === 'hub' ? new THREE.Vector3(0, 0, 0) : bp[p.a % 3]
    if (p.u < 0.5) return out.lerpVectors(A, mid, p.u * 2)
    const mid2 = k === 'hub' ? mid : bp[p.b % 3]
    return out.lerpVectors(mid2, B, (p.u - 0.5) * 2)
  }

  private updateEsb(phase: number, t: number) {
    const st = esbStage(phase)
    const pulse = 0.6 + 0.4 * Math.sin(t * 7)
    const glow = (id: string, on: boolean, c: number) => tint(this.esb[id].b, on ? new THREE.Color(c) : null, on ? 0.5 + pulse * 0.8 : 0, on ? 0.25 : 0)
    glow('src', st === 0, 0x4aa8ff)
    glow('sec', st === 1, 0xff7a59)
    glow('trf', st === 2, 0xffb020)
    glow('rte', st === 3, 0x38e1c6)
    const delivered = st >= 4
    glow('d2', delivered && phase > 0.7, 0x4be08a)
    glow('d3', delivered && phase > 0.72, 0x4be08a)
    glow('d4', delivered && phase > 0.74, 0x4be08a)
    tint(this.esb.d1.b, delivered ? new THREE.Color(DEAD) : null, 0.5 + pulse * 0.6, delivered ? 0.55 : 0)
    glow('q', st === 5, 0xffb020)
    const v = new THREE.Vector3()
    const src = new THREE.Vector3(-11.4, 1.3, 0)
    const sec = new THREE.Vector3(-3, 1.45, 0)
    const trf = new THREE.Vector3(-3, 3.25, 0)
    const rte = new THREE.Vector3(-3, 5.05, 0)
    const dest = ['d1', 'd2', 'd3', 'd4'].map((id) => new THREE.Vector3(this.esb[id].def.at[0] - 1.6, 1.2, this.esb[id].def.at[2]))
    const q = new THREE.Vector3(6.5, 1.1, -9)
    const dots = this.esbDots
    for (const d of dots) d.visible = false
    const blue = new THREE.Color(0x4aa8ff)
    const amber = new THREE.Color(0xffb020)
    const set = (i: number, p: THREE.Vector3, c: THREE.Color, s = 1) => {
      const d = dots[i]
      d.visible = true
      d.position.copy(p)
      d.scale.setScalar(s)
      ;(d.material as THREE.MeshBasicMaterial).color.copy(c)
    }
    const seg = (a: number, b: number) => (phase - a) / (b - a)
    if (phase < 0.14) set(0, lerp3(src, sec, seg(0, 0.14), 0.8, v), blue)
    else if (phase < 0.3) set(0, lerp3(sec, trf, seg(0.14, 0.3), 0, v), blue, 1 + Math.sin(seg(0.14, 0.3) * Math.PI) * 0.3)
    else if (phase < 0.46) set(0, lerp3(trf, rte, seg(0.3, 0.46), 0, v), blue.clone().lerp(amber, seg(0.3, 0.46)))
    else if (phase < 0.58) set(0, rte, amber, 1 + Math.sin(seg(0.46, 0.58) * Math.PI * 4) * 0.2)
    else {
      const u = Math.min(1, seg(0.58, 0.8))
      for (let i = 0; i < 4; i++) {
        const stop = i === 0 ? 0.62 : 1
        const target = i === 0 ? lerp3(dest[0], q, 0, 0, new THREE.Vector3()).clone() : dest[i]
        const end = i === 0 ? q : target
        const a = lerp3(rte, end, u * stop > 1 ? 1 : u, 1.2, new THREE.Vector3())
        set(i, a, amber)
      }
      if (phase >= 0.8) {
        const b = (phase - 0.8) / 0.2
        const bounce = Math.abs(Math.sin(b * Math.PI * 3))
        const a = lerp3(q, dest[0], bounce, 0.6, new THREE.Vector3())
        for (let i = 1; i < 4; i++) dots[i].visible = false
        set(0, a, new THREE.Color(DEAD), 1)
        dots[4].visible = true
        dots[4].position.copy(q).setY(1.6)
        dots[4].scale.setScalar(0.7 + pulse * 0.2)
        ;(dots[4].material as THREE.MeshBasicMaterial).color.set(0xffb020)
      }
    }
  }

  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const npr = this.gov.tick(dt * 1000)
    if (npr !== null) {
      this.renderer.setPixelRatio(npr)
      this.resize()
    }
    const t = (now - this.t0) / 1000
    const v = this.view
    const esbOn = v.esb !== null
    const sumOn = v.summary !== null
    this.esbGroup.visible = esbOn
    for (const k of KINDS) this.islands[k].group.visible = !esbOn && !sumOn
    this.dotsVisible(!esbOn && !sumOn)
    this.sum.update(t, dt, this.mx)
    const cam = this.camera
    if (Number.isNaN(this.cp.x)) this.cp.copy(cam.position)
    this.cp.x += ((esbOn ? this.mx * 1.2 : this.mx * 4) - this.cp.x) * 0.04
    const ty = esbOn ? this.camBase.y * 0.56 : sumOn ? this.camBase.y * 0.8 : this.camBase.y
    const tz = esbOn ? this.camBase.z * 0.84 : sumOn ? this.camBase.z * 1.0 : this.camBase.z
    this.cp.y += (ty - this.cp.y) * 0.06
    this.cp.z += (tz - this.cp.z) * 0.06
    this.orbitA += ((this.orbitOn ? this.orbitA + dt * 0.16 : 0) - this.orbitA) * (this.orbitOn ? 1 : Math.min(1, dt * 2.2))
    const ca = Math.cos(this.orbitA)
    const sa = Math.sin(this.orbitA)
    cam.position.set(this.cp.x * ca + this.cp.z * sa, this.cp.y, -this.cp.x * sa + this.cp.z * ca)
    const tl = esbOn ? 2 : sumOn ? 0.6 : 0
    this.look.y += (tl - this.look.y) * 0.06
    cam.lookAt(this.look)
    if (esbOn) {
      this.updateEsb(v.esb as number, t)
      this.renderer.render(this.scene, this.camera)
      return
    }
    const failing = v.failT !== null && v.failT >= 0.4 && v.failT < 0.6
    const pulse = 0.5 + 0.5 * Math.sin(t * 6)
    for (const k of KINDS) {
      const isl = this.islands[k]
      const n = isl.nodes.length
      if (n < 2) continue
      const pos = isl.nodes.map((b) => b.group.position)
      const bp = [0, 1, 2].map((i) => ang(i, 3).multiplyScalar(0.42))
      const heat = Math.min(1, v.heat[k])
      const hc = new THREE.Color(COL[k]).lerp(new THREE.Color(DEAD), heat)
      isl.group.scale.setScalar(v.focus === null || v.focus === k ? 1 : 0.86)
      isl.group.position.y = v.focus === k ? 0.6 : 0
      const target = Math.min(MAXP, Math.max(6, Math.round(v.rate / (k === 'p2p' ? 6 : 5))))
      while (isl.pk.length < target) isl.pk.push({ a: Math.floor(Math.random() * n), b: Math.floor(Math.random() * n), u: Math.random(), v: 0.25 + Math.random() * 0.4 })
      isl.pk.length = target
      isl.center.forEach((b, i) => {
        const dead = failing && (k === 'hub' || (k === 'bus' && i === 0))
        tint(b, dead ? new THREE.Color(DEAD) : hc, dead ? 0.4 + pulse * 0.8 : 0.15 + heat * 0.9 * pulse, dead ? 0.6 : 0.3 + heat * 0.4)
        const base = b.group.userData.s as number
        const s = base * (1 + (k === 'hub' ? heat * 0.2 : heat * 0.12) * pulse)
        b.group.scale.setScalar(s)
      })
      isl.nodes.forEach((b, i) => {
        const dead = failing && k === 'p2p' && i === 0
        const fr = i >= n - v.fresh
        const base = b.group.userData.s as number
        if (dead) tint(b, new THREE.Color(DEAD), 0.5 + pulse, 0.6)
        else if (fr) tint(b, WHITE, 0.4 + pulse * 0.4, 0.2)
        else tint(b, new THREE.Color(COL[k]), 0.08, 0.12)
        b.group.scale.setScalar(dead ? base * (1 + pulse * 0.2) : fr ? base * 1.15 : base)
      })
      const im = this.dots[k]
      const col = new THREE.Color()
      const p3 = new THREE.Vector3()
      let c = 0
      for (const p of isl.pk) {
        if (p.a >= n || p.b >= n || p.a === p.b) {
          p.a = Math.floor(Math.random() * n)
          p.b = (p.a + 1) % n
        }
        p.u += dt * p.v * (k === 'p2p' ? 1.4 : 1) * (1 + heat * (k === 'hub' ? -0.6 : 0))
        if (p.u >= 1) {
          p.u = 0
          p.a = Math.floor(Math.random() * n)
          p.b = (p.a + 1 + Math.floor(Math.random() * Math.max(1, n - 1))) % n
        }
        const toDead = failing && ((k === 'p2p' && p.b === 0) || k === 'hub')
        if (toDead && p.u > 0.5) {
          col.set(DEAD)
          this.route(k, { ...p, u: 0.5 }, pos, bp, p3)
        } else {
          col.set(0xffffff)
          if (k === 'bus' && failing && p.a % 3 === 0) col.set(0x9ff7e6)
          this.route(k, p, pos, bp, p3)
        }
        this.tmp.position.copy(p3)
        this.tmp.position.y += 0.4
        this.tmp.scale.setScalar(toDead && p.u > 0.5 ? 1.3 : 1)
        this.tmp.updateMatrix()
        im.setMatrixAt(c, this.tmp.matrix)
        im.setColorAt(c, col)
        c++
      }
      im.count = c
      im.instanceMatrix.needsUpdate = true
      if (im.instanceColor) im.instanceColor.needsUpdate = true
    }
    this.renderer.render(this.scene, this.camera)
  }

  private dotsVisible(v: boolean) {
    for (const k of KINDS) this.dots[k].visible = v
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.canvas.removeEventListener('pointermove', this.onMove)
    for (const k of KINDS) this.clear(this.islands[k])
    this.kit.disposeAll()
    this.fixed.disposeAll()
    this.esbKit.disposeAll()
    this.sum.dispose()
    this.renderer.dispose()
  }
}
