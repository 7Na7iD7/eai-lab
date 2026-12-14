import * as THREE from 'three'
import type { Built } from '../models'
import type { ActorDef } from '../types'
import { drawBlobCanvas } from './floor-textures'
import { blobSize } from './layout'
import type { StageContext } from './types'

export class ShadowBlobs {
  private tex: THREE.Texture | null = null

  add(ctx: StageContext, d: ActorDef, built: Built) {
    if (!this.tex) this.tex = ctx.fixed.t(new THREE.CanvasTexture(drawBlobCanvas()))
    const bm = new THREE.MeshBasicMaterial({
      map: this.tex,
      transparent: true,
      depthWrite: false,
      opacity: ctx.th.dark ? 0.9 : 0.55,
    })
    ctx.kit.list.push(bm)
    const blob = new THREE.Mesh(ctx.kit.g(new THREE.PlaneGeometry(1, 1)), bm)
    const sz = blobSize(d)
    blob.scale.set(sz, sz, 1)
    blob.rotation.x = -Math.PI / 2
    blob.position.set(d.at[0], d.at[1] + 0.012, d.at[2])
    blob.renderOrder = 1
    built.group.userData.blob = blob
    ctx.holder.add(blob)
  }
}
