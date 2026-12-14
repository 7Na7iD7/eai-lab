import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ease } from '../../math'
import type { Lesson, V3 } from '../types'
import { SmartFollow } from './smart-follow'
import type { PacketRt } from './types'

export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400)
  readonly controls: OrbitControls
  readonly smart: SmartFollow
  private from = { p: new THREE.Vector3(), l: new THREE.Vector3() }
  private to = { p: new THREE.Vector3(), l: new THREE.Vector3() }
  private t = 1
  private cur: [V3, V3] = [
    [0, 12, 16],
    [0, 0, 0],
  ]
  private moved = false

  constructor(canvas: HTMLCanvasElement) {
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.maxPolarAngle = Math.PI * 0.49
    this.controls.addEventListener('start', () => (this.moved = true))
    this.controls.minDistance = 4
    this.controls.maxDistance = 70
    this.smart = new SmartFollow(this.camera, this.controls)
  }

  setOrbit(on: boolean) {
    this.controls.autoRotate = on
    this.controls.autoRotateSpeed = 1.1
  }

  setAspect(w: number, h: number, lesson: Lesson | null) {
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    if (!this.moved && this.t >= 1) this.go(this.cur, true, lesson)
  }

  go(c: [V3, V3], instant: boolean, lesson: Lesson | null) {
    this.cur = c
    this.moved = false
    this.smart.disp.set(0, 0, 0)
    const l = new THREE.Vector3(...c[1])
    const off = new THREE.Vector3(...c[0]).sub(l)
    let fit = Math.max(1, Math.min(1.5, 1.5 / this.camera.aspect))
    if (lesson && c === lesson.cam) fit = this.fitLesson(lesson, l, off.length())
    const p = off.multiplyScalar(fit).add(l)
    if (instant) {
      this.camera.position.copy(p)
      this.controls.target.copy(l)
      this.t = 1
      this.controls.update()
      return
    }
    this.from.p.copy(this.camera.position)
    this.from.l.copy(this.controls.target)
    this.to.p.copy(p)
    this.to.l.copy(l)
    this.t = 0
  }

  private fitLesson(lesson: Lesson, l: THREE.Vector3, dist: number): number {
    let lo = 1e9
    let hi = -1e9
    for (const d of lesson.actors) {
      const hw = d.model === 'layer' ? (d.w ?? 4) / 2 : 1.5
      lo = Math.min(lo, d.at[0] - hw)
      hi = Math.max(hi, d.at[0] + hw)
    }
    const half = Math.max(Math.abs(lo - l.x), Math.abs(hi - l.x)) + 3
    const th = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect
    return Math.max(1, Math.min(2.6, half / th / dist))
  }

  reset(lesson: Lesson | null) {
    if (lesson) this.go(lesson.cam, false, lesson)
  }

  update(dt: number, packets: PacketRt[]) {
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / 1.4)
      const e = ease(this.t)
      this.camera.position.lerpVectors(this.from.p, this.to.p, e)
      this.controls.target.lerpVectors(this.from.l, this.to.l, e)
    }
    if (this.smart.on && !this.moved && this.t >= 1) this.smart.step(dt, packets, this.to.l)
    this.controls.update()
  }
}
