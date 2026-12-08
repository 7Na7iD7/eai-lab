import { describe, expect, it } from 'vitest'
import { run } from '../src/engine/sim'
import { scenarioById } from '../src/engine/scenarios'
import { buildCues, buildStory, cuesBetween, stepAt } from '../src/three/cues'

function res(id: string) {
  const sc = scenarioById(id)!
  return run(sc.graph, { seed: sc.seed, faults: sc.faults })
}

describe('cues', () => {
  it('are sorted by time and cover deliveries', () => {
    const c = buildCues(res('queue'))
    expect(c.length).toBeGreaterThan(0)
    for (let i = 1; i < c.length; i++) expect(c[i].t).toBeGreaterThanOrEqual(c[i - 1].t)
    expect(c.some((x) => x.kind === 'deliver')).toBe(true)
  })

  it('cuesBetween returns a half-open window', () => {
    const c = buildCues(res('queue'))
    const a = c[2].t
    const b = c[Math.min(c.length - 1, 12)].t
    const w = cuesBetween(c, a, b)
    expect(w.every((x) => x.t > a && x.t <= b)).toBe(true)
    expect(cuesBetween(c, b, a)).toEqual([])
    expect(cuesBetween([], 0, 10)).toEqual([])
  })

  it('direct scenario with a fault emits down and up cues and loss', () => {
    const r = res('direct')
    const c = buildCues(r)
    if (r.faults.some((f) => f.kind === 'down')) {
      expect(c.some((x) => x.kind === 'down')).toBe(true)
      expect(c.some((x) => x.kind === 'up')).toBe(true)
    }
    expect(r.totals.lost > 0 ? c.some((x) => x.kind === 'lost') : true).toBe(true)
  })
})

describe('story', () => {
  it('starts at zero, ends with the verdict and is ordered', () => {
    const s = buildStory(res('storm'))
    expect(s[0].t).toBe(0)
    expect(s[s.length - 1].title).toBe('نتیجه')
    for (let i = 1; i < s.length; i++) expect(s[i].t).toBeGreaterThanOrEqual(s[i - 1].t)
  })

  it('stepAt picks the latest started step', () => {
    const s = buildStory(res('storm'))
    expect(stepAt(s, 0)).toBe(0)
    expect(stepAt(s, 1e9)).toBe(s.length - 1)
    expect(stepAt([], 5)).toBe(-1)
  })
})
