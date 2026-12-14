import { describe, expect, it } from 'vitest'
import { fmtColor, followPoint, levelFromDepth, seededOrder, stackSlot, FMT_COLOR } from '../src/three/math'
import type { Hop } from '../src/engine/types'
import { hop } from './scene-helpers'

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
