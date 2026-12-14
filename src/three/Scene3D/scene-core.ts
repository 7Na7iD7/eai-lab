import * as THREE from 'three'
import type { RunResult } from '../../engine/types'
import { buildCues, cuesBetween } from '../cues'
import type { GPUKit } from '../gpu'
import { Fx3D } from '../fx'
import { buildHopIndex } from '../math'
import type { Sound } from '../sound'
import { World } from '../world'
import { CameraRig } from './camera-rig'
import { emitCue } from './cue-emitter'
import { CurveBook } from './curves'
import { FrameLoop } from './frame-loop'
import { GraphLayer } from './graph-layer'
import { NodeAnimator } from './node-animator'
import { PacketLayer } from './packets'
import { Picking } from './picking'
import { RenderPipeline, createRenderer } from './render-pipeline'
import { SceneState } from './state'

export class SceneCore {
  readonly st = new SceneState()
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly rig: CameraRig
  readonly world: World
  readonly curves = new CurveBook(this.st.nodes)
  readonly graph: GraphLayer
  readonly fx3d: Fx3D
  readonly picking: Picking
  readonly anim: NodeAnimator
  readonly pipe: RenderPipeline
  readonly loop: FrameLoop
  private packets: PacketLayer

  constructor(
    canvas: HTMLCanvasElement,
    theme: 'dark' | 'light',
    private gpu: GPUKit | null,
  ) {
    this.renderer = createRenderer(canvas, gpu)
    this.rig = new CameraRig(canvas, this.st, this.curves)
    this.scene.background = null
    this.scene.fog = new THREE.Fog(0xcfe0ee, 90, 260)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.95
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.world = new World(this.scene, gpu ? null : this.renderer, (e) => {
      this.renderer.toneMappingExposure = e
    })
    this.world.setHour(theme === 'dark' ? 21.5 : 13)
    this.graph = new GraphLayer(
      theme,
      this.st,
      this.curves,
      this.world,
      gpu,
      () => this.pipe.governor.tier,
      () => this.rig.snapToOverview(),
    )
    this.scene.add(this.graph.group)
    this.packets = new PacketLayer(this.scene)
    this.fx3d = new Fx3D(this.scene)
    this.picking = new Picking(canvas, this.rig.camera, this.st)
    this.anim = new NodeAnimator(this.st, this.world, this.fx3d, this.picking, this.curves, this.rig.camera)
    this.loop = new FrameLoop(canvas, this.st, this.tick)
    this.pipe = new RenderPipeline(
      canvas,
      this.renderer,
      gpu,
      this.scene,
      this.rig.camera,
      this.st,
      this.world,
      this.fx3d,
    )
    this.loop.start()
  }

  private tick = (now: number, dt: number) => {
    const moved = this.rig.step(now, dt)
    const active = this.pipe.isActive(moved)
    if (!active && !this.st.dirty && !this.pipe.stale(now)) return
    if (this.st.playing) this.st.animT += dt
    this.update(dt)
    this.pipe.draw(now, active, dt)
  }

  private update(dt: number) {
    const st = this.st
    this.graph.uTime.value = st.animT
    if (this.gpu) this.gpu.time.value = st.animT
    const act = this.packets.update(st, this.curves)
    this.anim.sync(dt, act)
    this.world.update(dt)
    this.fx3d.update(dt)
    this.anim.hum(dt)
    this.anim.smoke()
  }

  setResult(r: RunResult | null) {
    const st = this.st
    st.idx = r ? buildHopIndex(r.hops) : { sorted: [], maxDur: 0 }
    st.samples = r ? r.samples : []
    st.cues = r ? buildCues(r) : []
    this.fx3d.reset()
    this.rig.refollow()
    st.dirty = true
  }

  advance(tMs: number, playing: boolean, sound: Sound | null) {
    const st = this.st
    if (playing && tMs > st.t && tMs - st.t < 800) {
      for (const c of cuesBetween(st.cues, st.t, tMs)) {
        const p = this.curves.nodeAnchor(c.node)
        if (!p) continue
        sound?.cue(c.kind, p)
        emitCue(this.fx3d, c, p)
      }
    }
    st.t = tMs
    st.playing = playing
    st.dirty = true
  }

  dispose() {
    this.loop.dispose()
    this.picking.dispose()
    this.rig.dispose()
    this.graph.clear()
    this.world.dispose()
    this.packets.dispose()
    this.fx3d.dispose()
    this.pipe.dispose()
  }
}
