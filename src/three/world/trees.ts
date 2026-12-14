import * as THREE from 'three'

export function placeTrees(
  root: THREE.Group,
  old: THREE.InstancedMesh[],
  cx: number,
  cz: number,
  w: number,
  d: number,
): THREE.InstancedMesh[] {
  for (const t of old) {
    root.remove(t)
    t.dispose()
  }
  const trees: THREE.InstancedMesh[] = []
  const N = 120
  const trunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1.8, 7),
    new THREE.MeshStandardMaterial({ color: 0x5a4130, roughness: 0.95 }),
    N,
  )
  const crownA = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1.25, 1),
    new THREE.MeshStandardMaterial({ color: 0x2f6a34, roughness: 0.9, flatShading: true }),
    N,
  )
  const crownB = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.9, 1),
    new THREE.MeshStandardMaterial({ color: 0x3d8040, roughness: 0.9, flatShading: true }),
    N,
  )
  const o = new THREE.Object3D()
  let k = 0
  let guard = 0
  while (k < N && guard++ < 2000) {
    const x = cx + (Math.random() - 0.5) * (w + 170)
    const z = cz + (Math.random() - 0.5) * (d + 170)
    if (Math.abs(x - cx) < w / 2 + 4 && Math.abs(z - cz) < d / 2 + 4) continue
    const s = 0.8 + Math.random() * 1.1
    o.rotation.set(0, Math.random() * 6, 0)
    o.scale.setScalar(s)
    o.position.set(x, 0.9 * s, z)
    o.updateMatrix()
    trunk.setMatrixAt(k, o.matrix)
    o.position.set(x, 2.5 * s, z)
    o.updateMatrix()
    crownA.setMatrixAt(k, o.matrix)
    o.position.set(x + 0.2 * s, 3.5 * s, z - 0.1 * s)
    o.updateMatrix()
    crownB.setMatrixAt(k, o.matrix)
    k++
  }
  for (const m of [trunk, crownA, crownB]) {
    m.count = k
    m.castShadow = true
    m.receiveShadow = true
    root.add(m)
    trees.push(m)
  }
  return trees
}
