import * as THREE from 'three'
import { Traffic, type Seg } from './traffic'
import { Drones, Rain } from './weather'
import { Kit } from './kit'
import { asphaltTex, grassTex, plazaTex } from './materials'

export interface Pt {
  x: number
  z: number
}

interface SkyColors {
  top: THREE.Color
  mid: THREE.Color
  hor: THREE.Color
  sun: THREE.Color
  hemiSky: THREE.Color
  hemiGround: THREE.Color
  sunI: number
  hemiI: number
  exposure: number
  fog: THREE.Color
  night: number
}

const KEYS: { h: number; top: number; mid: number; hor: number; sun: number; sunI: number; hemiI: number; exp: number }[] = [
  { h: 0, top: 0x060b18, mid: 0x101c34, hor: 0x1e3050, sun: 0x9db8ff, sunI: 1.0, hemiI: 0.8, exp: 1.25 },
  { h: 5, top: 0x0b1226, mid: 0x2a2f55, hor: 0x8a5a6a, sun: 0xffa56b, sunI: 0.7, hemiI: 0.4, exp: 1.05 },
  { h: 7, top: 0x4f86c6, mid: 0x9cc3e4, hor: 0xf1c8a0, sun: 0xffd2a0, sunI: 2.0, hemiI: 0.9, exp: 0.95 },
  { h: 12, top: 0x2f78c8, mid: 0x7db6e8, hor: 0xcfe6f6, sun: 0xfff4e0, sunI: 3.0, hemiI: 1.1, exp: 0.9 },
  { h: 17, top: 0x3f7ec0, mid: 0x9dc0dc, hor: 0xf3d6a8, sun: 0xffe0b0, sunI: 2.4, hemiI: 0.95, exp: 0.92 },
  { h: 19, top: 0x1c2a52, mid: 0x7a5a7a, hor: 0xff9a5a, sun: 0xff8a4a, sunI: 1.1, hemiI: 0.55, exp: 1.0 },
  { h: 21, top: 0x0a1226, mid: 0x1a2744, hor: 0x2e3d5e, sun: 0x9db8ff, sunI: 1.0, hemiI: 0.78, exp: 1.22 },
  { h: 24, top: 0x060b18, mid: 0x101c34, hor: 0x1e3050, sun: 0x9db8ff, sunI: 1.0, hemiI: 0.8, exp: 1.25 },
]

function sky(hour: number): SkyColors {
  let a = KEYS[0]
  let b = KEYS[1]
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (hour >= KEYS[i].h && hour <= KEYS[i + 1].h) {
      a = KEYS[i]
      b = KEYS[i + 1]
      break
    }
  }
  const u = b.h === a.h ? 0 : (hour - a.h) / (b.h - a.h)
  const c = (x: number, y: number) => new THREE.Color(x).lerp(new THREE.Color(y), u)
  const top = c(a.top, b.top)
  const mid = c(a.mid, b.mid)
  const hor = c(a.hor, b.hor)
  const lum = (hour > 7 && hour < 18 ? 1 : hour > 5 && hour <= 7 ? (hour - 5) / 2 : hour >= 18 && hour < 21 ? 1 - (hour - 18) / 3 : 0) as number
  return {
    top,
    mid,
    hor,
    sun: c(a.sun, b.sun),
    hemiSky: mid.clone().lerp(new THREE.Color(0xffffff), 0.25),
    hemiGround: new THREE.Color(0x3a4030).multiplyScalar(0.55 + 0.45 * lum),
    sunI: a.sunI + (b.sunI - a.sunI) * u,
    hemiI: a.hemiI + (b.hemiI - a.hemiI) * u,
    exposure: a.exp + (b.exp - a.exp) * u,
    fog: hor.clone().lerp(mid, 0.25),
    night: 1 - Math.min(1, Math.max(0, lum)),
  }
}

export class World {
  hour = 13
  night = 0
  private kit: Kit
  private skyMesh: THREE.Mesh
  private skyGeo: THREE.SphereGeometry
  private stars: THREE.Points
  private sun: THREE.DirectionalLight
  private hemi: THREE.HemisphereLight
  private ground: THREE.Mesh
  private plaza: THREE.Mesh
  private curb: THREE.Mesh
  private trees: THREE.InstancedMesh[] = []
  private lamps = new THREE.Group()
  private lampMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8 })
  private poolMat: THREE.MeshBasicMaterial
  private clouds: THREE.Mesh[] = []
  private cloudMat: THREE.MeshBasicMaterial[] = []
  private root = new THREE.Group()
  private traffic = new Traffic()
  private rain = new Rain()
  private drones = new Drones()
  private rainT = 0
  private rainTarget = 0
  private flash = 0
  private flashClock = 6
  private clock = 0
  private baseSunI = 1
  private baseHemiI = 1
  private baseFar = 260
  private pmrem: THREE.PMREMGenerator | null
  private envTarget: THREE.WebGLRenderTarget | null = null
  private lastEnvHour = -99
  private bounds = { cx: 0, cz: 0, r: 30 }

  constructor(private scene: THREE.Scene, private renderer: THREE.WebGLRenderer | null, private onTone: (e: number) => void) {
    this.kit = new Kit({
      dark: false,
      bg: 0,
      fog: 0,
      floor: 0,
      grid: 0,
      body: 0,
      bodyDark: 0,
      glass: 0,
      winOff: 0,
      winOn: 0,
      labelBg: '',
      labelInk: '',
      labelSub: '',
    })
    scene.add(this.root)
    this.skyGeo = new THREE.SphereGeometry(320, 32, 20)
    this.skyGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.skyGeo.attributes.position.count * 3), 3))
    this.skyMesh = new THREE.Mesh(this.skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }))
    this.skyMesh.renderOrder = -10
    this.root.add(this.skyMesh)

    const sp = new Float32Array(700 * 3)
    for (let i = 0; i < 700; i++) {
      const u = Math.random() * Math.PI * 2
      const v = Math.acos(Math.random() * 0.95 + 0.04)
      sp[i * 3] = Math.sin(v) * Math.cos(u) * 300
      sp[i * 3 + 1] = Math.cos(v) * 300
      sp[i * 3 + 2] = Math.sin(v) * Math.sin(u) * 300
    }
    const sg = new THREE.BufferGeometry()
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }))
    this.root.add(this.stars)

    this.sun = new THREE.DirectionalLight(0xffffff, 2)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.bias = -0.0004
    this.sun.shadow.normalBias = 0.05
    this.root.add(this.sun, this.sun.target)
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x303828, 1)
    this.root.add(this.hemi)

    const gt = grassTex(this.kit)
    gt.repeat.set(70, 70)
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95, metalness: 0 }))
    this.ground.rotation.x = -Math.PI / 2
    this.ground.position.y = -0.04
    this.ground.receiveShadow = true
    this.root.add(this.ground)
    this.root.add(this.traffic.group, this.rain.group, this.drones.group)

    this.plaza = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: plazaTex(this.kit), roughness: 0.78, metalness: 0.02 }))
    this.plaza.rotation.x = -Math.PI / 2
    this.plaza.position.y = 0.0
    this.plaza.receiveShadow = true
    this.root.add(this.plaza)
    this.curb = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 1), new THREE.MeshStandardMaterial({ map: asphaltTex(this.kit), roughness: 0.9 }))
    this.curb.position.y = -0.03
    this.curb.receiveShadow = true
    this.root.add(this.curb)
    this.root.add(this.lamps)

    const ct = this.cloudTexture()
    for (let i = 0; i < 9; i++) {
      const m = new THREE.MeshBasicMaterial({ map: ct, transparent: true, opacity: 0.55, depthWrite: false, fog: false })
      const c = new THREE.Mesh(new THREE.PlaneGeometry(90 + Math.random() * 70, 34 + Math.random() * 20), m)
      c.rotation.x = Math.PI / 2
      c.position.set((Math.random() - 0.5) * 520, 120 + Math.random() * 50, (Math.random() - 0.5) * 520)
      this.root.add(c)
      this.clouds.push(c)
      this.cloudMat.push(m)
    }
    const pc = document.createElement('canvas')
    pc.width = pc.height = 128
    const pg2 = pc.getContext('2d')
    if (pg2) {
      const gr = pg2.createRadialGradient(64, 64, 0, 64, 64, 64)
      gr.addColorStop(0, 'rgba(255,226,160,0.9)')
      gr.addColorStop(0.45, 'rgba(255,200,120,0.35)')
      gr.addColorStop(1, 'rgba(255,190,110,0)')
      pg2.fillStyle = gr
      pg2.fillRect(0, 0, 128, 128)
    }
    const pt2 = new THREE.CanvasTexture(pc)
    pt2.colorSpace = THREE.SRGBColorSpace
    this.kit.t(pt2)
    this.poolMat = new THREE.MeshBasicMaterial({ map: pt2, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
    this.pmrem = renderer ? new THREE.PMREMGenerator(renderer) : null
    this.setHour(13, true)
  }

  private cloudTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 128
    const g = c.getContext('2d')
    if (g) {
      for (let i = 0; i < 26; i++) {
        const x = 50 + Math.random() * 156
        const y = 44 + Math.random() * 40
        const r = 20 + Math.random() * 34
        const gr = g.createRadialGradient(x, y, 0, x, y, r)
        gr.addColorStop(0, 'rgba(255,255,255,0.55)')
        gr.addColorStop(1, 'rgba(255,255,255,0)')
        g.fillStyle = gr
        g.fillRect(0, 0, 256, 128)
      }
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    this.kit.t(t)
    return t
  }

  setLayout(pts: Pt[]) {
    let minx = Infinity
    let maxx = -Infinity
    let minz = Infinity
    let maxz = -Infinity
    for (const p of pts) {
      minx = Math.min(minx, p.x)
      maxx = Math.max(maxx, p.x)
      minz = Math.min(minz, p.z)
      maxz = Math.max(maxz, p.z)
    }
    if (!pts.length) {
      minx = maxx = minz = maxz = 0
    }
    const pad = 14
    const w = maxx - minx + pad * 2
    const d = maxz - minz + pad * 2
    const cx = (minx + maxx) / 2
    const cz = (minz + maxz) / 2
    this.bounds = { cx, cz, r: Math.hypot(w, d) / 2 }
    this.plaza.scale.set(w, d, 1)
    this.plaza.position.set(cx, 0.005, cz)
    const pt = this.plaza.material as THREE.MeshStandardMaterial
    if (pt.map) pt.map.repeat.set(Math.max(1, w / 14), Math.max(1, d / 14))
    this.curb.scale.set(w + 1.6, 1, d + 1.6)
    this.curb.position.set(cx, -0.09, cz)
    const sc = this.sun.shadow.camera
    const R = this.bounds.r + 8
    sc.left = -R
    sc.right = R
    sc.top = R
    sc.bottom = -R
    sc.near = 1
    sc.far = 260
    sc.updateProjectionMatrix()
    this.placeLamps(cx, cz, w, d)
    this.placeTrees(cx, cz, w, d)
    this.setHour(this.hour, true)
  }

  private placeLamps(cx: number, cz: number, w: number, d: number) {
    this.lamps.clear()
    const pole = new THREE.MeshStandardMaterial({ color: 0x4a5058, metalness: 0.8, roughness: 0.4 })
    const pg = new THREE.CylinderGeometry(0.07, 0.1, 4.4, 8)
    const hg = new THREE.BoxGeometry(0.7, 0.12, 0.3)
    const poolGeo = new THREE.PlaneGeometry(9, 9)
    const spots: Pt[] = []
    const nx = Math.max(2, Math.round(w / 14))
    const nz = Math.max(2, Math.round(d / 14))
    for (let i = 0; i <= nx; i++) {
      const x = cx - w / 2 + 1 + ((w - 2) * i) / nx
      spots.push({ x, z: cz - d / 2 + 0.8 }, { x, z: cz + d / 2 - 0.8 })
    }
    for (let i = 1; i < nz; i++) {
      const z = cz - d / 2 + 1 + ((d - 2) * i) / nz
      spots.push({ x: cx - w / 2 + 0.8, z }, { x: cx + w / 2 - 0.8, z })
    }
    for (const s of spots) {
      const p = new THREE.Mesh(pg, pole)
      p.position.set(s.x, 2.2, s.z)
      p.castShadow = true
      const h = new THREE.Mesh(hg, this.lampMat)
      h.position.set(s.x, 4.42, s.z)
      this.lamps.add(p, h)
      const pool = new THREE.Mesh(poolGeo, this.poolMat)
      pool.rotation.x = -Math.PI / 2
      pool.position.set(s.x, 0.03, s.z)
      this.lamps.add(pool)
    }
  }

  private placeTrees(cx: number, cz: number, w: number, d: number) {
    for (const t of this.trees) {
      this.root.remove(t)
      t.dispose()
    }
    this.trees = []
    const N = 120
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1.8, 7), new THREE.MeshStandardMaterial({ color: 0x5a4130, roughness: 0.95 }), N)
    const crownA = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshStandardMaterial({ color: 0x2f6a34, roughness: 0.9, flatShading: true }), N)
    const crownB = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.9, 1), new THREE.MeshStandardMaterial({ color: 0x3d8040, roughness: 0.9, flatShading: true }), N)
    const o = new THREE.Object3D()
    let k = 0
    let guard = 0
    while (k < N && guard++ < 2000) {
      const x = cx + (Math.random() - 0.5) * (w + 170)
      const z = cz + (Math.random() - 0.5) * (d + 170)
      if (Math.abs(x - cx) < w / 2 + 4 && Math.abs(z - cz) < d / 2 + 4) continue
      const s = 0.8 + Math.random() * 1.1
      o.rotation.set(0, Math.random() * 6, 0)
      o.scale.setScalar(s)
      o.position.set(x, 0.9 * s, z)
      o.updateMatrix()
      trunk.setMatrixAt(k, o.matrix)
      o.position.set(x, 2.5 * s, z)
      o.updateMatrix()
      crownA.setMatrixAt(k, o.matrix)
      o.position.set(x + 0.2 * s, 3.5 * s, z - 0.1 * s)
      o.updateMatrix()
      crownB.setMatrixAt(k, o.matrix)
      k++
    }
    for (const m of [trunk, crownA, crownB]) {
      m.count = k
      m.castShadow = true
      m.receiveShadow = true
      this.root.add(m)
      this.trees.push(m)
    }
  }

  setShadows(size: number, on: boolean) {
    this.sun.castShadow = on
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size)
      this.sun.shadow.map?.dispose()
      this.sun.shadow.map = null
    }
  }

  setHour(h: number, force = false) {
    this.hour = ((h % 24) + 24) % 24
    const s = sky(this.hour)
    this.night = s.night
    const pos = this.skyGeo.attributes.position
    const col = this.skyGeo.attributes.color as THREE.BufferAttribute
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 320
      if (y >= 0) {
        const u = Math.pow(y, 0.55)
        c.copy(s.hor).lerp(s.mid, Math.min(1, u * 1.6))
        if (u > 0.6) c.lerp(s.top, (u - 0.6) / 0.4)
      } else c.copy(s.hor).lerp(s.fog, 0.6)
      col.setXYZ(i, c.r, c.g, c.b)
    }
    col.needsUpdate = true
    const ang = ((this.hour - 6) / 12) * Math.PI
    const day = this.hour > 5.5 && this.hour < 18.5
    const el = day ? Math.max(0.18, Math.sin(ang)) : 0.5
    const az = day ? Math.cos(ang) : -Math.cos(((this.hour + 6) / 12) * Math.PI)
    const D = 120
    const b = this.bounds
    this.sun.position.set(b.cx + az * D * 0.85, el * D, b.cz + D * 0.35)
    this.sun.target.position.set(b.cx, 0, b.cz)
    this.sun.color.copy(s.sun)
    this.baseSunI = s.sunI
    this.baseHemiI = s.hemiI
    this.sun.intensity = s.sunI * (1 - 0.55 * this.rainT)
    this.hemi.color.copy(s.hemiSky)
    this.hemi.groundColor.copy(s.hemiGround)
    this.hemi.intensity = s.hemiI * (1 - 0.25 * this.rainT)
    const fogC = s.fog
    if (this.scene.fog) {
      ;(this.scene.fog as THREE.Fog).color.copy(fogC)
      ;(this.scene.fog as THREE.Fog).near = 90
      this.baseFar = 260 - s.night * 40
      ;(this.scene.fog as THREE.Fog).far = this.baseFar * (1 - 0.5 * this.rainT)
    }
    this.lampMat.color.setHex(0xfff2c8).multiplyScalar(0.25 + s.night * 1.4)
    this.poolMat.opacity = Math.min(0.85, s.night * 1.1)
    ;(this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, s.night * 1.2 - 0.2)
    for (const m of this.cloudMat) {
      m.color.copy(s.hor).lerp(new THREE.Color(0xffffff), 0.6 - s.night * 0.5)
      m.opacity = 0.62 - s.night * 0.4
    }
    this.onTone(s.exposure)
    if (this.pmrem && this.renderer && (force || Math.abs(this.hour - this.lastEnvHour) > 0.4)) this.buildEnv()
  }

  private buildEnv() {
    if (!this.pmrem) return
    this.lastEnvHour = this.hour
    const prev = this.skyMesh.parent
    const s = new THREE.Scene()
    const m = this.skyMesh.clone()
    s.add(m)
    const l = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 12), new THREE.MeshBasicMaterial({ color: this.sun.color.clone().multiplyScalar(this.sun.intensity * 1.6), fog: false }))
    l.position.copy(this.sun.position).normalize().multiplyScalar(260)
    s.add(l)
    const g = new THREE.Mesh(new THREE.CircleGeometry(300, 24), new THREE.MeshBasicMaterial({ color: this.hemi.groundColor.clone().multiplyScalar(2.4), side: THREE.DoubleSide }))
    g.rotation.x = -Math.PI / 2
    g.position.y = -2
    s.add(g)
    const t = this.pmrem.fromScene(s, 0.02)
    this.envTarget?.dispose()
    this.envTarget = t
    this.scene.environment = t.texture
    this.scene.environmentIntensity = 0.55 + (1 - this.night) * 0.35
    void prev
    s.traverse((o) => {
      if (o instanceof THREE.Mesh && o !== m) {
        o.geometry.dispose()
        ;(o.material as THREE.Material).dispose()
      }
    })
  }

  setRoads(segs: Seg[], quality: number) {
    this.traffic.set(segs, quality)
  }

  setRain(on: boolean) {
    this.rainTarget = on ? 1 : 0
  }

  get raining(): boolean {
    return this.rainTarget > 0
  }

  update(dt: number) {
    this.clock += dt
    this.traffic.update(dt, this.night)
    const b = this.bounds
    this.drones.update(this.clock, b.cx, b.cz, Math.max(14, b.r * 0.7), this.night)
    this.rainT += (this.rainTarget - this.rainT) * Math.min(1, dt * 1.2)
    if (Math.abs(this.rainT - this.rainTarget) < 0.003) this.rainT = this.rainTarget
    this.rain.update(dt, this.rainT, b.cx, b.cz, b.r + 12, this.clock)
    const wet = this.rainT
    const pm = this.plaza.material as THREE.MeshStandardMaterial
    pm.roughness = 0.78 - wet * 0.46
    pm.metalness = 0.02 + wet * 0.1
    this.flashClock -= dt
    if (this.rainTarget > 0 && this.flashClock <= 0) {
      this.flash = 1
      this.flashClock = 7 + Math.random() * 10
    }
    this.flash = Math.max(0, this.flash - dt * 3.2)
    const fl = this.flash > 0.5 ? this.flash : this.flash * 0.4
    this.sun.intensity = this.baseSunI * (1 - 0.55 * wet)
    this.hemi.intensity = this.baseHemiI * (1 - 0.25 * wet) + fl * 2.6 * wet
    if (this.scene.fog) (this.scene.fog as THREE.Fog).far = this.baseFar * (1 - 0.5 * wet)
    for (const m of this.cloudMat) m.opacity = Math.min(0.9, m.opacity + wet * 0.002)
    for (const c of this.clouds) {
      c.position.x += dt * 1.6
      if (c.position.x > 290) c.position.x = -290
    }
  }

  dispose() {
    this.scene.remove(this.root)
    this.scene.environment = null
    this.envTarget?.dispose()
    this.pmrem?.dispose()
    this.skyGeo.dispose()
    ;(this.skyMesh.material as THREE.Material).dispose()
    for (const m of this.cloudMat) m.dispose()
    for (const t of this.trees) t.dispose()
    this.traffic.dispose()
    this.rain.dispose()
    this.drones.dispose()
    this.kit.disposeAll()
  }
}
