import * as THREE from 'three'
import { Governor, weakDevice } from '../perf'
import type { TopoKind } from '../../engine/topology'
import { SummaryScene } from '../topoSummary'
import { Kit, THEMES, type Theme } from '../kit'
import { KINDS } from './constants'
import { CameraRig } from './camera-rig'
import { EsbScene } from './esb-scene'
import { animateIsland } from './island-animator'
import { buildIsland, clearIsland } from './island-builder'
import { addLights, createIslands, createRenderer } from './scene-setup'
import type { Island, TopoView } from './types'

export class Topo3D {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200)
  private islands: Record<TopoKind, Island>
  private dots: Record<TopoKind, THREE.InstancedMesh>
  private view: TopoView = {
    n: 8,
    fresh: 0,
    rate: 80,
    heat: { p2p: 0, hub: 0, bus: 0 },
    failT: null,
    focus: null,
    esb: null,
    summary: null,
  }
  private builtN = -1
  private raf = 0
  private t0 = performance.now()
  private last = performance.now()
  private mx = 0
  private disposed = false
  private tmp = new THREE.Object3D()
  private th: Theme
  private kit: Kit
  private fixed: Kit
  private esbScene: EsbScene
  private sum: SummaryScene
  private rig = new CameraRig()
  private gov: Governor

  constructor(
    private canvas: HTMLCanvasElement,
    theme: 'dark' | 'light',
  ) {
    this.th = THEMES[theme]
    const dark = this.th.dark
    this.kit = new Kit(this.th)
    this.fixed = new Kit(this.th)
    this.esbScene = new EsbScene(this.th)
    this.gov = new Governor(Math.min(weakDevice() ? 1.25 : 1.5, window.devicePixelRatio || 1))
    this.renderer = createRenderer(canvas, dark, this.gov.pr)
    addLights(this.scene, dark)
    const made = createIslands(this.scene, this.fixed, this.th)
    this.islands = made.islands
    this.dots = made.dots
    this.sum = new SummaryScene(this.th)
    this.scene.add(this.sum.group)
    this.scene.add(this.esbScene.group)
    this.camera.position.set(0, 22, 20)
    this.camera.lookAt(0, 0, 0)
    canvas.addEventListener('pointermove', this.onMove)
    this.resize()
    this.loop()
  }

  private onMove = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect()
    this.mx = ((e.clientX - r.left) / r.width - 0.5) * 2
  }

  set(v: TopoView) {
    const nChanged = v.n !== this.view.n || v.fresh !== this.view.fresh
    this.view = v
    this.sum.set(v.summary)
    if (nChanged || this.builtN < 0) this.rebuild()
  }

  setOrbit(on: boolean) {
    this.rig.setOrbit(on)
  }

  resize() {
    const w = this.canvas.clientWidth || 800
    const h = this.canvas.clientHeight || 420
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.rig.setAspect(w / h)
    this.camera.updateProjectionMatrix()
  }

  private rebuild() {
    const { n, fresh } = this.view
    this.builtN = n
    for (const k of KINDS) clearIsland(this.islands[k])
    this.kit.disposeAll()
    this.kit = new Kit(this.th)
    for (const k of KINDS) buildIsland(k, this.islands[k], this.kit, n, fresh)
  }

  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const npr = this.gov.tick(dt * 1000)
    if (npr !== null) {
      this.renderer.setPixelRatio(npr)
      this.resize()
    }
    const t = (now - this.t0) / 1000
    const v = this.view
    const esbOn = v.esb !== null
    const sumOn = v.summary !== null
    this.esbScene.group.visible = esbOn
    for (const k of KINDS) {
      this.islands[k].group.visible = !esbOn && !sumOn
      this.dots[k].visible = !esbOn && !sumOn
    }
    this.sum.update(t, dt, this.mx)
    this.rig.update(this.camera, dt, esbOn, sumOn, this.mx)
    if (esbOn) {
      this.esbScene.update(v.esb as number, t)
      this.renderer.render(this.scene, this.camera)
      return
    }
    const failing = v.failT !== null && v.failT >= 0.4 && v.failT < 0.6
    const pulse = 0.5 + 0.5 * Math.sin(t * 6)
    for (const k of KINDS) animateIsland(k, this.islands[k], this.dots[k], this.tmp, v, failing, pulse, dt)
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.canvas.removeEventListener('pointermove', this.onMove)
    for (const k of KINDS) clearIsland(this.islands[k])
    this.kit.disposeAll()
    this.fixed.disposeAll()
    this.esbScene.dispose()
    this.sum.dispose()
    this.renderer.dispose()
  }
}
