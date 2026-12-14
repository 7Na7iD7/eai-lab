import * as THREE from 'three'
import type { Car, Parts, Seg } from './types'
import { CS, SPECS } from './constants'
import { asphalt } from './asphalt'
import { buildParts } from './car-parts'
import { buildRoadMeshes, trimSegments } from './road-network'
import { buildFleetMeshes, carCount, carMaterials, paintFleet, spawnCars } from './fleet'

export type { Seg } from './types'

export class Traffic {
  group = new THREE.Group()
  private roads = new THREE.Group()
  private cars: Car[] = []
  private segs: Seg[] = []
  private lens: number[] = []
  private meshes: THREE.InstancedMesh[][] = []
  private head: THREE.InstancedMesh | null = null
  private tail: THREE.InstancedMesh | null = null
  private tex = asphalt()
  private roadMat = new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.9, metalness: 0 })
  private headMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8 })
  private tailMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a })
  private partGeos: Parts[] = SPECS.map((sp, i) => buildParts(sp, i === 2))
  private mats: THREE.Material[] = carMaterials()
  private lightGeo = new THREE.BoxGeometry(0.03, 0.06, 0.13)
  private geos: THREE.BufferGeometry[] = []
  private tmp = new THREE.Object3D()
  private col = new THREE.Color()

  constructor() {
    this.group.add(this.roads)
  }

  private clearCars() {
    for (const list of this.meshes)
      for (const m of list) {
        this.group.remove(m)
        m.dispose()
      }
    this.meshes = []
    if (this.head) this.group.remove(this.head)
    if (this.tail) this.group.remove(this.tail)
    this.head?.dispose()
    this.tail?.dispose()
  }

  set(segs: Seg[], quality: number) {
    for (const g of this.geos) g.dispose()
    this.geos = []
    this.roads.clear()
    this.clearCars()
    const net = trimSegments(segs)
    this.segs = net.segs
    this.lens = net.lens
    this.geos = buildRoadMeshes(this.segs, this.lens, this.roadMat, this.roads)
    const n = carCount(quality, this.segs.length)
    const fleet = spawnCars(n, this.segs.length)
    this.cars = fleet.cars
    this.meshes = buildFleetMeshes(this.group, this.partGeos, this.mats, fleet.counts)
    paintFleet(this.cars, this.meshes, this.col)
    this.head = new THREE.InstancedMesh(this.lightGeo, this.headMat, Math.max(1, n * 2))
    this.tail = new THREE.InstancedMesh(this.lightGeo, this.tailMat, Math.max(1, n * 2))
    this.head.count = n * 2
    this.tail.count = n * 2
    this.head.frustumCulled = false
    this.tail.frustumCulled = false
    this.group.add(this.head, this.tail)
    this.update(0, 0)
  }

  update(dt: number, night: number) {
    if (!this.head || !this.tail) return
    this.headMat.color.setHex(0xfff2c8).multiplyScalar(0.15 + night * 1.8)
    this.tailMat.color.setHex(0xff3a2a).multiplyScalar(0.2 + night * 1.3)
    const cy = Math.cos
    const sy = Math.sin
    this.cars.forEach((c, i) => {
      const s = this.segs[c.road]
      const len = this.lens[c.road]
      const sp = SPECS[c.type]
      c.t += (c.dir * c.speed * dt) / len
      if (c.t > 1) c.t = 0
      if (c.t < 0) c.t = 1
      const ux = (s.bx - s.ax) / len
      const uz = (s.bz - s.az) / len
      const x = s.ax + (s.bx - s.ax) * c.t - uz * c.lane * c.dir
      const z = s.az + (s.bz - s.az) * c.t + ux * c.lane * c.dir
      const yaw = Math.atan2(uz * c.dir, ux * c.dir)
      this.tmp.scale.setScalar(CS)
      this.tmp.position.set(x, 0.02, z)
      this.tmp.rotation.set(0, -yaw, 0)
      this.tmp.updateMatrix()
      for (const m of this.meshes[c.type]) m.setMatrixAt(c.idx, this.tmp.matrix)
      const h = (sp.len / 2) * CS
      for (let k = 0; k < 2; k++) {
        const arr = k === 0 ? this.head! : this.tail!
        const ox = k === 0 ? h + 0.005 : -h - 0.005
        for (let sd = 0; sd < 2; sd++) {
          const oz = (sd ? 1 : -1) * (sp.wid / 2 - 0.1) * CS
          this.tmp.position.set(
            x + ox * cy(yaw) - oz * sy(yaw),
            0.02 + sp.lampY * CS,
            z + ox * sy(yaw) + oz * cy(yaw),
          )
          this.tmp.rotation.set(0, -yaw, 0)
          this.tmp.updateMatrix()
          arr.setMatrixAt(i * 2 + sd, this.tmp.matrix)
        }
      }
    })
    for (const list of this.meshes)
      for (const m of list) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
    this.head.instanceMatrix.needsUpdate = true
    this.tail.instanceMatrix.needsUpdate = true
  }

  dispose() {
    for (const g of this.geos) g.dispose()
    this.clearCars()
    for (const p of this.partGeos) for (const g of Object.values(p)) g.dispose()
    for (const m of this.mats) m.dispose()
    this.lightGeo.dispose()
    this.tex.dispose()
    this.roadMat.dispose()
    this.headMat.dispose()
    this.tailMat.dispose()
  }
}
