import * as THREE from 'three'
import type { TopoKind } from '../engine/topology'

export interface TopoView {
  n: number
  fresh: number
  rate: number
  heat: Record<TopoKind, number>
  failT: number | null
  focus: TopoKind | null
}

const KINDS: TopoKind[] = ['p2p', 'hub', 'bus']
const COL: Record<TopoKind, number> = { p2p: 0xff7a59, hub: 0xffb020, bus: 0x38e1c6 }
const DEAD = 0xff4d5e
const FRESH = 0xffffff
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
  nodes: THREE.Mesh[]
  center: THREE.Mesh[]
  links: THREE.LineSegments | null
  pairs: [number, number][]
  pk: Pk[]
}

function ang(i: number, n: number) {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2
  return new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R)
}

export class Topo3D {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200)
  private islands = {} as Record<TopoKind, Island>
  private dots: Record<TopoKind, THREE.InstancedMesh>
  private view: TopoView = { n: 8, fresh: 0, rate: 80, heat: { p2p: 0, hub: 0, bus: 0 }, failT: null, focus: null }
  private builtN = -1
  private builtFresh = -1
  private raf = 0
  private t0 = performance.now()
  private last = performance.now()
  private mx = 0
  private my = 0
  private disposed = false
  private tmp = new THREE.Object3D()
  private dark: boolean

  constructor(private canvas: HTMLCanvasElement, theme: 'dark' | 'light') {
    this.dark = theme === 'dark'
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    this.scene.add(new THREE.AmbientLight(0xffffff, this.dark ? 0.55 : 0.9))
    const d = new THREE.DirectionalLight(0xffffff, 1.1)
    d.position.set(6, 14, 8)
    this.scene.add(d)
    this.dots = {} as Record<TopoKind, THREE.InstancedMesh>
    for (const k of KINDS) {
      const g = new THREE.Group()
      g.position.x = X[k]
      this.scene.add(g)
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(R + 2.2, R + 2.2, 0.25, 64),
        new THREE.MeshStandardMaterial({ color: this.dark ? 0x142230 : 0xdfe8f1, roughness: 0.8, transparent: true, opacity: 0.85 }),
      )
      disc.position.y = -0.7
      g.add(disc)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 2.2, 0.06, 8, 96), new THREE.MeshBasicMaterial({ color: COL[k] }))
      ring.rotation.x = Math.PI / 2
      ring.position.y = -0.55
      g.add(ring)
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXP)
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3), 3)
      im.count = 0
      g.add(im)
      this.dots[k] = im
      this.islands[k] = { group: g, nodes: [], center: [], links: null, pairs: [], pk: [] }
    }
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
    if (nChanged || this.builtN < 0) this.rebuild()
  }

  resize() {
    const w = this.canvas.clientWidth || 800
    const h = this.canvas.clientHeight || 420
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    const need = 50 / (w / h)
    this.camera.position.y = Math.max(24, need * 1.0)
    this.camera.position.z = Math.max(22, need * 0.9)
    this.camera.updateProjectionMatrix()
  }

  private clear(isl: Island) {
    for (const m of [...isl.nodes, ...isl.center]) {
      isl.group.remove(m)
      m.geometry.dispose()
      ;(m.material as THREE.Material).dispose()
    }
    if (isl.links) {
      isl.group.remove(isl.links)
      isl.links.geometry.dispose()
      ;(isl.links.material as THREE.Material).dispose()
    }
    isl.nodes = []
    isl.center = []
    isl.links = null
  }

  private rebuild() {
    const { n, fresh } = this.view
    this.builtN = n
    this.builtFresh = fresh
    for (const k of KINDS) {
      const isl = this.islands[k]
      this.clear(isl)
      const pts: THREE.Vector3[] = []
      const cols: number[] = []
      const c = new THREE.Color()
      const push = (a: THREE.Vector3, b: THREE.Vector3, fr: boolean, op = 1) => {
        pts.push(a, b)
        c.set(fr ? FRESH : COL[k]).multiplyScalar(op)
        cols.push(c.r, c.g, c.b, c.r, c.g, c.b)
      }
      const isFresh = (i: number) => i >= n - fresh
      isl.pairs = []
      const pos = Array.from({ length: n }, (_, i) => ang(i, n))
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.5, 20, 20),
          new THREE.MeshStandardMaterial({ color: isFresh(i) ? FRESH : COL[k], emissive: isFresh(i) ? FRESH : COL[k], emissiveIntensity: 0.35, roughness: 0.4 }),
        )
        m.position.copy(pos[i])
        isl.group.add(m)
        isl.nodes.push(m)
      }
      if (k === 'p2p') {
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          push(pos[i], pos[j], isFresh(i) || isFresh(j), 0.55)
          isl.pairs.push([i, j])
        }
      } else if (k === 'hub') {
        const h = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.8), new THREE.MeshStandardMaterial({ color: COL.hub, emissive: COL.hub, emissiveIntensity: 0.5, roughness: 0.35 }))
        isl.group.add(h)
        isl.center.push(h)
        for (let i = 0; i < n; i++) push(pos[i], new THREE.Vector3(0, 0, 0), isFresh(i), 0.8)
      } else {
        const bp = [0, 1, 2].map((i) => ang(i, 3).multiplyScalar(0.42))
        bp.forEach((p) => {
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 24), new THREE.MeshStandardMaterial({ color: COL.bus, emissive: COL.bus, emissiveIntensity: 0.5, roughness: 0.35 }))
          b.position.copy(p)
          isl.group.add(b)
          isl.center.push(b)
        })
        for (let i = 0; i < 3; i++) push(bp[i], bp[(i + 1) % 3], false, 0.9)
        for (let i = 0; i < n; i++) push(pos[i], bp[i % 3], isFresh(i), 0.8)
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts)
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
      isl.links = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: k === 'p2p' ? 0.75 : 0.95 }))
      isl.group.add(isl.links)
      isl.pk = []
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

  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const t = (now - this.t0) / 1000
    const v = this.view
    const failing = v.failT !== null && v.failT >= 0.4 && v.failT < 0.6
    const pulse = 0.5 + 0.5 * Math.sin(t * 6)
    const cam = this.camera
    cam.position.x += (this.mx * 4 - cam.position.x) * 0.04
    cam.lookAt(0, 0, 0)
    for (const k of KINDS) {
      const isl = this.islands[k]
      const n = isl.nodes.length
      if (n < 2) continue
      const pos = isl.nodes.map((m) => m.position)
      const bp = [0, 1, 2].map((i) => ang(i, 3).multiplyScalar(0.42))
      const heat = Math.min(1, v.heat[k])
      const hc = new THREE.Color(COL[k]).lerp(new THREE.Color(DEAD), heat)
      isl.group.scale.setScalar(v.focus === null || v.focus === k ? 1 : 0.86)
      isl.group.position.y = v.focus === k ? 0.6 : 0
      const target = Math.min(MAXP, Math.max(6, Math.round(v.rate / (k === 'p2p' ? 6 : 5))))
      while (isl.pk.length < target) isl.pk.push({ a: Math.floor(Math.random() * n), b: Math.floor(Math.random() * n), u: Math.random(), v: 0.25 + Math.random() * 0.4 })
      isl.pk.length = target
      isl.center.forEach((m, i) => {
        const dead = failing && ((k === 'hub') || (k === 'bus' && i === 0))
        const mat = m.material as THREE.MeshStandardMaterial
        mat.color.set(dead ? DEAD : hc)
        mat.emissive.set(dead ? DEAD : hc)
        mat.emissiveIntensity = dead ? 0.4 + pulse * 0.8 : 0.4 + heat * 0.9 * pulse
        const s = 1 + (k === 'hub' ? heat * 0.35 : heat * 0.2) * pulse
        m.scale.set(s, 1, s)
      })
      isl.nodes.forEach((m, i) => {
        const dead = failing && k === 'p2p' && i === 0
        const fr = i >= n - v.fresh
        const mat = m.material as THREE.MeshStandardMaterial
        mat.color.set(dead ? DEAD : fr ? FRESH : COL[k])
        mat.emissive.set(dead ? DEAD : fr ? FRESH : COL[k])
        mat.emissiveIntensity = dead ? 0.5 + pulse : fr ? 0.5 + pulse * 0.6 : 0.3
        m.scale.setScalar(dead ? 1 + pulse * 0.25 : fr ? 1.15 : 1)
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
        this.tmp.position.y += 0.05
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

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.canvas.removeEventListener('pointermove', this.onMove)
    for (const k of KINDS) this.clear(this.islands[k])
    this.renderer.dispose()
  }
}
