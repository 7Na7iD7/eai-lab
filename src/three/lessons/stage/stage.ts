import * as THREE from 'three'
import { Kit, THEMES, type Theme } from '../../kit'
import { Governor, weakDevice } from '../../perf'
import { persistentActs, type Lesson } from '../types'
import { ActDispatcher } from './acts'
import { ActorManager } from './actors'
import { CameraRig } from './camera-rig'
import { addCableTray } from './cable-tray'
import { OUTDOOR_LESSONS } from './constants'
import { Ripples, Trail } from './effects'
import { Floor } from './floor'
import { FrameLoop } from './frame-loop'
import { addLink, updateLinks } from './links'
import { lastCamera } from './last-camera'
import { Packets } from './packets'
import { addLights, createPost, createRenderer, setupEnvironment } from './renderer-setup'
import type { StageContext } from './types'
import type { GlPost } from '../../glpost'

export class Stage {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private th: Theme
  private ctx: StageContext
  private rig: CameraRig
  private post: GlPost
  private envTex: THREE.Texture
  private floor: Floor
  private trail: Trail
  private ripples: Ripples
  private packets: Packets
  private actors: ActorManager
  private acts: ActDispatcher
  private loop: FrameLoop
  private lesson: Lesson | null = null
  private lastW = 0
  private lastH = 0
  private colTmp = new THREE.Color()

  constructor(canvas: HTMLCanvasElement, theme: 'dark' | 'light') {
    this.th = THEMES[theme]
    const gov = new Governor(Math.min(weakDevice() ? 1.25 : 1.5, window.devicePixelRatio || 1))
    this.renderer = createRenderer(canvas, this.th, gov.pr)
    this.envTex = setupEnvironment(this.renderer, this.scene, this.th)
    const holder = new THREE.Group()
    this.scene.add(holder)
    this.ctx = {
      scene: this.scene,
      holder,
      th: this.th,
      kit: new Kit(this.th),
      fixed: new Kit(this.th),
      actors: new Map(),
      links: [],
      time: 0,
    }
    this.rig = new CameraRig(canvas)
    this.post = createPost(this.renderer, this.scene, this.rig.camera, this.th)
    addLights(this.scene, this.th)
    this.floor = new Floor(this.ctx)
    this.trail = new Trail(this.ctx.fixed, this.scene)
    this.ripples = new Ripples(this.ctx.fixed, this.scene)
    this.packets = new Packets(this.ctx, this.trail, this.ripples)
    this.actors = new ActorManager(this.ctx)
    this.acts = new ActDispatcher(this.ctx, this.actors, this.packets, this.ripples)
    this.loop = new FrameLoop(
      this.renderer,
      this.post,
      gov,
      () => this.resize(this.lastW, this.lastH),
      (dt) => this.update(dt),
    )
  }

  setSmart(on: boolean) {
    this.rig.smart.set(on)
  }

  setOrbit(on: boolean) {
    this.rig.setOrbit(on)
  }

  resize(w: number, h: number) {
    if (w < 2 || h < 2) return
    this.lastW = w
    this.lastH = h
    this.renderer.setSize(w, h, false)
    this.post.setSize(w, h)
    this.rig.setAspect(w, h, this.lesson)
  }

  load(l: Lesson) {
    this.floor.setLesson(l.id)
    this.clear()
    this.lesson = l
    for (const d of l.actors) this.actors.add(d)
    for (const k of l.links) addLink(this.ctx, k.a, k.b, k.color, k.dash ?? false)
    if (!OUTDOOR_LESSONS.includes(l.id)) addCableTray(this.ctx, l)
    this.rig.go(l.cam, true, l)
  }

  resetView() {
    this.rig.reset(this.lesson)
  }

  goto(i: number, animate: boolean) {
    const l = this.lesson
    if (!l) return
    this.packets.drop()
    this.actors.resetState()
    for (const a of persistentActs(l, i)) this.acts.apply(a, true)
    const s = l.steps[i]
    if (!s) return
    if (animate) for (const a of s.acts) this.acts.apply(a, false)
    else for (const a of s.acts) if (a.k !== 'send') this.acts.apply(a, true)
    this.rig.go(s.cam ?? lastCamera(l, i), !animate, l)
  }

  private clear() {
    this.actors.clear()
    this.packets.drop()
    this.trail.reset()
    this.ctx.kit.disposeAll()
    this.ctx.kit = new Kit(this.th)
  }

  private update(dt: number) {
    const { ctx, rig } = this
    ctx.time += dt
    rig.update(dt, this.packets.list)
    const k = Math.max(0.85, Math.min(1.7, rig.camera.position.distanceTo(rig.controls.target) / 24))
    this.actors.update(dt, k)
    this.packets.growLabels(k)
    this.floor.update(dt, ctx.time)
    updateLinks(ctx, dt, this.colTmp)
    this.packets.update(dt)
    this.ripples.update(dt)
    this.trail.update(dt)
  }

  dispose() {
    this.loop.stop()
    this.post.dispose()
    this.envTex.dispose()
    this.rig.controls.dispose()
    this.ctx.kit.disposeAll()
    this.ctx.fixed.disposeAll()
    this.renderer.dispose()
  }
}
