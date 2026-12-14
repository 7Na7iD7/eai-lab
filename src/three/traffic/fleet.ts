import * as THREE from 'three'
import type { Car, Parts } from './types'
import { PALETTE, SPECS } from './constants'

export function carCount(quality: number, segCount: number): number {
  return segCount ? Math.min(quality === 0 ? 8 : quality === 1 ? 20 : 40, segCount * 3) : 0
}

export function spawnCars(n: number, segCount: number): { cars: Car[]; counts: number[] } {
  const cars: Car[] = []
  const counts = [0, 0, 0]
  for (let i = 0; i < n; i++) {
    const type = i % 9 === 4 ? 2 : i % 3 === 1 ? 1 : 0
    cars.push({
      type,
      idx: counts[type]++,
      road: i % segCount,
      t: (((i * 0.37) % 1) + 1) % 1,
      dir: i % 2 ? 1 : -1,
      speed: 2 + ((i * 7) % 5) * 0.6,
      lane: 0.52,
    })
  }
  return { cars, counts }
}

export function buildFleetMeshes(
  group: THREE.Group,
  partGeos: Parts[],
  mats: THREE.Material[],
  counts: number[],
): THREE.InstancedMesh[][] {
  return SPECS.map((_, ti) => {
    const p = partGeos[ti]
    const geos = [p.body, p.glass, p.tire, p.rim, p.trim, p.liner]
    return geos.map((g, k) => {
      const im = new THREE.InstancedMesh(g, mats[k], Math.max(1, counts[ti]))
      im.count = counts[ti]
      im.castShadow = k === 0
      im.frustumCulled = false
      group.add(im)
      return im
    })
  })
}

export function paintFleet(cars: Car[], meshes: THREE.InstancedMesh[][], col: THREE.Color) {
  let ci = 0
  for (const c of cars) {
    const color = PALETTE[(ci * 17 + 5) % PALETTE.length]
    meshes[c.type][0].setColorAt(c.idx, col.setHex(c.type === 2 ? 0xf1f3f4 : color))
    ci++
  }
}

export function carMaterials(): THREE.Material[] {
  return [
    new THREE.MeshPhysicalMaterial({
      roughness: 0.28,
      metalness: 0.55,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    }),
    new THREE.MeshStandardMaterial({ color: 0x0b1118, roughness: 0.05, metalness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.92, metalness: 0 }),
    new THREE.MeshStandardMaterial({ color: 0xc6cbd0, roughness: 0.22, metalness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.5, metalness: 0.4 }),
    new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.18, metalness: 1 }),
  ]
}
