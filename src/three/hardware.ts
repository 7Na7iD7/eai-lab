import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

let shadowTex: THREE.CanvasTexture | null = null
let brushed: { rough: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null

function brushedTextures() {
  if (brushed) return brushed
  const mk = (base: number, spread: number) => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const g = c.getContext('2d')!
    g.fillStyle = `rgb(${base},${base},${base})`
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1400; i++) {
      const v = base + (Math.random() - 0.5) * spread
      g.fillStyle = `rgba(${v},${v},${v},0.35)`
      g.fillRect(Math.random() * 256, Math.random() * 256, 20 + Math.random() * 110, 1)
    }
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * 256
      const y = Math.random() * 256
      const rad = 10 + Math.random() * 38
      const gr = g.createRadialGradient(x, y, 0, x, y, rad)
      gr.addColorStop(0, `rgba(255,255,255,${0.1 + Math.random() * 0.16})`)
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = gr
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    return t
  }
  brushed = { rough: mk(120, 90), bump: mk(128, 120) }
  return brushed
}

function perforation(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#7d8c99'
  g.fillRect(0, 0, 256, 256)
  const step = 16
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 16; col++) {
      const x = col * step + (row % 2 ? step / 2 : 0) + 8
      const y = row * step + 8
      const grad = g.createRadialGradient(x, y, 0, x, y, 5)
      grad.addColorStop(0, '#020406')
      grad.addColorStop(1, '#10161c')
      g.fillStyle = grad
      g.beginPath()
      g.arc(x, y, 5, 0, 7)
      g.fill()
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const steel = (c: number, r = 0.4, m = 0.78) => {
  const b = brushedTextures()
  return new THREE.MeshPhysicalMaterial({ color: c, metalness: m, roughness: r, roughnessMap: b.rough, bumpMap: b.bump, bumpScale: 0.35, anisotropy: 0.55, anisotropyRotation: 0, envMapIntensity: 1.15 })
}

export interface Lcd {
  group: THREE.Group
  draw: (fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => void
}

export function makeLcd(w: number, h: number, px = 256, bezel = 0.03): Lcd {
  const group = new THREE.Group()
  const cw = px
  const ch = Math.round(px * (h / w))
  const cv = document.createElement('canvas')
  cv.width = cw
  cv.height = ch
  const g = cv.getContext('2d')!
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const frame = new THREE.Mesh(new RoundedBoxGeometry(w + bezel * 2, h + bezel * 2, 0.04, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0x05080b, metalness: 0.6, roughness: 0.35 }))
  group.add(frame)
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  screen.position.z = 0.022
  group.add(screen)
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.02, clearcoat: 1, depthWrite: false }))
  glass.position.z = 0.025
  group.add(glass)
  g.fillStyle = '#04110f'
  g.fillRect(0, 0, cw, ch)
  tex.needsUpdate = true
  return {
    group,
    draw: (fn) => {
      fn(g, cw, ch)
      tex.needsUpdate = true
    },
  }
}

function plateLabel(text: string, w: number, h: number, bg = '#0a1219', fg = '#9fb4c2'): THREE.Mesh {
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = Math.round(256 * (h / w))
  const g = cv.getContext('2d')!
  g.fillStyle = bg
  g.fillRect(0, 0, cv.width, cv.height)
  g.fillStyle = fg
  g.font = `600 ${Math.round(cv.height * 0.55)}px "JetBrains Mono", monospace`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, cv.width / 2, cv.height / 2 + 2)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))
}

export interface Server {
  group: THREE.Group
  leds: THREE.Mesh[]
  fan: THREE.Group
  bays: THREE.Mesh[]
  lcd: Lcd
}

export function makeServer(color: number): Server {
  const group = new THREE.Group()
  const body = new THREE.Mesh(new RoundedBoxGeometry(2, 1.7, 1.9, 4, 0.07), steel(0x364c60, 0.42))
  body.position.y = 0.95
  group.add(body)
  const top = new THREE.Mesh(new RoundedBoxGeometry(2.06, 0.1, 1.96, 3, 0.04), steel(0x566f85, 0.32))
  top.position.y = 1.83
  group.add(top)
  const feet = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.14, 1.8, 2, 0.04), steel(0x0f1820, 0.6, 0.5))
  feet.position.y = 0.07
  group.add(feet)

  const seam = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.9, 1.79, 0.97), new THREE.Vector3(0.9, 1.79, 0.97), new THREE.Vector3(-0.9, 1.79, -0.97), new THREE.Vector3(0.9, 1.79, -0.97), new THREE.Vector3(0.1, 1.79, -0.97), new THREE.Vector3(0.1, 1.79, 0.97)]),
    new THREE.LineBasicMaterial({ color: 0x0a1218 }),
  )
  group.add(seam)

  const perf = perforation()
  perf.repeat.set(1.3, 0.5)
  const grille = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.46), new THREE.MeshStandardMaterial({ map: perf, metalness: 0.6, roughness: 0.5 }))
  grille.rotation.y = Math.PI / 2
  grille.position.set(1.012, 0.5, 0)
  group.add(grille)

  const lcd = makeLcd(1.3, 0.27, 320)
  lcd.group.rotation.y = Math.PI / 2
  lcd.group.position.set(1.02, 1.62, -0.18)
  group.add(lcd.group)
  const label = plateLabel('NS3-SRV 2U', 0.5, 0.1)
  label.rotation.y = Math.PI / 2
  label.position.set(1.013, 1.36, -0.72)
  group.add(label)
  const ssn = plateLabel('SN 4051-' + (color & 0xff).toString(16).toUpperCase(), 0.5, 0.07, '#d9e4ea', '#27333d')
  ssn.rotation.y = Math.PI / 2
  ssn.position.set(1.013, 0.18, 0.55)
  group.add(ssn)

  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 20), new THREE.MeshStandardMaterial({ color: 0xc8d4dc, metalness: 1, roughness: 0.25 }))
  btn.rotation.z = Math.PI / 2
  btn.position.set(1.03, 1.62, 0.78)
  group.add(btn)
  const btnRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 24), new THREE.MeshBasicMaterial({ color: 0x38e1c6, toneMapped: false }))
  btnRing.rotation.y = Math.PI / 2
  btnRing.position.set(1.045, 1.62, 0.78)
  group.add(btnRing)

  const bays: THREE.Mesh[] = []
  const caddy = new THREE.MeshStandardMaterial({ color: 0x1d2a36, metalness: 0.7, roughness: 0.4 })
  const handle = new THREE.MeshStandardMaterial({ color: 0x8aa0b2, metalness: 0.9, roughness: 0.3 })
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 4; i++) {
      const z = -0.66 + i * 0.44
      const y = 1.2 - r * 0.24
      const c = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.2, 0.38, 2, 0.012), caddy)
      c.position.set(1.02, y, z)
      group.add(c)
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.2), handle)
      h.position.set(1.06, y - 0.05, z)
      group.add(h)
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.06), new THREE.MeshBasicMaterial({ color: i % 2 ? color : 0x38e1c6, toneMapped: false }))
      led.position.set(1.06, y + 0.065, z + 0.13)
      bays.push(led)
      group.add(led)
    }
  }

  const leds: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x38e1c6 : i === 1 ? color : 0xffb020, toneMapped: false }))
    led.position.set(1.04, 1.42, 0.62 + i * 0.11)
    leds.push(led)
    group.add(led)
  }

  const ear = new THREE.MeshStandardMaterial({ color: 0x7d93a6, metalness: 0.9, roughness: 0.3 })
  for (const z of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.5, 0.12), ear)
    e.position.set(1.0, 0.95, z * 0.98)
    group.add(e)
    for (let k = 0; k < 3; k++) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10), new THREE.MeshStandardMaterial({ color: 0xc8d4dc, metalness: 1, roughness: 0.2 }))
      s.rotation.z = Math.PI / 2
      s.position.set(1.03, 0.4 + k * 0.55, z * 0.98)
      group.add(s)
    }
  }

  const psu = new THREE.MeshStandardMaterial({ color: 0x1a232c, metalness: 0.7, roughness: 0.45 })
  for (const z of [-0.5, 0.5]) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.62, 0.7, 2, 0.01), psu)
    p.position.set(-1.02, 1.3, z)
    group.add(p)
    const sock = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.2), new THREE.MeshStandardMaterial({ color: 0x030507, roughness: 0.9 }))
    sock.position.set(-1.05, 1.18, z - 0.18)
    group.add(sock)
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.06), new THREE.MeshBasicMaterial({ color: 0x38e1c6, toneMapped: false }))
    led.position.set(-1.05, 1.42, z + 0.22)
    group.add(led)
    const fanGrille = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), new THREE.MeshStandardMaterial({ map: perf, metalness: 0.5, roughness: 0.6 }))
    fanGrille.rotation.y = -Math.PI / 2
    fanGrille.position.set(-1.05, 1.38, z + 0.1)
    group.add(fanGrille)
  }
  for (let i = 0; i < 4; i++) {
    const nic = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.16), new THREE.MeshStandardMaterial({ color: 0x050709, roughness: 0.8 }))
    nic.position.set(-1.03, 0.65 + (i % 2) * 0.17, -0.5 + Math.floor(i / 2) * 0.5)
    group.add(nic)
  }
  for (let i = 0; i < 5; i++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.8), new THREE.MeshStandardMaterial({ color: 0x05090d, roughness: 0.9 }))
    v.position.set(0.2 - i * 0.28, 0.35 + (i % 2) * 0.1, 0.955)
    group.add(v)
    const v2 = v.clone()
    v2.position.z = -0.955
    group.add(v2)
  }

  const fan = new THREE.Group()
  fan.position.set(0, 1.9, 0)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 8, 32), steel(0x8aa0b2, 0.3))
  ring.rotation.x = Math.PI / 2
  ring.position.set(0, 1.9, 0)
  group.add(ring)
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x0a1218, metalness: 0.6, roughness: 0.4 }))
  fan.add(hub)
  for (let b = 0; b < 7; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.012, 0.13), new THREE.MeshStandardMaterial({ color: 0x1b2833, metalness: 0.5, roughness: 0.5 }))
    blade.position.set(0.28, 0, 0)
    const pivot = new THREE.Group()
    pivot.rotation.y = (b / 7) * Math.PI * 2
    blade.rotation.x = 0.35
    pivot.add(blade)
    fan.add(pivot)
  }
  group.add(fan)
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.01, 32), new THREE.MeshPhysicalMaterial({ color: 0xcdeef7, transparent: true, opacity: 0.08, roughness: 0.05, clearcoat: 1 }))
  cover.position.y = 1.93
  group.add(cover)
  const trim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 1.7, 1.9)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.3 }))
  trim.position.y = 0.95
  group.add(trim)
  return { group, leds, fan, bays, lcd }
}

export function makeWorkstation(color: number): Server {
  const group = new THREE.Group()
  const top = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.12, 2.2, 3, 0.04), steel(0x4a6177, 0.35))
  top.position.y = 0.96
  group.add(top)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), steel(0x2b3b49, 0.4))
      l.position.set(sx * 1.2, 0.45, sz * 0.95)
      group.add(l)
    }
  }
  const tower = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.5, 1.2, 3, 0.06), steel(0x2f4457, 0.42))
  tower.position.set(0.7, 0.8, 0.2)
  group.add(tower)
  const mesh = perforation()
  mesh.repeat.set(1.2, 2)
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.2), new THREE.MeshStandardMaterial({ map: mesh, metalness: 0.6, roughness: 0.5 }))
  front.rotation.y = Math.PI / 2
  front.position.set(1.152, 0.75, 0.2)
  group.add(front)
  const bays: THREE.Mesh[] = []
  const fan = new THREE.Group()
  fan.position.set(0.7, 0.8, 0.2)
  const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 24), new THREE.MeshStandardMaterial({ color: 0x0a1218, metalness: 0.6, roughness: 0.5 }))
  fb.rotation.z = Math.PI / 2
  fb.position.x = 0.45
  fan.add(fb)
  for (let b = 0; b < 7; b++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.22, 0.1), new THREE.MeshStandardMaterial({ color: 0x1b2833, metalness: 0.5, roughness: 0.5 }))
    const pv = new THREE.Group()
    pv.rotation.x = (b / 7) * Math.PI * 2
    bl.position.set(0.45, 0.17, 0)
    pv.add(bl)
    fan.add(pv)
  }
  group.add(fan)
  const pw = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0xc8d4dc, metalness: 1, roughness: 0.25 }))
  pw.rotation.z = Math.PI / 2
  pw.position.set(1.16, 1.38, 0.55)
  group.add(pw)
  for (let i = 0; i < 4; i++) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 0.05), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x38e1c6 : color, toneMapped: false }))
    led.position.set(1.16, 1.38 - i * 0.07, -0.05)
    bays.push(led)
    group.add(led)
  }
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.4, 16), steel(0x8aa0b2, 0.3, 0.9))
  stand.position.set(-0.4, 1.22, 0)
  group.add(stand)
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.04, 28), steel(0x2b3b49, 0.4))
  foot.position.set(-0.4, 1.04, 0)
  group.add(foot)
  const mon = new THREE.Mesh(new RoundedBoxGeometry(0.1, 1.3, 2.1, 3, 0.04), new THREE.MeshStandardMaterial({ color: 0x0b1118, metalness: 0.5, roughness: 0.4 }))
  mon.position.set(-0.4, 1.95, 0)
  group.add(mon)
  const lcd = makeLcd(1.95, 1.12, 512, 0.0)
  lcd.group.rotation.y = Math.PI / 2
  lcd.group.position.set(-0.34, 1.95, 0)
  group.add(lcd.group)
  const leds: THREE.Mesh[] = []
  const kb = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.04, 1.3, 2, 0.015), steel(0x1d2a36, 0.5))
  kb.position.set(0.1, 1.04, 0)
  group.add(kb)
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.44), new THREE.MeshStandardMaterial({ map: perforation(), roughness: 0.7 }))
  keys.rotation.x = -Math.PI / 2
  keys.rotation.z = Math.PI / 2
  keys.position.set(0.1, 1.07, 0)
  group.add(keys)
  const trim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.9, 1.5, 1.2)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.3 }))
  trim.position.copy(tower.position)
  group.add(trim)
  return { group, leds, fan, bays, lcd }
}

export function makeRack(): THREE.Group {
  const g = new THREE.Group()
  const frame = steel(0x3d5266, 0.4, 0.8)
  const w = 2.9
  const d = 2.6
  const h = 5.4
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.12), frame)
      p.position.set((sx * w) / 2, h / 2 - 0.1, (sz * d) / 2)
      g.add(p)
    }
  }
  for (const y of [-0.05, h - 0.15]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.1, d + 0.12), frame)
    f.position.y = y
    g.add(f)
  }
  const perfTex = perforation()
  perfTex.repeat.set(4, 4)
  for (const sz of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h - 0.4), new THREE.MeshStandardMaterial({ map: perfTex, metalness: 0.5, roughness: 0.6, transparent: true, opacity: 0.2, side: THREE.DoubleSide }))
    panel.position.set(0, h / 2 - 0.1, (sz * d) / 2)
    g.add(panel)
  }
  const rail = new THREE.MeshStandardMaterial({ color: 0x9aaebd, metalness: 0.9, roughness: 0.3 })
  for (const y of [0.15, 1.95]) {
    for (const sz of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.05, 0.1), rail)
      r.position.set(0, y, (sz * (d - 0.5)) / 2)
      g.add(r)
    }
  }
  const mk = (y: number, hh: number, color: number) => {
    const u = new THREE.Mesh(new RoundedBoxGeometry(0.1, hh, 2.1, 2, 0.015), steel(color, 0.42))
    u.position.set(1.0, y, 0)
    g.add(u)
    return u
  }
  const patchY = 2.15
  mk(patchY, 0.34, 0x24323f)
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.1), new THREE.MeshStandardMaterial({ color: 0x030507, roughness: 0.9 }))
      p.position.set(1.06, patchY - 0.07 + r * 0.14, -0.88 + i * 0.16)
      g.add(p)
      if ((i + r) % 3 === 0) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.015, 0.03), new THREE.MeshBasicMaterial({ color: 0x38e1c6, toneMapped: false }))
        led.position.set(1.07, patchY - 0.0 + r * 0.14, -0.88 + i * 0.16)
        g.add(led)
      }
    }
  }
  mk(2.6, 0.34, 0x1b2630)
  const blank = plateLabel('NS3 LAB · RACK A', 1.6, 0.18, '#141d26', '#5d7487')
  blank.rotation.y = Math.PI / 2
  blank.position.set(1.06, 2.6, 0)
  g.add(blank)
  const ups = mk(3.1, 0.62, 0x2a3b4a)
  void ups
  for (let i = 0; i < 8; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.12), new THREE.MeshBasicMaterial({ color: i < 6 ? 0x38e1c6 : 0x1b3a34, toneMapped: false }))
    bar.position.set(1.06, 3.1, -0.7 + i * 0.2)
    g.add(bar)
  }
  const tray = new THREE.Mesh(new THREE.BoxGeometry(w + 3.5, 0.06, 0.6), steel(0x5b7387, 0.4, 0.8))
  tray.position.set(-1.6, h - 0.35, 0)
  g.add(tray)
  for (let i = 0; i < 7; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.6), steel(0x5b7387, 0.4, 0.8))
    r.position.set(-3.2 + i * 0.9, h - 0.3, 0)
    g.add(r)
  }
  return g
}
function stripeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 8
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 128, 0)
  grad.addColorStop(0, 'rgba(255,255,255,0)')
  grad.addColorStop(0.18, 'rgba(255,255,255,1)')
  grad.addColorStop(0.55, 'rgba(255,255,255,0.3)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 8)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export interface Cable {
  group: THREE.Group
  texs: THREE.CanvasTexture[]
  curve: THREE.CatmullRomCurve3
  len: number
}

export const swayUniforms = { uTime: { value: 0 } }

function sway(mat: THREE.Material) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = swayUniforms.uTime
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'uniform float uTime;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += sin(uv.x * 9.42 + uTime * 1.3) * 0.03 * sin(uv.x * 3.14159);\n transformed.z += sin(uv.x * 6.28 + uTime * 0.9) * 0.022 * sin(uv.x * 3.14159);')
  }
}

export function makeCable(a: THREE.Vector3, b: THREE.Vector3, color: number, sag = 0.3): Cable {
  const mid = a.clone().lerp(b, 0.5)
  mid.y -= sag
  const q1 = a.clone().lerp(b, 0.22)
  q1.y -= sag * 0.45
  const q3 = a.clone().lerp(b, 0.78)
  q3.y -= sag * 0.45
  const curve = new THREE.CatmullRomCurve3([a, q1, mid, q3, b])
  const len = curve.getLength()
  const group = new THREE.Group()
  const sheathMat = new THREE.MeshPhysicalMaterial({ color: 0xe6f6fb, metalness: 0, roughness: 0.05, transmission: 0.96, thickness: 0.4, ior: 1.46, clearcoat: 1, clearcoatRoughness: 0.04, attenuationColor: new THREE.Color(0x9fd8e8), attenuationDistance: 3, envMapIntensity: 1.2, depthWrite: false })
  sway(sheathMat)
  const sheath = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.17, 16, false), sheathMat)
  sheath.renderOrder = 2
  group.add(sheath)
  const texs: THREE.CanvasTexture[] = []
  const offsets: [number, number][] = [[0, 0], [0.065, 0.04], [-0.06, 0.05]]
  offsets.forEach(([oy, oz], i) => {
    const pts = curve.getPoints(40).map((p) => new THREE.Vector3(p.x, p.y + oy, p.z + oz))
    const c2 = new THREE.CatmullRomCurve3(pts)
    const tex = stripeTexture()
    tex.repeat.set(len / (1.4 + i * 0.3), 1)
    tex.offset.x = i * 0.31
    const core = new THREE.MeshBasicMaterial({ map: tex, color: i === 0 ? color : new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35), transparent: true, toneMapped: false, depthWrite: false })
    sway(core)
    group.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 64, i === 0 ? 0.05 : 0.032, 8, false), core))
    texs.push(tex)
  })
  const prof = [new THREE.Vector2(0.17, 0), new THREE.Vector2(0.23, 0.05), new THREE.Vector2(0.2, 0.1), new THREE.Vector2(0.23, 0.15), new THREE.Vector2(0.2, 0.2), new THREE.Vector2(0.23, 0.25), new THREE.Vector2(0.27, 0.34), new THREE.Vector2(0.27, 0.5)]
  const boot = new THREE.LatheGeometry(prof, 20)
  const bootMat = steel(0x2b3a47, 0.5, 0.5)
  const ferrule = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 1, roughness: 0.22 })
  for (const [p, dir] of [[a, 1], [b, -1]] as [THREE.Vector3, number][]) {
    const m = new THREE.Mesh(boot, bootMat)
    m.rotation.z = (Math.PI / 2) * -dir
    m.position.copy(p)
    group.add(m)
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 16), ferrule)
    f.rotation.z = Math.PI / 2
    f.position.copy(p).add(new THREE.Vector3(0.5 * dir * 0, 0, 0))
    f.position.x += dir * -0.1
    group.add(f)
  }
  return { group, texs, curve, len }
}

export function makeContactShadow(w: number, dpt: number, opacity = 0.55): THREE.Mesh {
  if (!shadowTex) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64)
    gr.addColorStop(0, 'rgba(0,0,0,1)')
    gr.addColorStop(0.55, 'rgba(0,0,0,0.55)')
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, 128, 128)
    shadowTex = new THREE.CanvasTexture(c)
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, dpt), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity, depthWrite: false, color: 0x000000 }))
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.12
  m.renderOrder = 0
  return m
}
