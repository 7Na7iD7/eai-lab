import * as THREE from 'three'
import { DEAD } from './constants'
import { esbStage } from './esb-stage'
import { lerp3, tint } from './helpers'
import type { EsbActor } from './types'

export function updateEsb(esb: Record<string, EsbActor>, dots: THREE.Mesh[], phase: number, t: number) {
  const st = esbStage(phase)
  const pulse = 0.6 + 0.4 * Math.sin(t * 7)
  const glow = (id: string, on: boolean, c: number) =>
    tint(esb[id].b, on ? new THREE.Color(c) : null, on ? 0.5 + pulse * 0.8 : 0, on ? 0.25 : 0)
  glow('src', st === 0, 0x4aa8ff)
  glow('sec', st === 1, 0xff7a59)
  glow('trf', st === 2, 0xffb020)
  glow('rte', st === 3, 0x38e1c6)
  const delivered = st >= 4
  glow('d2', delivered && phase > 0.7, 0x4be08a)
  glow('d3', delivered && phase > 0.72, 0x4be08a)
  glow('d4', delivered && phase > 0.74, 0x4be08a)
  tint(esb.d1.b, delivered ? new THREE.Color(DEAD) : null, 0.5 + pulse * 0.6, delivered ? 0.55 : 0)
  glow('q', st === 5, 0xffb020)
  const v = new THREE.Vector3()
  const src = new THREE.Vector3(-11.4, 1.3, 0)
  const sec = new THREE.Vector3(-3, 1.45, 0)
  const trf = new THREE.Vector3(-3, 3.25, 0)
  const rte = new THREE.Vector3(-3, 5.05, 0)
  const dest = ['d1', 'd2', 'd3', 'd4'].map(
    (id) => new THREE.Vector3(esb[id].def.at[0] - 1.6, 1.2, esb[id].def.at[2]),
  )
  const q = new THREE.Vector3(6.5, 1.1, -9)
  for (const d of dots) d.visible = false
  const blue = new THREE.Color(0x4aa8ff)
  const amber = new THREE.Color(0xffb020)
  const set = (i: number, p: THREE.Vector3, c: THREE.Color, s = 1) => {
    const d = dots[i]
    d.visible = true
    d.position.copy(p)
    d.scale.setScalar(s)
    ;(d.material as THREE.MeshBasicMaterial).color.copy(c)
  }
  const seg = (a: number, b: number) => (phase - a) / (b - a)
  if (phase < 0.14) set(0, lerp3(src, sec, seg(0, 0.14), 0.8, v), blue)
  else if (phase < 0.3)
    set(0, lerp3(sec, trf, seg(0.14, 0.3), 0, v), blue, 1 + Math.sin(seg(0.14, 0.3) * Math.PI) * 0.3)
  else if (phase < 0.46)
    set(0, lerp3(trf, rte, seg(0.3, 0.46), 0, v), blue.clone().lerp(amber, seg(0.3, 0.46)))
  else if (phase < 0.58) set(0, rte, amber, 1 + Math.sin(seg(0.46, 0.58) * Math.PI * 4) * 0.2)
  else {
    const u = Math.min(1, seg(0.58, 0.8))
    for (let i = 0; i < 4; i++) {
      const stop = i === 0 ? 0.62 : 1
      const target = i === 0 ? lerp3(dest[0], q, 0, 0, new THREE.Vector3()).clone() : dest[i]
      const end = i === 0 ? q : target
      const a = lerp3(rte, end, u * stop > 1 ? 1 : u, 1.2, new THREE.Vector3())
      set(i, a, amber)
    }
    if (phase >= 0.8) {
      const b = (phase - 0.8) / 0.2
      const bounce = Math.abs(Math.sin(b * Math.PI * 3))
      const a = lerp3(q, dest[0], bounce, 0.6, new THREE.Vector3())
      for (let i = 1; i < 4; i++) dots[i].visible = false
      set(0, a, new THREE.Color(DEAD), 1)
      dots[4].visible = true
      dots[4].position.copy(q).setY(1.6)
      dots[4].scale.setScalar(0.7 + pulse * 0.2)
      ;(dots[4].material as THREE.MeshBasicMaterial).color.set(0xffb020)
    }
  }
}
