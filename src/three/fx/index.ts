import type * as THREE from 'three'
import type { V3 } from '../math'
import { Particles } from './particles'
import { Rings } from './rings'

export class Fx3D {
  private particles = new Particles()
  private rings: Rings
  private smoke = new Map<string, { p: V3; acc: number }>()
  private mult = 1

  constructor(private scene: THREE.Scene) {
    scene.add(this.particles.mesh)
    this.rings = new Rings(scene)
  }

  setQuality(m: number) {
    this.mult = m
  }

  burst(p: V3, color: number, n: number, power = 1, gravity = 3.2, size = 1) {
    const k = Math.max(1, Math.round(n * this.mult))
    this.particles.burst(p, color, k, power, gravity, size)
  }

  ring(p: V3, color: number, size = 1.6, life = 0.9) {
    this.rings.spawn(p, color, size, life)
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
        this.burst(
          { x: s.p.x + (Math.random() - 0.5) * 0.5, y: s.p.y + 0.5, z: s.p.z + (Math.random() - 0.5) * 0.5 },
          0xff4d5e,
          1,
          0.18,
          -0.35,
          1.6,
        )
      }
    }
    this.particles.update(dt)
    this.rings.update(dt)
  }

  get active(): boolean {
    return this.particles.live || this.smoke.size > 0 || this.rings.live
  }

  reset() {
    this.particles.reset()
    this.smoke.clear()
    this.rings.reset()
  }

  dispose() {
    this.scene.remove(this.particles.mesh)
    this.particles.dispose()
    this.rings.dispose()
  }
}
