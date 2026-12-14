import type { Pt } from './types'

export const PLAIN_THEME = {
  dark: false,
  bg: 0,
  fog: 0,
  floor: 0,
  grid: 0,
  body: 0,
  bodyDark: 0,
  glass: 0,
  winOff: 0,
  winOn: 0,
  labelBg: '',
  labelInk: '',
  labelSub: '',
}

export function plazaExtent(pts: Pt[]) {
  let minx = Infinity
  let maxx = -Infinity
  let minz = Infinity
  let maxz = -Infinity
  for (const p of pts) {
    minx = Math.min(minx, p.x)
    maxx = Math.max(maxx, p.x)
    minz = Math.min(minz, p.z)
    maxz = Math.max(maxz, p.z)
  }
  if (!pts.length) {
    minx = maxx = minz = maxz = 0
  }
  const pad = 14
  return {
    w: maxx - minx + pad * 2,
    d: maxz - minz + pad * 2,
    cx: (minx + maxx) / 2,
    cz: (minz + maxz) / 2,
  }
}
