import * as THREE from 'three'
import { box } from './cache'
import { perfMat } from './perf-mat'
import { RACK, type RackCtx } from './rack-config'

export function addDoor({ kit, group, mesh }: RackCtx, open: boolean | undefined): THREE.Group {
  const { W, D, H } = RACK
  const door = new THREE.Group()
  door.position.set(-W / 2, 0, D / 2 - 0.01)
  group.add(door)
  const doorPanel = mesh(box(kit, W - 0.02, H - 0.08, 0.012), perfMat(kit), (W - 0.02) / 2, H / 2, 0, door)
  doorPanel.castShadow = false
  const frameM = kit.m(0x0e151b, { metal: 0.6, rough: 0.4 })
  mesh(box(kit, W - 0.02, 0.025, 0.02), frameM, (W - 0.02) / 2, H - 0.05, 0, door)
  mesh(box(kit, W - 0.02, 0.025, 0.02), frameM, (W - 0.02) / 2, 0.05, 0, door)
  mesh(box(kit, 0.02, 0.1, 0.03), kit.m(0xc9d3dc, { metal: 1, rough: 0.2 }), W - 0.06, H / 2, 0.01, door)
  door.rotation.y = open === false ? 0 : -1.75
  return door
}
