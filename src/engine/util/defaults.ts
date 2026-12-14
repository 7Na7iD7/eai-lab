import type { Cfg, Kind } from '../types'

export const DEFAULTS: Record<Kind, Cfg> = {
  source: {
    count: 120,
    rate: 20,
    fmt: 'json',
    window: 12,
    retries: 0,
    timeout: 1500,
    poison: 0,
    items: 1,
    burst: 0,
  },
  system: { ms: 40, c: 4, inbox: 30, accepts: 'any', err: 0 },
  queue: { durable: true, prefetch: 4, vis: 1200, attempts: 5, backoff: 150, capacity: 5000 },
  topic: {},
  router: {},
  splitter: { cost: 2 },
  aggregator: { timeout: 1500, cost: 2 },
  translator: { to: 'xml', cost: 6 },
  enricher: { cost: 8 },
  filter: { when: 'amount>=0' },
  idem: { durable: true },
  breaker: { threshold: 4, cooldown: 1500 },
  dlq: {},
}
