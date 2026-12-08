import * as THREE from 'three'
import type { V3 } from './math'

const MAXP = 900
const MAXR = 40

interface Ring {
  mesh: THREE.Mesh
  age: number
  life: number
  size: number
  on: boolean
}

export class Fx3D {
  private pts: THREE.InstancedMesh
  private px = new Float32Array(MAXP * 3)
  private pv = new Float32Array(MAXP * 3)
  private pl = new Float32Array(MAXP)
  private pm = new Float32Array(MAXP)
  private ps = new Float32Array(MAXP)
  private pg = new Float32Array(MAXP)
  private pc: THREE.Color[] = Array.from({ length: MAXP }, () => new THREE.Color())
  private head = 0
  private rings: Ring[] = []
  private rg = new THREE.RingGeometry(0.82, 1, 48)
  private o = new THREE.Object3D()
  private smoke = new Map<string, { p: V3; acc: number }>()
  private mult = 1

  constructor(private scene: THREE.Scene) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })
    this.pts = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), mat, MAXP)
    this.pts.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.pts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3), 3)
    this.pts.frustumCulled = false
    this.pts.count = 0
    this.pts.renderOrder = 5
    scene.add(this.pts)
    for (let i = 0; i < MAXR; i++) {
      const m = new THREE.Mesh(this.rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))
      m.rotation.x = -Math.PI / 2
      m.visible = false
      m.renderOrder = 4
      scene.add(m)
      this.rings.push({ mesh: m, age: 0, life: 1, size: 1, on: false })
    }
  }

  setQuality(m: number) {
    this.mult = m
  }

  burst(p: V3, color: number, n: number, power = 1, gravity = 3.2, size = 1) {
    const c = new THREE.Color(color)
    const k = Math.max(1, Math.round(n * this.mult))
    for (let i = 0; i < k; i++) {
      const j = this.head++ % MAXP
      const a = Math.random() * Math.PI * 2
      const e = Math.random() * 0.9 + 0.1
      const sp = (0.8 + Math.random() * 1.6) * power
      this.px[j * 3] = p.x
      this.px[j * 3 + 1] = p.y
      this.px[j * 3 + 2] = p.z
      this.pv[j * 3] = Math.cos(a) * sp * (1 - e * 0.4)
      this.pv[j * 3 + 1] = e * sp * 1.4
      this.pv[j * 3 + 2] = Math.sin(a) * sp * (1 - e * 0.4)
      this.pl[j] = 0.0001
      this.pm[j] = 0.5 + Math.random() * 0.7
      this.ps[j] = (0.6 + Math.random() * 0.9) * size
      this.pg[j] = gravity
      this.pc[j].copy(c)
    }
  }

  ring(p: V3, color: number, size = 1.6, life = 0.9) {
    const r = this.rings.find((x) => !x.on) ?? this.rings.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b))
    r.on = true
    r.age = 0
    r.life = life
    r.size = size
    r.mesh.position.set(p.x, p.y, p.z)
    ;(r.mesh.material as THREE.MeshBasicMaterial).color.set(color)
    r.mesh.visible = true
  }

  setSmoke(id: string, p: V3 | null) {
    if (!p) this.smoke.delete(id)
    else if (!this.smoke.has(id)) this.smoke.set(id, { p, acc: 0 })
    else this.smoke.get(id)!.p = p
  }

  clearSmoke() {
    this.smoke.clear()
  }

  update(dt: number) {
    for (const s of this.smoke.values()) {
      s.acc += dt * 14 * this.mult
      while (s.acc >= 1) {
        s.acc -= 1
        this.burst({ x: s.p.x + (Math.random() - 0.5) * 0.5, y: s.p.y + 0.5, z: s.p.z + (Math.random() - 0.5) * 0.5 }, 0xff4d5e, 1, 0.18, -0.35, 1.6)
      }
    }
    const o = this.o
    const col = new THREE.Color()
    let n = 0
    const total = Math.min(MAXP, this.head)
    for (let j = 0; j < total; j++) {
      const l = this.pl[j]
      if (l <= 0) continue
      const nl = l + dt / this.pm[j]
      if (nl >= 1) {
        this.pl[j] = 0
        continue
      }
      this.pl[j] = nl
      this.pv[j * 3 + 1] -= this.pg[j] * dt
      this.px[j * 3] += this.pv[j * 3] * dt
      this.px[j * 3 + 1] += this.pv[j * 3 + 1] * dt
      this.px[j * 3 + 2] += this.pv[j * 3 + 2] * dt
      const s = this.ps[j] * (1 - nl) * (0.6 + 0.4 * Math.sin(nl * 3.14))
      o.position.set(this.px[j * 3], this.px[j * 3 + 1], this.px[j * 3 + 2])
      o.scale.setScalar(Math.max(0.01, s))
      o.rotation.set(0, 0, 0)
      o.updateMatrix()
      this.pts.setMatrixAt(n, o.matrix)
      this.pts.setColorAt(n, col.copy(this.pc[j]).multiplyScalar(1 - nl * 0.5))
      n++
    }
    this.pts.count = n
    this.pts.instanceMatrix.needsUpdate = true
    if (this.pts.instanceColor) this.pts.instanceColor.needsUpdate = true
    for (const r of this.rings) {
      if (!r.on) continue
      r.age += dt
      const u = r.age / r.life
      if (u >= 1) {
        r.on = false
        r.mesh.visible = false
        continue
      }
      r.mesh.scale.setScalar(0.2 + u * r.size)
      ;(r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.85
    }
  }

  get active(): boolean {
    return this.pts.count > 0 || this.smoke.size > 0 || this.rings.some((r) => r.on)
  }

  reset() {
    this.pl.fill(0)
    this.head = 0
    this.pts.count = 0
    this.smoke.clear()
    for (const r of this.rings) {
      r.on = false
      r.mesh.visible = false
    }
  }

  dispose() {
    this.scene.remove(this.pts)
    this.pts.geometry.dispose()
    ;(this.pts.material as THREE.Material).dispose()
    for (const r of this.rings) {
      this.scene.remove(r.mesh)
      ;(r.mesh.material as THREE.Material).dispose()
    }
    this.rg.dispose()
  }
}
