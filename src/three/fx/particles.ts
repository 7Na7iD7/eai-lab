import * as THREE from 'three'
import type { V3 } from '../math'

const MAXP = 900

export class Particles {
  readonly mesh: THREE.InstancedMesh
  private px = new Float32Array(MAXP * 3)
  private pv = new Float32Array(MAXP * 3)
  private pl = new Float32Array(MAXP)
  private pm = new Float32Array(MAXP)
  private ps = new Float32Array(MAXP)
  private pg = new Float32Array(MAXP)
  private pc: THREE.Color[] = Array.from({ length: MAXP }, () => new THREE.Color())
  private head = 0
  private o = new THREE.Object3D()

  constructor() {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), mat, MAXP)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3), 3)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.mesh.renderOrder = 5
  }

  burst(p: V3, color: number, k: number, power: number, gravity: number, size: number) {
    const c = new THREE.Color(color)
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

  update(dt: number) {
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
      this.mesh.setMatrixAt(n, o.matrix)
      this.mesh.setColorAt(n, col.copy(this.pc[j]).multiplyScalar(1 - nl * 0.5))
      n++
    }
    this.mesh.count = n
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }

  get live(): boolean {
    return this.mesh.count > 0
  }

  reset() {
    this.pl.fill(0)
    this.head = 0
    this.mesh.count = 0
  }

  dispose() {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
  }
}
