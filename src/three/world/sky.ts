import * as THREE from 'three'
import type { SkyColors } from './types'

const KEYS: {
  h: number
  top: number
  mid: number
  hor: number
  sun: number
  sunI: number
  hemiI: number
  exp: number
}[] = [
  { h: 0, top: 0x060b18, mid: 0x101c34, hor: 0x1e3050, sun: 0x9db8ff, sunI: 1.0, hemiI: 0.8, exp: 1.25 },
  { h: 5, top: 0x0b1226, mid: 0x2a2f55, hor: 0x8a5a6a, sun: 0xffa56b, sunI: 0.7, hemiI: 0.4, exp: 1.05 },
  { h: 7, top: 0x4f86c6, mid: 0x9cc3e4, hor: 0xf1c8a0, sun: 0xffd2a0, sunI: 2.0, hemiI: 0.9, exp: 0.95 },
  { h: 12, top: 0x2f78c8, mid: 0x7db6e8, hor: 0xcfe6f6, sun: 0xfff4e0, sunI: 3.0, hemiI: 1.1, exp: 0.9 },
  { h: 17, top: 0x3f7ec0, mid: 0x9dc0dc, hor: 0xf3d6a8, sun: 0xffe0b0, sunI: 2.4, hemiI: 0.95, exp: 0.92 },
  { h: 19, top: 0x1c2a52, mid: 0x7a5a7a, hor: 0xff9a5a, sun: 0xff8a4a, sunI: 1.1, hemiI: 0.55, exp: 1.0 },
  { h: 21, top: 0x0a1226, mid: 0x1a2744, hor: 0x2e3d5e, sun: 0x9db8ff, sunI: 1.0, hemiI: 0.78, exp: 1.22 },
  { h: 24, top: 0x060b18, mid: 0x101c34, hor: 0x1e3050, sun: 0x9db8ff, sunI: 1.0, hemiI: 0.8, exp: 1.25 },
]

export function sky(hour: number): SkyColors {
  let a = KEYS[0]
  let b = KEYS[1]
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (hour >= KEYS[i].h && hour <= KEYS[i + 1].h) {
      a = KEYS[i]
      b = KEYS[i + 1]
      break
    }
  }
  const u = b.h === a.h ? 0 : (hour - a.h) / (b.h - a.h)
  const c = (x: number, y: number) => new THREE.Color(x).lerp(new THREE.Color(y), u)
  const top = c(a.top, b.top)
  const mid = c(a.mid, b.mid)
  const hor = c(a.hor, b.hor)
  const lum = (
    hour > 7 && hour < 18
      ? 1
      : hour > 5 && hour <= 7
        ? (hour - 5) / 2
        : hour >= 18 && hour < 21
          ? 1 - (hour - 18) / 3
          : 0
  ) as number
  return {
    top,
    mid,
    hor,
    sun: c(a.sun, b.sun),
    hemiSky: mid.clone().lerp(new THREE.Color(0xffffff), 0.25),
    hemiGround: new THREE.Color(0x3a4030).multiplyScalar(0.55 + 0.45 * lum),
    sunI: a.sunI + (b.sunI - a.sunI) * u,
    hemiI: a.hemiI + (b.hemiI - a.hemiI) * u,
    exposure: a.exp + (b.exp - a.exp) * u,
    fog: hor.clone().lerp(mid, 0.25),
    night: 1 - Math.min(1, Math.max(0, lum)),
  }
}
