import * as THREE from 'three'

export class CameraRig {
  camBase = { y: 24, z: 22 }
  private cp = new THREE.Vector3(Number.NaN, 0, 0)
  private orbitOn = false
  private orbitA = 0
  private look = new THREE.Vector3(0, 0, 0)

  setOrbit(on: boolean) {
    this.orbitOn = on
  }

  setAspect(aspect: number) {
    const need = 50 / aspect
    this.camBase = { y: Math.max(24, need * 1.0), z: Math.max(22, need * 0.9) }
  }

  update(cam: THREE.PerspectiveCamera, dt: number, esbOn: boolean, sumOn: boolean, mx: number) {
    if (Number.isNaN(this.cp.x)) this.cp.copy(cam.position)
    this.cp.x += ((esbOn ? mx * 1.2 : mx * 4) - this.cp.x) * 0.04
    const ty = esbOn ? this.camBase.y * 0.56 : sumOn ? this.camBase.y * 0.8 : this.camBase.y
    const tz = esbOn ? this.camBase.z * 0.84 : sumOn ? this.camBase.z * 1.0 : this.camBase.z
    this.cp.y += (ty - this.cp.y) * 0.06
    this.cp.z += (tz - this.cp.z) * 0.06
    this.orbitA +=
      ((this.orbitOn ? this.orbitA + dt * 0.16 : 0) - this.orbitA) *
      (this.orbitOn ? 1 : Math.min(1, dt * 2.2))
    const ca = Math.cos(this.orbitA)
    const sa = Math.sin(this.orbitA)
    cam.position.set(this.cp.x * ca + this.cp.z * sa, this.cp.y, -this.cp.x * sa + this.cp.z * ca)
    const tl = esbOn ? 2 : sumOn ? 0.6 : 0
    this.look.y += (tl - this.look.y) * 0.06
    cam.lookAt(this.look)
  }
}
