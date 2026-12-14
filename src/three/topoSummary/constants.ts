import type { ActorDef } from '../lessons/types'
import type { TopoKind } from '../../engine/topology'

export { COL, KINDS, NAME } from '../topo3d/constants'
export const MODEL: Record<TopoKind, ActorDef['model']> = { p2p: 'client', hub: 'router', bus: 'orb' }
export const RR = 6.2
export const RX = -9.5
export const PX = 9.5
