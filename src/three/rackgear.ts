import * as THREE from 'three'
import { buildPlate } from './signage'
import { Kit } from './kit'
import { corrugatedTex } from './materials'

export interface Gear {
  group: THREE.Group
  update(t: number, act: number, down: boolean): void
  mats?: THREE.MeshStandardMaterial[]
}

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void

const matCache = new WeakMap<Kit, Map<string, THREE.Material>>()
const geoCache = new WeakMap<Kit, Map<string, THREE.BufferGeometry>>()

function cached<T>(store: WeakMap<Kit, Map<string, T>>, kit: Kit, key: string, make: () => T): T {
  let m = store.get(kit)
  if (!m || (kit.list.length === 0 && m.size)) {
    m = new Map()
    store.set(kit, m)
  }
  let v = m.get(key)
  if (!v) {
    v = make()
    m.set(key, v)
  }
  return v
}

function box(kit: Kit, w: number, h: number, d: number): THREE.BoxGeometry {
  return cached(geoCache, kit, `b${w}|${h}|${d}`, () => kit.g(new THREE.BoxGeometry(w, h, d))) as THREE.BoxGeometry
}

function canvasMat(kit: Kit, key: string, w: number, h: number, draw: Draw, o: { metal?: number; rough?: number; alpha?: boolean } = {}): THREE.MeshStandardMaterial {
  return cached(matCache, kit, key, () => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!, w, h)
    const t = kit.t(new THREE.CanvasTexture(c))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    const m = kit.m(0xffffff, { metal: o.metal ?? 0.55, rough: o.rough ?? 0.42 })
    m.map = t
    if (o.alpha) m.alphaTest = 0.45
    else {
      m.emissive.setHex(0xffffff)
      m.emissiveMap = t
      m.emissiveIntensity = 0.28
    }
    return m
  }) as THREE.MeshStandardMaterial
}

function hex(c: number) {
  return '#' + c.toString(16).padStart(6, '0')
}

function rnd(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function plateBase(g: CanvasRenderingContext2D, w: number, h: number, top = '#33414f', bot = '#1d2832') {
  const gr = g.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, top)
  gr.addColorStop(1, bot)
  g.fillStyle = gr
  g.fillRect(0, 0, w, h)
  g.fillStyle = 'rgba(255,255,255,0.22)'
  g.fillRect(0, 0, w, 2)
  g.fillStyle = 'rgba(0,0,0,0.5)'
  g.fillRect(0, h - 2, w, 2)
  g.fillStyle = '#0c1218'
  for (const x of [8, w - 8]) {
    g.beginPath()
    g.arc(x, h / 2, 3, 0, Math.PI * 2)
    g.fill()
  }
}

function serverMat(kit: Kit, accent: number, variant: number) {
  return canvasMat(kit, `srv${accent}${variant}`, 512, 80, (g, w, h) => {
    const r = rnd(variant * 97 + 3)
    plateBase(g, w, h)
    const cols = 8
    const rows = 2
    const x0 = 24
    const bw = 40
    const bh = 24
    for (let ry = 0; ry < rows; ry++) {
      for (let cx = 0; cx < cols; cx++) {
        const x = x0 + cx * (bw + 4)
        const y = 10 + ry * (bh + 8)
        const filled = r() > 0.12
        g.fillStyle = filled ? '#0d151c' : '#06090c'
        g.fillRect(x, y, bw, bh)
        if (filled) {
          g.fillStyle = '#2a3a48'
          g.fillRect(x + 2, y + 2, bw - 4, bh - 4)
          g.fillStyle = '#16212b'
          g.fillRect(x + 4, y + 6, bw - 8, 3)
          g.fillStyle = r() > 0.2 ? '#35e07a' : '#ffb020'
          g.fillRect(x + bw - 8, y + bh - 7, 4, 3)
          g.fillStyle = '#7d93a5'
          g.fillRect(x + 4, y + bh - 8, 10, 4)
        }
      }
    }
    g.fillStyle = '#0a1016'
    for (let i = 0; i < 9; i++) g.fillRect(x0 + cols * (bw + 4) + 16 + i * 6, 12, 3, h - 24)
    g.fillStyle = hex(accent)
    g.beginPath()
    g.arc(w - 36, 20, 7, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#0a1016'
    g.lineWidth = 2
    g.beginPath()
    g.arc(w - 36, 20, 10, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = '#10181f'
    g.fillRect(w - 66, h - 26, 48, 14)
    g.fillStyle = '#7fb0cc'
    g.font = '10px monospace'
    g.fillText('SRV-' + String(10 + variant), w - 62, h - 15)
  })
}

function switchMat(kit: Kit, accent: number) {
  return canvasMat(kit, `sw${accent}`, 512, 40, (g, w, h) => {
    plateBase(g, w, h, '#2b3947', '#18222b')
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 12; i++) {
        const x = 30 + i * 28
        const y = 6 + row * 15
        g.fillStyle = '#05090c'
        g.fillRect(x, y, 18, 11)
        g.fillStyle = '#c9a43a'
        g.fillRect(x + 4, y + 7, 10, 3)
        g.fillStyle = (i + row) % 3 ? '#35e07a' : '#ffb020'
        g.fillRect(x + 1, y - 3, 3, 2)
      }
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#05090c'
      g.fillRect(w - 124 + i * 26, 12, 20, 14)
      g.fillStyle = hex(accent)
      g.fillRect(w - 122 + i * 26, 14, 16, 3)
    }
  })
}

function patchMat(kit: Kit) {
  return canvasMat(kit, 'patch', 512, 40, (g, w, h) => {
    plateBase(g, w, h, '#26323d', '#161f27')
    const cols = ['#2d7dff', '#ffc400', '#35e07a', '#ff5a5a', '#e8eef2']
    for (let i = 0; i < 24; i++) {
      const x = 22 + i * 20
      g.fillStyle = '#05090c'
      g.fillRect(x, 8, 15, 14)
      g.fillStyle = cols[i % cols.length]
      g.fillRect(x + 3, 12, 9, 8)
      g.fillStyle = '#7d93a5'
      g.font = '7px monospace'
      g.fillText(String(i + 1), x + 3, 33)
    }
  })
}

function storageMat(kit: Kit, accent: number, seed: number) {
  return canvasMat(kit, `sto${accent}${seed}`, 512, 120, (g, w, h) => {
    const r = rnd(seed * 31 + 7)
    plateBase(g, w, h, '#2e3b48', '#17212a')
    for (let ry = 0; ry < 3; ry++) {
      for (let cx = 0; cx < 12; cx++) {
        const x = 18 + cx * 39
        const y = 10 + ry * 36
        g.fillStyle = '#080d11'
        g.fillRect(x, y, 34, 30)
        g.fillStyle = '#3a4a59'
        g.fillRect(x + 2, y + 2, 30, 26)
        g.fillStyle = '#1a252f'
        for (let k = 0; k < 4; k++) g.fillRect(x + 5, y + 6 + k * 5, 24, 2)
        g.fillStyle = r() > 0.15 ? hex(accent) : '#ff5a5a'
        g.fillRect(x + 26, y + 4, 4, 3)
      }
    }
  })
}

function upsMat(kit: Kit) {
  return canvasMat(kit, 'ups', 512, 160, (g, w, h) => {
    plateBase(g, w, h, '#2a3744', '#141c24')
    g.fillStyle = '#04120d'
    g.fillRect(40, 30, 190, 80)
    g.fillStyle = '#35e07a'
    g.font = 'bold 22px monospace'
    g.fillText('ONLINE  98%', 54, 62)
    g.font = '14px monospace'
    g.fillText('LOAD 41%   230V', 54, 92)
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i < 7 ? '#35e07a' : '#1a3a2a'
      g.fillRect(270 + i * 24, 40, 18, 60)
    }
    g.fillStyle = '#0a1016'
    for (let i = 0; i < 14; i++) g.fillRect(270 + i * 15, 120, 8, 24)
  })
}

function blankMat(kit: Kit) {
  return canvasMat(kit, 'blank', 256, 24, (g, w, h) => {
    plateBase(g, w, h, '#1f2a33', '#10171d')
    g.fillStyle = '#080c10'
    for (let i = 0; i < 22; i++) g.fillRect(14 + i * 11, 8, 6, 8)
  })
}

function perfMat(kit: Kit) {
  return canvasMat(
    kit,
    'perf',
    128,
    256,
    (g, w, h) => {
      g.clearRect(0, 0, w, h)
      g.fillStyle = '#18222c'
      g.fillRect(0, 0, w, h)
      g.globalCompositeOperation = 'destination-out'
      for (let y = 6; y < h; y += 9) {
        for (let x = 4 + ((y / 9) % 2) * 4.5; x < w; x += 9) {
          g.beginPath()
          g.arc(x, y, 2.6, 0, Math.PI * 2)
          g.fill()
        }
      }
    },
    { alpha: true, metal: 0.7, rough: 0.5 }
  )
}

interface RackOpts {
  seed?: number
  open?: boolean
  layout?: string[]
}

const SLOT: Record<string, number> = { ups: 4, sw: 1, pp: 1, srv: 2, sto: 3, blank: 1 }
const DEFAULT_LAYOUT = ['ups', 'sw', 'pp', 'srv', 'srv', 'srv', 'srv', 'sto', 'srv', 'srv', 'sw', 'pp', 'blank']

export interface RackGear extends Gear {
  leds: THREE.MeshStandardMaterial[]
  door: THREE.Group
}

export function buildRack(kit: Kit, accent: number, o: RackOpts = {}): RackGear {
  const seed = o.seed ?? 1
  const group = new THREE.Group()
  const W = 0.62
  const D = 0.78
  const H = 1.5
  const steel = kit.m(0x5a6c7e, { metal: 0.6, rough: 0.45 })
  const dark = kit.m(0x34465a, { metal: 0.4, rough: 0.6 })
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(box(kit, 0.035, H, 0.035), steel, (sx * (W - 0.035)) / 2, H / 2, (sz * (D - 0.035)) / 2)
  for (const y of [0.02, H - 0.02]) mesh(box(kit, W, 0.04, D), steel, 0, y, 0)
  for (const sx of [-1, 1]) mesh(box(kit, 0.012, H - 0.04, D - 0.04), dark, sx * (W / 2 - 0.006), H / 2, 0)
  mesh(box(kit, W - 0.04, H - 0.04, 0.012), dark, 0, H / 2, -D / 2 + 0.01)

  const rackPlate = buildPlate(kit, 'RACK-' + String(seed).padStart(2, '0') + ' · EAI', accent, 0.5, 0.1)
  rackPlate.position.set(0, H + 0.05, D / 2 + 0.002)
  group.add(rackPlate)

  const leds: THREE.MeshStandardMaterial[] = [
    kit.m(0x0a1a10, { emissive: 0x35e07a, ei: 1.4, rough: 0.3 }),
    kit.m(0x1a1408, { emissive: 0xffb020, ei: 1.4, rough: 0.3 }),
    kit.m(0x081018, { emissive: accent, ei: 1.4, rough: 0.3 }),
  ]
  const ledGeo = box(kit, 0.012, 0.008, 0.006)
  const slotH = 0.04
  const bottom = 0.05
  const maxSlots = Math.floor((H - 0.1) / slotH)
  const base = o.layout ?? DEFAULT_LAYOUT
  const layout = [...base]
  let total = base.reduce((a, k) => a + (SLOT[k] ?? 1), 0)
  const fill = ['srv', 'sw', 'srv', 'pp', 'sto']
  for (let i = 0; total < maxSlots; i++) {
    const k = fill[i % fill.length]
    if (total + SLOT[k] > maxSlots) break
    layout.splice(layout.length - (i % 2), 0, k)
    total += SLOT[k]
  }
  let used = 0
  const zf = D / 2 - 0.07
  const innerW = W - 0.08
  layout.forEach((kind, idx) => {
    const n = SLOT[kind] ?? 1
    if (used + n > maxSlots) return
    const h = n * slotH - 0.004
    const y = bottom + used * slotH + h / 2
    let mat: THREE.Material
    if (kind === 'srv') mat = serverMat(kit, accent, (seed + idx) % 4)
    else if (kind === 'sw') mat = switchMat(kit, accent)
    else if (kind === 'pp') mat = patchMat(kit)
    else if (kind === 'sto') mat = storageMat(kit, accent, (seed + idx) % 3)
    else if (kind === 'ups') mat = upsMat(kit)
    else mat = blankMat(kit)
    const plate = mesh(box(kit, innerW, h, 0.03), mat, 0, y, zf)
    plate.castShadow = false
    const body = mesh(box(kit, innerW - 0.02, h - 0.004, D - 0.2), dark, 0, y, zf - (D - 0.2) / 2 - 0.0)
    body.castShadow = false
    if (kind === 'srv' || kind === 'sto') {
      for (let k = 0; k < 2; k++) mesh(ledGeo, leds[(idx + k) % 3], innerW / 2 - 0.05 - k * 0.025, y + h / 2 - 0.012, zf + 0.018)
    }
    used += n
  })
  mesh(box(kit, 0.04, (used + 1) * slotH, 0.05), kit.m(0x151d24, { metal: 0.4, rough: 0.5 }), W / 2 - 0.045, bottom + (used * slotH) / 2, -D / 2 + 0.07)

  const cableCols = [0x2d7dff, 0xffc400, 0x35e07a, 0xff5a5a, 0xe8eef2]
  for (let i = 0; i < 5; i++) {
    const pts = [new THREE.Vector3(-0.1 + i * 0.05, bottom + 0.09 * (i + 1), zf + 0.02), new THREE.Vector3(0.12 + i * 0.03, bottom + 0.05 * i + 0.1, zf + 0.09 + i * 0.005), new THREE.Vector3(W / 2 - 0.03 - i * 0.012, bottom + 0.02, zf + 0.04)]
    const curve = new THREE.CatmullRomCurve3(pts)
    mesh(kit.g(new THREE.TubeGeometry(curve, 14, 0.0035, 5, false)), kit.m(cableCols[i], { rough: 0.55, metal: 0 }), 0, 0, 0).castShadow = false
  }

  const door = new THREE.Group()
  door.position.set(-W / 2, 0, D / 2 - 0.01)
  group.add(door)
  const doorPanel = mesh(box(kit, W - 0.02, H - 0.08, 0.012), perfMat(kit), (W - 0.02) / 2, H / 2, 0, door)
  doorPanel.castShadow = false
  const frameM = kit.m(0x0e151b, { metal: 0.6, rough: 0.4 })
  mesh(box(kit, W - 0.02, 0.025, 0.02), frameM, (W - 0.02) / 2, H - 0.05, 0, door)
  mesh(box(kit, W - 0.02, 0.025, 0.02), frameM, (W - 0.02) / 2, 0.05, 0, door)
  mesh(box(kit, 0.02, 0.1, 0.03), kit.m(0xc9d3dc, { metal: 1, rough: 0.2 }), W - 0.06, H / 2, 0.01, door)
  door.rotation.y = o.open === false ? 0 : -1.75

  return {
    group,
    leds,
    door,
    update(t, act, down) {
      const k = 3 + act * 12
      leds[0].emissiveIntensity = down ? 0.05 : 0.5 + (0.5 + 0.5 * Math.sin(t * k + seed)) * 1.6
      leds[1].emissiveIntensity = down ? 0.05 : Math.sin(t * (k * 0.37) + seed * 2) > 0.55 ? 2 : 0.15
      leds[2].emissiveIntensity = down ? 0.05 : 0.4 + (0.5 + 0.5 * Math.sin(t * k * 0.6 + seed * 3)) * 1.4
      if (down) leds[0].emissive.setHex(0xff2a3a)
      else leds[0].emissive.setHex(0x35e07a)
    },
  }
}

export interface Panel {
  mesh: THREE.Group
  set(t: number, util: number, depth: number, down: boolean): void
}

export function buildStatusPanel(kit: Kit, title: string, accent: number, w = 1, h = 0.5): Panel {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = Math.round(256 * (h / w))
  const g = c.getContext('2d')!
  const tex = kit.t(new THREE.CanvasTexture(c))
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = kit.b(0xffffff)
  mat.map = tex
  mat.toneMapped = false
  const frame = new THREE.Group()
  const body = new THREE.Mesh(box(kit, w + 0.06, h + 0.06, 0.04), kit.m(0x0c1218, { metal: 0.7, rough: 0.35 }))
  frame.add(body)
  const screen = new THREE.Mesh(kit.g(new THREE.PlaneGeometry(w, h)), mat)
  screen.position.z = 0.021
  frame.add(screen)
  let last = -1
  let lastKey = ''
  const draw = (t: number, util: number, depth: number, down: boolean) => {
    const W = c.width
    const H = c.height
    g.fillStyle = down ? '#1a0508' : '#041118'
    g.fillRect(0, 0, W, H)
    g.fillStyle = hex(accent)
    g.fillRect(0, 0, W, 5)
    g.font = 'bold 20px monospace'
    g.fillStyle = down ? '#ff4d5e' : '#d6f3ff'
    g.fillText(title.slice(0, 16), 12, 32)
    g.font = '13px monospace'
    g.fillStyle = '#7fb0cc'
    g.fillText(down ? 'STATUS  DOWN' : 'STATUS  ONLINE', 12, 54)
    g.fillText('DEPTH ' + String(depth).padStart(3, '0'), 12, 74)
    g.fillStyle = '#10222c'
    g.fillRect(12, H - 34, W - 24, 12)
    g.fillStyle = down ? '#ff4d5e' : util > 0.8 ? '#ffb020' : '#35e07a'
    g.fillRect(12, H - 34, (W - 24) * Math.min(1, util), 12)
    g.fillStyle = '#7fb0cc'
    g.fillText('UTIL ' + Math.round(util * 100) + '%', 12, H - 8)
    const bars = 12
    for (let i = 0; i < bars; i++) {
      const v = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.6 + i * 0.9)) * (0.3 + util)
      const bh = Math.min(1, v) * 34
      g.fillStyle = down ? '#4a1018' : hex(accent)
      g.fillRect(W - 12 - (bars - i) * 9, 90 - bh, 6, bh)
    }
    tex.needsUpdate = true
  }
  draw(0, 0, 0, false)
  return {
    mesh: frame,
    set(t, util, depth, down) {
      const slot = Math.floor(t * 4)
      const key = `${Math.round(util * 50)}|${depth}|${down ? 1 : 0}`
      if (slot === last && key === lastKey) return
      last = slot
      lastKey = key
      draw(t, util, depth, down)
    },
  }
}

export function buildChiller(kit: Kit): Gear {
  const group = new THREE.Group()
  const bodyM = kit.m(0xb9c4cc, { metal: 0.6, rough: 0.45 })
  const dark = kit.m(0x1a232b, { metal: 0.6, rough: 0.5 })
  const body = new THREE.Mesh(box(kit, 1.0, 0.5, 0.6), bodyM)
  body.position.y = 0.25
  body.castShadow = true
  group.add(body)
  const fans: THREE.Group[] = []
  for (const x of [-0.25, 0.25]) {
    const ring = new THREE.Mesh(kit.g(new THREE.TorusGeometry(0.19, 0.015, 8, 28)), dark)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, 0.52, 0)
    group.add(ring)
    const f = new THREE.Group()
    f.position.set(x, 0.5, 0)
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(box(kit, 0.17, 0.008, 0.045), dark)
      b.position.set(0.1, 0, 0)
      const p = new THREE.Group()
      p.rotation.y = (i / 5) * Math.PI * 2
      b.rotation.x = 0.3
      p.add(b)
      f.add(p)
    }
    const hub = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12)), kit.m(0x6c7a86, { metal: 0.9, rough: 0.3 }))
    f.add(hub)
    group.add(f)
    fans.push(f)
    const grille = new THREE.Mesh(kit.g(new THREE.CircleGeometry(0.19, 28)), perfMat(kit))
    grille.rotation.x = -Math.PI / 2
    grille.position.set(x, 0.535, 0)
    group.add(grille)
  }
  for (let i = 0; i < 6; i++) {
    const v = new THREE.Mesh(box(kit, 0.02, 0.36, 0.01), dark)
    v.position.set(-0.4 + i * 0.075, 0.25, 0.305)
    group.add(v)
  }
  return {
    group,
    update(t, act, down) {
      const sp = down ? 0 : 5 + act * 14
      fans.forEach((f, i) => {
        f.rotation.y += (i ? 1 : -1) * sp * 0.016
      })
    },
  }
}

export function buildGenerator(kit: Kit): Gear {
  const group = new THREE.Group()
  const shell = kit.m(0xd9a521, { metal: 0.3, rough: 0.55 })
  const dark = kit.m(0x1a232b, { metal: 0.6, rough: 0.5 })
  const b = new THREE.Mesh(box(kit, 0.9, 0.44, 0.45), shell)
  b.position.y = 0.26
  b.castShadow = true
  group.add(b)
  const base = new THREE.Mesh(box(kit, 0.95, 0.06, 0.5), dark)
  base.position.y = 0.03
  group.add(base)
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(box(kit, 0.012, 0.3, 0.01), dark)
    s.position.set(-0.3 + i * 0.07, 0.26, 0.23)
    group.add(s)
  }
  const pipe = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 10)), kit.m(0x4a5560, { metal: 0.9, rough: 0.4 }))
  pipe.position.set(0.32, 0.68, -0.1)
  group.add(pipe)
  const cap = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.06, 0.04, 0.03, 10)), dark)
  cap.position.set(0.32, 0.88, -0.1)
  group.add(cap)
  const stripe = canvasMat(kit, 'haz', 128, 16, (g, w, h) => {
    g.fillStyle = '#f0c020'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#111'
    for (let x = -h; x < w; x += 24) {
      g.beginPath()
      g.moveTo(x, h)
      g.lineTo(x + 12, h)
      g.lineTo(x + 12 + h, 0)
      g.lineTo(x + h, 0)
      g.fill()
    }
  })
  const hz = new THREE.Mesh(box(kit, 0.6, 0.05, 0.01), stripe)
  hz.position.set(-0.05, 0.12, 0.231)
  group.add(hz)
  const lamp = kit.m(0x201008, { emissive: 0x35e07a, ei: 1.5 })
  const l = new THREE.Mesh(box(kit, 0.04, 0.04, 0.02), lamp)
  l.position.set(0.3, 0.38, 0.235)
  group.add(l)
  return {
    group,
    update(t, act, down) {
      lamp.emissive.setHex(down ? 0xff2a3a : 0x35e07a)
      lamp.emissiveIntensity = 0.5 + 0.9 * (0.5 + 0.5 * Math.sin(t * 2.4))
    },
  }
}

export function buildContainerDC(kit: Kit, accent: number, racks = 4, seed = 1): Gear {
  const group = new THREE.Group()
  const L = racks * 0.36 + 0.2
  const Hh = 0.95
  const Dd = 0.8
  const tex = corrugatedTex(kit, '#3b5368')
  tex.repeat.set(Math.max(1, L), 1)
  const wall = kit.m(0xffffff, { metal: 0.55, rough: 0.5 })
  wall.map = tex
  const inner = kit.m(0x0a1117, { metal: 0.3, rough: 0.7 })
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, cast = true) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = cast
    m.receiveShadow = true
    group.add(m)
    return m
  }
  mesh(box(kit, L, 0.04, Dd), kit.m(0x2a3a48, { metal: 0.7, rough: 0.45 }), 0, 0.02, 0)
  mesh(box(kit, L, 0.04, Dd), wall, 0, Hh + 0.12, 0)
  mesh(box(kit, L, Hh, 0.03), wall, 0, Hh / 2 + 0.05, -Dd / 2 + 0.015)
  mesh(box(kit, 0.03, Hh, Dd), wall, -L / 2 + 0.015, Hh / 2 + 0.05, 0)
  mesh(box(kit, 0.03, Hh, Dd), wall, L / 2 - 0.015, Hh / 2 + 0.05, 0)
  mesh(box(kit, L - 0.06, Hh - 0.02, 0.01), inner, 0, Hh / 2 + 0.05, -Dd / 2 + 0.04, false)
  const strip = kit.m(0x111111, { emissive: 0xcfeaff, ei: 1.2 })
  mesh(box(kit, L - 0.2, 0.012, 0.03), strip, 0, Hh + 0.08, 0.1, false)
  const corners = kit.m(0xc0c8d0, { metal: 0.9, rough: 0.3 })
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(box(kit, 0.05, 0.05, 0.05), corners, sx * (L / 2 - 0.02), 0.025, sz * (Dd / 2 - 0.02), false)
  const rackGears: RackGear[] = []
  const rs = 0.5
  for (let i = 0; i < racks; i++) {
    const r = buildRack(kit, accent, { seed: seed + i, open: i % 2 === 0 })
    r.group.scale.setScalar(rs)
    r.group.position.set(-L / 2 + 0.28 + i * 0.36, 0.05, -Dd / 2 + 0.2 + 0.04)
    group.add(r.group)
    rackGears.push(r)
  }
  const hvacM = kit.m(0xc7d0d8, { metal: 0.6, rough: 0.45 })
  const dark = kit.m(0x1a232b, { metal: 0.6, rough: 0.5 })
  const fans: THREE.Group[] = []
  const nF = Math.max(1, Math.floor(racks / 2))
  for (let i = 0; i < nF; i++) {
    const x = -L / 2 + (L / nF) * (i + 0.5)
    mesh(box(kit, 0.5, 0.14, 0.5), hvacM, x, Hh + 0.21, -0.05)
    const f = new THREE.Group()
    f.position.set(x, Hh + 0.29, -0.05)
    for (let k = 0; k < 4; k++) {
      const b = new THREE.Mesh(box(kit, 0.11, 0.006, 0.035), dark)
      b.position.x = 0.07
      b.rotation.x = 0.3
      const p = new THREE.Group()
      p.rotation.y = (k / 4) * Math.PI * 2
      p.add(b)
      f.add(p)
    }
    group.add(f)
    fans.push(f)
    const ring = new THREE.Mesh(kit.g(new THREE.TorusGeometry(0.13, 0.012, 6, 20)), dark)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, Hh + 0.285, -0.05)
    group.add(ring)
  }
  const ladder = kit.m(0x5b7387, { metal: 0.8, rough: 0.4 })
  mesh(box(kit, L - 0.1, 0.02, 0.1), ladder, 0, Hh + 0.04, -0.15, false)
  return {
    group,
    update(t, act, down) {
      rackGears.forEach((r) => r.update(t, act, down))
      fans.forEach((f, i) => {
        f.rotation.y += (i % 2 ? 1 : -1) * (down ? 0 : 0.1 + act * 0.25)
      })
      strip.emissive.setHex(down ? 0xff4d5e : 0xcfeaff)
      strip.emissiveIntensity = down ? 0.4 + 0.6 * (Math.sin(t * 6) > 0 ? 1 : 0.2) : 1.1
    },
  }
}

export function buildStorageCabinet(kit: Kit, accent: number, seed = 2): Gear {
  const group = new THREE.Group()
  const W = 0.62
  const D = 0.7
  const shell = kit.m(0x6b7f92, { metal: 0.55, rough: 0.5 })
  const c = new THREE.Mesh(box(kit, W, 1.1, D), shell)
  c.position.y = 0.55
  c.castShadow = true
  group.add(c)
  const leds = kit.m(0x0a1a10, { emissive: 0x35e07a, ei: 1.5 })
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(box(kit, W - 0.06, 0.24, 0.02), storageMat(kit, accent, seed + i))
    f.position.set(0, 0.2 + i * 0.26, D / 2 + 0.005)
    group.add(f)
    const l = new THREE.Mesh(box(kit, 0.02, 0.01, 0.008), leds)
    l.position.set(W / 2 - 0.05, 0.31 + i * 0.26, D / 2 + 0.02)
    group.add(l)
  }
  const handle = new THREE.Mesh(box(kit, W, 0.04, 0.04), kit.m(0x7d93a5, { metal: 0.9, rough: 0.3 }))
  handle.position.set(0, 1.12, 0)
  group.add(handle)
  return {
    group,
    mats: [leds],
    update(t, act, down) {
      leds.emissive.setHex(down ? 0xff2a3a : 0x35e07a)
      leds.emissiveIntensity = 0.4 + (0.5 + 0.5 * Math.sin(t * (4 + act * 14) + seed)) * 1.8
    },
  }
}

export interface Fiber {
  group: THREE.Group
  update(t: number, act: number): void
}

export function buildFiber(kit: Kit, points: THREE.Vector3[], color: number, radius = 0.012): Fiber {
  const curve = new THREE.CatmullRomCurve3(points)
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 8
  const g = c.getContext('2d')!
  const gr = g.createLinearGradient(0, 0, 128, 0)
  gr.addColorStop(0, 'rgba(255,255,255,0.08)')
  gr.addColorStop(0.7, 'rgba(255,255,255,0.1)')
  gr.addColorStop(0.9, 'rgba(255,255,255,1)')
  gr.addColorStop(1, 'rgba(255,255,255,0.08)')
  g.fillStyle = gr
  g.fillRect(0, 0, 128, 8)
  const tex = kit.t(new THREE.CanvasTexture(c))
  tex.wrapS = THREE.RepeatWrapping
  tex.repeat.set(Math.max(2, curve.getLength() / 0.35), 1)
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = kit.b(color)
  mat.map = tex
  mat.transparent = true
  mat.toneMapped = false
  const sheath = new THREE.Mesh(kit.g(new THREE.TubeGeometry(curve, 40, radius * 1.9, 6, false)), kit.m(0x1a232b, { rough: 0.6, metal: 0.1 }))
  const core = new THREE.Mesh(kit.g(new THREE.TubeGeometry(curve, 40, radius, 6, false)), mat)
  const group = new THREE.Group()
  group.add(sheath, core)
  return {
    group,
    update(t, act) {
      tex.offset.x = -t * (0.4 + act * 1.6)
    },
  }
}

export function faceMat(kit: Kit, kind: 'srv' | 'sw' | 'pp' | 'sto' | 'ups' | 'blank', accent: number, variant = 0): THREE.MeshStandardMaterial {
  if (kind === 'srv') return serverMat(kit, accent, variant)
  if (kind === 'sw') return switchMat(kit, accent)
  if (kind === 'pp') return patchMat(kit)
  if (kind === 'sto') return storageMat(kit, accent, variant)
  if (kind === 'ups') return upsMat(kit)
  return blankMat(kit)
}
