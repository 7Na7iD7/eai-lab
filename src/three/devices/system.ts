import * as THREE from 'three'
import { clamp } from '../math'
import { buildChiller, buildRack, buildStatusPanel } from '../rackgear'
import { facadeTex } from '../materials'
import { num } from './values'
import type { Builder } from './context'

export function buildSystem(b: Builder): void {
  const { kit, accent, seed, P, group, def, lights, tint, glowMat, add, box, cyl, place, cl } = b
  b.top = 5.4
  const fF = facadeTex(kit, 5, 8, seed, '#456a86')
  const fS = facadeTex(kit, 3, 8, seed + 7, '#456a86')
  const mk = (f: { map: THREE.CanvasTexture; glow: THREE.CanvasTexture }) => {
    const m = new THREE.MeshStandardMaterial({
      map: f.map,
      emissiveMap: f.glow,
      emissive: 0xffffff,
      emissiveIntensity: 0.1,
      roughness: 0.28,
      metalness: 0.35,
    })
    kit.list.push(m)
    tint(m)
    lights.push({ mat: m, k: 1 })
    return m
  }
  const mF = mk(fF)
  const mS = mk(fS)
  const roofM = cl(P.roof)
  box(2.4, 4.0, 1.8, [mS, mS, roofM, roofM, mF, mF], 0, 0.9, 0)
  box(3.3, 0.9, 2.5, tint(cl(P.concrete)), 0, 0.16, 0)
  const glassM = P.glass.clone()
  kit.list.push(glassM)
  box(2.0, 0.62, 0.06, glassM, 0, 0.2, 1.27)
  box(2.4, 0.08, 0.7, P.steelDark, 0, 0.9, 1.45)
  cyl(0.025, 0.025, 0.7, P.steel, -1.0, 0.2, 1.7, 8)
  cyl(0.025, 0.025, 0.7, P.steel, 1.0, 0.2, 1.7, 8)
  box(2.6, 0.12, 2.0, P.steelDark, 0, 4.9, 0)
  box(0.8, 0.5, 0.7, P.concrete, -0.7, 5.02, 0.2)
  box(0.6, 0.4, 0.6, P.steel, 0.6, 5.02, -0.4)
  cyl(0.28, 0.28, 0.1, P.steelDark, 0.6, 5.42, -0.4, 16)
  const fan = add(new THREE.BoxGeometry(0.5, 0.03, 0.06), P.steel, 0.6, 5.5, -0.4)
  cyl(0.03, 0.03, 1.2, P.steel, 0.9, 5.02, 0.5, 6)
  const outRack = buildRack(kit, accent, { seed: seed + 9, open: true })
  place(outRack, 1.75, 0.16, 0.9, -0.5, 0.9)
  const panel = buildStatusPanel(kit, def.id.toUpperCase(), accent, 0.9, 0.46)
  panel.mesh.position.set(-1.7, 0.95, 1.05)
  panel.mesh.rotation.y = 0.45
  group.add(panel.mesh)
  const panelPost = cyl(0.03, 0.03, 0.7, P.steelDark, -1.7, 0.16, 1.05, 8)
  panelPost.castShadow = true
  const roofChiller = buildChiller(kit)
  place(roofChiller, -0.7, 5.02, 0.2, 0, 0.7)
  const signMat = glowMat(accent, 1)
  box(2.0, 0.16, 0.06, signMat, 0, 4.66, 0.93)
  const cap = Math.max(1, num(def.cfg.c, 1))
  const warnRed = new THREE.Color(0xff2a3a)
  b.anim = (c) => {
    const util = clamp(c.busy / cap, 0, 1)
    const fl = c.down ? (Math.floor(c.t * 5) % 2 ? 1 : 0.15) : 1
    const base = 0.12 + util * 0.9
    for (const m of [mF, mS]) {
      m.emissiveIntensity = (0.22 + c.night * 1.2) * base * (c.down ? 0.4 : 1) * 1.0
      if (c.down) m.emissive.copy(warnRed).multiplyScalar(fl)
      else m.emissive.setRGB(1, 1, 1)
    }
    fan.rotation.y += c.dt * (3 + util * 18)
    panel.set(c.t, util, c.depth, c.down > 0)
  }
}
