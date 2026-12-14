import * as THREE from 'three'
import type { MeshAdder } from './rack-config'

export function makeMesher(group: THREE.Group): MeshAdder {
  return (geo, mat, x, y, z, parent = group) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }
}
