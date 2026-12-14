import * as THREE from 'three'
import type { Kit } from '../kit'

const PROFILE = [
  [0.01, 0],
  [0.4, 0],
  [0.42, 0.08],
  [0.14, 0.3],
  [0.12, 0.75],
  [0.5, 1.05],
  [0.62, 1.55],
  [0.52, 1.55],
  [0.3, 1.2],
  [0.01, 1.1],
]

export function addTrophy(d: Kit, g: THREE.Group, h: number) {
  const cup = new THREE.Group()
  const gold = d.m(0xf5c542, { rough: 0.18, metal: 1 })
  const prof = PROFILE.map(([x, y]) => new THREE.Vector2(x, y))
  const lathe = new THREE.Mesh(d.g(new THREE.LatheGeometry(prof, 36)), gold)
  lathe.castShadow = true
  cup.add(lathe)
  cup.position.set(0, h + 0.1, 2.2)
  cup.scale.setScalar(0.9)
  g.add(cup)
  const star = new THREE.Mesh(
    d.g(new THREE.OctahedronGeometry(0.34, 0)),
    d.m(0xfff1a8, { rough: 0.1, metal: 0.3, emissive: 0xffd24a, ei: 1.6 }),
  )
  star.position.set(0, h + 2.4, 2.2)
  g.add(star)
  const beam = new THREE.Mesh(
    d.g(new THREE.ConeGeometry(2.6, 9, 36, 1, true)),
    new THREE.MeshBasicMaterial({
      color: 0xffe08a,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  d.list.push(beam.material as THREE.Material)
  beam.position.set(0, h + 4, 0)
  g.add(beam)
  return { star, beam }
}
