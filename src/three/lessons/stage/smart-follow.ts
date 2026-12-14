import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { PacketRt } from './types'

export class SmartFollow {
  on = true
  readonly disp = new THREE.Vector3()
  private focus = new THREE.Vector3()
  private want = new THREE.Vector3()
  private next = new THREE.Vector3()
  private delta = new THREE.Vector3()

  constructor(
    private camera: THREE.PerspectiveCamera,
    private controls: OrbitControls,
  ) {}

  set(on: boolean) {
    if (!on && this.disp.lengthSq() > 0) {
      this.camera.position.sub(this.disp)
      this.controls.target.sub(this.disp)
      this.disp.set(0, 0, 0)
    }
    this.on = on
  }

  step(dt: number, packets: PacketRt[], look: THREE.Vector3) {
    let n = 0
    this.focus.set(0, 0, 0)
    for (const p of packets) {
      if (p.t <= 0 || p.t >= 1) continue
      this.focus.add(p.obj.position)
      n++
    }
    this.want.set(0, 0, 0)
    if (n > 0)
      this.want
        .copy(this.focus)
        .multiplyScalar(1 / n)
        .sub(look)
        .multiplyScalar(0.55)
    this.want.y = 0
    const k = 1 - Math.exp(-dt * 1.8)
    this.next.copy(this.disp).lerp(this.want, k)
    this.delta.copy(this.next).sub(this.disp)
    this.camera.position.add(this.delta)
    this.controls.target.add(this.delta)
    this.disp.copy(this.next)
  }
}
