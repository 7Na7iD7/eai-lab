import * as THREE from 'three'
import { facadeTex } from '../materials'
import type { Builder } from './context'

export function buildSource(b: Builder): void {
  const { kit, accent, seed, P, lights, tint, glowMat, add, box, cyl, cl } = b
  b.top = 4.4
  const lobby = tint(cl(P.concrete))
  box(2.8, 1.1, 2.8, lobby, 0, 0.16, 0)
  box(3.0, 0.1, 3.0, P.steelDark, 0, 1.26, 0)
  const fac = facadeTex(kit, 6, 2, seed, '#4a7088')
  const fm = new THREE.MeshStandardMaterial({
    map: fac.map,
    emissiveMap: fac.glow,
    emissive: 0xffffff,
    emissiveIntensity: 0.1,
    roughness: 0.3,
    metalness: 0.3,
  })
  kit.list.push(fm)
  lights.push({ mat: fm, k: 0.8 })
  box(2.4, 0.01, 0.01, fm, 0, 0, 0)
  add(new THREE.PlaneGeometry(2.6, 0.8), fm, 0, 0.7, 1.42)
  const shaft = cyl(0.34, 0.5, 2.4, tint(cl(P.white)), 0, 1.36, 0, 24)
  void shaft
  const podGlass = kit.m(0xa9d6e6, { opacity: 0.35, rough: 0.05, metal: 0.2 })
  add(new THREE.SphereGeometry(0.9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), podGlass, 0, 2.8, 0)
  cyl(0.95, 0.95, 0.14, P.steelDark, 0, 2.7, 0, 32)
  const coreMat = kit.b(accent, 0.95, true)
  const coreM = add(new THREE.SphereGeometry(0.32, 20, 16), coreMat, 0, 3.15, 0)
  cyl(0.04, 0.06, 1.3, P.steel, 0, 3.55, 0, 8)
  const tipMat = glowMat(0xff3b3b, 1.4)
  const tip = add(new THREE.SphereGeometry(0.11, 12, 10), tipMat, 0, 4.85, 0)
  const rings: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const r = add(new THREE.TorusGeometry(0.6, 0.022, 6, 40), kit.b(accent, 0.5, true), 0, 4.8, 0)
    r.rotation.x = Math.PI / 2
    rings.push(r)
  }
  b.anim = (c) => {
    coreM.scale.setScalar(1 + c.act * 0.5 + Math.sin(c.t * 4) * 0.08)
    tip.scale.setScalar(1 + c.act * 1.2)
    rings.forEach((r, i) => {
      const p = (c.t * (0.5 + c.act) + i / 3) % 1
      r.scale.setScalar(0.4 + p * 3.2)
      ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (0.15 + c.act * 0.6)
    })
  }
}
