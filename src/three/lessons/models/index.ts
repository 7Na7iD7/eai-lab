import type * as THREE from 'three'
import type { Kit } from '../../kit'
import type { ActorDef, Model } from '../types'
import { createContext } from './context'
import { buildBuilding } from './building'
import { buildClient } from './client'
import { buildCloud } from './cloud'
import { buildDatabase } from './database'
import { buildDocument } from './document'
import { buildDoor } from './door'
import { buildLayer } from './layer'
import { buildOrb } from './orb'
import { buildPerson } from './person'
import { buildQueue } from './queue'
import { buildRouter } from './router'
import { buildServer } from './server'
import { buildSocket } from './socket'
import { buildStub } from './stub'
import type { Built, Dims, ModelCtx } from './types'

export type { Built } from './types'

const BUILDERS: Record<Model, (ctx: ModelCtx) => Dims> = {
  client: buildClient,
  server: buildServer,
  db: buildDatabase,
  cloud: buildCloud,
  router: buildRouter,
  stub: buildStub,
  orb: buildOrb,
  socket: buildSocket,
  file: buildDocument,
  queue: buildQueue,
  layer: buildLayer,
  building: buildBuilding,
  person: buildPerson,
  door: buildDoor,
}

export function buildModel(def: ActorDef, kit: Kit): Built {
  const ctx = createContext(def, kit)
  const { group, glow, blink, spin, acc } = ctx
  const { top, anchor } = BUILDERS[def.model](ctx)
  const base = new Map<THREE.MeshStandardMaterial, { e: number; ei: number; c: number }>()
  for (const m of glow) base.set(m, { e: m.emissive.getHex(), ei: m.emissiveIntensity, c: m.color.getHex() })
  group.position.set(...def.at)
  const sc = def.scale ?? 1
  if (def.model !== 'layer') group.scale.setScalar(sc)
  group.rotation.y = def.yaw ?? 0
  return {
    group,
    glow,
    blink,
    spin,
    top: top * (def.model === 'layer' ? 1 : sc),
    anchor: anchor * (def.model === 'layer' ? 1 : sc) + def.at[1],
    accent: acc,
    base,
  }
}
