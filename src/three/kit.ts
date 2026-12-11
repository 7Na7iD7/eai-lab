import * as THREE from 'three'

export interface Theme {
  dark: boolean
  bg: number
  fog: number
  floor: number
  grid: number
  body: number
  bodyDark: number
  glass: number
  winOff: number
  winOn: number
  labelBg: string
  labelInk: string
  labelSub: string
}

export const THEMES: Record<'dark' | 'light', Theme> = {
  dark: {
    dark: true,
    bg: 0x080b10,
    fog: 0x080b10,
    floor: 0x0c121a,
    grid: 0x2a3a4d,
    body: 0x3b4a5e,
    bodyDark: 0x1a232f,
    glass: 0x9fd8ff,
    winOff: 0x1b2a3d,
    winOn: 0xaee3ff,
    labelBg: 'rgba(14,19,26,0.88)',
    labelInk: '#e7edf3',
    labelSub: '#7e8da0',
  },
  light: {
    dark: false,
    bg: 0xe9eef3,
    fog: 0xe9eef3,
    floor: 0xdfe7ee,
    grid: 0x9fb2c4,
    body: 0xb7c4d2,
    bodyDark: 0x7d8da0,
    glass: 0x6db7e8,
    winOff: 0x8497ab,
    winOn: 0xfff0b8,
    labelBg: 'rgba(247,249,251,0.92)',
    labelInk: '#12202c',
    labelSub: '#5b6e7d',
  },
}

const SHARED = new Map<string, THREE.CanvasTexture>()
const SHARED_CAP = 240
const REAL = new WeakMap<THREE.Texture, () => void>()

class TexCache {
  constructor(private th: Theme) {}

  private k(key: string): string {
    return (this.th.dark ? 'd|' : 'l|') + key
  }

  get(key: string): THREE.CanvasTexture | undefined {
    const k = this.k(key)
    const t = SHARED.get(k)
    if (t) {
      SHARED.delete(k)
      SHARED.set(k, t)
    }
    return t
  }

  set(key: string, tex: THREE.CanvasTexture): this {
    const k = this.k(key)
    if (!REAL.has(tex)) {
      REAL.set(tex, tex.dispose.bind(tex))
      tex.dispose = () => undefined
    }
    SHARED.set(k, tex)
    while (SHARED.size > SHARED_CAP) {
      const first = SHARED.entries().next().value as [string, THREE.CanvasTexture]
      SHARED.delete(first[0])
      REAL.get(first[1])?.()
    }
    return this
  }

  clear(): void {
    return
  }
}

export function sharedTextureCount(): number {
  return SHARED.size
}

export class Kit {
  list: { dispose(): void }[] = []
  cache: TexCache
  th: Theme

  constructor(th: Theme) {
    this.th = th
    this.cache = new TexCache(th)
  }

  m(color: number, o: { emissive?: number; ei?: number; opacity?: number; metal?: number; rough?: number; side?: THREE.Side } = {}): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({
      color,
      emissive: o.emissive ?? 0x000000,
      emissiveIntensity: o.ei ?? 1,
      roughness: o.rough ?? 0.55,
      metalness: o.metal ?? 0.25,
      transparent: o.opacity !== undefined && o.opacity < 1,
      opacity: o.opacity ?? 1,
      side: o.side ?? THREE.FrontSide,
    })
    this.list.push(m)
    return m
  }

  b(color: number, opacity = 1, additive = false): THREE.MeshBasicMaterial {
    const m = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1 || additive,
      opacity,
      depthWrite: !additive && opacity >= 1,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
    this.list.push(m)
    return m
  }

  g<T extends THREE.BufferGeometry>(g: T): T {
    this.list.push(g)
    return g
  }

  t(t: THREE.CanvasTexture): THREE.CanvasTexture {
    this.list.push(t)
    return t
  }

  disposeAll() {
    for (const r of this.list) r.dispose()
    this.list = []
    this.cache.clear()
  }
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}

export const FONT = 'Vazirmatn, Tahoma, "Segoe UI", sans-serif'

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

export class Badge {
  sprite: THREE.Sprite
  private cv: HTMLCanvasElement
  private tex: THREE.CanvasTexture
  private shown = -1
  private color: string
  private th: Theme

  constructor(kit: Kit, color: string) {
    this.th = kit.th
    this.color = color
    this.cv = document.createElement('canvas')
    this.cv.width = 160
    this.cv.height = 80
    this.tex = new THREE.CanvasTexture(this.cv)
    this.tex.colorSpace = THREE.SRGBColorSpace
    kit.t(this.tex)
    const mat = new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false })
    kit.list.push(mat)
    this.sprite = new THREE.Sprite(mat)
    this.sprite.scale.set(1.3, 0.65, 1)
    this.sprite.renderOrder = 21
    this.set(0)
  }

  set(n: number) {
    const v = Math.round(n)
    if (v === this.shown) return
    this.shown = v
    const c = this.cv.getContext('2d')!
    c.clearRect(0, 0, 160, 80)
    c.fillStyle = this.th.labelBg
    roundRect(c, 4, 4, 152, 72, 20)
    c.fill()
    c.lineWidth = 3
    c.strokeStyle = this.color
    c.stroke()
    c.fillStyle = v > 0 ? this.color : this.th.labelSub
    c.font = '700 44px "JetBrains Mono", monospace'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(String(v), 80, 42)
    this.tex.needsUpdate = true
  }
}
