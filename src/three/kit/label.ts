import * as THREE from 'three'
import { FONT, roundRect } from './canvas'
import type { Kit } from './kit'

export function makeLabel(kit: Kit, text: string, sub: string, accent: string, height = 0.95): THREE.Sprite {
  const key = `${text}|${sub}|${accent}|${kit.th.dark}`
  let tex = kit.cache.get(key)
  const W = 512
  const H = sub ? 150 : 100
  if (!tex) {
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const c = cv.getContext('2d')!
    c.direction = 'rtl'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = kit.th.labelBg
    roundRect(c, 6, 6, W - 12, H - 12, 22)
    c.fill()
    c.lineWidth = 3
    c.strokeStyle = accent
    c.stroke()
    c.fillStyle = kit.th.labelInk
    c.font = `700 44px ${FONT}`
    let size = 44
    while (c.measureText(text).width > W - 56 && size > 20) {
      size -= 2
      c.font = `700 ${size}px ${FONT}`
    }
    c.fillText(text, W / 2, sub ? 52 : H / 2 + 2)
    if (sub) {
      c.fillStyle = kit.th.labelSub
      c.font = `500 28px ${FONT}`
      c.fillText(sub, W / 2, 112)
    }
    tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    kit.t(tex)
    kit.cache.set(key, tex)
  }
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  kit.list.push(mat)
  const s = new THREE.Sprite(mat)
  s.scale.set((W / H) * height, height, 1)
  s.renderOrder = 20
  return s
}
