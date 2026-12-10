import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export interface Seg {
  ax: number
  az: number
  bx: number
  bz: number
}

interface Car {
  road: number
  t: number
  dir: 1 | -1
  speed: number
  lane: number
}

const PALETTE = [0xd9e2ec, 0x1c2733, 0xb83a3a, 0x2e5fa8, 0xe8c547, 0x3f6b4f, 0xa5adb5, 0xe8e8e8]
const WIDTH = 2.0
const TRIM = 2.9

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

export class Traffic {
  group = new THREE.Group()
  private roads = new THREE.Group()
  private cars: Car[] = []
  private segs: Seg[] = []
  private lens: number[] = []
  private body: THREE.InstancedMesh | null = null
  private head: THREE.InstancedMesh | null = null
  private tail: THREE.InstancedMesh | null = null
  private tex = asphalt()
  private roadMat = new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.9, metalness: 0 })
  private headMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8 })
  private tailMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a })
  private carGeo: THREE.BufferGeometry
  private lightGeo: THREE.BufferGeometry
  private geos: THREE.BufferGeometry[] = []
  private tmp = new THREE.Object3D()
  private col = new THREE.Color()

  constructor() {
    const a = new THREE.BoxGeometry(0.95, 0.26, 0.46)
    a.translate(0, 0.2, 0)
    const b = new THREE.BoxGeometry(0.52, 0.22, 0.4)
    b.translate(-0.05, 0.42, 0)
    const w = new THREE.CylinderGeometry(0.11, 0.11, 0.5, 10)
    w.rotateX(Math.PI / 2)
    const w1 = w.clone()
    w1.translate(0.3, 0.11, 0)
    const w2 = w.clone()
    w2.translate(-0.3, 0.11, 0)
    this.carGeo = mergeGeometries([a, b, w1, w2].map((g) => g.toNonIndexed()))!
    this.lightGeo = new THREE.BoxGeometry(0.04, 0.07, 0.1)
    this.group.add(this.roads)
  }

  set(segs: Seg[], quality: number) {
    for (const g of this.geos) g.dispose()
    this.geos = []
    this.roads.clear()
    if (this.body) this.group.remove(this.body, this.head!, this.tail!)
    this.body?.dispose()
    this.head?.dispose()
    this.tail?.dispose()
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
      m.rotation.x = -Math.PI / 2
      m.rotation.z = Math.atan2(s.bz - s.az, s.bx - s.ax)
      m.rotation.order = 'YXZ'
      m.rotation.set(-Math.PI / 2, 0, 0)
      m.rotation.y = 0
      const pivot = new THREE.Group()
      pivot.position.set((s.ax + s.bx) / 2, 0.012, (s.az + s.bz) / 2)
      pivot.rotation.y = -Math.atan2(s.bz - s.az, s.bx - s.ax)
      pivot.add(m)
      m.receiveShadow = true
      this.roads.add(pivot)
    })
    const n = this.segs.length ? Math.min(quality === 0 ? 8 : quality === 1 ? 20 : 40, this.segs.length * 3) : 0
    this.cars = []
    for (let i = 0; i < n; i++) {
      this.cars.push({ road: i % this.segs.length, t: ((i * 0.37) % 1 + 1) % 1, dir: i % 2 ? 1 : -1, speed: 2 + ((i * 7) % 5) * 0.6, lane: 0.42 })
    }
    this.body = new THREE.InstancedMesh(this.carGeo, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.6 }), Math.max(1, n))
    this.head = new THREE.InstancedMesh(this.lightGeo, this.headMat, Math.max(1, n * 2))
    this.tail = new THREE.InstancedMesh(this.lightGeo, this.tailMat, Math.max(1, n * 2))
    this.body.castShadow = true
    for (let i = 0; i < n; i++) this.body.setColorAt(i, this.col.setHex(PALETTE[(i * 3) % PALETTE.length]))
    this.body.count = n
    this.head.count = n * 2
    this.tail.count = n * 2
    this.group.add(this.body, this.head, this.tail)
    this.update(0, 0)
  }

  update(dt: number, night: number) {
    if (!this.body || !this.head || !this.tail) return
    this.headMat.color.setHex(0xfff2c8).multiplyScalar(0.15 + night * 1.8)
    this.tailMat.color.setHex(0xff3a2a).multiplyScalar(0.2 + night * 1.3)
    this.cars.forEach((c, i) => {
      const s = this.segs[c.road]
      const len = this.lens[c.road]
      c.t += (c.dir * c.speed * dt) / len
      if (c.t > 1) c.t = 0
      if (c.t < 0) c.t = 1
      const ux = (s.bx - s.ax) / len
      const uz = (s.bz - s.az) / len
      const x = s.ax + (s.bx - s.ax) * c.t - uz * c.lane * c.dir
      const z = s.az + (s.bz - s.az) * c.t + ux * c.lane * c.dir
      const yaw = Math.atan2(uz * c.dir, ux * c.dir)
      this.tmp.position.set(x, 0.02, z)
      this.tmp.rotation.set(0, -yaw, 0)
      this.tmp.updateMatrix()
      this.body!.setMatrixAt(i, this.tmp.matrix)
      for (const [k, arr, off] of [
        [0, this.head!, 0.48],
        [1, this.tail!, -0.48],
      ] as [number, THREE.InstancedMesh, number][]) {
        for (const side of [-1, 1]) {
          const o = new THREE.Object3D()
          o.position.set(x + Math.cos(yaw) * off - Math.sin(yaw) * 0 + Math.sin(yaw) * side * 0.15 * -1, 0.24, z + Math.sin(yaw) * off * 1 + Math.cos(yaw) * side * 0.15)
          o.rotation.set(0, -yaw, 0)
          o.updateMatrix()
          arr.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), o.matrix)
        }
        void k
      }
    })
    this.body.instanceMatrix.needsUpdate = true
    this.head.instanceMatrix.needsUpdate = true
    this.tail.instanceMatrix.needsUpdate = true
  }

  dispose() {
    for (const g of this.geos) g.dispose()
    this.carGeo.dispose()
    this.lightGeo.dispose()
    this.body?.dispose()
    this.head?.dispose()
    this.tail?.dispose()
    this.tex.dispose()
    this.roadMat.dispose()
    this.headMat.dispose()
    this.tailMat.dispose()
  }
}
