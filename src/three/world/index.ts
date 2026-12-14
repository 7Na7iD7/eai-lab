import * as THREE from 'three'
import { Traffic, type Seg } from '../traffic'
import { Drones, Rain } from '../weather'
import { Kit } from '../kit'
import type { Bounds, Pt } from './types'
import { sky } from './sky'
import { createSkyDome, paintSky } from './sky-dome'
import { CloudLayer } from './clouds'
import { createPoolMaterial, placeLamps } from './lamps'
import { placeTrees } from './trees'
import { buildEnvironment } from './environment'
import { createCurb, createGround, createPlaza, layoutPlaza } from './ground'
import { Daylight } from './daylight'
import { Atmosphere } from './atmosphere'
import { PLAIN_THEME, plazaExtent } from './layout'

export type { Pt } from './types'

export class World {
  hour = 13
  night = 0
  private kit = new Kit(PLAIN_THEME)
  private root = new THREE.Group()
  private skyMesh: THREE.Mesh
  private skyGeo: THREE.SphereGeometry
  private daylight: Daylight
  private plaza: THREE.Mesh
  private curb: THREE.Mesh
  private trees: THREE.InstancedMesh[] = []
  private lamps = new THREE.Group()
  private clouds: CloudLayer
  private traffic = new Traffic()
  private rain = new Rain()
  private drones = new Drones()
  private air = new Atmosphere()
  private clock = 0
  private pmrem: THREE.PMREMGenerator | null
  private envTarget: THREE.WebGLRenderTarget | null = null
  private lastEnvHour = -99
  private bounds: Bounds = { cx: 0, cz: 0, r: 30 }

  constructor(
    private scene: THREE.Scene,
    private renderer: THREE.WebGLRenderer | null,
    private onTone: (e: number) => void,
  ) {
    scene.add(this.root)
    const dome = createSkyDome()
    this.skyGeo = dome.geo
    this.skyMesh = dome.mesh
    this.root.add(this.skyMesh)
    this.daylight = new Daylight(scene, this.root)
    this.root.add(createGround(this.kit))
    this.root.add(this.traffic.group, this.rain.group, this.drones.group)
    this.plaza = createPlaza(this.kit)
    this.root.add(this.plaza)
    this.curb = createCurb(this.kit)
    this.root.add(this.curb)
    this.root.add(this.lamps)
    this.clouds = new CloudLayer(this.root, this.kit)
    this.daylight.poolMat = createPoolMaterial(this.kit)
    this.pmrem = renderer ? new THREE.PMREMGenerator(renderer) : null
    this.setHour(13, true)
  }

  setLayout(pts: Pt[]) {
    const { w, d, cx, cz } = plazaExtent(pts)
    this.bounds = { cx, cz, r: Math.hypot(w, d) / 2 }
    layoutPlaza(this.plaza, this.curb, cx, cz, w, d)
    this.daylight.fitShadow(this.bounds.r + 8)
    placeLamps(this.lamps, this.daylight.lampMat, this.daylight.poolMat!, cx, cz, w, d)
    this.trees = placeTrees(this.root, this.trees, cx, cz, w, d)
    this.setHour(this.hour, true)
  }

  setShadows(size: number, on: boolean) {
    this.daylight.setShadows(size, on)
  }

  setHour(h: number, force = false) {
    this.hour = ((h % 24) + 24) % 24
    const s = sky(this.hour)
    this.night = s.night
    paintSky(this.skyGeo, s)
    this.daylight.apply(this.hour, s, this.air.rainT, this.bounds, this.clouds)
    this.onTone(s.exposure)
    if (this.pmrem && this.renderer && (force || Math.abs(this.hour - this.lastEnvHour) > 0.4)) {
      this.lastEnvHour = this.hour
      const t = buildEnvironment(this.pmrem, this.skyMesh, this.daylight.sun, this.daylight.hemi)
      this.envTarget?.dispose()
      this.envTarget = t
      this.scene.environment = t.texture
      this.scene.environmentIntensity = 0.55 + (1 - this.night) * 0.35
    }
  }

  setRoads(segs: Seg[], quality: number) {
    this.traffic.set(segs, quality)
  }

  setRain(on: boolean) {
    this.air.rainTarget = on ? 1 : 0
  }

  get raining(): boolean {
    return this.air.rainTarget > 0
  }

  update(dt: number) {
    this.clock += dt
    this.traffic.update(dt, this.night)
    const b = this.bounds
    this.drones.update(this.clock, b.cx, b.cz, Math.max(14, b.r * 0.7), this.night)
    this.air.step(dt)
    this.rain.update(dt, this.air.rainT, b.cx, b.cz, b.r + 12, this.clock)
    const wet = this.air.rainT
    const pm = this.plaza.material as THREE.MeshStandardMaterial
    pm.roughness = 0.78 - wet * 0.46
    pm.metalness = 0.02 + wet * 0.1
    this.daylight.applyWet(wet, this.air.strike(dt))
    this.clouds.drift(dt, wet)
  }

  dispose() {
    this.scene.remove(this.root)
    this.scene.environment = null
    this.envTarget?.dispose()
    this.pmrem?.dispose()
    this.skyGeo.dispose()
    ;(this.skyMesh.material as THREE.Material).dispose()
    this.clouds.dispose()
    for (const t of this.trees) t.dispose()
    this.traffic.dispose()
    this.rain.dispose()
    this.drones.dispose()
    this.kit.disposeAll()
  }
}
