import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { World } from './world'
import type { GPUKit, Fx, Post } from './gpu'
import { Fx3D } from './fx'
import { buildCues, cuesBetween, type Cue } from './cues'
import type { Sound } from './sound'
import type { EdgeDef, Graph, Hop, RunResult, Sample } from '../engine/types'
import { buildNode, KIND_COLOR, type Ctx, type NodeVis } from './devices'
import { GlPost } from './glpost'
import { buildCable, JACKETS } from './cable'
import { Kit, makeTag, THEMES, type Theme } from './kit'
import {
  ACK_COLOR,
  NACK_COLOR,
  NODE_R,
  activeHops,
  bezier,
  bezierTangent,
  buildHopIndex,
  clamp,
  edgeControl,
  ease,
  fmtColor,
  followPoint,
  hopProgress,
  lostFraction,
  sampleIndex,
  trimEndpoints,
  worldPos,
  type HopIndex,
  type V3,
} from './math'

export type ViewName = 'overview' | 'top' | 'follow' | 'node' | 'smart'
export type SmartStyle = 'close' | 'mid' | 'wide'

const CUE_W: Record<string, number> = { down: 5, lost: 4, dlq: 4, refused: 3, retry: 2.2, dup: 2, nack: 2, up: 2.2, deliver: 0.7, ack: 0.3 }
const SMART_D: Record<SmartStyle, number> = { close: 9, mid: 15, wide: 24 }
export type Quality = 'high' | 'mid' | 'low' | 'auto'
type Tier = 0 | 1 | 2

interface Curve {
  a: V3
  c: V3
  b: V3
}

interface Tween {
  t0: number
  dur: number
  p0: THREE.Vector3
  p1: THREE.Vector3
  l0: THREE.Vector3
  l1: THREE.Vector3
}

interface NodeRt {
  vis: NodeVis
  ctx: Ctx
  pos: V3
}

const MAX_MSG = 1600
const MAX_DOT = 900
const MAX_BURST = 300
const TIER_NAME: Record<Tier, 'low' | 'mid' | 'high'> = { 0: 'low', 1: 'mid', 2: 'high' }
const TIER_PR = [0.8, 1.1, 1.6]

const EDGE_VERT = `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const EDGE_FRAG = `
uniform vec3 uColor;
uniform float uTime;
uniform float uFire;
uniform float uWarn;
uniform float uLen;
uniform float uDark;
varying vec2 vUv;
void main(){
  float s = vUv.x * uLen;
  float flow = 0.5 + 0.5 * smoothstep(0.0, 1.0, fract(s * 0.5 - uTime * 0.7));
  float dash = step(0.5, fract(s * 1.3 - uTime * 1.1));
  vec3 c = mix(uColor, vec3(1.0, 0.32, 0.2), uWarn * 0.6);
  float a = uFire > 0.5 ? (0.12 + 0.8 * dash) : (0.5 + 0.35 * flow);
  float k = uDark > 0.5 ? (0.8 + 0.5 * flow) : (0.65 + 0.2 * flow);
  gl_FragColor = vec4(c * k, a);
}`

export class Scene3D {
  private canvas: HTMLCanvasElement
  private renderer: THREE.WebGLRenderer
  private gpu: GPUKit | null
  private post: Post | null = null
  private glPost: GlPost | null = null
  private fx: Fx = { ao: true, bloom: true, blur: true }
  private settle = 0
  private fx3d: Fx3D
  private cues: Cue[] = []
  private sound: Sound | null = null
  private humAcc = 0
  private cinema = false
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls
  private theme: 'dark' | 'light'
  private th: Theme
  private kit: Kit
  private graphGroup = new THREE.Group()
  private graph: Graph = { nodes: [], edges: [] }
  private sig = ''
  private nodes = new Map<string, NodeRt>()
  private edgeCurves = new Map<string, Curve>()
  private arcCache = new Map<string, Curve>()
  private edgeMats: THREE.Material[] = []
  private uTime = { value: 0 }
  private world: World
  private msgMesh: THREE.InstancedMesh
  private dotMesh: THREE.InstancedMesh
  private burstMesh: THREE.InstancedMesh
  private result: RunResult | null = null
  private idx: HopIndex = { sorted: [], maxDur: 0 }
  private samples: Sample[] = []
  private followHops: Hop[] = []
  private followKey: string | null = null
  private t = 0
  private playing = false
  private animT = 0
  private dirty = true
  private view: ViewName = 'smart'
  private smartStyle: SmartStyle = 'mid'
  private smartHold = 0
  private smartTarget = new THREE.Vector3()
  private smartDist = 15
  private smartAz = 0.9
  private smartInit = false
  private smartInfo = ''
  private focusId: string | null = null
  private picked: string | null = null
  private hover: string | null = null
  private hl = new Set<string>()
  private pickCb: (id: string | null) => void = () => {}
  private ctxCb: (lost: boolean) => void = () => {}
  private tween: Tween | null = null
  private raf = 0
  private last = 0
  private lastRender = 0
  private fpsAcc = 0
  private fpsFrames = 0
  private fps = 60
  private lowWindows = 0
  private qualityMode: Quality = 'auto'
  private tier: Tier = 2
  private lost = false
  private disposed = false
  private downPos = { x: 0, y: 0 }
  private ray = new THREE.Raycaster()
  private followPos = new THREE.Vector3()
  private followOn = false
  private tmpObj = new THREE.Object3D()
  private tmpCol = new THREE.Color()
  private firstGraph = true

  static async create(canvas: HTMLCanvasElement, theme: 'dark' | 'light', useGPU: boolean): Promise<Scene3D> {
    if (useGPU) {
      const g = await import('./gpu')
      const kit = await g.createGPU(canvas)
      if (kit) return new Scene3D(canvas, theme, kit)
      throw new Error('GPU_UNAVAILABLE')
    }
    return new Scene3D(canvas, theme, null)
  }

  get isGPU(): boolean {
    return !!this.gpu
  }

  setFx(fx: Fx) {
    this.fx = { ...fx }
    this.post?.set(this.fx)
    this.settle = 60
    this.dirty = true
  }

  private constructor(canvas: HTMLCanvasElement, theme: 'dark' | 'light', gpu: GPUKit | null) {
    this.gpu = gpu
    this.canvas = canvas
    this.theme = theme
    this.th = THEMES[theme]
    this.kit = new Kit(this.th)
    this.renderer = (gpu ? gpu.renderer : new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })) as unknown as THREE.WebGLRenderer
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, TIER_PR[2]))
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400)
    this.camera.position.set(0, 26, 34)
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.maxPolarAngle = Math.PI / 2.03
    this.controls.minDistance = 5
    this.controls.maxDistance = 140
    this.controls.screenSpacePanning = false
    this.controls.addEventListener('start', this.onControlStart)
    this.controls.addEventListener('change', this.onControlChange)

    this.scene.background = null
    this.scene.fog = new THREE.Fog(0xcfe0ee, 90, 260)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.95
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.world = new World(this.scene, gpu ? null : this.renderer, (e) => {
      this.renderer.toneMappingExposure = e
    })
    this.world.setHour(theme === 'dark' ? 21.5 : 13)
    this.scene.add(this.graphGroup)

    const env = new THREE.BoxGeometry(0.46, 0.07, 0.62)
    this.msgMesh = new THREE.InstancedMesh(env, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_MSG)
    this.msgMesh.count = 0
    this.msgMesh.frustumCulled = false
    this.msgMesh.setColorAt(0, new THREE.Color(0xffffff))
    this.scene.add(this.msgMesh)
    this.dotMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_DOT)
    this.dotMesh.count = 0
    this.dotMesh.frustumCulled = false
    this.dotMesh.setColorAt(0, new THREE.Color(0xffffff))
    this.scene.add(this.dotMesh)
    this.burstMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xff8a4d, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
      MAX_BURST,
    )
    this.burstMesh.count = 0
    this.burstMesh.frustumCulled = false
    this.scene.add(this.burstMesh)
    this.fx3d = new Fx3D(this.scene)

    canvas.addEventListener('webglcontextlost', this.onLost)
    canvas.addEventListener('webglcontextrestored', this.onRestored)
    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointerup', this.onUp)
    canvas.addEventListener('pointermove', this.onMove)
    canvas.addEventListener('pointerleave', this.onLeave)

    if (gpu) {
      void import('./gpu').then((m) => {
        if (this.disposed) return
        this.post = new m.Post(gpu.renderer, this.scene, this.camera)
        this.post.set(this.fx)
        this.dirty = true
      })
    }
    if (!gpu) this.glPost = new GlPost(this.renderer, this.scene, this.camera, { strength: 0.32, radius: 0.5, threshold: 1.0, ao: { radius: 1.2, intensity: 0.8 } })
    this.resize()
    this.applyTier(2)
    this.raf = requestAnimationFrame(this.loop)
  }

  private onControlStart = () => {
    this.tween = null
    this.followOn = false
    this.smartHold = performance.now() + 5000
    this.dirty = true
  }

  private onControlChange = () => {
    this.dirty = true
  }

  private onLost = (e: Event) => {
    e.preventDefault()
    this.lost = true
    cancelAnimationFrame(this.raf)
    this.ctxCb(true)
  }

  private onRestored = () => {
    this.lost = false
    this.dirty = true
    this.last = 0
    this.raf = requestAnimationFrame(this.loop)
    this.ctxCb(false)
  }

  private onDown = (e: PointerEvent) => {
    this.downPos = { x: e.clientX, y: e.clientY }
  }

  private onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 5) return
    const id = this.hit(e)
    this.picked = id
    this.dirty = true
    this.pickCb(id)
  }

  private onMove = (e: PointerEvent) => {
    if (e.buttons) return
    const id = this.hit(e)
    if (id !== this.hover) {
      this.hover = id
      this.canvas.style.cursor = id ? 'pointer' : 'grab'
      this.dirty = true
    }
  }

  private onLeave = () => {
    if (this.hover) {
      this.hover = null
      this.dirty = true
    }
  }

  private hit(e: PointerEvent): string | null {
    const r = this.canvas.getBoundingClientRect()
    const m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    this.ray.setFromCamera(m, this.camera)
    const picks: THREE.Object3D[] = []
    this.nodes.forEach((n) => picks.push(n.vis.pick))
    const hits = this.ray.intersectObjects(picks, false)
    return hits.length ? (hits[0].object.userData.nodeId as string) : null
  }

  onPick(cb: (id: string | null) => void) {
    this.pickCb = cb
  }

  onContext(cb: (lost: boolean) => void) {
    this.ctxCb = cb
  }

  highlight(ids: string[]) {
    this.hl = new Set(ids)
    this.dirty = true
  }

  resize() {
    const w = Math.max(2, this.canvas.clientWidth || this.canvas.parentElement?.clientWidth || 800)
    const h = Math.max(2, this.canvas.clientHeight || this.canvas.parentElement?.clientHeight || 500)
    this.renderer.setSize(w, h, false)
    this.glPost?.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.dirty = true
  }

  setTheme(theme: 'dark' | 'light') {
    if (theme === this.theme) return
    this.theme = theme
    this.th = THEMES[theme]
    this.world.setHour(theme === 'dark' ? 21.5 : 13)
    this.rebuild()
    this.dirty = true
  }

  setHour(h: number) {
    this.world.setHour(h)
    this.settle = 20
    this.dirty = true
  }

  setRain(on: boolean) {
    this.world.setRain(on)
    this.settle = 20
    this.dirty = true
  }

  getHour(): number {
    return this.world.hour
  }

  setQuality(q: Quality) {
    this.qualityMode = q
    this.lowWindows = 0
    if (q === 'high') this.applyTier(2)
    else if (q === 'mid') this.applyTier(1)
    else if (q === 'low') this.applyTier(0)
    else this.applyTier(2)
  }

  private applyTier(t: Tier) {
    this.fx3d?.setQuality(t === 2 ? 1 : t === 1 ? 0.6 : 0.3)
    this.tier = t
    this.glPost?.setAO(t === 2)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, TIER_PR[t]))
    this.renderer.setSize(this.canvas.clientWidth || 800, this.canvas.clientHeight || 500, false)
    this.world.setShadows(t === 2 ? 2048 : t === 1 ? 1024 : 512, t > 0)
    this.dirty = true
  }

  getStats(): { fps: number; quality: 'high' | 'mid' | 'low' } {
    return { fps: this.fps, quality: TIER_NAME[this.tier] }
  }

  private structSig(g: Graph): string {
    return JSON.stringify([
      g.nodes.map((n) => [n.id, n.kind, n.label, Math.round(n.x), Math.round(n.y), n.cfg.durable, n.cfg.c]),
      g.edges.map((e) => [e.id, e.from, e.to, e.mode, e.loss, e.when]),
    ])
  }

  setGraph(g: Graph) {
    const s = this.structSig(g)
    this.graph = g
    if (s === this.sig) return
    this.sig = s
    this.rebuild()
  }

  private clearGraph() {
    this.graphGroup.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.LineSegments) {
        const m = (o as THREE.Mesh).material
        void m
      }
    })
    this.graphGroup.clear()
    this.kit.disposeAll()
    this.nodes.clear()
    this.edgeCurves.clear()
    this.arcCache.clear()
    this.edgeMats = []
  }

  private rebuild() {
    this.clearGraph()
    this.kit = new Kit(this.th)
    const g = this.graph
    for (const n of g.nodes) {
      const vis = buildNode(n, this.kit, 2)
      const p = worldPos(n.x, n.y)
      vis.group.position.set(p.x, 0, p.z)
      vis.group.scale.setScalar(1.3)
      this.graphGroup.add(vis.group)
      this.nodes.set(n.id, {
        vis,
        pos: p,
        ctx: { depth: 0, busy: 0, down: 0, breaker: 0, act: 0, util: 0, t: 0, dt: 0.016, mark: 0, night: this.world.night },
      })
    }
    this.world.setLayout([...this.nodes.values()].map((n) => ({ x: n.pos.x, z: n.pos.z })))
    const roads: { ax: number; az: number; bx: number; bz: number }[] = []
    for (const e of g.edges) {
      const A = this.nodes.get(e.from)
      const B = this.nodes.get(e.to)
      if (A && B) roads.push({ ax: A.pos.x, az: A.pos.z, bx: B.pos.x, bz: B.pos.z })
    }
    this.world.setRoads(roads, this.tier)
    const groups = new Map<string, EdgeDef[]>()
    for (const e of g.edges) {
      const k = e.from < e.to ? `${e.from}|${e.to}` : `${e.to}|${e.from}`
      const l = groups.get(k) ?? []
      l.push(e)
      groups.set(k, l)
    }
    for (const list of groups.values()) {
      list.forEach((e, i) => {
        const A = this.nodes.get(e.from)
        const B = this.nodes.get(e.to)
        if (!A || !B) return
        const n = list.length
        const sign = e.from < e.to ? 1 : -1
        const lat = n === 1 ? 0 : (i - (n - 1) / 2) * 1.5 * sign
        const [a, b] = trimEndpoints(A.pos, B.pos, NODE_R)
        const c = edgeControl(a, b, 0.9, lat)
        const cur = { a, c, b }
        this.edgeCurves.set(`${e.from}>${e.to}`, cur)
        this.addEdgeVisual(e, cur)
      })
    }
    if (this.firstGraph && g.nodes.length) {
      this.firstGraph = false
      const f = this.fitView('overview')
      this.camera.position.copy(f.p)
      this.controls.target.copy(f.l)
      this.controls.update()
    }
    this.dirty = true
  }

  private addEdgeVisual(e: EdgeDef, cur: Curve) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(cur.a.x, cur.a.y, cur.a.z),
      new THREE.Vector3(cur.c.x, cur.c.y, cur.c.z),
      new THREE.Vector3(cur.b.x, cur.b.y, cur.b.z),
    )
    const color = new THREE.Color(this.th.dark ? 0x7fd7ff : 0x2a7fb8)
    const mat: THREE.Material = this.gpu
      ? this.gpu.edge({ color: color.getHex(), fire: e.mode === 'fire', warn: e.loss > 0 ? Math.min(1, e.loss * 8 + 0.25) : 0, len: curve.getLength(), dark: this.th.dark })
      : new THREE.ShaderMaterial({
      vertexShader: EDGE_VERT,
      fragmentShader: EDGE_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: color },
        uTime: this.uTime,
        uFire: { value: e.mode === 'fire' ? 1 : 0 },
        uWarn: { value: e.loss > 0 ? Math.min(1, e.loss * 8 + 0.25) : 0 },
        uLen: { value: curve.getLength() },
        uDark: { value: this.th.dark ? 1 : 0 },
      },
    })
    this.kit.list.push(mat)
    this.edgeMats.push(mat)
    let h = 0
    for (let i = 0; i < e.id.length; i++) h = (h * 31 + e.id.charCodeAt(i)) >>> 0
    const jacket = e.loss > 0 ? JACKETS[5] : e.mode === 'fire' ? JACKETS[2] : JACKETS[h % 2]
    const rig = buildCable(this.kit, curve, { jacket, radius: 0.15, detail: 2, label: 'LNK-' + e.id.slice(0, 6).toUpperCase(), tracer: mat, poles: true, led: e.loss > 0 ? 0xffb020 : 0x35e07a })
    this.graphGroup.add(rig.group)

    const mid = bezier(cur.a, cur.c, cur.b, 0.55)
    const tan = bezierTangent(cur.a, cur.c, cur.b, 0.55)
    const cone = new THREE.Mesh(
      this.kit.g(new THREE.ConeGeometry(0.26, 0.58, 8)),
      this.kit.b(e.loss > 0 ? 0xff7a4d : e.mode === 'fire' ? 0xffb020 : this.th.dark ? 0x9fe3ff : 0x2a7fb8),
    )
    cone.position.set(mid.x, mid.y, mid.z)
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(tan.x, tan.y, tan.z))
    this.graphGroup.add(cone)

    const parts: string[] = []
    if (e.when) parts.push(e.when)
    if (e.loss > 0) parts.push(`loss ${(e.loss * 100).toFixed(e.loss < 0.1 ? 1 : 0)}%`)
    if (parts.length) {
      const tag = makeTag(this.kit, parts.join(' · '), e.loss > 0 ? '#ff7a4d' : '#ffd166')
      const m2 = bezier(cur.a, cur.c, cur.b, 0.5)
      tag.position.set(m2.x, m2.y + 0.7, m2.z)
      tag.scale.set(2.2, 0.55, 1)
      this.graphGroup.add(tag)
    }
  }

  private arc(from: string, to: string, ack: boolean): Curve | null {
    const k = `${from}>${to}|${ack ? 1 : 0}`
    const c = this.arcCache.get(k)
    if (c) return c
    const A = this.nodes.get(from)
    const B = this.nodes.get(to)
    if (!A || !B) return null
    const [a, b] = trimEndpoints(A.pos, B.pos, NODE_R)
    const cur = { a, b, c: edgeControl(a, b, ack ? 2.6 : 1.3, ack ? 0.7 : 0.4) }
    this.arcCache.set(k, cur)
    return cur
  }

  private hopCurve(h: Hop): Curve | null {
    if (h.kind === 'msg') return this.edgeCurves.get(`${h.from}>${h.to}`) ?? this.arc(h.from, h.to, false)
    return this.arc(h.from, h.to, true)
  }

  private nodeAnchor(id: string): V3 | null {
    const n = this.nodes.get(id)
    return n ? { x: n.pos.x, y: 1.4, z: n.pos.z } : null
  }

  setResult(r: RunResult | null) {
    this.result = r
    this.idx = r ? buildHopIndex(r.hops) : { sorted: [], maxDur: 0 }
    this.samples = r ? r.samples : []
    this.cues = r ? buildCues(r) : []
    this.fx3d.reset()
    this.follow(this.followKey)
    this.dirty = true
  }

  setSound(s: Sound | null) {
    this.sound?.silence()
    this.sound = s
  }

  private orbit = false

  setOrbit(on: boolean) {
    this.orbit = on
    this.controls.autoRotate = on || this.cinema
    this.controls.autoRotateSpeed = 0.7
    this.dirty = true
  }

  setCinema(on: boolean) {
    this.cinema = on
    this.controls.autoRotate = on || this.orbit
    this.controls.autoRotateSpeed = 0.9
    this.dirty = true
  }

  private emit(c: Cue) {
    const p = this.nodeAnchor(c.node)
    if (!p) return
    const f = this.fx3d
    this.sound?.cue(c.kind, p)
    switch (c.kind) {
      case 'deliver':
        f.burst(p, 0x7dffd2, 5, 0.7, 2.5, 0.8)
        break
      case 'lost':
        f.burst(p, 0xff4d5e, 26, 1.5, 4, 1.1)
        f.ring(p, 0xff4d5e, 2.2, 0.8)
        break
      case 'dup':
        f.burst(p, 0xffd23f, 12, 1, 2.5, 1)
        f.ring(p, 0xffd23f, 1.8, 0.7)
        break
      case 'refused':
        f.burst(p, 0xff9a3d, 12, 1.1, 3, 1)
        break
      case 'down':
        f.burst(p, 0xff4d5e, 46, 2, 3.5, 1.3)
        f.ring(p, 0xff4d5e, 5, 1.3)
        break
      case 'up':
        f.burst(p, 0x2ee59d, 30, 1.4, 2.5, 1.1)
        f.ring(p, 0x2ee59d, 4, 1.1)
        break
      case 'dlq':
        f.burst(p, 0xb58cff, 20, 1.2, 2, 1.1)
        f.ring(p, 0xb58cff, 3, 1)
        break
      case 'retry':
        f.burst(p, 0x38bdf8, 6, 0.8, 1.5, 0.8)
        break
      default:
        break
    }
  }

  setTime(tMs: number, playing: boolean) {
    if (playing && tMs > this.t && tMs - this.t < 800) {
      for (const c of cuesBetween(this.cues, this.t, tMs)) this.emit(c)
    }
    this.t = tMs
    this.playing = playing
    this.dirty = true
  }

  follow(key: string | null) {
    this.followKey = key
    this.followHops = key ? this.idx.sorted.filter((h) => h.key === key && h.kind === 'msg') : []
    if (this.view === 'follow') this.startFollow()
    this.dirty = true
  }

  private startFollow() {
    const p = this.followPointAt(this.t)
    this.followOn = !!p
    if (!p) return
    const target = new THREE.Vector3(p.x, p.y, p.z)
    this.followPos.copy(target)
    this.startTween(target.clone().add(new THREE.Vector3(0, 5.5, 9)), target, 0.8)
  }

  private followPointAt(t: number): V3 | null {
    return followPoint(
      this.followHops,
      t,
      (id) => this.nodeAnchor(id),
      (h, u) => {
        const c = this.hopCurve(h)
        return c ? bezier(c.a, c.c, c.b, h.status === 'lost' ? lostFraction(u) : u) : null
      },
    )
  }

  private fitView(v: 'overview' | 'top'): { p: THREE.Vector3; l: THREE.Vector3 } {
    let minX = Infinity
    let maxX = -Infinity
    let minZ = Infinity
    let maxZ = -Infinity
    this.nodes.forEach((n) => {
      minX = Math.min(minX, n.pos.x)
      maxX = Math.max(maxX, n.pos.x)
      minZ = Math.min(minZ, n.pos.z)
      maxZ = Math.max(maxZ, n.pos.z)
    })
    if (!isFinite(minX)) {
      minX = -10
      maxX = 10
      minZ = -6
      maxZ = 6
    }
    const w = maxX - minX + 7
    const d = maxZ - minZ + 7
    const half = Math.tan((this.camera.fov * Math.PI) / 360)
    const dist = Math.max(w / this.camera.aspect, d * 1.35) / (2 * half) + 1
    const cx = (minX + maxX) / 2
    const cz = (minZ + maxZ) / 2
    const l = new THREE.Vector3(cx, 0.6, cz)
    if (v === 'top') return { p: new THREE.Vector3(cx, dist * 1.02, cz + 0.01), l }
    const dir = new THREE.Vector3(0, 0.74, 0.67).normalize()
    return { p: l.clone().add(dir.multiplyScalar(dist)), l }
  }

  private startTween(p: THREE.Vector3, l: THREE.Vector3, dur: number) {
    this.tween = {
      t0: performance.now(),
      dur: dur * 1000,
      p0: this.camera.position.clone(),
      p1: p,
      l0: this.controls.target.clone(),
      l1: l,
    }
    this.dirty = true
  }

  setSmartStyle(s: SmartStyle) {
    this.smartStyle = s
    this.smartHold = 0
    this.dirty = true
  }

  getSmartInfo(): string {
    return this.smartInfo
  }

  private directorStep(dt: number) {
    const t = this.t
    const win = cuesBetween(this.cues, t - 500, t + 1600)
    let sx = 0
    let sz = 0
    let sw = 0
    const pts: { x: number; z: number; w: number }[] = []
    let top = ''
    let topW = 0
    for (const c of win) {
      const n = this.nodes.get(c.node)
      if (!n) continue
      const dtc = c.t - t
      const fall = dtc < 0 ? Math.exp(dtc / 350) : 1 / (1 + dtc / 700)
      const w = (CUE_W[c.kind] ?? 0.5) * fall
      pts.push({ x: n.pos.x, z: n.pos.z, w })
      sx += n.pos.x * w
      sz += n.pos.z * w
      sw += w
      if (w > topW) {
        topW = w
        top = c.kind
      }
    }
    const base = this.fitView('overview')
    let tx = base.l.x
    let tz = base.l.z
    let spread = 0
    if (sw > 0.01) {
      tx = sx / sw
      tz = sz / sw
      for (const p of pts) spread = Math.max(spread, Math.hypot(p.x - tx, p.z - tz))
    } else {
      const next = this.cues.find((c) => c.t > t && this.nodes.has(c.node))
      if (next) {
        const n = this.nodes.get(next.node)!
        tx = tx * 0.4 + n.pos.x * 0.6
        tz = tz * 0.4 + n.pos.z * 0.6
      }
    }
    this.smartInfo = top
    const want = SMART_D[this.smartStyle] + Math.min(14, spread * 0.9)
    const k = 1 - Math.exp(-dt * 1.6)
    if (!this.smartInit) {
      this.smartTarget.copy(this.controls.target)
      this.smartDist = this.camera.position.distanceTo(this.controls.target)
      const off = this.camera.position.clone().sub(this.controls.target)
      this.smartAz = Math.atan2(off.x, off.z)
      this.smartInit = true
    }
    this.smartTarget.x += (tx - this.smartTarget.x) * k
    this.smartTarget.z += (tz - this.smartTarget.z) * k
    this.smartTarget.y += (1.4 - this.smartTarget.y) * k
    this.smartDist += (want - this.smartDist) * k
    this.smartAz += dt * 0.05
    const el = 0.62
    const horiz = Math.cos(el) * this.smartDist
    this.controls.target.copy(this.smartTarget)
    this.camera.position.set(this.smartTarget.x + Math.sin(this.smartAz) * horiz, this.smartTarget.y + Math.sin(el) * this.smartDist, this.smartTarget.z + Math.cos(this.smartAz) * horiz)
  }

  setView(v: ViewName) {
    this.view = v
    this.followOn = false
    this.smartInit = false
    if (v === 'smart') {
      this.smartHold = 0
      const f = this.fitView('overview')
      this.startTween(f.p, f.l, 0.9)
    } else if (v === 'overview' || v === 'top') {
      const f = this.fitView(v)
      this.startTween(f.p, f.l, 0.9)
    } else if (v === 'node') {
      if (this.focusId && this.nodes.has(this.focusId)) this.focusNode(this.focusId)
      else {
        this.view = 'overview'
        const f = this.fitView('overview')
        this.startTween(f.p, f.l, 0.9)
      }
    } else {
      this.startFollow()
    }
  }

  focusNode(id: string | null, dist = 1) {
    this.focusId = id
    const n = id ? this.nodes.get(id) : null
    if (!n) {
      if (this.view === 'node') this.setView('overview')
      return
    }
    this.view = 'node'
    this.followOn = false
    const l = new THREE.Vector3(n.pos.x, 1.6, n.pos.z)
    this.startTween(l.clone().add(new THREE.Vector3(0, 5.5 * dist, 9.5 * dist)), l, 0.9)
  }

  private loop = (now: number) => {
    if (this.disposed || this.lost) return
    this.raf = requestAnimationFrame(this.loop)
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0.016
    this.last = now
    let moved = false
    if (this.tween) {
      const u = ease((now - this.tween.t0) / this.tween.dur)
      this.camera.position.lerpVectors(this.tween.p0, this.tween.p1, u)
      this.controls.target.lerpVectors(this.tween.l0, this.tween.l1, u)
      if (u >= 1) {
        this.tween = null
        if (this.view === 'follow') this.followOn = true
      }
      moved = true
    }
    if (this.followOn && !this.tween) {
      const p = this.followPointAt(this.t)
      if (p) {
        const want = new THREE.Vector3(p.x, p.y, p.z)
        const delta = want.clone().sub(this.followPos).multiplyScalar(Math.min(1, dt * 6))
        this.followPos.add(delta)
        this.controls.target.add(delta)
        this.camera.position.add(delta)
        moved = true
      }
    }
    if (this.view === 'smart' && this.playing && !this.tween && now > this.smartHold) {
      this.directorStep(dt)
      moved = true
    }
    if (this.controls.update()) moved = true
    if (this.dirty) this.settle = this.post ? 45 : 0
    const active = this.playing || moved || this.settle > 0 || this.fx3d.active
    if (this.settle > 0) this.settle--
    if (!active && !this.dirty && now - this.lastRender < 400) return
    if (this.playing) this.animT += dt
    this.update(dt)
    if (this.post && this.post.any) this.post.render()
    else if (this.glPost) this.glPost.render()
    else this.renderer.render(this.scene, this.camera)
    this.lastRender = now
    this.dirty = false
    if (active) this.measure(dt)
  }

  private measure(dt: number) {
    this.fpsAcc += dt
    this.fpsFrames++
    if (this.fpsAcc < 0.6) return
    this.fps = this.fpsFrames / this.fpsAcc
    this.fpsAcc = 0
    this.fpsFrames = 0
    if (this.qualityMode !== 'auto') return
    if (this.fps < 22 && this.tier > 0) {
      this.lowWindows++
      if (this.lowWindows >= 4) {
        this.lowWindows = 0
        this.applyTier((this.tier - 1) as Tier)
      }
    } else this.lowWindows = 0
  }

  private update(dt: number) {
    this.uTime.value = this.animT
    if (this.gpu) this.gpu.time.value = this.animT
    const t = this.t
    const hops = this.idx.sorted.length ? activeHops(this.idx, t, 700) : []
    const act = new Map<string, number>()
    const bump = (id: string, v: number) => {
      if (v > (act.get(id) ?? 0)) act.set(id, v)
    }

    const env = this.msgMesh
    const dots = this.dotMesh
    const bursts = this.burstMesh
    const o = this.tmpObj
    const col = this.tmpCol
    let ne = 0
    let nd = 0
    let nb = 0

    const putEnv = (p: V3, tan: V3, scale: number, color: number, dy = 0) => {
      if (ne >= MAX_MSG) return
      o.position.set(p.x, p.y + 0.14 + dy, p.z)
      o.scale.set(scale, scale, scale)
      o.lookAt(p.x + tan.x, p.y + 0.14 + dy + tan.y, p.z + tan.z)
      o.updateMatrix()
      env.setMatrixAt(ne, o.matrix)
      env.setColorAt(ne, col.setHex(color))
      ne++
    }

    for (const h of hops) {
      const c = this.hopCurve(h)
      if (!c) continue
      const p = hopProgress(h, t)
      if (h.kind !== 'msg') {
        if (t < h.t0 || t > h.t1 + 60 || nd >= MAX_DOT) continue
        const q = bezier(c.a, c.c, c.b, p)
        o.position.set(q.x, q.y + 0.1, q.z)
        o.scale.setScalar(h.kind === 'ack' ? 1 : 1.25)
        o.rotation.set(0, 0, 0)
        o.updateMatrix()
        dots.setMatrixAt(nd, o.matrix)
        dots.setColorAt(nd, col.setHex(h.kind === 'ack' ? ACK_COLOR : NACK_COLOR))
        nd++
        if (p > 0.85) bump(h.to, 0.5)
        continue
      }
      const color = fmtColor(h.fmt)
      const bob = Math.sin(h.id * 1.7 + t * 0.012) * 0.04
      if (h.status === 'lost') {
        if (t < h.t0) continue
        const u = lostFraction(p)
        const q = bezier(c.a, c.c, c.b, u)
        const tan = bezierTangent(c.a, c.c, c.b, u)
        if (t <= h.t1) {
          putEnv(q, tan, 1, color, bob)
          if (p < 0.25) bump(h.from, 1 - p / 0.25)
        } else {
          const f = clamp((t - h.t1) / 600, 0, 1)
          if (f >= 1) continue
          putEnv(q, tan, 1 - f, color, -f * f * 1.6)
          for (let k = 0; k < 7 && nb < MAX_BURST; k++) {
            const a = h.id * 0.7 + k * 0.897
            const r = f * 1.1
            o.position.set(q.x + Math.cos(a) * r, q.y + 0.3 + Math.sin(f * 3.2) * 0.5 * (k % 2 ? 1 : 0.6), q.z + Math.sin(a) * r)
            o.scale.setScalar((1 - f) * 1.2)
            o.rotation.set(0, 0, 0)
            o.updateMatrix()
            bursts.setMatrixAt(nb++, o.matrix)
          }
        }
        continue
      }
      if (t < h.t0 || t > h.t1 + (h.status === 'refused' ? 300 : 60)) continue
      if (h.status === 'refused') {
        const u = Math.min(p, 1) * 0.93
        const q = bezier(c.a, c.c, c.b, u)
        const tan = bezierTangent(c.a, c.c, c.b, u)
        const pulse = t > h.t1 ? 1 + Math.sin((t - h.t1) * 0.04) * 0.25 : 1
        putEnv(q, tan, pulse, p > 0.9 ? NACK_COLOR : color, bob)
      } else {
        const q = bezier(c.a, c.c, c.b, p)
        const tan = bezierTangent(c.a, c.c, c.b, p)
        putEnv(q, tan, 1, color, bob)
        if (h.status === 'dup') {
          const u2 = clamp(p - 0.07, 0, 1)
          const q2 = bezier(c.a, c.c, c.b, u2)
          const fl = Math.sin(t * 0.05 + h.id) > -0.2 ? 0.8 : 0.35
          putEnv(q2, tan, fl, 0xffffff, bob + 0.12)
        }
      }
      if (p < 0.2) bump(h.from, 1 - p / 0.2)
      if (p > 0.8) bump(h.to, (p - 0.8) / 0.2)
    }

    env.count = ne
    env.instanceMatrix.needsUpdate = true
    if (env.instanceColor) env.instanceColor.needsUpdate = true
    dots.count = nd
    dots.instanceMatrix.needsUpdate = true
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true
    bursts.count = nb
    bursts.instanceMatrix.needsUpdate = true

    const si = sampleIndex(this.samples, t)
    const s = si >= 0 ? this.samples[si] : null
    const snap = !this.playing
    this.nodes.forEach((n, id) => {
      const c = n.ctx
      const tg = act.get(id) ?? 0
      c.act = snap ? tg : Math.max(tg, c.act - dt * 3)
      const depth = s?.depth[id] ?? 0
      const busy = s?.busy[id] ?? 0
      const down = s?.down[id] ? 1 : 0
      c.depth += (depth - c.depth) * (snap ? 1 : Math.min(1, dt * 10))
      c.busy += (busy - c.busy) * (snap ? 1 : Math.min(1, dt * 10))
      c.down = down
      c.breaker = s?.breaker[id] ?? 0
      c.t = this.animT
      c.night = this.world.night
      c.dt = this.playing ? dt : 0
      const mark = this.picked === id || this.hl.has(id) ? 2 : this.hover === id ? 1 : 0
      c.mark = mark
      n.vis.setMark(mark)
      n.vis.update(c)
    })
    this.world.update(dt)
    this.fx3d.update(dt)
    if (this.sound) {
      const fw = this.camera.getWorldDirection(new THREE.Vector3())
      this.sound.setListener(this.camera.position, fw)
      this.humAcc += dt
      if (this.humAcc > 0.25) {
        this.humAcc = 0
        const list: { id: string; pos: V3; load: number; down: boolean }[] = []
        this.nodes.forEach((n, id) => {
          if (n.vis.def.kind === 'source' && !this.playing) return
          list.push({ id, pos: { x: n.pos.x, y: 1.2, z: n.pos.z }, load: this.playing ? Math.max(n.ctx.busy, Math.min(1, n.ctx.depth / 12)) : 0, down: n.ctx.down > 0 })
        })
        this.sound.setHum(list)
      }
    }
    this.nodes.forEach((n, id) => {
      const a = this.nodeAnchor(id)
      this.fx3d.setSmoke(id, n.ctx.down > 0 && this.playing ? a : null)
    })
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    const cv = this.canvas
    cv.removeEventListener('webglcontextlost', this.onLost)
    cv.removeEventListener('webglcontextrestored', this.onRestored)
    cv.removeEventListener('pointerdown', this.onDown)
    cv.removeEventListener('pointerup', this.onUp)
    cv.removeEventListener('pointermove', this.onMove)
    cv.removeEventListener('pointerleave', this.onLeave)
    this.controls.removeEventListener('start', this.onControlStart)
    this.controls.removeEventListener('change', this.onControlChange)
    this.controls.dispose()
    this.clearGraph()
    this.world.dispose()
    for (const m of [this.msgMesh, this.dotMesh, this.burstMesh]) {
      m.geometry.dispose()
      ;(m.material as THREE.Material).dispose()
      m.dispose()
    }
    this.sound?.silence()
    this.fx3d.dispose()
    this.post?.dispose()
    this.glPost?.dispose()
    this.renderer.dispose()
    if (!this.gpu) this.renderer.forceContextLoss()
  }
}

export { KIND_COLOR }
