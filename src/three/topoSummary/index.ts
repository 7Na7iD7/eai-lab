import * as THREE from 'three'
import type { TopoKind } from '../../engine/topology'
import { Kit, type Theme } from '../kit'
import type { Built } from '../lessons/models'
import { KINDS, PX, RX } from './constants'
import { ease } from './helpers'
import { buildPodium } from './podium'
import { buildPrisms } from './prisms'
import { buildStatic } from './static-scene'
import type { Pillar } from './types'

export class SummaryScene {
  group = new THREE.Group()
  private fixed: Kit
  private dyn: Kit
  private radar = new THREE.Group()
  private prisms = new THREE.Group()
  private pod = new THREE.Group()
  private key = ''
  private intro = 0
  private builts: Built[] = []
  private star: THREE.Object3D | null = null
  private beam: THREE.Mesh | null = null
  private pillars: Pillar[] = []

  constructor(private th: Theme) {
    this.fixed = new Kit(th)
    this.dyn = new Kit(th)
    this.group.visible = false
    buildStatic(this.fixed, th, this.radar, this.pod)
    this.group.add(this.radar, this.pod)
    this.radar.position.x = RX
    this.pod.position.x = PX
    this.radar.add(this.prisms)
  }

  set(scores: Record<TopoKind, number[]> | null) {
    this.group.visible = scores !== null
    if (!scores) {
      this.key = ''
      return
    }
    const key = KINDS.map((k) => scores[k].map((v) => v.toFixed(3)).join(',')).join('|')
    if (key === this.key) return
    this.key = key
    this.intro = 0
    this.rebuild(scores)
  }

  private rebuild(scores: Record<TopoKind, number[]>) {
    this.dyn.disposeAll()
    this.prisms.clear()
    this.pod.children.filter((c) => c.userData.dyn).forEach((c) => this.pod.remove(c))
    this.pillars = buildPrisms(this.dyn, this.th, scores, this.prisms)
    const pd = buildPodium(this.dyn, this.th, scores, this.pod)
    this.builts = pd.builts
    this.star = pd.star
    this.beam = pd.beam
  }

  update(t: number, dt: number, mx: number) {
    if (!this.group.visible) return
    this.intro = Math.min(1.4, this.intro + dt)
    const e = ease(this.intro / 1.2)
    this.prisms.scale.set(1, Math.max(0.001, e), 1)
    this.prisms.position.y = -0.2 * (1 - e)
    for (const p of this.pillars) {
      const o = p.m
      o.visible = e > 0.85 || !(o instanceof THREE.Sprite)
    }
    this.radar.rotation.y = Math.sin(t * 0.22) * 0.5 + mx * 0.25
    if (this.star) {
      this.star.rotation.y = t * 1.6
      this.star.position.y += Math.sin(t * 2.4) * 0.004
    }
    if (this.beam) (this.beam.material as THREE.MeshBasicMaterial).opacity = 0.08 + 0.04 * Math.sin(t * 1.5)
    for (const b of this.builts) {
      for (const s of b.spin) s.o.rotation.y += s.s * dt
      for (const m of b.blink) m.emissiveIntensity = 1 + Math.sin(t * 7 + m.id) * 0.6
    }
  }

  dispose() {
    this.fixed.disposeAll()
    this.dyn.disposeAll()
  }
}
