import * as THREE from 'three'
import { FONT, roundRect } from './canvas'
import type { Kit } from './kit'

export function makeTag(kit: Kit, text: string, color: string): THREE.Sprite {
  const key = `tag|${text}|${color}|${kit.th.dark}`
  let tex = kit.cache.get(key)
  const W = 256
  const H = 64
  if (!tex) {
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const c = cv.getContext('2d')!
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = kit.th.labelBg
    roundRect(c, 4, 4, W - 8, H - 8, 16)
    c.fill()
    c.fillStyle = color
    c.font = `600 30px "JetBrains Mono", ${FONT}`
    c.fillText(text, W / 2, H / 2 + 2)
    tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    kit.t(tex)
    kit.cache.set(key, tex)
  }
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  kit.list.push(mat)
  const s = new THREE.Sprite(mat)
  s.scale.set(2.4, 0.6, 1)
  s.renderOrder = 19
  return s
}
