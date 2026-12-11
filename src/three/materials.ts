import * as THREE from 'three'
import type { Kit } from './kit'

type Painter = (c: CanvasRenderingContext2D, w: number, h: number) => void

function rnd(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function canvasTex(kit: Kit, key: string, w: number, h: number, paint: Painter, srgb = true, rx = 1, ry = 1): THREE.CanvasTexture {
  const hit = kit.cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  if (g) paint(g, w, h)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = 4
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  kit.t(t)
  kit.cache.set(key, t)
  return t
}

function speckle(c: CanvasRenderingContext2D, w: number, h: number, n: number, r: () => number, light: number, dark: number, size = 2) {
  for (let i = 0; i < n; i++) {
    const v = r()
    c.fillStyle = v > 0.5 ? `rgba(255,255,255,${light * r()})` : `rgba(0,0,0,${dark * r()})`
    c.fillRect(r() * w, r() * h, size * (0.5 + r()), size * (0.5 + r()))
  }
}

export function concreteTex(kit: Kit, tone = '#a39f96'): THREE.CanvasTexture {
  return canvasTex(kit, 'concrete' + tone, 512, 512, (c, w, h) => {
    const r = rnd(11)
    c.fillStyle = tone
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, 9000, r, 0.16, 0.2, 2.2)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `rgba(60,55,50,${0.03 + r() * 0.05})`
      c.beginPath()
      c.ellipse(r() * w, r() * h, 20 + r() * 60, 8 + r() * 26, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    c.strokeStyle = 'rgba(40,38,35,0.32)'
    c.lineWidth = 2
    c.strokeRect(0, 0, w, h)
    c.beginPath()
    c.moveTo(w / 2, 0)
    c.lineTo(w / 2, h)
    c.moveTo(0, h / 2)
    c.lineTo(w, h / 2)
    c.strokeStyle = 'rgba(40,38,35,0.16)'
    c.stroke()
  })
}

export function brickTex(kit: Kit, base = '#8c4a3b'): THREE.CanvasTexture {
  return canvasTex(kit, 'brick' + base, 512, 512, (c, w, h) => {
    const r = rnd(23)
    c.fillStyle = '#b9b1a4'
    c.fillRect(0, 0, w, h)
    const bh = 32
    const bw = 64
    for (let y = 0; y < h / bh; y++) {
      for (let x = -1; x < w / bw + 1; x++) {
        const ox = (y % 2) * (bw / 2)
        const t = r()
        c.fillStyle = base
        c.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4)
        c.fillStyle = `rgba(${t > 0.5 ? '255,210,170' : '30,10,5'},${0.06 + t * 0.14})`
        c.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4)
      }
    }
    speckle(c, w, h, 4000, r, 0.1, 0.18, 1.6)
  })
}

export function asphaltTex(kit: Kit): THREE.CanvasTexture {
  return canvasTex(kit, 'asphalt', 512, 512, (c, w, h) => {
    const r = rnd(5)
    c.fillStyle = '#2b2d30'
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, 16000, r, 0.2, 0.3, 1.6)
    for (let i = 0; i < 12; i++) {
      c.strokeStyle = `rgba(10,10,10,${0.2 + r() * 0.2})`
      c.lineWidth = 1
      c.beginPath()
      let x = r() * w
      let y = r() * h
      c.moveTo(x, y)
      for (let k = 0; k < 6; k++) {
        x += (r() - 0.5) * 60
        y += (r() - 0.5) * 60
        c.lineTo(x, y)
      }
      c.stroke()
    }
  })
}

export function plazaTex(kit: Kit): THREE.CanvasTexture {
  return canvasTex(kit, 'plaza3', 1024, 1024, (c, w, h) => {
    const r = rnd(31)
    const n = 4
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = 138 + Math.floor(r() * 26)
        c.fillStyle = `rgb(${v},${v - 2},${v - 9})`
        c.fillRect((x * w) / n, (y * h) / n, w / n, h / n)
        const g = c.createLinearGradient((x * w) / n, (y * h) / n, ((x + 1) * w) / n, ((y + 1) * h) / n)
        g.addColorStop(0, 'rgba(255,255,255,0.05)')
        g.addColorStop(1, 'rgba(0,0,0,0.08)')
        c.fillStyle = g
        c.fillRect((x * w) / n, (y * h) / n, w / n, h / n)
      }
    }
    speckle(c, w, h, 22000, r, 0.1, 0.2, 2)
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = `rgba(40,38,34,${0.08 + r() * 0.1})`
      c.lineWidth = 1 + r() * 1.5
      c.beginPath()
      const x0 = r() * w
      const y0 = r() * h
      c.moveTo(x0, y0)
      c.lineTo(x0 + (r() - 0.5) * 90, y0 + (r() - 0.5) * 90)
      c.stroke()
    }
    for (let i = 0; i < 14; i++) {
      const x0 = r() * w
      const y0 = r() * h
      const gr = c.createRadialGradient(x0, y0, 2, x0, y0, 40 + r() * 60)
      gr.addColorStop(0, 'rgba(20,18,16,0.16)')
      gr.addColorStop(1, 'rgba(20,18,16,0)')
      c.fillStyle = gr
      c.fillRect(x0 - 110, y0 - 110, 220, 220)
    }
    c.strokeStyle = 'rgba(28,26,24,0.7)'
    c.lineWidth = 5
    for (let i = 0; i <= n; i++) {
      c.beginPath()
      c.moveTo((i * w) / n, 0)
      c.lineTo((i * w) / n, h)
      c.moveTo(0, (i * h) / n)
      c.lineTo(w, (i * h) / n)
      c.stroke()
    }
    c.strokeStyle = 'rgba(255,255,255,0.12)'
    c.lineWidth = 2
    for (let i = 0; i <= n; i++) {
      c.beginPath()
      c.moveTo((i * w) / n + 4, 0)
      c.lineTo((i * w) / n + 4, h)
      c.moveTo(0, (i * h) / n + 4)
      c.lineTo(w, (i * h) / n + 4)
      c.stroke()
    }
    c.beginPath()
    c.arc(w * 0.12, h * 0.8, 26, 0, Math.PI * 2)
    c.fillStyle = 'rgba(54,56,60,0.9)'
    c.fill()
    c.strokeStyle = 'rgba(190,194,200,0.8)'
    c.lineWidth = 3
    c.stroke()
    for (let k = -1; k <= 1; k++) {
      c.beginPath()
      c.moveTo(w * 0.12 - 18, h * 0.8 + k * 9)
      c.lineTo(w * 0.12 + 18, h * 0.8 + k * 9)
      c.stroke()
    }
  })
}

export function grassTex(kit: Kit): THREE.CanvasTexture {
  return canvasTex(kit, 'grass', 512, 512, (c, w, h) => {
    const r = rnd(41)
    c.fillStyle = '#4c7437'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 14000; i++) {
      const g = 90 + Math.floor(r() * 80)
      c.fillStyle = `rgba(${40 + Math.floor(r() * 40)},${g},${30 + Math.floor(r() * 30)},0.5)`
      c.fillRect(r() * w, r() * h, 1.5, 3 + r() * 4)
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(${200 + Math.floor(r() * 55)},${180 + Math.floor(r() * 60)},${60 + Math.floor(r() * 120)},0.8)`
      c.fillRect(r() * w, r() * h, 2, 2)
    }
  })
}

export function corrugatedTex(kit: Kit, base: string): THREE.CanvasTexture {
  return canvasTex(kit, 'corr' + base, 256, 256, (c, w, h) => {
    const r = rnd(17)
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    const rib = 16
    for (let x = 0; x < w; x += rib) {
      const g = c.createLinearGradient(x, 0, x + rib, 0)
      g.addColorStop(0, 'rgba(0,0,0,0.28)')
      g.addColorStop(0.5, 'rgba(255,255,255,0.14)')
      g.addColorStop(1, 'rgba(0,0,0,0.28)')
      c.fillStyle = g
      c.fillRect(x, 0, rib, h)
    }
    speckle(c, w, h, 1600, r, 0.08, 0.2, 2)
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(90,50,30,${0.05 + r() * 0.1})`
      c.fillRect(r() * w, r() * h, 2 + r() * 3, 12 + r() * 40)
    }
  })
}

export function panelTex(kit: Kit, base: string): THREE.CanvasTexture {
  return canvasTex(kit, 'panel' + base, 256, 256, (c, w, h) => {
    const r = rnd(9)
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, 2200, r, 0.1, 0.16, 1.5)
    c.strokeStyle = 'rgba(0,0,0,0.35)'
    c.lineWidth = 2
    c.strokeRect(1, 1, w - 2, h - 2)
    c.strokeStyle = 'rgba(255,255,255,0.12)'
    c.strokeRect(5, 5, w - 10, h - 10)
    for (const [x, y] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) {
      c.fillStyle = 'rgba(0,0,0,0.35)'
      c.beginPath()
      c.arc(x, y, 3, 0, Math.PI * 2)
      c.fill()
    }
  })
}

export interface Facade {
  map: THREE.CanvasTexture
  glow: THREE.CanvasTexture
}

export function facadeTex(kit: Kit, cols: number, rows: number, seed: number, tint = '#4d6a80', frame = '#c9ccd0'): Facade {
  const W = cols * 48
  const H = rows * 56
  const lit: boolean[] = []
  const r0 = rnd(seed)
  for (let i = 0; i < cols * rows; i++) lit.push(r0() > 0.42)
  const map = canvasTex(kit, `fac${cols}x${rows}${seed}${tint}${frame}`, W, H, (c, w, h) => {
    const r = rnd(seed + 1)
    c.fillStyle = frame
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, 3000, r, 0.1, 0.14, 2)
    const cw = w / cols
    const ch = h / rows
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cw + 6
        const py = y * ch + 7
        const gw = cw - 12
        const gh = ch - 14
        const g = c.createLinearGradient(px, py, px + gw, py + gh)
        g.addColorStop(0, tint)
        g.addColorStop(0.5, '#27384a')
        g.addColorStop(1, tint)
        c.fillStyle = g
        c.fillRect(px, py, gw, gh)
        c.fillStyle = 'rgba(255,255,255,0.1)'
        c.beginPath()
        c.moveTo(px, py + gh)
        c.lineTo(px + gw * 0.55, py)
        c.lineTo(px + gw * 0.8, py)
        c.lineTo(px + gw * 0.25, py + gh)
        c.fill()
        c.strokeStyle = 'rgba(0,0,0,0.5)'
        c.lineWidth = 2
        c.strokeRect(px, py, gw, gh)
        c.beginPath()
        c.moveTo(px + gw / 2, py)
        c.lineTo(px + gw / 2, py + gh)
        c.stroke()
      }
    }
  })
  const glow = canvasTex(
    kit,
    `facg${cols}x${rows}${seed}`,
    W,
    H,
    (c, w, h) => {
      c.fillStyle = '#000'
      c.fillRect(0, 0, w, h)
      const cw = w / cols
      const ch = h / rows
      const r = rnd(seed + 2)
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (!lit[y * cols + x]) continue
          const warm = r() > 0.25
          c.fillStyle = warm ? `rgb(255,${200 + Math.floor(r() * 40)},${130 + Math.floor(r() * 50)})` : 'rgb(190,225,255)'
          c.fillRect(x * cw + 8, y * ch + 9, cw - 16, ch - 18)
        }
      }
    },
    true,
  )
  return { map, glow }
}

export interface Palette {
  concrete: THREE.MeshStandardMaterial
  concreteDark: THREE.MeshStandardMaterial
  brick: THREE.MeshStandardMaterial
  steel: THREE.MeshStandardMaterial
  steelDark: THREE.MeshStandardMaterial
  roof: THREE.MeshStandardMaterial
  rubber: THREE.MeshStandardMaterial
  yellow: THREE.MeshStandardMaterial
  orange: THREE.MeshStandardMaterial
  copper: THREE.MeshStandardMaterial
  wood: THREE.MeshStandardMaterial
  glass: THREE.MeshPhysicalMaterial
  white: THREE.MeshStandardMaterial
}

export function palette(kit: Kit): Palette {
  const mk = (color: number, o: { map?: THREE.Texture; rough?: number; metal?: number } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, map: o.map ?? null, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0 })
    kit.list.push(m)
    return m
  }
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x8fb6c9, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.38, clearcoat: 1, clearcoatRoughness: 0.05 })
  kit.list.push(glass)
  return {
    concrete: mk(0xffffff, { map: concreteTex(kit), rough: 0.88 }),
    concreteDark: mk(0xffffff, { map: concreteTex(kit, '#6e6c68'), rough: 0.9 }),
    brick: mk(0xffffff, { map: brickTex(kit), rough: 0.92 }),
    steel: mk(0xb9c0c8, { rough: 0.34, metal: 0.9 }),
    steelDark: mk(0x4d555e, { rough: 0.45, metal: 0.8 }),
    roof: mk(0x3b3d40, { rough: 0.95 }),
    rubber: mk(0x1c1d1f, { rough: 0.9 }),
    yellow: mk(0xf0b400, { rough: 0.5, metal: 0.2 }),
    orange: mk(0xdb5a26, { rough: 0.5, metal: 0.2 }),
    copper: mk(0xb4703c, { rough: 0.38, metal: 0.85 }),
    wood: mk(0x8a6240, { rough: 0.8 }),
    glass,
    white: mk(0xe8e6e0, { rough: 0.6 }),
  }
}
