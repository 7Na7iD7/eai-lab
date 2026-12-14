import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Kit } from '../../kit'

export function buildPacketModel(kit: Kit, color: THREE.Color, shape: 'sphere' | 'box' | 'env') {
  const g = new THREE.Group()
  const mats: THREE.Material[] = []
  const core = new THREE.MeshBasicMaterial({ color })
  const halo = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false })
  mats.push(core, halo)
  if (shape === 'sphere') {
    g.add(new THREE.Mesh(kit.g(new THREE.SphereGeometry(0.24, 16, 12)), core))
  } else if (shape === 'box') {
    g.add(new THREE.Mesh(kit.g(new THREE.BoxGeometry(0.62, 0.62, 0.62)), core))
  } else {
    g.add(new THREE.Mesh(kit.g(new THREE.BoxGeometry(0.62, 0.42, 0.12)), core))
    const shell = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      roughness: 0.05,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    })
    kit.list.push(shell)
    mats.push(shell)
    g.add(new THREE.Mesh(kit.g(new RoundedBoxGeometry(0.86, 0.62, 0.3, 3, 0.1)), shell))
    for (let i = 0; i < 3; i++) {
      const bit = new THREE.Mesh(kit.g(new THREE.BoxGeometry(0.08, 0.08, 0.08)), core)
      bit.position.set(-0.3 + i * 0.3, 0.38, 0)
      g.add(bit)
    }
    const flap = new THREE.Mesh(
      kit.g(new THREE.BoxGeometry(0.64, 0.04, 0.14)),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    )
    flap.position.set(0, 0.06, 0)
    mats.push(flap.material as THREE.Material)
    g.add(flap)
  }
  g.add(new THREE.Mesh(kit.g(new THREE.SphereGeometry(0.55, 16, 12)), halo))
  g.visible = false
  return { group: g, mats }
}
