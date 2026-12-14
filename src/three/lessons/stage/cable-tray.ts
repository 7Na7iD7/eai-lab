import * as THREE from 'three'
import type { Lesson } from '../types'
import type { StageContext } from './types'

function buildSign(ctx: StageContext, id: string): THREE.Mesh {
  const sign = new THREE.Mesh(ctx.kit.g(new THREE.PlaneGeometry(2.4, 0.4)), ctx.kit.b(0xffffff))
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = 84
  const c2 = cv.getContext('2d')!
  c2.fillStyle = '#e8c23a'
  c2.fillRect(0, 0, 512, 84)
  c2.fillStyle = '#111'
  c2.font = '800 40px Consolas, "DejaVu Sans Mono", monospace'
  c2.textAlign = 'center'
  c2.textBaseline = 'middle'
  c2.fillText('CABLE TRAY  A-' + id.slice(0, 4).toUpperCase(), 256, 44)
  const tx = ctx.kit.t(new THREE.CanvasTexture(cv))
  tx.colorSpace = THREE.SRGBColorSpace
  ;(sign.material as THREE.MeshBasicMaterial).map = tx
  return sign
}

export function addCableTray(ctx: StageContext, l: Lesson) {
  const { kit } = ctx
  const xs = l.actors.filter((d) => d.model !== 'layer').map((d) => d.at[0])
  const zs = l.actors.filter((d) => d.model !== 'layer').map((d) => d.at[2])
  if (!xs.length) return
  const x0 = Math.min(...xs) - 3
  const x1 = Math.max(...xs) + 3
  const z = Math.min(...zs) - 4.2
  const len = x1 - x0
  const y = 4.2
  const steel = kit.m(0x8b97a3, { metal: 0.9, rough: 0.35 })
  const dark = kit.m(0x3a444e, { metal: 0.7, rough: 0.5 })
  const g = new THREE.Group()
  const rail = kit.g(new THREE.BoxGeometry(len, 0.07, 0.04))
  for (const dz of [-0.28, 0.28]) {
    const r = new THREE.Mesh(rail, steel)
    r.position.set((x0 + x1) / 2, y, z + dz)
    g.add(r)
    const lip = new THREE.Mesh(kit.g(new THREE.BoxGeometry(len, 0.1, 0.012)), steel)
    lip.position.set((x0 + x1) / 2, y + 0.04, z + dz)
    g.add(lip)
  }
  const rungs = Math.floor(len / 0.5)
  const rung = new THREE.InstancedMesh(kit.g(new THREE.BoxGeometry(0.035, 0.025, 0.56)), dark, rungs)
  const o = new THREE.Object3D()
  for (let i = 0; i < rungs; i++) {
    o.position.set(x0 + 0.25 + i * 0.5, y - 0.02, z)
    o.updateMatrix()
    rung.setMatrixAt(i, o.matrix)
  }
  g.add(rung)
  const rod = kit.g(new THREE.CylinderGeometry(0.012, 0.012, 2.4, 6))
  for (let x = x0 + 1; x < x1; x += 3.2)
    for (const dz of [-0.28, 0.28]) {
      const r = new THREE.Mesh(rod, dark)
      r.position.set(x, y + 1.2, z + dz)
      g.add(r)
    }
  const cols = [0xe0b400, 0x1aa6b4, 0x2c5fb8, 0xe56f1f]
  cols.forEach((c, i) => {
    const cb = new THREE.Mesh(
      kit.g(new THREE.CylinderGeometry(0.035, 0.035, len - 0.4, 10)),
      kit.m(c, { rough: 0.45, metal: 0.05 }),
    )
    cb.rotation.z = Math.PI / 2
    cb.position.set((x0 + x1) / 2, y + 0.04, z - 0.18 + i * 0.12)
    g.add(cb)
  })
  const sign = buildSign(ctx, l.id)
  sign.position.set(x0 + 3, y - 0.45, z + 0.31)
  g.add(sign)
  ctx.holder.add(g)
}
