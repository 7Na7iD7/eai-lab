import { describe, expect, it } from 'vitest'
import { cacheStats, diagnoseCached, runCached } from '../src/engine/cache'
import { SCENARIOS } from '../src/engine/scenarios'

describe('result cache', () => {
  it('returns the same result object for identical inputs', () => {
    const sc = SCENARIOS[0]
    const a = runCached(sc.graph, { seed: sc.seed ?? 1, faults: sc.faults ?? [] })
    const misses = cacheStats.misses
    const b = runCached(sc.graph, { seed: sc.seed ?? 1, faults: sc.faults ?? [] })
    expect(b).toBe(a)
    expect(cacheStats.misses).toBe(misses)
  })

  it('separates different seeds', () => {
    const sc = SCENARIOS[0]
    const a = runCached(sc.graph, { seed: 3, faults: [] })
    const b = runCached(sc.graph, { seed: 4, faults: [] })
    expect(a).not.toBe(b)
  })

  it('caches diagnosis per result', () => {
    const sc = SCENARIOS[0]
    const r = runCached(sc.graph, { seed: 5, faults: [] })
    expect(diagnoseCached(r)).toBe(diagnoseCached(r))
  })
})
