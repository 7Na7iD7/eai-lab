import * as THREE from 'three'
import { FONT, type Kit } from '../kit'
import { canvasMat, fit, hex } from './canvas-mat'

export interface Sign {
  group: THREE.Group
  update(night: number, down: boolean): void
}

export function buildBillboard(kit: Kit, title: string, sub: string, code: string, accent: number): Sign {
  const th = kit.th
  const group = new THREE.Group()
  const W = 1024
  const H = 400
  const face = canvasMat(
    kit,
    `bb|${title}|${sub}|${code}|${accent}|${th.dark}`,
    W,
    H,
    (c) => {
      c.fillStyle = th.dark ? '#0d1620' : '#f3f1ea'
      c.fillRect(0, 0, W, H)
      c.fillStyle = hex(accent)
      c.fillRect(0, 0, W, 38)
      c.fillRect(0, H - 14, W, 14)
      c.fillStyle = th.dark ? '#e9f2fb' : '#0d1620'
      const s = fit(c, title, W - 220, 128)
      c.fillText(title, W / 2 + 46, 168)
      c.font = `500 ${Math.round(s * 0.42)}px ${FONT}`
      c.fillStyle = th.dark ? '#9db4c8' : '#4a5663'
      c.fillText(sub, W / 2 + 46, 268)
      c.fillStyle = hex(accent)
      c.beginPath()
      c.roundRect(34, 90, 150, 150, 22)
      c.fill()
      c.fillStyle = th.dark ? '#06101a' : '#ffffff'
      c.direction = 'ltr'
      fit(c, code, 120, 72, 800)
      c.fillText(code, 109, 168)
      c.direction = 'rtl'
      c.fillStyle = th.dark ? '#5f7488' : '#7b8794'
      c.font = `600 30px ${FONT}`
      c.fillText('EAI · Hohpe & Woolf', W / 2, 346)
    },
    { emissive: true },
  )
  const frameMat = kit.m(0x2c3540, { metal: 0.85, rough: 0.35 })
  const w = 3.4
  const h = w * (H / W)
  const board = new THREE.Mesh(kit.g(new THREE.BoxGeometry(w, h, 0.1)), [
    frameMat,
    frameMat,
    frameMat,
    frameMat,
    face,
    frameMat,
  ])
  board.position.y = 1.55 + h / 2
  board.castShadow = true
  group.add(board)
  const post = kit.g(new THREE.CylinderGeometry(0.06, 0.07, 1.7, 10))
  for (const sx of [-1.35, 1.35]) {
    const p = new THREE.Mesh(post, frameMat)
    p.position.set(sx, 0.85, -0.02)
    p.castShadow = true
    group.add(p)
  }
  const lampGeo = kit.g(new THREE.BoxGeometry(0.5, 0.06, 0.16))
  const lampMat = kit.m(0xfff1c8, { emissive: 0xffe9a8, ei: 0, rough: 0.4 })
  for (const sx of [-0.9, 0.9]) {
    const l = new THREE.Mesh(lampGeo, lampMat)
    l.position.set(sx, 1.55 + h + 0.18, 0.18)
    group.add(l)
    const arm = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6)), frameMat)
    arm.position.set(sx, 1.55 + h + 0.09, 0.08)
    group.add(arm)
  }
  const warn = kit.m(0xff3347, { emissive: 0xff1c36, ei: 0, rough: 0.4 })
  const strip = new THREE.Mesh(kit.g(new THREE.BoxGeometry(w - 0.1, 0.06, 0.12)), warn)
  strip.position.set(0, 1.55 + h + 0.02, 0.01)
  strip.visible = false
  group.add(strip)
  return {
    group,
    update(night, down) {
      face.emissiveIntensity = night * 0.55
      lampMat.emissiveIntensity = night * 2.2
      strip.visible = down
    },
  }
}
