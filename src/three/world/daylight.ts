import * as THREE from 'three'
import type { Bounds, SkyColors } from './types'
import { createStars } from './sky-dome'
import type { CloudLayer } from './clouds'

export class Daylight {
  readonly stars = createStars()
  readonly sun = new THREE.DirectionalLight(0xffffff, 2)
  readonly hemi = new THREE.HemisphereLight(0xbfd8ff, 0x303828, 1)
  readonly lampMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8 })
  poolMat: THREE.MeshBasicMaterial | null = null
  private baseSunI = 1
  private baseHemiI = 1
  private baseFar = 260

  constructor(
    private scene: THREE.Scene,
    root: THREE.Group,
  ) {
    root.add(this.stars)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.bias = -0.0004
    this.sun.shadow.normalBias = 0.05
    root.add(this.sun, this.sun.target)
    root.add(this.hemi)
  }

  fitShadow(r: number) {
    const sc = this.sun.shadow.camera
    sc.left = -r
    sc.right = r
    sc.top = r
    sc.bottom = -r
    sc.near = 1
    sc.far = 260
    sc.updateProjectionMatrix()
  }

  setShadows(size: number, on: boolean) {
    this.sun.castShadow = on
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size)
      this.sun.shadow.map?.dispose()
      this.sun.shadow.map = null
    }
  }

  apply(hour: number, s: SkyColors, rainT: number, b: Bounds, clouds: CloudLayer) {
    const ang = ((hour - 6) / 12) * Math.PI
    const day = hour > 5.5 && hour < 18.5
    const el = day ? Math.max(0.18, Math.sin(ang)) : 0.5
    const az = day ? Math.cos(ang) : -Math.cos(((hour + 6) / 12) * Math.PI)
    const D = 120
    this.sun.position.set(b.cx + az * D * 0.85, el * D, b.cz + D * 0.35)
    this.sun.target.position.set(b.cx, 0, b.cz)
    this.sun.color.copy(s.sun)
    this.baseSunI = s.sunI
    this.baseHemiI = s.hemiI
    this.sun.intensity = s.sunI * (1 - 0.55 * rainT)
    this.hemi.color.copy(s.hemiSky)
    this.hemi.groundColor.copy(s.hemiGround)
    this.hemi.intensity = s.hemiI * (1 - 0.25 * rainT)
    if (this.scene.fog) {
      ;(this.scene.fog as THREE.Fog).color.copy(s.fog)
      ;(this.scene.fog as THREE.Fog).near = 90
      this.baseFar = 260 - s.night * 40
      ;(this.scene.fog as THREE.Fog).far = this.baseFar * (1 - 0.5 * rainT)
    }
    this.lampMat.color.setHex(0xfff2c8).multiplyScalar(0.25 + s.night * 1.4)
    this.poolMat!.opacity = Math.min(0.85, s.night * 1.1)
    ;(this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, s.night * 1.2 - 0.2)
    clouds.tint(s.hor, s.night)
  }

  applyWet(wet: number, flash: number) {
    this.sun.intensity = this.baseSunI * (1 - 0.55 * wet)
    this.hemi.intensity = this.baseHemiI * (1 - 0.25 * wet) + flash * 2.6 * wet
    if (this.scene.fog) (this.scene.fog as THREE.Fog).far = this.baseFar * (1 - 0.5 * wet)
  }
}
