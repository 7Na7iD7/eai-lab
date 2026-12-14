import type { Hop, Sample } from '../src/engine/types'

export const hop = (id: number, t0: number, t1: number, from = 'a', to = 'b'): Hop => ({
  id,
  key: 'k' + id,
  from,
  to,
  t0,
  t1,
  kind: 'msg',
  status: 'ok',
  fmt: 'json',
  attempt: 1,
})

export const sm = (t: number): Sample => ({
  t,
  depth: {},
  busy: {},
  down: {},
  breaker: {},
  done: 0,
  lost: 0,
  dup: 0,
  rejected: 0,
  dlq: 0,
})
