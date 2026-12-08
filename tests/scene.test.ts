import { describe, expect, it } from 'vitest'
import {
  activeHops,
  bezier,
  buildHopIndex,
  edgeControl,
  fmtColor,
  followPoint,
  hopProgress,
  levelFromDepth,
  lostFraction,
  sampleIndex,
  seededOrder,
  stackSlot,
  trimEndpoints,
  worldPos,
  FMT_COLOR,
} from '../src/three/math'
import type { Hop, Sample } from '../src/engine/types'

const hop = (id: number, t0: number, t1: number, from = 'a', to = 'b'): Hop => ({ id, key: 'k' + id, from, to, t0, t1, kind: 'msg', status: 'ok', fmt: 'json', attempt: 1 })

const sm = (t: number): Sample => ({ t, depth: {}, busy: {}, down: {}, breaker: {}, done: 0, lost: 0, dup: 0, rejected: 0, dlq: 0 })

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
    const ids = activeHops(idx, 130, 0).map((h) => h.id).sort()
    expect(ids).toEqual([2, 3])
  })

  it('گام تمام‌شده بیرون می‌ماند', () => {
    expect(activeHops(idx, 300, 0).map((h) => h.id)).toEqual([3])
  })

  it('ترتیب ورودی مهم نیست', () => {
    const rev = buildHopIndex(hops.slice().reverse())
    expect(activeHops(rev, 130, 0).map((h) => h.id).sort()).toEqual([2, 3])
  })
})

describe('رنگ و پشته', () => {
  it('هر قالب رنگ جدا دارد', () => {
    const set = new Set(Object.values(FMT_COLOR))
    expect(set.size).toBe(5)
    expect(fmtColor('xml')).toBe(FMT_COLOR.xml)
  })

  it('سطح پشته از ظرفیت بیشتر نمی‌شود', () => {
    expect(levelFromDepth(0, 10)).toBe(0)
    expect(levelFromDepth(3, 10)).toBe(3)
    expect(levelFromDepth(99, 10)).toBe(10)
  })

  it('جایگاه جعبه‌ها در شبکه چیده می‌شود', () => {
    expect(stackSlot(0, 3, 2)).toEqual({ c: 0, r: 0, l: 0 })
    expect(stackSlot(4, 3, 2)).toEqual({ c: 1, r: 1, l: 0 })
    expect(stackSlot(6, 3, 2)).toEqual({ c: 0, r: 0, l: 1 })
  })

  it('ترتیب بذردار جایگشت است و تکرارپذیر', () => {
    const a = seededOrder(20, 7)
    expect([...a].sort((x, y) => x - y)).toEqual(Array.from({ length: 20 }, (_, i) => i))
    expect(seededOrder(20, 7)).toEqual(a)
  })
})

describe('دنبال‌کردن پیام', () => {
  const hops = [hop(1, 0, 100, 'a', 'b'), hop(2, 150, 250, 'b', 'c')]
  const pos = (id: string) => ({ x: { a: 0, b: 10, c: 20 }[id] ?? 0, y: 0, z: 0 })
  const at = (h: Hop, u: number) => {
    const p = pos(h.from)
    const q = pos(h.to)
    return { x: p.x + (q.x - p.x) * u, y: 0, z: 0 }
  }

  it('در حین گام روی مسیر است', () => {
    expect(followPoint(hops, 50, pos, at)!.x).toBeCloseTo(5)
  })

  it('بین دو گام روی گره می‌ایستد', () => {
    expect(followPoint(hops, 120, pos, at)!.x).toBe(10)
  })

  it('پیش از شروع روی مبدأ است', () => {
    expect(followPoint(hops, -10, pos, at)!.x).toBe(0)
  })

  it('بدون گام نتیجه‌ای نیست', () => {
    expect(followPoint([], 5, pos, at)).toBeNull()
  })
})
