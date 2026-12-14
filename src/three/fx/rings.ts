import * as THREE from 'three'
import type { V3 } from '../math'

const MAXR = 40

interface Ring {
  mesh: THREE.Mesh
  age: number
  life: number
  size: number
  on: boolean
}

export class Rings {
  private rings: Ring[] = []
  private rg = new THREE.RingGeometry(0.82, 1, 48)

  constructor(private scene: THREE.Scene) {
    for (let i = 0; i < MAXR; i++) {
      const m = new THREE.Mesh(
        this.rg,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
      )
      m.rotation.x = -Math.PI / 2
      m.visible = false
      m.renderOrder = 4
      scene.add(m)
      this.rings.push({ mesh: m, age: 0, life: 1, size: 1, on: false })
    }
  }

  spawn(p: V3, color: number, size: number, life: number) {
    const r =
      this.rings.find((x) => !x.on) ?? this.rings.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b))
    r.on = true
    r.age = 0
    r.life = life
    r.size = size
    r.mesh.position.set(p.x, p.y, p.z)
    ;(r.mesh.material as THREE.MeshBasicMaterial).color.set(color)
    r.mesh.visible = true
  }

  update(dt: number) {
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

  get live(): boolean {
    return this.rings.some((r) => r.on)
  }

  reset() {
    for (const r of this.rings) {
      r.on = false
      r.mesh.visible = false
    }
  }

  dispose() {
    for (const r of this.rings) {
      this.scene.remove(r.mesh)
      ;(r.mesh.material as THREE.Material).dispose()
    }
    this.rg.dispose()
  }
}
