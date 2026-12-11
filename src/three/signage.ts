import * as THREE from 'three'
import { FONT, type Kit } from './kit'

function hex(n: number): string {
  return '#' + n.toString(16).padStart(6, '0')
}

function fit(c: CanvasRenderingContext2D, text: string, max: number, size: number, weight = 700): number {
  let s = size
  c.font = `${weight} ${s}px ${FONT}`
  while (c.measureText(text).width > max && s > 14) {
    s -= 2
    c.font = `${weight} ${s}px ${FONT}`
  }
  return s
}

function canvasMat(kit: Kit, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, o: { emissive?: boolean; rough?: number } = {}): THREE.MeshStandardMaterial {
  let tex = kit.cache.get(key)
  if (!tex) {
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    const c = cv.getContext('2d')!
    c.direction = 'rtl'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    draw(c)
    tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    kit.t(tex)
    kit.cache.set(key, tex)
  }
  const m = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: o.rough ?? 0.5,
    metalness: 0.1,
    emissiveMap: o.emissive ? tex : null,
    emissive: o.emissive ? 0xffffff : 0x000000,
    emissiveIntensity: 0,
  })
  kit.list.push(m)
  return m
}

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
  const board = new THREE.Mesh(kit.g(new THREE.BoxGeometry(w, h, 0.1)), [frameMat, frameMat, frameMat, frameMat, face, frameMat])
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

export function buildFloorText(kit: Kit, title: string, code: string, accent: number): THREE.Mesh {
  const th = kit.th
  const W = 1024
  const H = 320
  const mat = canvasMat(
    kit,
    `ft|${title}|${code}|${accent}|${th.dark}`,
    W,
    H,
    (c) => {
      c.clearRect(0, 0, W, H)
      c.fillStyle = hex(accent)
      c.globalAlpha = 0.92
      c.fillRect(10, 10, W - 20, 14)
      c.fillRect(10, H - 24, W - 20, 14)
      for (let i = 0; i < 18; i++) {
        c.fillStyle = i % 2 ? '#f2c230' : '#1b1b1b'
        c.beginPath()
        c.moveTo(10 + i * 56, 24)
        c.lineTo(10 + i * 56 + 28, 24)
        c.lineTo(10 + i * 56 + 8, 38)
        c.lineTo(10 + i * 56 - 20, 38)
        c.fill()
      }
      c.globalAlpha = 0.95
      c.fillStyle = th.dark ? '#f1f4f7' : '#fbfbf6'
      fit(c, title, W - 340, 150, 800)
      c.fillText(title, W / 2 + 100, 160)
      c.direction = 'ltr'
      c.fillStyle = hex(accent)
      c.font = `800 120px ${FONT}`
      c.fillText(code, 160, 164)
    },
    { rough: 0.9 },
  )
  mat.transparent = true
  mat.depthWrite = false
  mat.polygonOffset = true
  mat.polygonOffsetFactor = -2
  const m = new THREE.Mesh(kit.g(new THREE.PlaneGeometry(4.4, 1.38)), mat)
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.045
  m.receiveShadow = true
  return m
}

export function buildStreetSign(kit: Kit, a: string, b: string): THREE.Group {
  const group = new THREE.Group()
  const metal = kit.m(0x8e98a3, { metal: 0.9, rough: 0.35 })
  const pole = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.045, 0.05, 3.2, 10)), metal)
  pole.position.y = 1.6
  pole.castShadow = true
  group.add(pole)
  const mk = (text: string, y: number, rot: number) => {
    const m = canvasMat(
      kit,
      `st|${text}`,
      512,
      128,
      (c) => {
        c.fillStyle = '#0c5a3a'
        c.fillRect(0, 0, 512, 128)
        c.strokeStyle = '#f4f7f2'
        c.lineWidth = 6
        c.strokeRect(8, 8, 496, 112)
        c.fillStyle = '#f4f7f2'
        fit(c, text, 450, 72, 700)
        c.fillText(text, 256, 68)
      },
      { rough: 0.6 },
    )
    const side = kit.m(0xd9dee3, { metal: 0.6, rough: 0.5 })
    const s = new THREE.Mesh(kit.g(new THREE.BoxGeometry(1.2, 0.3, 0.03)), [side, side, side, side, m, side])
    s.position.set(0, y, 0.08)
    const g = new THREE.Group()
    g.rotation.y = rot
    g.add(s)
    group.add(g)
  }
  mk(a, 3.0, 0)
  mk(b, 2.62, Math.PI / 2)
  return group
}

export function buildPlate(kit: Kit, text: string, accent: number, w = 1.0, h = 0.26): THREE.Mesh {
  const m = canvasMat(
    kit,
    `pl|${text}|${accent}`,
    512,
    Math.round((512 * h) / w),
    (c) => {
      c.fillStyle = '#c9d0d6'
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = '#1a2229'
      c.fillRect(6, 6, 500, Math.round((512 * h) / w) - 12)
      c.fillStyle = hex(accent)
      c.fillRect(6, 6, 22, Math.round((512 * h) / w) - 12)
      c.fillStyle = '#eef3f7'
      c.direction = 'ltr'
      fit(c, text, 440, 64, 700)
      c.fillText(text, 270, Math.round((256 * h) / w) + 2)
    },
    { rough: 0.4 },
  )
  return new THREE.Mesh(kit.g(new THREE.PlaneGeometry(w, h)), m)
}
