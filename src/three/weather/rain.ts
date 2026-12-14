import * as THREE from 'three'
import { Ripples } from './ripples'

export class Rain {
  group = new THREE.Group()
  private lines: THREE.LineSegments
  private pos: Float32Array
  private vel: Float32Array
  private len: Float32Array
  private n: number
  private mat: THREE.LineBasicMaterial
  private R = 60
  private ripples: Ripples
  private wind = 0

  constructor(n = 5200) {
    this.n = n
    this.pos = new Float32Array(n * 6)
    this.vel = new Float32Array(n)
    this.len = new Float32Array(n)
    const col = new Float32Array(n * 6)
    for (let i = 0; i < n; i++) {
      const near = Math.random()
      this.vel[i] = 38 + near * 26
      this.len[i] = 0.9 + near * 1.6
      const c = 0.45 + Math.random() * 0.55
      for (let k = 0; k < 2; k++) {
        const f = k === 0 ? c : c * 0.25
        col[i * 6 + k * 3] = f
        col[i * 6 + k * 3 + 1] = f
        col[i * 6 + k * 3 + 2] = f
      }
      this.respawn(i, true)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    this.mat = new THREE.LineBasicMaterial({
      color: 0xcfe0ee,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    })
    this.lines = new THREE.LineSegments(g, this.mat)
    this.lines.frustumCulled = false
    this.lines.renderOrder = 5
    this.group.add(this.lines)
    this.ripples = new Ripples(this.R)
    this.group.add(this.ripples.mesh)
    this.group.visible = false
  }

  private respawn(i: number, anywhere: boolean) {
    const x = (Math.random() - 0.5) * this.R * 2
    const z = (Math.random() - 0.5) * this.R * 2
    const y = anywhere ? Math.random() * 46 : 40 + Math.random() * 8
    const k = i * 6
    const L = this.len[i]
    this.pos[k] = x
    this.pos[k + 1] = y
    this.pos[k + 2] = z
    this.pos[k + 3] = x - this.wind * 0.05 * L
    this.pos[k + 4] = y + L
    this.pos[k + 5] = z
  }

  update(dt: number, level: number, cx: number, cz: number, R: number, t = 0) {
    this.group.visible = level > 0.02
    if (!this.group.visible) return
    this.R = Math.max(40, R)
    this.group.position.set(cx, 0, cz)
    this.mat.opacity = 0.5 * level
    this.ripples.setLevel(level)
    this.wind = 3 + Math.sin(t * 0.37) * 1.6 + Math.sin(t * 1.3) * 0.5
    for (let i = 0; i < this.n; i++) {
      const k = i * 6
      const v = this.vel[i] * dt
      const dx = this.wind * 0.05 * v
      this.pos[k] -= dx
      this.pos[k + 3] -= dx
      this.pos[k + 1] -= v
      this.pos[k + 4] -= v
      if (this.pos[k + 1] < 0) this.respawn(i, false)
    }
    ;(this.lines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true
    this.ripples.update(dt, this.R)
  }

  dispose() {
    this.lines.geometry.dispose()
    this.ripples.dispose()
    this.mat.dispose()
  }
}
