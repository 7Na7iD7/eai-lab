import { describe, expect, it } from 'vitest'
import { run } from '../src/engine/sim'
import { SCENARIOS } from '../src/engine/scenarios'
import { evalWhen, Heap } from '../src/engine/util'
import { go } from './engine-helpers'

describe('هسته', () => {
  it('با seed یکسان نتیجه‌ی یکسان می‌دهد', () => {
    const a = go('queue')
    const b = go('queue')
    expect(a.totals).toEqual(b.totals)
    expect(a.hops.length).toBe(b.hops.length)
  })

  it('صف اولویت ترتیب زمانی را نگه می‌دارد', () => {
    const h = new Heap<number>()
    for (const t of [5, 1, 3, 2, 4, 2]) h.push(t, t)
    const out: number[] = []
    for (let x = h.pop(); x; x = h.pop()) out.push(x.t)
    expect(out).toEqual([1, 2, 2, 3, 4, 5])
  })

  it('شرط مسیریاب درست ارزیابی می‌شود', () => {
    const p = {
      orderId: 'a',
      customer: 'x',
      amount: 700,
      region: 'تهران',
      type: 'order',
      items: [],
      vip: true,
    }
    expect(evalWhen('amount>500', p)).toBe(true)
    expect(evalWhen('vip==true', p)).toBe(true)
    expect(evalWhen('region==تهران', p)).toBe(true)
    expect(evalWhen('amount<=600', p)).toBe(false)
    expect(evalWhen('else', p)).toBe(true)
  })

  it('همه‌ی سناریوها اجرا می‌شوند و شمارنده‌ها سازگارند', () => {
    for (const s of SCENARIOS) {
      const r = run(s.graph, { seed: s.seed, faults: s.faults })
      expect(r.totals.created).toBeGreaterThan(0)
      expect(
        r.totals.delivered + r.totals.lost + r.totals.rejected + r.totals.dlq + r.totals.filtered,
      ).toBeGreaterThanOrEqual(r.totals.created - r.totals.deduped)
      expect(r.samples.length).toBeGreaterThan(5)
    }
  })
})
