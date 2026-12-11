import * as THREE from 'three'
import { Kit } from './kit'

export interface JacketSpec {
  hex: number
  name: string
  print: string
}

export const JACKETS: JacketSpec[] = [
  { hex: 0xe0b400, name: 'yellow', print: 'EAI-LAB  OS2 9/125 SINGLE-MODE  ITU-T G.652.D' },
  { hex: 0x1aa6b4, name: 'aqua', print: 'EAI-LAB  OM4 50/125 MULTIMODE  850nm  10GBASE-SR' },
  { hex: 0xe56f1f, name: 'orange', print: 'EAI-LAB  OM2 50/125 MULTIMODE  ISO/IEC 11801' },
  { hex: 0x2c5fb8, name: 'blue', print: 'EAI-LAB  CAT6A S/FTP 4P 23AWG  LSZH' },
  { hex: 0x8a939b, name: 'grey', print: 'EAI-LAB  CAT6 U/UTP 4P 24AWG  PVC' },
  { hex: 0xb83232, name: 'red', print: 'EAI-LAB  CRITICAL PATH  FIRE-RATED  CPR Cca' },
]

export function jacketFor(color: number): JacketSpec {
  const c = new THREE.Color(color)
  let best = JACKETS[0]
  let d = Infinity
  for (const j of JACKETS) {
    const k = new THREE.Color(j.hex)
    const e = (k.r - c.r) ** 2 + (k.g - c.g) ** 2 + (k.b - c.b) ** 2
    if (e < d) {
      d = e
      best = j
    }
  }
  return best
}

const printTex = new WeakMap<Kit, Map<string, THREE.CanvasTexture>>()

function jacketTexture(kit: Kit, j: JacketSpec): THREE.CanvasTexture {
  let m = printTex.get(kit)
  if (!m || (kit.list.length === 0 && m.size)) {
    m = new Map()
    printTex.set(kit, m)
  }
  const hit = m.get(j.name)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 64
  const g = c.getContext('2d')!
  const base = '#' + j.hex.toString(16).padStart(6, '0')
  g.fillStyle = base
  g.fillRect(0, 0, 1024, 64)
  const img = g.getImageData(0, 0, 1024, 64)
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 1024; x++) {
      const i = (y * 1024 + x) * 4
      const n = (Math.sin(x * 0.9 + y * 0.3) * 0.5 + Math.sin(x * 2.3) * 0.3) * 5 + (((x * 7 + y * 13) % 11) - 5) * 0.7
      img.data[i] = Math.max(0, Math.min(255, img.data[i] + n))
      img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n))
      img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n))
    }
  }
  g.putImageData(img, 0, 0)
  const lum = (j.hex >> 16) * 0.3 + ((j.hex >> 8) & 255) * 0.59 + (j.hex & 255) * 0.11
  g.fillStyle = lum > 150 ? 'rgba(20,20,20,0.82)' : 'rgba(245,245,245,0.9)'
  g.font = 'bold 15px monospace'
  g.textBaseline = 'middle'
  g.fillText(j.print, 10, 32)
  g.font = '11px monospace'
  g.fillText('▶ ' + '0001'.repeat(1), 10 + g.measureText(j.print).width * 1.0 + 40, 32)
  g.fillStyle = 'rgba(0,0,0,0.12)'
  g.fillRect(0, 0, 1024, 3)
  g.fillRect(0, 61, 1024, 3)
  const t = kit.t(new THREE.CanvasTexture(c))
  t.wrapS = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  m.set(j.name, t)
  return t
}

export interface CableOpts {
  jacket: JacketSpec
  radius?: number
  detail?: 0 | 1 | 2
  tracer?: THREE.Material | null
  led?: number
  ground?: number
  poles?: boolean
  segs?: number
  label?: string
}

export interface CableRig {
  group: THREE.Group
  setLed(color: number, k: number): void
  update(t: number): void
}

function frames(curve: THREE.Curve<THREE.Vector3>, n: number) {
  const pts: THREE.Vector3[] = []
  const tan: THREE.Vector3[] = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    pts.push(curve.getPointAt(u))
    tan.push(curve.getTangentAt(u))
  }
  return { pts, tan }
}

function connector(kit: Kit, jacket: number, r: number): THREE.Group {
  const g = new THREE.Group()
  const rubber = kit.m(0x14181c, { metal: 0.05, rough: 0.75 })
  const brass = kit.m(0xc9a23a, { metal: 1, rough: 0.25 })
  const plastic = kit.m(jacket, { metal: 0, rough: 0.5 })
  const steel = kit.m(0xb4bcc4, { metal: 1, rough: 0.28 })
  const prof = [new THREE.Vector2(r * 1.0, 0), new THREE.Vector2(r * 1.55, r * 0.5), new THREE.Vector2(r * 1.25, r * 1.1), new THREE.Vector2(r * 1.55, r * 1.7), new THREE.Vector2(r * 1.3, r * 2.3), new THREE.Vector2(r * 1.75, r * 3.2), new THREE.Vector2(r * 1.75, r * 4.2)]
  const boot = new THREE.Mesh(kit.g(new THREE.LatheGeometry(prof, 18)), rubber)
  boot.rotation.z = -Math.PI / 2
  boot.castShadow = true
  g.add(boot)
  const body = new THREE.Mesh(kit.g(new THREE.BoxGeometry(r * 3.4, r * 3.6, r * 3.6)), plastic)
  body.position.x = r * 5.9
  body.castShadow = true
  g.add(body)
  const latch = new THREE.Mesh(kit.g(new THREE.BoxGeometry(r * 2.2, r * 0.5, r * 2.4)), plastic)
  latch.position.set(r * 5.4, r * 2.0, 0)
  latch.rotation.z = -0.25
  g.add(latch)
  for (const z of [-1, 1]) {
    const f = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(r * 0.55, r * 0.55, r * 2.0, 12)), brass)
    f.rotation.z = Math.PI / 2
    f.position.set(r * 8.4, 0, z * r * 0.9)
    g.add(f)
    const tip = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(r * 0.2, r * 0.2, r * 0.1, 10)), steel)
    tip.rotation.z = Math.PI / 2
    tip.position.set(r * 9.45, 0, z * r * 0.9)
    g.add(tip)
  }
  return g
}

export function buildCable(kit: Kit, curve: THREE.Curve<THREE.Vector3>, o: CableOpts): CableRig {
  const group = new THREE.Group()
  const r = o.radius ?? 0.075
  const detail = o.detail ?? 2
  const len = curve.getLength()
  const segs = o.segs ?? Math.max(24, Math.round(len * 10))
  const tex = jacketTexture(kit, o.jacket).clone()
  kit.t(tex)
  tex.needsUpdate = true
  tex.wrapS = THREE.RepeatWrapping
  tex.repeat.set(Math.max(1, len / 4.2), 1)
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, color: 0xffffff, metalness: 0, roughness: 0.46, clearcoat: detail ? 0.35 : 0, clearcoatRoughness: 0.35, sheen: detail ? 0.4 : 0, sheenRoughness: 0.6 })
  kit.list.push(mat)
  const jacket = new THREE.Mesh(kit.g(new THREE.TubeGeometry(curve, segs, r, detail ? 14 : 8, false)), mat)
  jacket.castShadow = detail > 0
  jacket.receiveShadow = true
  group.add(jacket)

  let tracerMat: THREE.Material | null = null
  if (o.tracer) {
    const { pts } = frames(curve, segs)
    const up = pts.map((p) => new THREE.Vector3(p.x, p.y + r * 0.96, p.z))
    const tc = new THREE.CatmullRomCurve3(up)
    const t = new THREE.Mesh(kit.g(new THREE.TubeGeometry(tc, segs, r * 0.28, 5, false)), o.tracer)
    t.renderOrder = 3
    group.add(t)
    tracerMat = o.tracer
  }

  const a = curve.getPointAt(0)
  const b = curve.getPointAt(1)
  const ta = curve.getTangentAt(0)
  const tb = curve.getTangentAt(1)
  const ends: [THREE.Vector3, THREE.Vector3, number][] = [
    [a, ta, 1],
    [b, tb, -1],
  ]
  const leds: THREE.MeshStandardMaterial[] = []
  if (detail > 0) {
    for (const [p, tan, dir] of ends) {
      const con = connector(kit, o.jacket.hex, r)
      const d = tan.clone().multiplyScalar(-dir)
      con.position.copy(p)
      con.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d)
      con.scale.setScalar(0.9)
      group.add(con)
      const ledM = kit.m(0x07120a, { emissive: o.led ?? 0x35e07a, ei: 1.6, rough: 0.3 })
      leds.push(ledM)
      const led = new THREE.Mesh(kit.g(new THREE.SphereGeometry(r * 0.42, 10, 8)), ledM)
      led.position.copy(p).add(d.clone().multiplyScalar(r * 3.4)).add(new THREE.Vector3(0, r * 2.2, 0))
      group.add(led)
    }
  }

  if (detail > 1) {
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

  if (o.poles && detail > 1) {
    const ground = o.ground ?? 0
    const post = kit.m(0x8a9097, { metal: 0.15, rough: 0.8 })
    const steel = kit.m(0x9aa3ab, { metal: 0.9, rough: 0.35 })
    const base = kit.m(0x6b7076, { metal: 0.1, rough: 0.9 })
    const n = Math.max(0, Math.floor(len / 3.4) - 1)
    for (let i = 1; i <= n; i++) {
      const u = i / (n + 1)
      const p = curve.getPointAt(u)
      const h = p.y - ground - r * 1.1
      if (h < 0.18) continue
      const pole = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.035, 0.05, h, 10)), post)
      pole.position.set(p.x, ground + h / 2, p.z)
      pole.castShadow = true
      group.add(pole)
      const foot = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.13, 0.15, 0.06, 14)), base)
      foot.position.set(p.x, ground + 0.03, p.z)
      foot.receiveShadow = true
      group.add(foot)
      const cradle = new THREE.Mesh(kit.g(new THREE.TorusGeometry(r * 1.5, r * 0.28, 8, 14, Math.PI)), steel)
      const tan = curve.getTangentAt(u)
      cradle.position.set(p.x, p.y - r * 0.1, p.z)
      cradle.rotation.set(0, Math.atan2(tan.x, tan.z) + Math.PI, 0)
      cradle.rotateZ(Math.PI)
      group.add(cradle)
      const bolt = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 0.05, 6)), steel)
      bolt.position.set(p.x, p.y - r * 1.55, p.z)
      group.add(bolt)
    }
  }

  return {
    group,
    setLed(color, k) {
      for (const m of leds) {
        m.emissive.setHex(color)
        m.emissiveIntensity = k
      }
    },
    update(t) {
      void t
      void tracerMat
    },
  }
}
