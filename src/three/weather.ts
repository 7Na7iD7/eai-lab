import * as THREE from 'three'

export class Rain {
  group = new THREE.Group()
  private lines: THREE.LineSegments
  private pos: Float32Array
  private n: number
  private mat: THREE.LineBasicMaterial
  private R = 60

  constructor(n = 2600) {
    this.n = n
    this.pos = new Float32Array(n * 6)
    for (let i = 0; i < n; i++) this.respawn(i, true)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3))
    this.mat = new THREE.LineBasicMaterial({ color: 0xc4d6e6, transparent: true, opacity: 0, depthWrite: false, fog: false })
    this.lines = new THREE.LineSegments(g, this.mat)
    this.lines.frustumCulled = false
    this.lines.renderOrder = 5
    this.group.add(this.lines)
    this.group.visible = false
  }

  private respawn(i: number, anywhere: boolean) {
    const x = (Math.random() - 0.5) * this.R * 2
    const z = (Math.random() - 0.5) * this.R * 2
    const y = anywhere ? Math.random() * 44 : 44 + Math.random() * 6
    const k = i * 6
    this.pos[k] = x
    this.pos[k + 1] = y
    this.pos[k + 2] = z
    this.pos[k + 3] = x - 0.12
    this.pos[k + 4] = y + 1.5
    this.pos[k + 5] = z
  }

  update(dt: number, level: number, cx: number, cz: number, R: number) {
    this.group.visible = level > 0.02
    if (!this.group.visible) return
    this.R = Math.max(40, R)
    this.group.position.set(cx, 0, cz)
    this.mat.opacity = 0.42 * level
    const v = 46 * dt
    for (let i = 0; i < this.n; i++) {
      const k = i * 6
      this.pos[k + 1] -= v
      this.pos[k + 4] -= v
      this.pos[k] -= 0.05 * v
      this.pos[k + 3] -= 0.05 * v
      if (this.pos[k + 1] < 0) this.respawn(i, false)
    }
    ;(this.lines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true
  }

  dispose() {
    this.lines.geometry.dispose()
    this.mat.dispose()
  }
}

interface Drone {
  g: THREE.Group
  rotors: THREE.Mesh[]
  led: THREE.Mesh
  ph: number
  rx: number
  rz: number
  sp: number
  h: number
}

export class Drones {
  group = new THREE.Group()
  private list: Drone[] = []
  private ledMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a })
  private mats: THREE.Material[] = []
  private geos: THREE.BufferGeometry[] = []

  constructor(count = 6) {
    const body = new THREE.MeshStandardMaterial({ color: 0xe9edf0, roughness: 0.35, metalness: 0.4 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.5, metalness: 0.5 })
    const disc = new THREE.MeshBasicMaterial({ color: 0x9aa7b3, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })
    this.mats.push(body, dark, disc, this.ledMat)
    const bg = new THREE.BoxGeometry(0.7, 0.18, 0.7)
    const ag = new THREE.BoxGeometry(1.5, 0.05, 0.08)
    const mg = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10)
    const dg = new THREE.CircleGeometry(0.42, 18)
    dg.rotateX(-Math.PI / 2)
    const cg = new THREE.SphereGeometry(0.13, 10, 8)
    const lg = new THREE.SphereGeometry(0.05, 8, 6)
    this.geos.push(bg, ag, mg, dg, cg, lg)
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group()
      g.add(new THREE.Mesh(bg, body))
      for (const r of [Math.PI / 4, -Math.PI / 4]) {
        const a = new THREE.Mesh(ag, dark)
        a.rotation.y = r
        g.add(a)
      }
      const rotors: THREE.Mesh[] = []
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const m = new THREE.Mesh(mg, dark)
          m.position.set(sx * 0.53, 0.06, sz * 0.53)
          g.add(m)
          const d = new THREE.Mesh(dg, disc)
          d.position.set(sx * 0.53, 0.14, sz * 0.53)
          g.add(d)
          rotors.push(d)
        }
      const cam = new THREE.Mesh(cg, dark)
      cam.position.set(0.28, -0.13, 0)
      g.add(cam)
      const led = new THREE.Mesh(lg, this.ledMat)
      led.position.set(0, 0.12, 0.34)
      g.add(led)
      g.traverse((o) => {
        o.castShadow = o instanceof THREE.Mesh && o.material !== disc
      })
      this.group.add(g)
      this.list.push({ g, rotors, led, ph: Math.random() * 6.28, rx: 0.5 + Math.random() * 0.45, rz: 0.4 + Math.random() * 0.4, sp: 0.05 + Math.random() * 0.05, h: 9 + Math.random() * 9 })
    }
  }

  update(t: number, cx: number, cz: number, R: number, night: number) {
    this.ledMat.color.setHex(Math.sin(t * 8) > 0 ? 0xff3a2a : 0x3aff6a).multiplyScalar(0.6 + night * 1.2)
    for (const d of this.list) {
      const a = d.ph + t * d.sp
      const x = cx + Math.cos(a) * R * d.rx
      const z = cz + Math.sin(a * 1.3) * R * d.rz
      const nx = cx + Math.cos(a + 0.02) * R * d.rx
      const nz = cz + Math.sin((a + 0.02) * 1.3) * R * d.rz
      d.g.position.set(x, d.h + Math.sin(t * 1.4 + d.ph) * 0.4, z)
      const yaw = Math.atan2(nx - x, nz - z)
      d.g.rotation.set(0.12, yaw, Math.sin(t * 1.1 + d.ph) * 0.05)
      for (const r of d.rotors) r.rotation.y = t * 60
    }
  }

  dispose() {
    for (const g of this.geos) g.dispose()
    for (const m of this.mats) m.dispose()
  }
}
