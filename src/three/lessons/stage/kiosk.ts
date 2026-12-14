import * as THREE from 'three'
import { buildStatusPanel, type Panel } from '../../rackgear'
import type { Built } from '../models'
import type { ActorDef } from '../types'
import type { StageContext } from './types'

export function buildKiosk(ctx: StageContext, d: ActorDef, built: Built): Panel {
  const { kit, holder } = ctx
  const sc = d.scale ?? 1
  const kiosk = new THREE.Group()
  const poleMat = kit.m(0x59636e, { metal: 0.85, rough: 0.35 })
  const pole = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.035, 0.045, 0.85, 10)), poleMat)
  pole.position.y = 0.42
  pole.castShadow = true
  const foot = new THREE.Mesh(kit.g(new THREE.CylinderGeometry(0.17, 0.2, 0.04, 20)), poleMat)
  foot.position.y = 0.02
  const panel = buildStatusPanel(kit, d.label, built.accent, 0.9, 0.52)
  panel.mesh.position.set(0, 1.02, 0.04)
  panel.mesh.rotation.x = -0.18
  kiosk.add(pole, foot, panel.mesh)
  kiosk.position.set(d.at[0] + 1.75 * sc, d.at[1], d.at[2] + 1.35 * sc)
  kiosk.rotation.y = -0.35
  holder.add(kiosk)
  built.group.userData.kiosk = kiosk
  return panel
}
