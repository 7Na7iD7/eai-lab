import { describe, expect, it } from 'vitest'
import { activeHops, buildHopIndex, sampleIndex } from '../src/three/math'
import { hop, sm } from './scene-helpers'

describe('جست‌وجوی نمونه', () => {
  const s = [0, 100, 200, 300].map(sm)

  it('نزدیک‌ترین نمونه‌ی قبلی را برمی‌گرداند', () => {
    expect(sampleIndex(s, 150)).toBe(1)
    expect(sampleIndex(s, 200)).toBe(2)
  })

  it('خارج از بازه به مرز می‌رود', () => {
    expect(sampleIndex(s, -5)).toBe(0)
    expect(sampleIndex(s, 999)).toBe(3)
    expect(sampleIndex([], 1)).toBe(-1)
  })
})

describe('گام‌های فعال', () => {
  const hops = [hop(1, 0, 50), hop(2, 100, 160), hop(3, 120, 400), hop(4, 500, 520)]
  const idx = buildHopIndex(hops)

  it('فقط گام‌های در حال حرکت را می‌دهد', () => {
    const ids = activeHops(idx, 130, 0)
      .map((h) => h.id)
      .sort()
    expect(ids).toEqual([2, 3])
  })

  it('گام تمام‌شده بیرون می‌ماند', () => {
    expect(activeHops(idx, 300, 0).map((h) => h.id)).toEqual([3])
  })

  it('ترتیب ورودی مهم نیست', () => {
    const rev = buildHopIndex(hops.slice().reverse())
    expect(
      activeHops(rev, 130, 0)
        .map((h) => h.id)
        .sort(),
    ).toEqual([2, 3])
  })
})
