import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export interface Seg {
  ax: number
  az: number
  bx: number
  bz: number
}

interface Car {
  type: number
  idx: number
  road: number
  t: number
  dir: 1 | -1
  speed: number
  lane: number
}

const PALETTE = [
  0xf3f4f1, 0xeceeed, 0xf5f5f2, 0xe9ebea, 0xf1f2ef, 0xf4f4f0, 0xeeefec, 0xf2f3f1, 0xe8eae8, 0xf6f6f3,
  0x0e1013, 0x13161a, 0x0c0e11, 0x16191d, 0x101216, 0x0f1115, 0x15181c, 0x0b0d10, 0x121418,
  0x5a6067, 0x4f555c, 0x646a71, 0x585e65, 0x5d636a, 0x4b5158, 0x666c73, 0x535960, 0x5f656c,
  0xaab1b8, 0xb4bac0, 0x9fa6ad,
  0x1d3f7a, 0x2a5aa0, 0x16325f, 0x2f4f8a,
  0x9d1c22, 0xb3262b, 0x7e151a,
  0x1f4a37,
  0xcdbf9f,
]
const WIDTH = 2.0
const TRIM = 2.9
const CS = 1.4

function asphalt(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#2b2f35'
  g.fillRect(0, 0, 512, 128)
  for (let i = 0; i < 9000; i++) {
    const v = 30 + ((i * 53) % 40)
    g.fillStyle = `rgba(${v},${v},${v + 3},0.5)`
    g.fillRect((i * 97) % 512, (i * 131) % 128, 2, 1)
  }
  g.fillStyle = '#c9ccd1'
  g.fillRect(0, 4, 512, 3)
  g.fillRect(0, 121, 512, 3)
  g.fillStyle = '#e8c23a'
  for (let x = 0; x < 512; x += 64) g.fillRect(x + 8, 62, 34, 4)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

interface Spec {
  len: number
  wid: number
  belt: number
  roof: number
  cabA: number
  cabB: number
  cabC: number
  cabD: number
  hood: number
  trunk: number
  wheelBase: number
  r: number
  lampY: number
  glassScale: number
}

const SPECS: Spec[] = [
  { len: 1.62, wid: 0.68, belt: 0.4, roof: 0.62, cabA: -0.42, cabB: -0.2, cabC: 0.12, cabD: 0.34, hood: 0.36, trunk: 0.43, wheelBase: 0.96, r: 0.125, lampY: 0.27, glassScale: 0.93 },
  { len: 1.62, wid: 0.72, belt: 0.46, roof: 0.76, cabA: -0.58, cabB: -0.5, cabC: 0.16, cabD: 0.38, hood: 0.44, trunk: 0.64, wheelBase: 0.98, r: 0.15, lampY: 0.33, glassScale: 0.93 },
  { len: 1.8, wid: 0.74, belt: 0.5, roof: 0.92, cabA: -0.7, cabB: -0.7, cabC: 0.46, cabD: 0.6, hood: 0.5, trunk: 0.92, wheelBase: 1.1, r: 0.15, lampY: 0.33, glassScale: 0.93 },
]

function extrude(shape: THREE.Shape, depth: number, bevel: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 })
  g.translate(0, 0, -depth / 2)
  return g.toNonIndexed()
}

function poly(pts: [number, number][]): THREE.Shape {
  const sh = new THREE.Shape()
  sh.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1])
  sh.closePath()
  return sh
}

function box(w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d)
  g.translate(x, y, z)
  return g.toNonIndexed()
}

interface Parts {
  body: THREE.BufferGeometry
  glass: THREE.BufferGeometry
  tire: THREE.BufferGeometry
  rim: THREE.BufferGeometry
  trim: THREE.BufferGeometry
  liner: THREE.BufferGeometry
}

function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const clean = list.map((g) => {
    const c = g.clone()
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') c.deleteAttribute(k)
    if (!c.attributes.uv) c.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.attributes.position.count * 2), 2))
    return c
  })
  return mergeGeometries(clean)!
}

function bar(x0: number, y0: number, x1: number, y1: number, thick: number, z: number, w: number): THREE.BufferGeometry {
  const len = Math.hypot(x1 - x0, y1 - y0)
  const g = new THREE.BoxGeometry(len, thick, w)
  g.rotateZ(Math.atan2(y1 - y0, x1 - x0))
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, z)
  return g.toNonIndexed()
}

function spline(pts: [number, number][], n: number): [number, number][] {
  const c = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1])))
  return c.getPoints(n).map((v) => [v.x, v.y])
}

function buildParts(sp: Spec, truck: boolean): Parts {
  const h = sp.len / 2
  const ar = sp.r * 1.28
  const fw = sp.wheelBase / 2
  const rw = -sp.wheelBase / 2
  const sh = new THREE.Shape()
  sh.moveTo(-h, 0.1)
  sh.lineTo(-h, sp.trunk * 0.7)
  const top = spline(
    [
      [-h, sp.trunk * 0.7],
      [-h + 0.04, sp.trunk * 0.96],
      [-h + 0.2, sp.trunk],
      [sp.cabA, sp.belt],
    ],
    8,
  )
  for (const p of top.slice(1)) sh.lineTo(p[0], p[1])
  sh.lineTo(sp.cabD + 0.04, sp.belt)
  const hood = spline(
    [
      [sp.cabD + 0.04, sp.belt],
      [sp.cabD + 0.3, sp.hood + 0.02],
      [h - 0.18, sp.hood],
      [h - 0.03, sp.hood - 0.06],
      [h, sp.hood - 0.14],
    ],
    12,
  )
  for (const p of hood.slice(1)) sh.lineTo(p[0], p[1])
  sh.lineTo(h, 0.1)
  sh.lineTo(fw + ar, 0.1)
  sh.lineTo(fw + ar, sp.r)
  sh.absarc(fw, sp.r, ar, 0, Math.PI, false)
  sh.lineTo(fw - ar, 0.1)
  sh.lineTo(rw + ar, 0.1)
  sh.lineTo(rw + ar, sp.r)
  sh.absarc(rw, sp.r, ar, 0, Math.PI, false)
  sh.lineTo(rw - ar, 0.1)
  sh.closePath()
  const bevel = 0.035
  const bodyG = new THREE.ExtrudeGeometry(sh, { depth: sp.wid - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 14 })
  bodyG.translate(0, 0, -(sp.wid - bevel * 2) / 2)
  const body: THREE.BufferGeometry[] = [bodyG.toNonIndexed()]

  const gw = sp.wid * sp.glassScale
  const glassPts: [number, number][] = [
    [sp.cabA + 0.005, sp.belt + 0.01],
    [sp.cabB, sp.roof - 0.03],
    [sp.cabC, sp.roof - 0.03],
    [sp.cabD, sp.belt + 0.01],
  ]
  const glass: THREE.BufferGeometry[] = [extrude(poly(glassPts), gw, 0)]
  body.push(box(Math.max(0.12, sp.cabC - sp.cabB + 0.08), 0.04, sp.wid * 0.94, (sp.cabB + sp.cabC) / 2, sp.roof - 0.015, 0))
  for (const sz of [-1, 1]) {
    const zz = sz * (gw / 2)
    body.push(bar(sp.cabD, sp.belt, sp.cabC, sp.roof - 0.02, 0.035, zz, 0.035))
    body.push(bar(sp.cabA, sp.belt, sp.cabB, sp.roof - 0.02, 0.04, zz, 0.035))
    const bx = (sp.cabB + sp.cabC) / 2 - 0.02
    body.push(bar(bx, sp.belt, bx, sp.roof - 0.02, 0.03, zz, 0.035))
  }
  if (truck) body.push(box(0.98, 0.8, sp.wid * 0.98, -h + 0.5, 0.52, 0))

  const trim: THREE.BufferGeometry[] = []
  trim.push(box(0.05, 0.07, sp.wid * 0.96, -h - 0.025, 0.16, 0))
  trim.push(box(0.05, 0.07, sp.wid * 0.96, h + 0.025, 0.16, 0))
  trim.push(box(0.03, 0.06, sp.wid * 0.46, h + 0.04, sp.hood - 0.15, 0))
  trim.push(box(0.03, 0.045, 0.18, h + 0.045, 0.2, 0))
  trim.push(box(0.03, 0.045, 0.18, -h - 0.045, 0.2, 0))
  trim.push(box(0.012, 0.05, 0.19, -h - 0.04, sp.trunk * 0.82, 0))
  for (const sz of [-1, 1]) {
    trim.push(box(0.16, 0.012, 0.012, (sp.cabB + sp.cabC) / 2 - 0.12, sp.belt - 0.055, sz * (sp.wid / 2 + 0.04)))
    trim.push(box(0.14, 0.012, 0.012, (sp.cabB + sp.cabC) / 2 + 0.2, sp.belt - 0.055, sz * (sp.wid / 2 + 0.04)))
    trim.push(box(0.07, 0.04, 0.05, sp.cabD - 0.02, sp.belt + 0.03, sz * (sp.wid / 2 + 0.05)))
    trim.push(box(0.03, 0.05, 0.12, h + 0.03, 0.2, sz * (sp.wid / 2 - 0.12)))
    trim.push(box(ar * 2.3, 0.006, 0.01, fw, sp.r + ar + 0.005, sz * (sp.wid / 2 + 0.036)))
    trim.push(box(ar * 2.3, 0.006, 0.01, rw, sp.r + ar + 0.005, sz * (sp.wid / 2 + 0.036)))
  }
  trim.push(box(0.012, 0.07, 0.26, h + 0.05, 0.1 + 0.07, 0))
  const tire: THREE.BufferGeometry[] = []
  const rim: THREE.BufferGeometry[] = []
  const liner: THREE.BufferGeometry[] = []
  const t = new THREE.TorusGeometry(sp.r * 0.78, sp.r * 0.28, 10, 22)
  const tcyl = new THREE.CylinderGeometry(sp.r * 1.0, sp.r * 1.0, 0.15, 22)
  tcyl.rotateX(Math.PI / 2)
  const rm = new THREE.CylinderGeometry(sp.r * 0.66, sp.r * 0.66, 0.158, 14)
  rm.rotateX(Math.PI / 2)
  const hub = new THREE.CylinderGeometry(sp.r * 0.22, sp.r * 0.22, 0.17, 10)
  hub.rotateX(Math.PI / 2)
  const spoke = new THREE.BoxGeometry(sp.r * 1.2, sp.r * 0.12, 0.165)
  void t
  for (const wx of [rw, fw])
    for (const wz of [-1, 1]) {
      const zz = wz * (sp.wid / 2 - 0.03)
      const a = tcyl.clone()
      a.translate(wx, sp.r, zz)
      tire.push(a.toNonIndexed())
      const b = rm.clone()
      b.translate(wx, sp.r, zz)
      rim.push(b.toNonIndexed())
      for (let k = 0; k < 5; k++) {
        const sp2 = spoke.clone()
        sp2.rotateZ((k * Math.PI * 2) / 5 / 2 + 0.3)
        sp2.translate(wx, sp.r, zz)
        liner.push(sp2.toNonIndexed())
      }
      const hb = hub.clone()
      hb.translate(wx, sp.r, zz)
      liner.push(hb.toNonIndexed())
    }
  trim.push(box(sp.wheelBase + sp.r * 2.4, 0.06, sp.wid * 0.9, 0, 0.09, 0))
  return { body: merge(body), glass: merge(glass), tire: merge(tire), rim: merge(rim), trim: merge(trim), liner: merge(liner) }
}

export class Traffic {
  group = new THREE.Group()
  private roads = new THREE.Group()
  private cars: Car[] = []
  private segs: Seg[] = []
  private lens: number[] = []
  private meshes: THREE.InstancedMesh[][] = []
  private head: THREE.InstancedMesh | null = null
  private tail: THREE.InstancedMesh | null = null
  private tex = asphalt()
  private roadMat = new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.9, metalness: 0 })
  private headMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8 })
  private tailMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a })
  private partGeos: Parts[]
  private mats: THREE.Material[]
  private lightGeo = new THREE.BoxGeometry(0.03, 0.06, 0.13)
  private geos: THREE.BufferGeometry[] = []
  private tmp = new THREE.Object3D()
  private col = new THREE.Color()

  constructor() {
    this.partGeos = SPECS.map((sp, i) => buildParts(sp, i === 2))
    this.mats = [
      new THREE.MeshPhysicalMaterial({ roughness: 0.28, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08 }),
      new THREE.MeshStandardMaterial({ color: 0x0b1118, roughness: 0.05, metalness: 0.95 }),
      new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.92, metalness: 0 }),
      new THREE.MeshStandardMaterial({ color: 0xc6cbd0, roughness: 0.22, metalness: 1 }),
      new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.5, metalness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.18, metalness: 1 }),
    ]
    this.group.add(this.roads)
  }

  private clearCars() {
    for (const list of this.meshes) for (const m of list) {
      this.group.remove(m)
      m.dispose()
    }
    this.meshes = []
    if (this.head) this.group.remove(this.head)
    if (this.tail) this.group.remove(this.tail)
    this.head?.dispose()
    this.tail?.dispose()
  }

  set(segs: Seg[], quality: number) {
    for (const g of this.geos) g.dispose()
    this.geos = []
    this.roads.clear()
    this.clearCars()
    this.segs = []
    this.lens = []
    const seen = new Set<string>()
    for (const s of segs) {
      const k = [s.ax, s.az, s.bx, s.bz].map((v) => v.toFixed(1)).join('|')
      const k2 = [s.bx, s.bz, s.ax, s.az].map((v) => v.toFixed(1)).join('|')
      if (seen.has(k) || seen.has(k2)) continue
      seen.add(k)
      const dx = s.bx - s.ax
      const dz = s.bz - s.az
      const len = Math.hypot(dx, dz)
      if (len < TRIM * 2 + 1) continue
      const ux = dx / len
      const uz = dz / len
      const seg: Seg = { ax: s.ax + ux * TRIM, az: s.az + uz * TRIM, bx: s.bx - ux * TRIM, bz: s.bz - uz * TRIM }
      this.segs.push(seg)
      this.lens.push(len - TRIM * 2)
    }
    this.segs.forEach((s, i) => {
      const len = this.lens[i]
      const geo = new THREE.PlaneGeometry(len, WIDTH)
      const uv = geo.attributes.uv as THREE.BufferAttribute
      for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * (len / 8))
      this.geos.push(geo)
      const m = new THREE.Mesh(geo, this.roadMat)
      m.rotation.set(-Math.PI / 2, 0, 0)
      const pivot = new THREE.Group()
      pivot.position.set((s.ax + s.bx) / 2, 0.012, (s.az + s.bz) / 2)
      pivot.rotation.y = -Math.atan2(s.bz - s.az, s.bx - s.ax)
      pivot.add(m)
      m.receiveShadow = true
      this.roads.add(pivot)
    })
    const n = this.segs.length ? Math.min(quality === 0 ? 8 : quality === 1 ? 20 : 40, this.segs.length * 3) : 0
    this.cars = []
    const counts = [0, 0, 0]
    for (let i = 0; i < n; i++) {
      const type = i % 9 === 4 ? 2 : i % 3 === 1 ? 1 : 0
      this.cars.push({ type, idx: counts[type]++, road: i % this.segs.length, t: (((i * 0.37) % 1) + 1) % 1, dir: i % 2 ? 1 : -1, speed: 2 + ((i * 7) % 5) * 0.6, lane: 0.52 })
    }
    this.meshes = SPECS.map((_, ti) => {
      const p = this.partGeos[ti]
      const geos = [p.body, p.glass, p.tire, p.rim, p.trim, p.liner]
      return geos.map((g, k) => {
        const im = new THREE.InstancedMesh(g, this.mats[k], Math.max(1, counts[ti]))
        im.count = counts[ti]
        im.castShadow = k === 0
        im.frustumCulled = false
        this.group.add(im)
        return im
      })
    })
    let ci = 0
    for (const c of this.cars) {
      const color = PALETTE[(ci * 17 + 5) % PALETTE.length]
      this.meshes[c.type][0].setColorAt(c.idx, this.col.setHex(c.type === 2 ? 0xf1f3f4 : color))
      ci++
    }
    this.head = new THREE.InstancedMesh(this.lightGeo, this.headMat, Math.max(1, n * 2))
    this.tail = new THREE.InstancedMesh(this.lightGeo, this.tailMat, Math.max(1, n * 2))
    this.head.count = n * 2
    this.tail.count = n * 2
    this.head.frustumCulled = false
    this.tail.frustumCulled = false
    this.group.add(this.head, this.tail)
    this.update(0, 0)
  }

  update(dt: number, night: number) {
    if (!this.head || !this.tail) return
    this.headMat.color.setHex(0xfff2c8).multiplyScalar(0.15 + night * 1.8)
    this.tailMat.color.setHex(0xff3a2a).multiplyScalar(0.2 + night * 1.3)
    const cy = Math.cos
    const sy = Math.sin
    this.cars.forEach((c, i) => {
      const s = this.segs[c.road]
      const len = this.lens[c.road]
      const sp = SPECS[c.type]
      c.t += (c.dir * c.speed * dt) / len
      if (c.t > 1) c.t = 0
      if (c.t < 0) c.t = 1
      const ux = (s.bx - s.ax) / len
      const uz = (s.bz - s.az) / len
      const x = s.ax + (s.bx - s.ax) * c.t - uz * c.lane * c.dir
      const z = s.az + (s.bz - s.az) * c.t + ux * c.lane * c.dir
      const yaw = Math.atan2(uz * c.dir, ux * c.dir)
      this.tmp.scale.setScalar(CS)
      this.tmp.position.set(x, 0.02, z)
      this.tmp.rotation.set(0, -yaw, 0)
      this.tmp.updateMatrix()
      for (const m of this.meshes[c.type]) m.setMatrixAt(c.idx, this.tmp.matrix)
      const h = (sp.len / 2) * CS
      for (let k = 0; k < 2; k++) {
        const arr = k === 0 ? this.head! : this.tail!
        const ox = k === 0 ? h + 0.005 : -h - 0.005
        for (let sd = 0; sd < 2; sd++) {
          const oz = (sd ? 1 : -1) * (sp.wid / 2 - 0.1) * CS
          this.tmp.position.set(x + ox * cy(yaw) - oz * sy(yaw), 0.02 + sp.lampY * CS, z + ox * sy(yaw) + oz * cy(yaw))
          this.tmp.rotation.set(0, -yaw, 0)
          this.tmp.updateMatrix()
          arr.setMatrixAt(i * 2 + sd, this.tmp.matrix)
        }
      }
    })
    for (const list of this.meshes) for (const m of list) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    this.head.instanceMatrix.needsUpdate = true
    this.tail.instanceMatrix.needsUpdate = true
  }

  dispose() {
    for (const g of this.geos) g.dispose()
    this.clearCars()
    for (const p of this.partGeos) for (const g of Object.values(p)) g.dispose()
    for (const m of this.mats) m.dispose()
    this.lightGeo.dispose()
    this.tex.dispose()
    this.roadMat.dispose()
    this.headMat.dispose()
    this.tailMat.dispose()
  }
}
