import type { ActorDef } from '../types'

export function labelZ(d: ActorDef): number {
  if (d.model !== 'layer') return d.at[2]
  const dd = d.d ?? 2
  return d.at[2] + (dd >= 6 ? dd / 2 + 0.8 : dd / 2 - 0.5)
}

export function blobSize(d: ActorDef): number {
  const base = d.model === 'queue' ? 4.6 : d.model === 'client' ? 4.0 : d.model === 'building' ? 4.2 : 3.2
  return base * (d.scale ?? 1)
}
