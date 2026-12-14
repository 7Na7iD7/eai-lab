import * as THREE from 'three'
import type { Kit } from '../../kit'
import { FONT } from './constants'

export function textSprite(
  kit: Kit,
  text: string,
  sub: string | undefined,
  ink: string,
  bg: string,
  subInk: string,
  h: number,
): THREE.Sprite {
  const key = `ls|${text}|${sub ?? ''}|${ink}|${bg}|${h}`
  const hit = kit.cache.get(key)
  const size = 34
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = `700 ${size}px ${FONT}`
  const w1 = probe.measureText(text).width
  probe.font = `500 ${size * 0.72}px ${FONT}`
  const w2 = sub ? probe.measureText(sub).width : 0
  const W = Math.ceil(Math.max(w1, w2) + 56)
  const H = sub ? 112 : 64
  let tex = hit
  if (!tex) {
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const c = cv.getContext('2d')!
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = bg
    c.beginPath()
    const r = 18
    c.moveTo(r, 3)
    c.arcTo(W - 3, 3, W - 3, H - 3, r)
    c.arcTo(W - 3, H - 3, 3, H - 3, r)
    c.arcTo(3, H - 3, 3, 3, r)
    c.arcTo(3, 3, W - 3, 3, r)
    c.fill()
    c.fillStyle = ink
    c.font = `700 ${size}px ${FONT}`
    c.fillText(text, W / 2, sub ? H * 0.34 : H / 2 + 2)
    if (sub) {
      c.fillStyle = subInk
      c.font = `500 ${size * 0.72}px "JetBrains Mono", ${FONT}`
      c.fillText(sub, W / 2, H * 0.72)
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
  const hh = sub ? h * 1.75 : h
  s.scale.set((W / H) * hh, hh, 1)
  s.userData.bs = [(W / H) * hh, hh]
  s.renderOrder = 30
  return s
}

export function growSprite(s: THREE.Sprite, k: number) {
  const b = s.userData.bs as [number, number]
  s.scale.set(b[0] * k, b[1] * k, 1)
}
