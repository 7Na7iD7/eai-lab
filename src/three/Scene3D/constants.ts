import type { SmartStyle, Tier } from './types'

export const CUE_W: Record<string, number> = {
  down: 5,
  lost: 4,
  dlq: 4,
  refused: 3,
  retry: 2.2,
  dup: 2,
  nack: 2,
  up: 2.2,
  deliver: 0.7,
  ack: 0.3,
}
export const SMART_D: Record<SmartStyle, number> = { close: 9, mid: 15, wide: 24 }
export const MAX_MSG = 1600
export const MAX_DOT = 900
export const MAX_BURST = 300
export const TIER_NAME: Record<Tier, 'low' | 'mid' | 'high'> = { 0: 'low', 1: 'mid', 2: 'high' }
export const TIER_PR = [0.8, 1.1, 1.6]
