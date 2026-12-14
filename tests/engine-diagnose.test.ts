import { describe, expect, it } from 'vitest'
import { run } from '../src/engine/sim'
import { scenarioById } from '../src/engine/scenarios'
import { diagnose } from '../src/engine/diagnose'
import { prove, randomPlan } from '../src/engine/chaos'
import { insertOnEdge, makeNode } from '../src/engine/util'

describe('تشخیص و اصلاح خودکار', () => {
  it('راه‌حل پیشنهادی برای پیام آتش‌وفراموشی گم‌شدن را حذف می‌کند', () => {
    const s = scenarioById('fire')
    const r = run(s.graph, { seed: s.seed, faults: s.faults })
    const fix = diagnose(r).find((f) => f.fix)!
    expect(fix).toBeTruthy()
    const g2 = fix.fix!.apply(s.graph)
    const r2 = run(g2, { seed: s.seed, faults: s.faults })
    expect(r2.totals.lost).toBe(0)
  })

  it('حلقه‌ی تشخیص و اصلاح، طراحی ساده را به اثر دقیقاً یک‌بار می‌رساند', () => {
    const s = scenarioById('fire')
    let g = s.graph
    for (let i = 0; i < 4; i++) {
      const r = run(g, { seed: s.seed, faults: s.faults })
      const f = diagnose(r).find((x) => x.fix)
      if (!f) break
      g = f.fix!.apply(g)
    }
    const end = run(g, { seed: s.seed, faults: s.faults })
    expect(end.totals.lost).toBe(0)
    expect(end.totals.duplicated).toBe(0)
  })

  it('درج گره روی یال، یال‌ها را درست می‌چیند', () => {
    const s = scenarioById('fire')
    const g = insertOnEdge(s.graph, 'shop>erp', makeNode('queue', 'q', 0, 0))
    expect(g.edges.length).toBe(2)
    expect(g.nodes.length).toBe(3)
  })
})

describe('اثبات با آشوب', () => {
  it('طرح ساده در بسیاری از اجراها ناپایدار است و طرح کامل پایدارتر', () => {
    const naive = prove(scenarioById('fire').graph, 40, 1)
    const robust = prove(scenarioById('exact').graph, 40, 1)
    expect(naive.lossRuns).toBeGreaterThan(10)
    expect(robust.lossRuns).toBe(0)
    expect(robust.dupRuns).toBe(0)
    expect(robust.clean).toBe(40)
  })

  it('برنامه‌ی آشوب قطعی است', () => {
    const g = scenarioById('exact').graph
    expect(randomPlan(g, 5, 1)).toEqual(randomPlan(g, 5, 1))
  })
})
