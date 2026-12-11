import * as THREE from 'three'

const RIPPLE_V = `
attribute vec3 off;
attribute float life;
varying vec2 vUv;
varying float vLife;
void main() {
  vUv = uv;
  vLife = life;
  float r = 0.15 + life * 0.85;
  vec3 p = vec3(position.x * r + off.x, off.y, position.z * r + off.z);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}
`
const RIPPLE_F = `
uniform float uOpacity;
varying vec2 vUv;
varying float vLife;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float ring = smoothstep(0.78, 0.9, d) * (1.0 - smoothstep(0.9, 1.0, d));
  float inner = smoothstep(0.5, 0.62, d) * (1.0 - smoothstep(0.62, 0.74, d)) * 0.45;
  float a = (ring + inner) * (1.0 - vLife) * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.82, 0.9, 0.97, a);
}
`

export class Rain {
  group = new THREE.Group()
  private lines: THREE.LineSegments
  private pos: Float32Array
  private vel: Float32Array
  private len: Float32Array
  private n: number
  private mat: THREE.LineBasicMaterial
  private R = 60
  private ripples: THREE.InstancedMesh
  private rOff: THREE.InstancedBufferAttribute
  private rLife: THREE.InstancedBufferAttribute
  private rMat: THREE.ShaderMaterial
  private rn = 420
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
    this.mat = new THREE.LineBasicMaterial({ color: 0xcfe0ee, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false })
    this.lines = new THREE.LineSegments(g, this.mat)
    this.lines.frustumCulled = false
    this.lines.renderOrder = 5
    this.group.add(this.lines)

    const pg = new THREE.PlaneGeometry(0.9, 0.9)
    pg.rotateX(-Math.PI / 2)
    const ig = new THREE.InstancedBufferGeometry()
    ig.index = pg.index
    ig.setAttribute('position', pg.attributes.position)
    ig.setAttribute('uv', pg.attributes.uv)
    this.rOff = new THREE.InstancedBufferAttribute(new Float32Array(this.rn * 3), 3)
    this.rLife = new THREE.InstancedBufferAttribute(new Float32Array(this.rn), 1)
    for (let i = 0; i < this.rn; i++) {
      this.rLife.array[i] = Math.random()
      this.reRipple(i)
    }
    ig.setAttribute('off', this.rOff)
    ig.setAttribute('life', this.rLife)
    ig.instanceCount = this.rn
    this.rMat = new THREE.ShaderMaterial({ vertexShader: RIPPLE_V, fragmentShader: RIPPLE_F, uniforms: { uOpacity: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })
    this.ripples = new THREE.InstancedMesh(ig as unknown as THREE.BufferGeometry, this.rMat, 1) as THREE.InstancedMesh
    this.ripples.frustumCulled = false
    this.ripples.renderOrder = 4
    this.group.add(this.ripples)
    this.group.visible = false
  }

  private reRipple(i: number) {
    const a = this.rOff.array as Float32Array
    a[i * 3] = (Math.random() - 0.5) * this.R * 1.6
    a[i * 3 + 1] = 0.04
    a[i * 3 + 2] = (Math.random() - 0.5) * this.R * 1.6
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
    this.rMat.uniforms.uOpacity.value = 0.55 * level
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
    const lf = this.rLife.array as Float32Array
    for (let i = 0; i < this.rn; i++) {
      lf[i] += dt * 1.7
      if (lf[i] >= 1) {
        lf[i] = 0
        this.reRipple(i)
        this.rOff.needsUpdate = true
      }
    }
    this.rLife.needsUpdate = true
  }

  dispose() {
    this.lines.geometry.dispose()
    this.ripples.geometry.dispose()
    this.mat.dispose()
    this.rMat.dispose()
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
