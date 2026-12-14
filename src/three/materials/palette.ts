import * as THREE from 'three'
import type { Kit } from '../kit'
import { canvasTex, rnd, speckle } from './helpers'
import { brickTex, concreteTex } from './surfaces'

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
    const m = new THREE.MeshStandardMaterial({
      color,
      map: o.map ?? null,
      roughness: o.rough ?? 0.7,
      metalness: o.metal ?? 0,
    })
    kit.list.push(m)
    return m
  }
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x8fb6c9,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.38,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  })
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
