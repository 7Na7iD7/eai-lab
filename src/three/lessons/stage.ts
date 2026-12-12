import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GlPost } from '../glpost'
import { buildCable, JACKETS, jacketFor } from '../cable'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Kit, THEMES, type Theme } from '../kit'
import { ease } from '../math'
import { buildModel, type Built } from './models'
import { buildFloorText } from '../signage'
import { Governor, weakDevice } from '../perf'
import { buildStatusPanel, type Panel } from '../rackgear'
import { persistentActs, type Act, type ActorDef, type Lesson, type V3 } from './types'

const FONT = 'Vazirmatn, Tahoma, "Segoe UI", sans-serif'
const RED = new THREE.Color(0xff4d5e)
const GRAY = new THREE.Color(0x5a6675)
const TRAIL = 360
const MODEL_CODE: Record<string, string> = {
  client: 'CLT',
  server: 'SRV',
  db: 'DB',
  cloud: 'CLD',
  router: 'RTR',
  stub: 'STB',
  orb: 'ORB',
  socket: 'SKT',
  file: 'DOC',
  queue: 'MQ',
  building: 'BLD',
  person: 'USR',
  door: 'GW',
}

interface Meter {
  back: THREE.Mesh
  bar: THREE.Mesh
  v: number
  to: number
  color: THREE.Color
}

interface ActorRt {
  def: ActorDef
  built: Built
  label: THREE.Sprite
  tag: THREE.Sprite | null
  meter: Meter | null
  glowT: number
  panel: Panel | null
  glowC: THREE.Color
  dimmed: boolean
  failed: boolean
  hidden: boolean
  ring: number
}

interface LinkRt {
  a: string
  b: string
  mesh: THREE.Object3D
  mat: THREE.MeshBasicMaterial
  base: THREE.Color
  hot: number
  dash: boolean
}

interface PacketRt {
  obj: THREE.Object3D
  curve: THREE.CatmullRomCurve3
  label: THREE.Sprite | null
  color: THREE.Color
  t: number
  delay: number
  dur: number
  lostAt: number | null
  to: string
  mats: THREE.Material[]
  trailAcc: number
}

interface Ripple {
  mesh: THREE.Mesh
  t: number
  active: boolean
}

export function textSprite(kit: Kit, text: string, sub: string | undefined, ink: string, bg: string, subInk: string, h: number): THREE.Sprite {
  const key = `ls|${text}|${sub ?? ''}|${ink}|${bg}|${h}`
  const hit = kit.cache.get(key)
  const size = 34
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = `700 ${size}px ${FONT}`
  const w1 = probe.measureText(text).width
  probe.font = `500 ${size * 0.72}px ${FONT}`
  const w2 = sub ? probe.measureText(sub).width : 0
  const W = Math.ceil(Math.max(w1, w2) + 56)
  const H = sub ? 112 : 64
  let tex = hit
  if (!tex) {
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const c = cv.getContext('2d')!
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = bg
    c.beginPath()
    const r = 18
    c.moveTo(r, 3)
    c.arcTo(W - 3, 3, W - 3, H - 3, r)
    c.arcTo(W - 3, H - 3, 3, H - 3, r)
    c.arcTo(3, H - 3, 3, 3, r)
    c.arcTo(3, 3, W - 3, 3, r)
    c.fill()
    c.fillStyle = ink
    c.font = `700 ${size}px ${FONT}`
    c.fillText(text, W / 2, sub ? H * 0.34 : H / 2 + 2)
    if (sub) {
      c.fillStyle = subInk
      c.font = `500 ${size * 0.72}px "JetBrains Mono", ${FONT}`
      c.fillText(sub, W / 2, H * 0.72)
    }
    tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    kit.t(tex)
    kit.cache.set(key, tex)
  }
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  kit.list.push(mat)
  const s = new THREE.Sprite(mat)
  const hh = sub ? h * 1.75 : h
  s.scale.set((W / H) * hh, hh, 1)
  s.userData.bs = [(W / H) * hh, hh]
  s.renderOrder = 30
  return s
}

export class Stage {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400)
  private controls: OrbitControls
  private kit: Kit
  private fixed: Kit
  private th: Theme
  private actors = new Map<string, ActorRt>()
  private links: LinkRt[] = []
  private packets: PacketRt[] = []
  private ripples: Ripple[] = []
  private trail: THREE.InstancedMesh
  private trailAge = new Float32Array(TRAIL)
  private trailHead = 0
  private holder = new THREE.Group()
  private lesson: Lesson | null = null
  private raf = 0
  private last = performance.now()
  private time = 0
  private camA = { p: new THREE.Vector3(), l: new THREE.Vector3() }
  private camB = { p: new THREE.Vector3(), l: new THREE.Vector3() }
  private camT = 1
  private disposed = false
  private tmp = new THREE.Object3D()
  private sun: THREE.DirectionalLight
  private colTmp = new THREE.Color()
  private curCam: [V3, V3] = [[0, 12, 16], [0, 0, 0]]
  private moved = false
  private smartOn = true
  private smartDisp = new THREE.Vector3()
  private smartFocus = new THREE.Vector3()
  private gov: Governor
  private lastW = 0
  private lastH = 0
  private envTex: THREE.Texture | null = null
  private post: GlPost | null = null
  private motes: THREE.Points | null = null
  private floorMat: THREE.MeshStandardMaterial | null = null
  private tileTex: THREE.Texture | null = null
  private paveTex: THREE.Texture | null = null
  private blobTex: THREE.Texture | null = null

  constructor(private canvas: HTMLCanvasElement, theme: 'dark' | 'light') {
    this.th = THEMES[theme]
    this.kit = new Kit(this.th)
    this.fixed = new Kit(this.th)
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.gov = new Governor(Math.min(weakDevice() ? 1.25 : 1.5, window.devicePixelRatio || 1))
    this.renderer.setPixelRatio(this.gov.pr)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = this.th.dark ? 1.25 : 1
    this.scene.background = new THREE.Color(this.th.bg)
    const pm = new THREE.PMREMGenerator(this.renderer)
    this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture
    pm.dispose()
    this.scene.environment = this.envTex
    this.scene.environmentIntensity = this.th.dark ? 0.45 : 0.7
    this.scene.fog = new THREE.Fog(this.th.fog, 40, 120)
    this.scene.add(this.holder)
    this.post = new GlPost(this.renderer, this.scene, this.camera, { strength: this.th.dark ? 0.55 : 0.18, radius: 0.5, threshold: this.th.dark ? 1.4 : 1.6, ao: { radius: 0.9, intensity: this.th.dark ? 0.85 : 0.7 } })
    if (weakDevice()) this.post.setAO(false)
    this.scene.add(new THREE.HemisphereLight(this.th.dark ? 0xb4cbe6 : 0xffffff, this.th.dark ? 0x26354a : 0xb9c5d1, this.th.dark ? 1.5 : 1.1))
    this.sun = new THREE.DirectionalLight(0xffffff, this.th.dark ? 2.1 : 1.9)
    this.sun.position.set(14, 26, 16)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    const sc = this.sun.shadow.camera
    sc.left = -34
    sc.right = 34
    sc.top = 34
    sc.bottom = -34
    sc.near = 1
    sc.far = 90
    this.sun.shadow.bias = -0.0004
    this.scene.add(this.sun)
    const tileCv = document.createElement('canvas')
    tileCv.width = tileCv.height = 512
    const tcx = tileCv.getContext('2d')!
    const dk = this.th.dark
    tcx.fillStyle = dk ? '#1a232d' : '#d4dce4'
    tcx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * 256
      const y = Math.floor(i / 2) * 256
      const gr = tcx.createLinearGradient(x, y, x + 256, y + 256)
      gr.addColorStop(0, dk ? '#222d39' : '#e2e8ee')
      gr.addColorStop(1, dk ? '#171f28' : '#c9d2db')
      tcx.fillStyle = gr
      tcx.fillRect(x + 3, y + 3, 250, 250)
      if (i % 3 === 0) {
        tcx.fillStyle = dk ? '#0d131a' : '#aeb9c4'
        for (let py = 30; py < 230; py += 16) for (let px = 30; px < 230; px += 16) {
          tcx.beginPath()
          tcx.arc(x + px, y + py, 3.2, 0, Math.PI * 2)
          tcx.fill()
        }
      }
      tcx.strokeStyle = dk ? 'rgba(120,160,200,0.14)' : 'rgba(255,255,255,0.7)'
      tcx.lineWidth = 2
      tcx.strokeRect(x + 4, y + 4, 248, 248)
    }
    for (let i = 0; i < 9000; i++) {
      const v = dk ? 40 + ((i * 53) % 30) : 180 + ((i * 53) % 50)
      tcx.fillStyle = `rgba(${v},${v},${v + 6},0.05)`
      tcx.fillRect((i * 97) % 512, (i * 131) % 512, 2, 1)
    }
    const tileTex = this.fixed.t(new THREE.CanvasTexture(tileCv))
    tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping
    tileTex.repeat.set(26, 26)
    tileTex.anisotropy = 8
    tileTex.colorSpace = THREE.SRGBColorSpace
    const floorMat = this.fixed.m(0xffffff, { rough: 0.38, metal: 0.25 })
    floorMat.map = tileTex
    const pvCv = document.createElement('canvas')
    pvCv.width = pvCv.height = 512
    const pg = pvCv.getContext('2d')!
    pg.fillStyle = dk ? '#1f2428' : '#9a968c'
    pg.fillRect(0, 0, 512, 512)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 4; c++) {
        const x = c * 128 + (r % 2 ? 64 : 0)
        const v = (dk ? 54 : 150) + ((r * 7 + c * 13) % 5) * (dk ? 5 : 8)
        pg.fillStyle = `rgb(${v},${v - 2},${v - 6})`
        pg.fillRect(x + 3, r * 64 + 3, 122, 58)
        pg.fillStyle = 'rgba(255,255,255,0.06)'
        pg.fillRect(x + 3, r * 64 + 3, 122, 3)
        for (let i = 0; i < 30; i++) {
          pg.fillStyle = `rgba(0,0,0,0.06)`
          pg.fillRect(x + ((i * 53) % 118) + 3, r * 64 + ((i * 29) % 54) + 3, 3, 1)
        }
      }
    }
    const paveTex = this.fixed.t(new THREE.CanvasTexture(pvCv))
    paveTex.wrapS = paveTex.wrapT = THREE.RepeatWrapping
    paveTex.repeat.set(44, 44)
    paveTex.anisotropy = 8
    paveTex.colorSpace = THREE.SRGBColorSpace
    this.floorMat = floorMat
    this.tileTex = tileTex
    this.paveTex = paveTex
    const floor = new THREE.Mesh(this.fixed.g(new THREE.CircleGeometry(70, 80)), floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.02
    floor.receiveShadow = true
    this.scene.add(floor)
    const moteN = 260
    const motePos = new Float32Array(moteN * 3)
    for (let i = 0; i < moteN; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 60
      motePos[i * 3 + 1] = Math.random() * 9
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 40
    }
    const moteGeo = this.fixed.g(new THREE.BufferGeometry())
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
    const moteMat = new THREE.PointsMaterial({ color: dk ? 0x9ec3e6 : 0xffffff, size: 0.07, transparent: true, opacity: dk ? 0.5 : 0.7, depthWrite: false })
    this.fixed.list.push(moteMat)
    this.motes = new THREE.Points(moteGeo, moteMat)
    this.scene.add(this.motes)
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.maxPolarAngle = Math.PI * 0.49
    this.controls.addEventListener('start', () => (this.moved = true))
    this.controls.minDistance = 4
    this.controls.maxDistance = 70
    const tg = this.fixed.g(new THREE.SphereGeometry(0.09, 8, 6))
    const tm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false })
    this.fixed.list.push(tm)
    this.trail = new THREE.InstancedMesh(tg, tm, TRAIL)
    this.trail.frustumCulled = false
    this.trail.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TRAIL * 3), 3)
    this.tmp.scale.setScalar(0)
    this.tmp.updateMatrix()
    for (let i = 0; i < TRAIL; i++) {
      this.trail.setMatrixAt(i, this.tmp.matrix)
      this.trailAge[i] = 99
    }
    this.scene.add(this.trail)
    const rg = this.fixed.g(new THREE.RingGeometry(0.9, 1, 48))
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }))
      this.fixed.list.push(m.material as THREE.Material)
      m.rotation.x = -Math.PI / 2
      m.visible = false
      this.scene.add(m)
      this.ripples.push({ mesh: m, t: 0, active: false })
    }
    this.loop = this.loop.bind(this)
    this.raf = requestAnimationFrame(this.loop)
  }

  setSmart(on: boolean) {
    if (!on && this.smartDisp.lengthSq() > 0) {
      this.camera.position.sub(this.smartDisp)
      this.controls.target.sub(this.smartDisp)
      this.smartDisp.set(0, 0, 0)
    }
    this.smartOn = on
  }

  private smartStep(dt: number) {
    let n = 0
    this.smartFocus.set(0, 0, 0)
    for (const p of this.packets) {
      if (p.t <= 0 || p.t >= 1) continue
      this.smartFocus.add(p.obj.position)
      n++
    }
    const want = new THREE.Vector3()
    if (n > 0) want.copy(this.smartFocus).multiplyScalar(1 / n).sub(this.camB.l).multiplyScalar(0.55)
    want.y = 0
    const k = 1 - Math.exp(-dt * 1.8)
    const next = this.smartDisp.clone().lerp(want, k)
    const d = next.clone().sub(this.smartDisp)
    this.camera.position.add(d)
    this.controls.target.add(d)
    this.smartDisp.copy(next)
  }

  setOrbit(on: boolean) {
    this.controls.autoRotate = on
    this.controls.autoRotateSpeed = 1.1
  }

  resize(w: number, h: number) {
    if (w < 2 || h < 2) return
    this.lastW = w
    this.lastH = h
    this.renderer.setSize(w, h, false)
    this.post?.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    if (!this.moved && this.camT >= 1) this.setCam(this.curCam, true)
  }

  load(l: Lesson) {
    if (this.floorMat && this.tileTex && this.paveTex) {
      const outdoor = ['hospital', 'saga', 'cascade'].includes(l.id)
      this.floorMat.map = outdoor ? this.paveTex : this.tileTex
      this.floorMat.roughness = outdoor ? 0.82 : 0.38
      this.floorMat.metalness = outdoor ? 0 : 0.25
      this.floorMat.needsUpdate = true
    }
    this.clear()
    this.lesson = l
    for (const d of l.actors) this.addActor(d)
    for (const k of l.links) this.addLink(k.a, k.b, k.color, k.dash ?? false)
    if (!['hospital', 'saga', 'cascade'].includes(l.id)) this.addTray(l)
    this.setCam(l.cam, true)
  }

  private addTray(l: Lesson) {
    const xs = l.actors.filter((d) => d.model !== 'layer').map((d) => d.at[0])
    const zs = l.actors.filter((d) => d.model !== 'layer').map((d) => d.at[2])
    if (!xs.length) return
    const x0 = Math.min(...xs) - 3
    const x1 = Math.max(...xs) + 3
    const z = Math.min(...zs) - 4.2
    const len = x1 - x0
    const y = 4.2
    const steel = this.kit.m(0x8b97a3, { metal: 0.9, rough: 0.35 })
    const dark = this.kit.m(0x3a444e, { metal: 0.7, rough: 0.5 })
    const g = new THREE.Group()
    const rail = this.kit.g(new THREE.BoxGeometry(len, 0.07, 0.04))
    for (const dz of [-0.28, 0.28]) {
      const r = new THREE.Mesh(rail, steel)
      r.position.set((x0 + x1) / 2, y, z + dz)
      g.add(r)
      const lip = new THREE.Mesh(this.kit.g(new THREE.BoxGeometry(len, 0.1, 0.012)), steel)
      lip.position.set((x0 + x1) / 2, y + 0.04, z + dz)
      g.add(lip)
    }
    const rungs = Math.floor(len / 0.5)
    const rung = new THREE.InstancedMesh(this.kit.g(new THREE.BoxGeometry(0.035, 0.025, 0.56)), dark, rungs)
    const o = new THREE.Object3D()
    for (let i = 0; i < rungs; i++) {
      o.position.set(x0 + 0.25 + i * 0.5, y - 0.02, z)
      o.updateMatrix()
      rung.setMatrixAt(i, o.matrix)
    }
    g.add(rung)
    const rod = this.kit.g(new THREE.CylinderGeometry(0.012, 0.012, 2.4, 6))
    for (let x = x0 + 1; x < x1; x += 3.2)
      for (const dz of [-0.28, 0.28]) {
        const r = new THREE.Mesh(rod, dark)
        r.position.set(x, y + 1.2, z + dz)
        g.add(r)
      }
    const cols = [0xe0b400, 0x1aa6b4, 0x2c5fb8, 0xe56f1f]
    cols.forEach((c, i) => {
      const cb = new THREE.Mesh(this.kit.g(new THREE.CylinderGeometry(0.035, 0.035, len - 0.4, 10)), this.kit.m(c, { rough: 0.45, metal: 0.05 }))
      cb.rotation.z = Math.PI / 2
      cb.position.set((x0 + x1) / 2, y + 0.04, z - 0.18 + i * 0.12)
      g.add(cb)
    })
    const sign = new THREE.Mesh(this.kit.g(new THREE.PlaneGeometry(2.4, 0.4)), this.kit.b(0xffffff))
    const cv = document.createElement('canvas')
    cv.width = 512
    cv.height = 84
    const c2 = cv.getContext('2d')!
    c2.fillStyle = '#e8c23a'
    c2.fillRect(0, 0, 512, 84)
    c2.fillStyle = '#111'
    c2.font = '800 40px Consolas, "DejaVu Sans Mono", monospace'
    c2.textAlign = 'center'
    c2.textBaseline = 'middle'
    c2.fillText('CABLE TRAY  A-' + l.id.slice(0, 4).toUpperCase(), 256, 44)
    const tx = this.kit.t(new THREE.CanvasTexture(cv))
    tx.colorSpace = THREE.SRGBColorSpace
    ;(sign.material as THREE.MeshBasicMaterial).map = tx
    sign.position.set(x0 + 3, y - 0.45, z + 0.31)
    g.add(sign)
    this.holder.add(g)
  }

  private clear() {
    for (const a of this.actors.values()) this.holder.remove(a.built.group, a.label)
    this.holder.clear()
    this.actors.clear()
    this.links = []
    this.dropPackets()
    for (let i = 0; i < TRAIL; i++) this.trailAge[i] = 99
    this.kit.disposeAll()
    this.kit = new Kit(this.th)
  }

  private addActor(d: ActorDef) {
    const built = buildModel(d, this.kit)
    const ink = this.th.labelInk
    const label = textSprite(this.kit, d.label, d.sub, ink, this.th.labelBg, this.th.labelSub, 0.8)
    const isLayer = d.model === 'layer'
    const lx = d.at[0]
    const lz = this.labelZ(d)
    label.position.set(lx, d.at[1] + built.top + (isLayer ? 0.55 : 0.75 + (d.sub ? 0.25 : 0)), lz)
    this.holder.add(built.group, label)
    if (!isLayer) {
      if (!this.blobTex) {
        const bc = document.createElement('canvas')
        bc.width = bc.height = 128
        const bg = bc.getContext('2d')!
        const gr = bg.createRadialGradient(64, 64, 4, 64, 64, 62)
        gr.addColorStop(0, 'rgba(0,0,0,0.55)')
        gr.addColorStop(0.6, 'rgba(0,0,0,0.18)')
        gr.addColorStop(1, 'rgba(0,0,0,0)')
        bg.fillStyle = gr
        bg.fillRect(0, 0, 128, 128)
        this.blobTex = this.fixed.t(new THREE.CanvasTexture(bc))
      }
      const bm = new THREE.MeshBasicMaterial({ map: this.blobTex, transparent: true, depthWrite: false, opacity: this.th.dark ? 0.9 : 0.55 })
      this.kit.list.push(bm)
      const blob = new THREE.Mesh(this.kit.g(new THREE.PlaneGeometry(1, 1)), bm)
      const sz = (d.model === 'queue' ? 4.6 : d.model === 'client' ? 4.0 : d.model === 'building' ? 4.2 : 3.2) * (d.scale ?? 1)
      blob.scale.set(sz, sz, 1)
      blob.rotation.x = -Math.PI / 2
      blob.position.set(d.at[0], d.at[1] + 0.012, d.at[2])
      blob.renderOrder = 1
      built.group.userData.blob = blob
      this.holder.add(blob)
    }
    const rt: ActorRt = {
      def: d,
      built,
      label,
      tag: null,
      meter: null,
      glowT: 0,
      panel: null,
      glowC: new THREE.Color(built.accent),
      dimmed: false,
      failed: false,
      hidden: !!d.hidden,
      ring: 0,
    }
    if (!isLayer) {
      const sc = d.scale ?? 1
      const code = MODEL_CODE[d.model] ?? 'EAI'
      const ft = buildFloorText(this.kit, d.label, code, built.accent)
      ft.scale.setScalar(0.5)
      ft.position.set(d.at[0], d.at[1] + 0.03, d.at[2] + (d.model === 'queue' ? 2.6 : 2.2) * sc)
      this.holder.add(ft)
      built.group.userData.floorText = ft
      if (['server', 'db', 'router', 'queue', 'orb', 'stub', 'building'].includes(d.model)) {
        const kiosk = new THREE.Group()
        const poleMat = this.kit.m(0x59636e, { metal: 0.85, rough: 0.35 })
        const pole = new THREE.Mesh(this.kit.g(new THREE.CylinderGeometry(0.035, 0.045, 0.85, 10)), poleMat)
        pole.position.y = 0.42
        pole.castShadow = true
        const foot = new THREE.Mesh(this.kit.g(new THREE.CylinderGeometry(0.17, 0.2, 0.04, 20)), poleMat)
        foot.position.y = 0.02
        const panel = buildStatusPanel(this.kit, d.label, built.accent, 0.9, 0.52)
        panel.mesh.position.set(0, 1.02, 0.04)
        panel.mesh.rotation.x = -0.18
        kiosk.add(pole, foot, panel.mesh)
        kiosk.position.set(d.at[0] + 1.75 * sc, d.at[1], d.at[2] + 1.35 * sc)
        kiosk.rotation.y = -0.35
        this.holder.add(kiosk)
        rt.panel = panel
        built.group.userData.kiosk = kiosk
      }
    }
    this.actors.set(d.id, rt)
    this.setVisible(rt)
  }

  private labelZ(d: ActorDef): number {
    if (d.model !== 'layer') return d.at[2]
    const dd = d.d ?? 2
    return d.at[2] + (dd >= 6 ? dd / 2 + 0.8 : dd / 2 - 0.5)
  }

  private addLink(a: string, b: string, color: number | undefined, dash: boolean) {
    const A = this.actors.get(a)
    const B = this.actors.get(b)
    if (!A || !B) return
    const p = new THREE.Vector3(A.def.at[0], A.def.at[1] + 0.12, A.def.at[2])
    const q = new THREE.Vector3(B.def.at[0], B.def.at[1] + 0.12, B.def.at[2])
    const len = p.distanceTo(q)
    const base = new THREE.Color(color ?? (this.th.dark ? 0x56708a : 0x8a9db0))
    const mat = new THREE.MeshBasicMaterial({ color: base.clone(), transparent: true, opacity: dash ? 0.3 : 0.4, toneMapped: false, depthWrite: false })
    this.kit.list.push(mat)
    const sag = Math.min(0.3, len * 0.03)
    const dir = q.clone().sub(p)
    const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize()
    const pts = [0, 0.18, 0.4, 0.62, 0.82, 1].map((u, i) => {
      const v = p.clone().lerp(q, u)
      const edge = Math.min(u, 1 - u) * 2
      v.y = Math.max(0.07, v.y - Math.sin(Math.PI * u) * sag * 0.6)
      v.addScaledVector(side, Math.sin(u * Math.PI * 2 + i) * 0.05 * Math.min(1, len / 5) * edge)
      return v
    })
    const curve = new THREE.CatmullRomCurve3(pts)
    const jacket = dash ? JACKETS[4] : color === undefined ? JACKETS[[0, 1, 3][this.links.length % 3]] : jacketFor(base.getHex())
    const rig = buildCable(this.kit, curve, { jacket, radius: dash ? 0.045 : 0.085, detail: dash ? 0 : 1, tracer: mat, led: 0x35e07a })
    this.holder.add(rig.group)
    const m = rig.group
    this.links.push({ a, b, mesh: m, mat, base, hot: 0, dash })
  }

  private setVisible(a: ActorRt) {
    const v = !a.hidden
    a.built.group.visible = v
    a.label.visible = v
    if (a.tag) a.tag.visible = v
    const ud = a.built.group.userData
    if (ud.floorText) ud.floorText.visible = v
    if (ud.kiosk) ud.kiosk.visible = v
    if (a.meter) {
      a.meter.back.visible = v
      a.meter.bar.visible = v
    }
  }

  private setCam(c: [V3, V3], instant: boolean) {
    this.curCam = c
    this.moved = false
    this.smartDisp.set(0, 0, 0)
    const l = new THREE.Vector3(...c[1])
    const off = new THREE.Vector3(...c[0]).sub(l)
    let fit = Math.max(1, Math.min(1.5, 1.5 / this.camera.aspect))
    if (this.lesson && c === this.lesson.cam) {
      let lo = 1e9
      let hi = -1e9
      for (const d of this.lesson.actors) {
        const hw = d.model === 'layer' ? (d.w ?? 4) / 2 : 1.5
        lo = Math.min(lo, d.at[0] - hw)
        hi = Math.max(hi, d.at[0] + hw)
      }
      const half = Math.max(Math.abs(lo - l.x), Math.abs(hi - l.x)) + 3
      const th = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect
      fit = Math.max(1, Math.min(2.6, half / th / off.length()))
    }
    const p = off.multiplyScalar(fit).add(l)
    if (instant) {
      this.camera.position.copy(p)
      this.controls.target.copy(l)
      this.camT = 1
      this.controls.update()
      return
    }
    this.camA.p.copy(this.camera.position)
    this.camA.l.copy(this.controls.target)
    this.camB.p.copy(p)
    this.camB.l.copy(l)
    this.camT = 0
  }

  resetView() {
    if (this.lesson) this.setCam(this.lesson.cam, false)
  }

  goto(i: number, animate: boolean) {
    const l = this.lesson
    if (!l) return
    this.resetState()
    for (const a of persistentActs(l, i)) this.apply(a, true)
    const s = l.steps[i]
    if (!s) return
    if (animate) for (const a of s.acts) this.apply(a, false)
    else for (const a of s.acts) if (a.k !== 'send') this.apply(a, true)
    const cam = s.cam ?? this.lastCam(i)
    this.setCam(cam, !animate)
  }

  private lastCam(i: number): [V3, V3] {
    const l = this.lesson!
    for (let k = i; k >= 0; k--) {
      const c = l.steps[k].cam
      if (c) return c
    }
    return l.cam
  }

  private dropPackets() {
    for (const p of this.packets) {
      this.scene.remove(p.obj)
      if (p.label) this.scene.remove(p.label)
    }
    this.packets = []
  }

  private resetState() {
    this.dropPackets()
    for (const a of this.actors.values()) {
      a.hidden = !!a.def.hidden
      a.dimmed = false
      a.failed = false
      a.glowT = 0
      this.dropTag(a)
      this.dropMeter(a)
      this.setVisible(a)
    }
    for (const k of this.links) k.hot = 0
  }

  private dropTag(a: ActorRt) {
    if (a.tag) {
      this.holder.remove(a.tag)
      a.tag = null
    }
  }

  private dropMeter(a: ActorRt) {
    if (a.meter) {
      this.holder.remove(a.meter.back, a.meter.bar)
      a.meter = null
    }
  }

  private anchor(id: string): THREE.Vector3 {
    const a = this.actors.get(id)!
    return new THREE.Vector3(a.def.at[0], a.built.anchor, a.def.at[2])
  }

  private apply(act: Act, instant: boolean) {
    switch (act.k) {
      case 'send':
        if (!instant) this.spawn(act)
        break
      case 'glow': {
        const a = this.actors.get(act.id)
        if (!a) break
        a.glowT = instant ? 0 : 1
        a.glowC.setHex(act.color ?? a.built.accent)
        break
      }
      case 'ring':
        if (!instant) this.ripple(act.id, act.color)
        break
      case 'dim':
        this.set(act.id, (a) => (a.dimmed = true))
        break
      case 'wake':
        this.set(act.id, (a) => (a.dimmed = false))
        break
      case 'show':
        this.set(act.id, (a) => {
          a.hidden = false
          this.setVisible(a)
        })
        break
      case 'hide':
        this.set(act.id, (a) => {
          a.hidden = true
          this.setVisible(a)
        })
        break
      case 'fail':
        this.set(act.id, (a) => (a.failed = true))
        break
      case 'heal':
        this.set(act.id, (a) => {
          a.failed = false
          a.dimmed = false
        })
        break
      case 'tag':
        this.set(act.id, (a) => this.setTag(a, act.text, act.color))
        break
      case 'untag':
        this.set(act.id, (a) => this.dropTag(a))
        break
      case 'meter':
        this.set(act.id, (a) => this.setMeter(a, act.v, act.color, instant))
        break
    }
  }

  private set(id: string, fn: (a: ActorRt) => void) {
    const a = this.actors.get(id)
    if (a) fn(a)
  }

  private setTag(a: ActorRt, text: string, color?: string) {
    this.dropTag(a)
    const ink = color ?? (this.th.dark ? '#e7edf3' : '#12202c')
    const s = textSprite(this.kit, text, undefined, ink, this.th.dark ? 'rgba(9,14,20,0.92)' : 'rgba(255,255,255,0.95)', ink, 0.62)
    const sub = a.def.sub ? 0.5 : 0
    s.position.set(a.def.at[0], a.def.at[1] + a.built.top + 1.45 + sub, this.labelZ(a.def))
    s.visible = !a.hidden
    this.holder.add(s)
    a.tag = s
  }

  private setMeter(a: ActorRt, v: number, color: number | undefined, instant: boolean) {
    const col = new THREE.Color(color ?? 0x4be08a)
    if (!a.meter) {
      const W = 1.7
      const back = new THREE.Mesh(this.kit.g(new THREE.BoxGeometry(W, 0.16, 0.12)), this.kit.b(this.th.dark ? 0x0a1118 : 0xc3ccd6, 0.9))
      const fillMat = new THREE.MeshBasicMaterial({ color: col })
      this.kit.list.push(fillMat)
      const bar = new THREE.Mesh(this.kit.g(new THREE.BoxGeometry(1, 0.2, 0.14)), fillMat)
      const y = a.def.at[1] + a.built.top + 0.16
      const z = a.def.model === 'layer' ? this.labelZ(a.def) + 0.3 : a.def.at[2] + 0.2
      back.position.set(a.def.at[0], y, z)
      bar.position.set(a.def.at[0] - W / 2, y, z + 0.02)
      back.renderOrder = 25
      bar.renderOrder = 26
      back.visible = !a.hidden
      bar.visible = !a.hidden
      this.holder.add(back, bar)
      a.meter = { back, bar, v: instant ? v : 0, to: v, color: col }
    }
    a.meter.to = v
    a.meter.color.copy(col)
    if (instant) a.meter.v = v
    ;(a.meter.bar.material as THREE.MeshBasicMaterial).color.copy(col)
  }

  private spawn(act: Extract<Act, { k: 'send' }>) {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i < act.path.length; i++) {
      const p = this.anchor(act.path[i])
      if (i > 0) {
        const q = pts[pts.length - 1]
        const mid = q.clone().add(p).multiplyScalar(0.5)
        mid.y += 0.55 + q.distanceTo(p) * 0.05
        pts.push(mid)
      }
      pts.push(p)
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25)
    const color = new THREE.Color(act.color ?? 0x4aa8ff)
    const g = new THREE.Group()
    const mats: THREE.Material[] = []
    const core = new THREE.MeshBasicMaterial({ color })
    const halo = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false })
    mats.push(core, halo)
    const shape = act.shape ?? 'env'
    if (shape === 'sphere') {
      g.add(new THREE.Mesh(this.kit.g(new THREE.SphereGeometry(0.24, 16, 12)), core))
    } else if (shape === 'box') {
      g.add(new THREE.Mesh(this.kit.g(new THREE.BoxGeometry(0.62, 0.62, 0.62)), core))
    } else {
      g.add(new THREE.Mesh(this.kit.g(new THREE.BoxGeometry(0.62, 0.42, 0.12)), core))
      const shell = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false })
      this.kit.list.push(shell)
      mats.push(shell)
      g.add(new THREE.Mesh(this.kit.g(new RoundedBoxGeometry(0.86, 0.62, 0.3, 3, 0.1)), shell))
      for (let i = 0; i < 3; i++) {
        const bit = new THREE.Mesh(this.kit.g(new THREE.BoxGeometry(0.08, 0.08, 0.08)), core)
        bit.position.set(-0.3 + i * 0.3, 0.38, 0)
        g.add(bit)
      }
      const flap = new THREE.Mesh(this.kit.g(new THREE.BoxGeometry(0.64, 0.04, 0.14)), new THREE.MeshBasicMaterial({ color: 0xffffff }))
      flap.position.set(0, 0.06, 0)
      mats.push(flap.material as THREE.Material)
      g.add(flap)
    }
    g.add(new THREE.Mesh(this.kit.g(new THREE.SphereGeometry(0.55, 16, 12)), halo))
    g.visible = false
    this.scene.add(g)
    let label: THREE.Sprite | null = null
    if (act.label) {
      const hex = `#${color.getHexString()}`
      label = textSprite(this.kit, act.label, undefined, hex, this.th.dark ? 'rgba(9,14,20,0.9)' : 'rgba(255,255,255,0.95)', hex, 0.52)
      label.visible = false
      this.scene.add(label)
    }
    for (let i = 0; i + 1 < act.path.length; i++) {
      const lk = this.links.find((k) => (k.a === act.path[i] && k.b === act.path[i + 1]) || (k.b === act.path[i] && k.a === act.path[i + 1]))
      if (lk) {
        lk.hot = 1
        lk.mat.color.copy(color)
      }
    }
    this.packets.push({
      obj: g,
      curve,
      label,
      color,
      t: 0,
      delay: act.delay ?? 0,
      dur: act.dur ?? 1.2,
      lostAt: act.lostAt ?? null,
      to: act.path[act.path.length - 1],
      mats,
      trailAcc: 0,
    })
  }

  private ripple(id: string, color?: number) {
    const a = this.actors.get(id)
    if (!a) return
    const r = this.ripples.find((x) => !x.active)
    if (!r) return
    r.active = true
    r.t = 0
    r.mesh.visible = true
    r.mesh.position.set(a.def.at[0], a.def.at[1] + 0.06, a.def.at[2])
    ;(r.mesh.material as THREE.MeshBasicMaterial).color.setHex(color ?? a.built.accent)
  }

  private burst(p: THREE.Vector3, color: THREE.Color) {
    const r = this.ripples.find((x) => !x.active)
    if (!r) return
    r.active = true
    r.t = 0
    r.mesh.visible = true
    r.mesh.position.set(p.x, Math.max(0.06, p.y - 0.8), p.z)
    ;(r.mesh.material as THREE.MeshBasicMaterial).color.copy(color)
  }

  private emitTrail(p: THREE.Vector3, color: THREE.Color) {
    const i = this.trailHead
    this.trailHead = (i + 1) % TRAIL
    this.trailAge[i] = 0
    this.tmp.position.copy(p)
    this.tmp.scale.setScalar(1)
    this.tmp.updateMatrix()
    this.trail.setMatrixAt(i, this.tmp.matrix)
    this.trail.setColorAt(i, color)
  }

  private updateTrail(dt: number) {
    let any = false
    for (let i = 0; i < TRAIL; i++) {
      const age = this.trailAge[i]
      if (age >= 99) continue
      this.trailAge[i] = age + dt
      const k = Math.max(0, 1 - this.trailAge[i] / 0.7)
      this.trail.getMatrixAt(i, this.tmp.matrix)
      this.tmp.matrix.decompose(this.tmp.position, this.tmp.quaternion, this.tmp.scale)
      this.tmp.scale.setScalar(k)
      this.tmp.updateMatrix()
      this.trail.setMatrixAt(i, this.tmp.matrix)
      if (k === 0) this.trailAge[i] = 99
      any = true
    }
    if (any) {
      this.trail.instanceMatrix.needsUpdate = true
      if (this.trail.instanceColor) this.trail.instanceColor.needsUpdate = true
    }
  }

  private loop() {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const npr = this.gov.tick(dt * 1000)
    if (npr !== null) {
      this.renderer.setPixelRatio(npr)
      this.resize(this.lastW, this.lastH)
    }
    if (this.post && this.gov.starved && this.post.aoOn) this.post.setAO(false)
    this.time += dt
    this.update(dt)
    if (this.post) this.post.render()
    else this.renderer.render(this.scene, this.camera)
  }

  private update(dt: number) {
    if (this.camT < 1) {
      this.camT = Math.min(1, this.camT + dt / 1.4)
      const e = ease(this.camT)
      this.camera.position.lerpVectors(this.camA.p, this.camB.p, e)
      this.controls.target.lerpVectors(this.camA.l, this.camB.l, e)
    }
    if (this.smartOn && !this.moved && this.camT >= 1) this.smartStep(dt)
    this.controls.update()
    const k = Math.max(0.85, Math.min(1.7, this.camera.position.distanceTo(this.controls.target) / 24))
    for (const a of this.actors.values()) {
      this.grow(a.label, k)
      if (a.tag) this.grow(a.tag, k)
      this.updateActor(a, dt)
    }
    for (const p of this.packets) if (p.label) this.grow(p.label, k)
    if (this.motes) {
      const arr = (this.motes.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] += dt * (0.08 + (i % 7) * 0.012)
        arr[i] += Math.sin(this.time * 0.3 + i) * dt * 0.05
        if (arr[i + 1] > 9) arr[i + 1] = 0
      }
      this.motes.geometry.attributes.position.needsUpdate = true
    }
    for (const k of this.links) {
      const A = this.actors.get(k.a)
      const B = this.actors.get(k.b)
      k.mesh.visible = !!A && !!B && !A.hidden && !B.hidden
      if (k.hot > 0) {
        k.hot = Math.max(0, k.hot - dt * 0.7)
        this.colTmp.copy(k.base)
        k.mat.color.lerp(this.colTmp, 1 - k.hot)
      }
      k.mat.opacity = (k.dash ? 0.3 : 0.4) + 0.6 * k.hot
    }
    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i]
      if (this.stepPacket(p, dt)) {
        this.scene.remove(p.obj)
        if (p.label) this.scene.remove(p.label)
        for (const m of p.mats) m.dispose()
        this.packets.splice(i, 1)
      }
    }
    for (const r of this.ripples) {
      if (!r.active) continue
      r.t += dt / 0.9
      if (r.t >= 1) {
        r.active = false
        r.mesh.visible = false
        continue
      }
      const s = 0.6 + r.t * 3
      r.mesh.scale.set(s, s, s)
      ;(r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - r.t) * 0.8
    }
    this.updateTrail(dt)
  }

  private grow(s: THREE.Sprite, k: number) {
    const b = s.userData.bs as [number, number]
    s.scale.set(b[0] * k, b[1] * k, 1)
  }

  private updateActor(a: ActorRt, dt: number) {
    if (a.hidden) return
    if (a.glowT > 0) a.glowT = Math.max(0, a.glowT - dt / 1.3)
    for (const s of a.built.spin) s.o.rotation.y += s.s * dt
    for (const m of a.built.blink) m.emissiveIntensity = 1 + Math.sin(this.time * 7 + m.id * 1.7) * 0.7
    const pulse = 0.6 + 0.4 * Math.sin(this.time * 6)
    for (const [m, b] of a.built.base) {
      this.colTmp.setHex(b.c)
      if (a.failed) this.colTmp.lerp(RED, 0.55)
      else if (a.dimmed) this.colTmp.lerp(GRAY, 0.55)
      m.color.copy(this.colTmp)
      if (a.failed) {
        m.emissive.copy(RED)
        m.emissiveIntensity = 0.45 + 0.4 * pulse
      } else if (a.glowT > 0) {
        m.emissive.copy(a.glowC)
        m.emissiveIntensity = b.ei + 1.6 * a.glowT
      } else {
        m.emissive.setHex(b.e)
        m.emissiveIntensity = b.ei
      }
    }
    if (a.panel) a.panel.set(this.time, a.glowT > 0 ? 0.45 + 0.5 * a.glowT : 0.12 + 0.05 * Math.sin(this.time * 0.8), a.glowT > 0 ? Math.round(a.glowT * 6) : 0, a.failed)
    if (a.failed && a.def.model !== 'layer') a.built.group.position.x = a.def.at[0] + Math.sin(this.time * 40) * 0.03
    else a.built.group.position.x = a.def.at[0]
    if (a.meter) {
      const mt = a.meter
      mt.v += (mt.to - mt.v) * Math.min(1, dt * 4)
      const w = Math.max(0.001, 1.7 * mt.v)
      mt.bar.scale.x = w
      mt.bar.position.x = a.def.at[0] - 0.85 + w / 2
    }
  }

  private stepPacket(p: PacketRt, dt: number): boolean {
    if (p.delay > 0) {
      p.delay -= dt
      return false
    }
    p.t += dt
    const u = Math.min(1, p.t / p.dur)
    const lim = p.lostAt ?? 1
    const uu = Math.min(u, lim)
    p.obj.visible = true
    const pos = p.curve.getPointAt(uu)
    p.obj.position.copy(pos)
    const tan = p.curve.getTangentAt(uu)
    p.obj.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2
    p.obj.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.15)
    if (p.label) {
      p.label.visible = true
      p.label.position.set(pos.x, pos.y + 0.95, pos.z)
    }
    p.trailAcc += dt
    if (p.trailAcc > 0.03) {
      p.trailAcc = 0
      this.emitTrail(pos, p.color)
    }
    if (p.lostAt !== null && u >= p.lostAt) {
      this.burst(pos, RED)
      this.burst(pos, p.color)
      return true
    }
    if (u >= 1) {
      const a = this.actors.get(p.to)
      if (a) {
        a.glowT = 1
        a.glowC.copy(p.color)
        this.ripple(p.to, p.color.getHex())
      }
      return true
    }
    return false
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.post?.dispose()
    this.envTex?.dispose()
    this.controls.dispose()
    this.kit.disposeAll()
    this.fixed.disposeAll()
    this.renderer.dispose()
  }
}
