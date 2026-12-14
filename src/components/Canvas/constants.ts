import type { Kind } from '../../engine/types'

export const W = 140
export const H = 56
export const ADD: Kind[] = [
  'source',
  'system',
  'queue',
  'topic',
  'router',
  'splitter',
  'aggregator',
  'translator',
  'enricher',
  'filter',
  'idem',
  'breaker',
  'dlq',
]
