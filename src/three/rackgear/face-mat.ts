import * as THREE from 'three'
import type { Kit } from '../kit'
import { serverMat, switchMat, patchMat } from './face-mats-rack'
import { storageMat, upsMat, blankMat } from './face-mats-gear'

export function faceMat(
  kit: Kit,
  kind: 'srv' | 'sw' | 'pp' | 'sto' | 'ups' | 'blank',
  accent: number,
  variant = 0,
): THREE.MeshStandardMaterial {
  if (kind === 'srv') return serverMat(kit, accent, variant)
  if (kind === 'sw') return switchMat(kit, accent)
  if (kind === 'pp') return patchMat(kit)
  if (kind === 'sto') return storageMat(kit, accent, variant)
  if (kind === 'ups') return upsMat(kit)
  return blankMat(kit)
}
