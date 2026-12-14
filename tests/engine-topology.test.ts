import { describe, expect, it } from 'vitest'
import { scenarioById } from '../src/engine/scenarios'
import { compareTopologies, linkCount } from '../src/engine/topology'
import { understand } from '../src/engine/assistant'
import { rng } from '../src/engine/util'

describe('مقایسه‌ی توپولوژی', () => {
  it('تعداد اتصال‌ها با فرمول جزوه می‌خواند', () => {
    expect(linkCount('p2p', 8)).toBe(28)
    expect(linkCount('hub', 8)).toBe(8)
    expect(linkCount('bus', 8)).toBe(8)
  })

  it('خرابی هاب همه‌ی ترافیک را می‌اندازد ولی باس تحمل می‌کند', () => {
    const [p2p, hub, bus] = compareTopologies({
      n: 8,
      rate: 60,
      svc: 25,
      hubSvc: 4,
      hubC: 2,
      failure: true,
      seed: 1,
    })
    expect(hub.failed).toBeGreaterThan(bus.failed)
    expect(hub.failed).toBeGreaterThan(p2p.failed)
    expect(bus.failed).toBe(0)
  })

  it('هاب زیر بار زیاد گلوگاه می‌شود', () => {
    const [, hub, bus] = compareTopologies({
      n: 8,
      rate: 600,
      svc: 5,
      hubSvc: 6,
      hubC: 1,
      failure: false,
      seed: 1,
    })
    expect(hub.p95).toBeGreaterThan(bus.p95)
  })
})

describe('دستیار', () => {
  const g = scenarioById('direct').graph
  it('قطع سیستم را از جمله می‌فهمد', () => {
    const u = understand('انبار را از ثانیه ۳ تا ۶ قطع کن', g)
    const d = u.actions.find((a) => a.type === 'down')!
    expect(d).toMatchObject({ node: 'inv', t0: 3000, t1: 6000 })
  })
  it('سناریو را پیدا می‌کند', () => {
    expect(understand('سناریوی بیمارستان', g).actions[0]).toEqual({ type: 'scenario', id: 'hospital' })
  })
  it('دستور مفاهیم جزوه', () => {
    expect(
      understand('مفاهیم جزوه را نشان بده', g).actions.some((a) => a.type === 'tab' && a.tab === 'lessons'),
    ).toBe(true)
  })
  it('رشته‌ی نامفهوم پاسخ راهنما می‌دهد', () => {
    expect(understand('بلبلبل', g).actions.length).toBe(0)
  })
  it('rng قطعی است', () => {
    expect(rng(4).next()).toBe(rng(4).next())
  })
})
