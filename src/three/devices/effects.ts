import * as THREE from 'three'
import type { Builder } from './context'

export interface Effects {
  puffs: THREE.Mesh[]
  beacon: THREE.Mesh
  beaconMat: THREE.MeshBasicMaterial
  sel: THREE.Mesh
  selMat: THREE.MeshBasicMaterial
  selBeam: THREE.Mesh
  pick: THREE.Mesh
}

export function addEffects(b: Builder, quality: number): Effects {
  const { def, kit, accent, group, top } = b
  const th = kit.th
  const smokeGeo = kit.g(new THREE.SphereGeometry(0.28, 10, 8))
  const smokeMat = kit.b(th.dark ? 0x59606b : 0x3c4450, 0.55)
  const puffs: THREE.Mesh[] = []
  const np = quality >= 2 ? 7 : quality === 1 ? 4 : 2
  for (let i = 0; i < np; i++) {
    const p = new THREE.Mesh(smokeGeo, smokeMat)
    p.visible = false
    group.add(p)
    puffs.push(p)
  }
  const beaconMat = kit.b(0xff2038)
  const beacon = b.add(new THREE.SphereGeometry(0.22, 12, 10), beaconMat, 0, top + 0.3, 0)
  beacon.visible = false

  const selMat = kit.b(0xffffff, 0.9, true)
  const sel = b.add(new THREE.TorusGeometry(2.55, 0.07, 8, 64), selMat, 0, 0.12, 0)
  sel.rotation.x = Math.PI / 2
  sel.visible = false
  const beamMat = kit.b(accent, 0.18, true)
  const selBeam = b.add(
    new THREE.CylinderGeometry(2.4, 2.4, top + 1.2, 40, 1, true),
    beamMat,
    0,
    (top + 1.2) / 2,
    0,
  )
  selBeam.visible = false

  const pickMat = new THREE.MeshBasicMaterial({ visible: false })
  kit.list.push(pickMat)
  const pick = b.add(new THREE.BoxGeometry(3.8, top + 0.8, 3.8), pickMat, 0, (top + 0.8) / 2, 0)
  pick.userData.nodeId = def.id
  return { puffs, beacon, beaconMat, sel, selMat, selBeam, pick }
}
