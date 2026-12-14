import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { createControls } from './controls-setup'
import { fitView, makeTween, tweenPose } from './fit-view'
import { FollowCam } from './follow-cam'
import type { CurveBook } from './curves'
import { SmartDirector } from './smart-director'
import type { SceneState } from './state'
import type { SmartStyle, Tween, ViewName } from './types'

export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400)
  readonly controls: OrbitControls
  readonly director = new SmartDirector()
  view: ViewName = 'smart'
  private smartHold = 0
  private focusId: string | null = null
  private tween: Tween | null = null
  private follower: FollowCam

  constructor(
    canvas: HTMLCanvasElement,
    private st: SceneState,
    private curves: CurveBook,
  ) {
    this.follower = new FollowCam(st, curves)
    this.camera.position.set(0, 26, 34)
    this.controls = createControls(this.camera, canvas)
    this.controls.addEventListener('start', this.onStart)
    this.controls.addEventListener('change', this.onChange)
  }

  private onStart = () => {
    this.tween = null
    this.follower.on = false
    this.smartHold = performance.now() + 5000
    this.st.dirty = true
  }

  private onChange = () => {
    this.st.dirty = true
  }

  setAutoRotate(on: boolean, speed: number) {
    this.controls.autoRotate = on
    this.controls.autoRotateSpeed = speed
    this.st.dirty = true
  }

  setSmartStyle(s: SmartStyle) {
    this.director.style = s
    this.smartHold = 0
    this.st.dirty = true
  }

  refollow() {
    this.follow(this.follower.key)
  }

  follow(key: string | null) {
    this.follower.setKey(key)
    if (this.view === 'follow') this.startFollow()
    this.st.dirty = true
  }

  private startFollow() {
    const target = this.follower.begin()
    if (!target) return
    this.startTween(target.clone().add(new THREE.Vector3(0, 5.5, 9)), target, 0.8)
  }

  fitView(v: 'overview' | 'top') {
    return fitView(this.st.nodes, this.camera, v)
  }

  snapToOverview() {
    const f = this.fitView('overview')
    this.camera.position.copy(f.p)
    this.controls.target.copy(f.l)
    this.controls.update()
  }

  private startTween(p: THREE.Vector3, l: THREE.Vector3, dur: number) {
    this.tween = makeTween(this.camera, this.controls.target, p, l, dur)
    this.st.dirty = true
  }

  private tweenTo(v: 'overview' | 'top') {
    const f = this.fitView(v)
    this.startTween(f.p, f.l, 0.9)
  }

  setView(v: ViewName) {
    this.view = v
    this.follower.on = false
    this.director.reset()
    if (v === 'smart') {
      this.smartHold = 0
      this.tweenTo('overview')
    } else if (v === 'overview' || v === 'top') this.tweenTo(v)
    else if (v === 'node') {
      if (this.focusId && this.st.nodes.has(this.focusId)) this.focusNode(this.focusId)
      else {
        this.view = 'overview'
        this.tweenTo('overview')
      }
    } else this.startFollow()
  }

  focusNode(id: string | null, dist = 1) {
    this.focusId = id
    const n = id ? this.st.nodes.get(id) : null
    if (!n) {
      if (this.view === 'node') this.setView('overview')
      return
    }
    this.view = 'node'
    this.follower.on = false
    const l = new THREE.Vector3(n.pos.x, 1.6, n.pos.z)
    this.startTween(l.clone().add(new THREE.Vector3(0, 5.5 * dist, 9.5 * dist)), l, 0.9)
  }

  step(now: number, dt: number): boolean {
    let moved = false
    if (this.tween) {
      const u = tweenPose(this.tween, now, this.camera, this.controls.target)
      if (u >= 1) {
        this.tween = null
        if (this.view === 'follow') this.follower.on = true
      }
      moved = true
    }
    if (this.follower.on && !this.tween && this.follower.advance(dt, this.camera, this.controls.target))
      moved = true
    if (this.view === 'smart' && this.st.playing && !this.tween && now > this.smartHold) {
      this.director.step(dt, this.st, this.camera, this.controls, this.fitView('overview').l)
      moved = true
    }
    if (this.controls.update()) moved = true
    return moved
  }

  dispose() {
    this.controls.removeEventListener('start', this.onStart)
    this.controls.removeEventListener('change', this.onChange)
    this.controls.dispose()
  }
}
