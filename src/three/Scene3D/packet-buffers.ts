import * as THREE from 'three'
import type { Hop } from '../../engine/types'
import { ACK_COLOR, NACK_COLOR, type V3 } from '../math'
import { MAX_BURST, MAX_DOT, MAX_MSG } from './constants'

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, max: number, colored: boolean) {
  const m = new THREE.InstancedMesh(geo, mat, max)
  m.count = 0
  m.frustumCulled = false
  if (colored) m.setColorAt(0, new THREE.Color(0xffffff))
  return m
}

export class PacketBuffers {
  private msgMesh = instanced(
    new THREE.BoxGeometry(0.46, 0.07, 0.62),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    MAX_MSG,
    true,
  )
  private dotMesh = instanced(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    MAX_DOT,
    true,
  )
  private burstMesh = instanced(
    new THREE.SphereGeometry(0.07, 8, 6),
    new THREE.MeshBasicMaterial({
      color: 0xff8a4d,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    MAX_BURST,
    false,
  )
  private o = new THREE.Object3D()
  private col = new THREE.Color()
  ne = 0
  nd = 0
  nb = 0

  constructor(scene: THREE.Scene) {
    scene.add(this.msgMesh)
    scene.add(this.dotMesh)
    scene.add(this.burstMesh)
  }

  putEnv(p: V3, tan: V3, scale: number, color: number, dy = 0) {
    if (this.ne >= MAX_MSG) return
    const o = this.o
    o.position.set(p.x, p.y + 0.14 + dy, p.z)
    o.scale.set(scale, scale, scale)
    o.lookAt(p.x + tan.x, p.y + 0.14 + dy + tan.y, p.z + tan.z)
    o.updateMatrix()
    this.msgMesh.setMatrixAt(this.ne, o.matrix)
    this.msgMesh.setColorAt(this.ne, this.col.setHex(color))
    this.ne++
  }

  putDot(q: V3, h: Hop) {
    const o = this.o
    o.position.set(q.x, q.y + 0.1, q.z)
    o.scale.setScalar(h.kind === 'ack' ? 1 : 1.25)
    o.rotation.set(0, 0, 0)
    o.updateMatrix()
    this.dotMesh.setMatrixAt(this.nd, o.matrix)
    this.dotMesh.setColorAt(this.nd, this.col.setHex(h.kind === 'ack' ? ACK_COLOR : NACK_COLOR))
    this.nd++
  }

  putDebris(q: V3, h: Hop, f: number) {
    const o = this.o
    for (let k = 0; k < 7 && this.nb < MAX_BURST; k++) {
      const a = h.id * 0.7 + k * 0.897
      const r = f * 1.1
      o.position.set(
        q.x + Math.cos(a) * r,
        q.y + 0.3 + Math.sin(f * 3.2) * 0.5 * (k % 2 ? 1 : 0.6),
        q.z + Math.sin(a) * r,
      )
      o.scale.setScalar((1 - f) * 1.2)
      o.rotation.set(0, 0, 0)
      o.updateMatrix()
      this.burstMesh.setMatrixAt(this.nb++, o.matrix)
    }
  }

  reset() {
    this.ne = 0
    this.nd = 0
    this.nb = 0
  }

  flush() {
    const env = this.msgMesh
    const dots = this.dotMesh
    const bursts = this.burstMesh
    env.count = this.ne
    env.instanceMatrix.needsUpdate = true
    if (env.instanceColor) env.instanceColor.needsUpdate = true
    dots.count = this.nd
    dots.instanceMatrix.needsUpdate = true
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true
    bursts.count = this.nb
    bursts.instanceMatrix.needsUpdate = true
  }

  dispose() {
    for (const m of [this.msgMesh, this.dotMesh, this.burstMesh]) {
      m.geometry.dispose()
      ;(m.material as THREE.Material).dispose()
      m.dispose()
    }
  }
}
