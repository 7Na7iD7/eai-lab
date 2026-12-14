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

export class Ripples {
  readonly mesh: THREE.InstancedMesh
  private rOff: THREE.InstancedBufferAttribute
  private rLife: THREE.InstancedBufferAttribute
  private rMat: THREE.ShaderMaterial
  private rn = 420

  constructor(R: number) {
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
      this.reRipple(i, R)
    }
    ig.setAttribute('off', this.rOff)
    ig.setAttribute('life', this.rLife)
    ig.instanceCount = this.rn
    this.rMat = new THREE.ShaderMaterial({
      vertexShader: RIPPLE_V,
      fragmentShader: RIPPLE_F,
      uniforms: { uOpacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    })
    this.mesh = new THREE.InstancedMesh(
      ig as unknown as THREE.BufferGeometry,
      this.rMat,
      1,
    ) as THREE.InstancedMesh
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
  }

  private reRipple(i: number, R: number) {
    const a = this.rOff.array as Float32Array
    a[i * 3] = (Math.random() - 0.5) * R * 1.6
    a[i * 3 + 1] = 0.04
    a[i * 3 + 2] = (Math.random() - 0.5) * R * 1.6
  }

  setLevel(level: number) {
    this.rMat.uniforms.uOpacity.value = 0.55 * level
  }

  update(dt: number, R: number) {
    const lf = this.rLife.array as Float32Array
    for (let i = 0; i < this.rn; i++) {
      lf[i] += dt * 1.7
      if (lf[i] >= 1) {
        lf[i] = 0
        this.reRipple(i, R)
        this.rOff.needsUpdate = true
      }
    }
    this.rLife.needsUpdate = true
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.rMat.dispose()
  }
}
