import * as THREE from 'three'
import type { CableCtx } from './types'

export function addClipsAndTags({ kit, group, curve, o, r, len }: CableCtx): void {
  const clip = kit.m(0xc3cbd2, { metal: 1, rough: 0.3 })
  const tie = kit.m(0xe9ecef, { metal: 0, rough: 0.6 })
  const ring = kit.g(new THREE.TorusGeometry(r * 1.18, r * 0.2, 8, 18))
  const tag = kit.g(new THREE.BoxGeometry(r * 5.2, r * 0.22, r * 2.4))
  const lbl = o.label ?? 'LINK'
  const tkey = 'ctag|' + lbl + '|' + o.jacket.name
  let ttex = kit.cache.get(tkey)
  if (!ttex) {
    const cv = document.createElement('canvas')
    cv.width = 512
    cv.height = 240
    const g2 = cv.getContext('2d')!
    g2.fillStyle = '#f4f2ea'
    g2.fillRect(0, 0, 512, 240)
    g2.fillStyle = '#' + o.jacket.hex.toString(16).padStart(6, '0')
    g2.fillRect(0, 0, 512, 46)
    g2.fillStyle = '#12181e'
    g2.font = '800 92px Consolas, "DejaVu Sans Mono", monospace'
    g2.textAlign = 'center'
    g2.textBaseline = 'middle'
    g2.fillText(lbl, 256, 128)
    g2.font = '600 34px Consolas, "DejaVu Sans Mono", monospace'
    g2.fillText(o.jacket.name, 256, 206)
    ttex = new THREE.CanvasTexture(cv)
    ttex.colorSpace = THREE.SRGBColorSpace
    ttex.anisotropy = 8
    kit.t(ttex)
    kit.cache.set(tkey, ttex)
  }
  const tagTop = kit.m(0xffffff, { rough: 0.55, metal: 0 })
  tagTop.map = ttex
  const tagMats = [tie, tie, tagTop, tie, tie, tie]
  const count = Math.max(0, Math.floor(len / 1.5) - 1)
  for (let i = 1; i <= count; i++) {
    const u = i / (count + 1)
    const p = curve.getPointAt(u)
    const tan = curve.getTangentAt(u)
    const m = new THREE.Mesh(ring, i % 2 ? clip : tie)
    m.position.copy(p)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan)
    group.add(m)
    if (i % 2 === 0) {
      const tg = new THREE.Mesh(tag, tagMats)
      tg.position.copy(p).add(new THREE.Vector3(0, r * 1.5, 0))
      tg.quaternion.copy(m.quaternion)
      group.add(tg)
    }
  }
}
