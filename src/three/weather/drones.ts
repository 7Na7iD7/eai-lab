import * as THREE from 'three'
import { buildDrone, createDroneKit, type Drone } from './drone-model'

export class Drones {
  group = new THREE.Group()
  private list: Drone[] = []
  private ledMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a })
  private mats: THREE.Material[] = []
  private geos: THREE.BufferGeometry[] = []

  constructor(count = 6) {
    const k = createDroneKit(this.ledMat)
    this.mats.push(k.body, k.dark, k.disc, this.ledMat)
    this.geos.push(k.bg, k.ag, k.mg, k.dg, k.cg, k.lg)
    for (let i = 0; i < count; i++) {
      const d = buildDrone(k)
      this.group.add(d.g)
      this.list.push(d)
    }
  }

  update(t: number, cx: number, cz: number, R: number, night: number) {
    this.ledMat.color.setHex(Math.sin(t * 8) > 0 ? 0xff3a2a : 0x3aff6a).multiplyScalar(0.6 + night * 1.2)
    for (const d of this.list) {
      const a = d.ph + t * d.sp
      const x = cx + Math.cos(a) * R * d.rx
      const z = cz + Math.sin(a * 1.3) * R * d.rz
      const nx = cx + Math.cos(a + 0.02) * R * d.rx
      const nz = cz + Math.sin((a + 0.02) * 1.3) * R * d.rz
      d.g.position.set(x, d.h + Math.sin(t * 1.4 + d.ph) * 0.4, z)
      const yaw = Math.atan2(nx - x, nz - z)
      d.g.rotation.set(0.12, yaw, Math.sin(t * 1.1 + d.ph) * 0.05)
      for (const r of d.rotors) r.rotation.y = t * 60
    }
  }

  dispose() {
    for (const g of this.geos) g.dispose()
    for (const m of this.mats) m.dispose()
  }
}
