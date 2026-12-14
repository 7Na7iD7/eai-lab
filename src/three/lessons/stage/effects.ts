import * as THREE from 'three'
import type { Kit } from '../../kit'
import { RIPPLES, TRAIL } from './constants'

interface Ripple {
  mesh: THREE.Mesh
  t: number
  active: boolean
}

export class Trail {
  private mesh: THREE.InstancedMesh
  private age = new Float32Array(TRAIL)
  private head = 0
  private tmp = new THREE.Object3D()

  constructor(fixed: Kit, scene: THREE.Scene) {
    const tg = fixed.g(new THREE.SphereGeometry(0.09, 8, 6))
    const tm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false })
    fixed.list.push(tm)
    this.mesh = new THREE.InstancedMesh(tg, tm, TRAIL)
    this.mesh.frustumCulled = false
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TRAIL * 3), 3)
    this.tmp.scale.setScalar(0)
    this.tmp.updateMatrix()
    for (let i = 0; i < TRAIL; i++) {
      this.mesh.setMatrixAt(i, this.tmp.matrix)
      this.age[i] = 99
    }
    scene.add(this.mesh)
  }

  reset() {
    for (let i = 0; i < TRAIL; i++) this.age[i] = 99
  }

  emit(p: THREE.Vector3, color: THREE.Color) {
    const i = this.head
    this.head = (i + 1) % TRAIL
    this.age[i] = 0
    this.tmp.position.copy(p)
    this.tmp.scale.setScalar(1)
    this.tmp.updateMatrix()
    this.mesh.setMatrixAt(i, this.tmp.matrix)
    this.mesh.setColorAt(i, color)
  }

  update(dt: number) {
    let any = false
    for (let i = 0; i < TRAIL; i++) {
      const age = this.age[i]
      if (age >= 99) continue
      this.age[i] = age + dt
      const k = Math.max(0, 1 - this.age[i] / 0.7)
      this.mesh.getMatrixAt(i, this.tmp.matrix)
      this.tmp.matrix.decompose(this.tmp.position, this.tmp.quaternion, this.tmp.scale)
      this.tmp.scale.setScalar(k)
      this.tmp.updateMatrix()
      this.mesh.setMatrixAt(i, this.tmp.matrix)
      if (k === 0) this.age[i] = 99
      any = true
    }
    if (any) {
      this.mesh.instanceMatrix.needsUpdate = true
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
    }
  }
}

export class Ripples {
  private list: Ripple[] = []

  constructor(fixed: Kit, scene: THREE.Scene) {
    const rg = fixed.g(new THREE.RingGeometry(0.9, 1, 48))
    for (let i = 0; i < RIPPLES; i++) {
      const m = new THREE.Mesh(
        rg,
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      )
      fixed.list.push(m.material as THREE.Material)
      m.rotation.x = -Math.PI / 2
      m.visible = false
      scene.add(m)
      this.list.push({ mesh: m, t: 0, active: false })
    }
  }

  private acquire(x: number, y: number, z: number): THREE.MeshBasicMaterial | null {
    const r = this.list.find((q) => !q.active)
    if (!r) return null
    r.active = true
    r.t = 0
    r.mesh.visible = true
    r.mesh.position.set(x, y, z)
    return r.mesh.material as THREE.MeshBasicMaterial
  }

  ring(x: number, y: number, z: number, hex: number) {
    this.acquire(x, y + 0.06, z)?.color.setHex(hex)
  }

  burst(p: THREE.Vector3, color: THREE.Color) {
    this.acquire(p.x, Math.max(0.06, p.y - 0.8), p.z)?.color.copy(color)
  }

  update(dt: number) {
    for (const r of this.list) {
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
  }
}
