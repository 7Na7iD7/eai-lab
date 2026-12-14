import { describe, expect, it } from 'vitest'
import { bezier, edgeControl, hopProgress, lostFraction, trimEndpoints, worldPos } from '../src/three/math'

describe('نگاشت جهان', () => {
  it('مرکز بوم به مبدأ می‌رود', () => {
    const p = worldPos(500, 280)
    expect(p.x).toBeCloseTo(0)
    expect(p.z).toBeCloseTo(0)
    expect(p.y).toBe(0)
  })

  it('جهت محورها حفظ می‌شود', () => {
    expect(worldPos(900, 280).x).toBeGreaterThan(worldPos(100, 280).x)
    expect(worldPos(500, 500).z).toBeGreaterThan(worldPos(500, 100).z)
  })
})

describe('پیشرفت گام', () => {
  it('بین صفر و یک می‌ماند', () => {
    const h = { t0: 100, t1: 200 }
    expect(hopProgress(h, 50)).toBe(0)
    expect(hopProgress(h, 150)).toBeCloseTo(0.5)
    expect(hopProgress(h, 400)).toBe(1)
  })

  it('گام لحظه‌ای تقسیم بر صفر ندارد', () => {
    expect(hopProgress({ t0: 100, t1: 100 }, 99)).toBe(0)
    expect(hopProgress({ t0: 100, t1: 100 }, 100)).toBe(1)
  })

  it('پیام گمشده فقط تا میانه‌ی مسیر می‌رود', () => {
    expect(lostFraction(1)).toBeLessThan(0.6)
    expect(lostFraction(0)).toBe(0)
  })
})

describe('منحنی یال', () => {
  const a = { x: 0, y: 1, z: 0 }
  const b = { x: 10, y: 1, z: 0 }

  it('نقطه‌ی ابتدا و انتها را قطع می‌کند', () => {
    const c = edgeControl(a, b, 1, 0)
    expect(bezier(a, c, b, 0)).toEqual(a)
    expect(bezier(a, c, b, 1)).toEqual(b)
  })

  it('نقطه‌ی کنترل بالاتر از دو سر است', () => {
    expect(edgeControl(a, b, 1, 0).y).toBeGreaterThan(1)
  })

  it('کوتاه‌سازی دو سر به اندازه‌ی شعاع است', () => {
    const [s, e] = trimEndpoints({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, 2)
    expect(s.x).toBeCloseTo(2)
    expect(e.x).toBeCloseTo(8)
  })
})
