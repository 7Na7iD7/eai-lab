import { describe, expect, it } from 'vitest'
import { run } from '../src/engine/sim'
import { scenarioById } from '../src/engine/scenarios'
import { go } from './engine-helpers'

describe('الگوهای ارتباطی', () => {
  it('ارتباط همگام در خاموشی سفارش را رد می‌کند', () => {
    const r = go('direct')
    expect(r.totals.rejected).toBeGreaterThan(20)
  })

  it('پیام آتش‌وفراموشی هنگام خاموشی گم می‌شود', () => {
    const r = go('fire')
    expect(r.totals.lost).toBeGreaterThan(30)
    expect(r.dropReasons['receiver-down']).toBeGreaterThan(30)
  })

  it('صف پایدار گم‌شدن را حذف می‌کند ولی تکرار می‌سازد', () => {
    const r = go('queue')
    expect(r.totals.lost).toBe(0)
    expect(r.totals.duplicated).toBeGreaterThan(0)
  })

  it('صف پایدار به‌علاوه‌ی حذف تکراری اثر دقیقاً یک‌بار می‌دهد', () => {
    const r = go('exact')
    expect(r.totals.lost).toBe(0)
    expect(r.totals.duplicated).toBe(0)
    expect(r.totals.dlq).toBeGreaterThan(0)
  })

  it('صف غیرپایدار با راه‌اندازی مجدد پیام از دست می‌دهد', () => {
    const s = scenarioById('queue')
    const g = JSON.parse(JSON.stringify(s.graph))
    g.nodes.find((n: { id: string }) => n.id === 'q').cfg.durable = false
    const r = run(g, {
      seed: 2,
      faults: [
        { id: 'r', kind: 'down', node: 'erp', t0: 1500, t1: 4500, factor: 1 },
        { id: 'x', kind: 'restart', node: 'q', t0: 3000, t1: 3010, factor: 1 },
      ],
    })
    expect(r.totals.lost).toBeGreaterThan(0)
    expect(r.dropReasons.restart).toBeGreaterThan(0)
  })

  it('مسیریاب VIP و مترجم کار می‌کنند', () => {
    const r = go('vip')
    expect(r.nodes.vip.processed).toBeGreaterThan(0)
    expect(r.nodes.main.processed).toBeGreaterThan(0)
    expect(r.nodes.main.processed + r.nodes.vip.processed).toBe(r.totals.delivered)
  })

  it('سیستم قدیمی بدون مترجم قالب JSON را نمی‌پذیرد', () => {
    const s = scenarioById('vip')
    const g = JSON.parse(JSON.stringify(s.graph))
    g.nodes = g.nodes.filter((n: { id: string }) => n.id !== 'tr')
    g.edges = g.edges.filter((e: { from: string; to: string }) => e.from !== 'tr' && e.to !== 'tr')
    g.edges.push({
      id: 'rt>main',
      from: 'rt',
      to: 'main',
      mode: 'sync',
      lat: 8,
      loss: 0,
      dup: 0,
      when: 'else',
    })
    const r = run(g, { seed: 1, faults: [] })
    expect(r.nodes.main.processed).toBe(0)
    expect(r.totals.dlq + r.totals.lost).toBeGreaterThan(0)
  })

  it('تقسیم و تجمیع همه‌ی اقلام را دوباره یکی می‌کند', () => {
    const s = scenarioById('split')
    const r = run(s.graph, { seed: 3, faults: [] })
    expect(r.nodes.ship.processed).toBe(70)
    expect(r.totals.lost).toBe(0)
  })

  it('انتشار و اشتراک پیام را به هر سه مشترک می‌رساند', () => {
    const r = go('hospital')
    expect(r.nodes.lab.processed).toBe(90)
    expect(r.nodes.ph.processed).toBeGreaterThanOrEqual(90)
    expect(r.nodes.fin.processed).toBe(90)
    expect(r.totals.lost).toBe(0)
  })

  it('پیام مسموم به صف مرده می‌رود و بقیه می‌رسند', () => {
    const r = go('poison')
    expect(r.totals.dlq).toBeGreaterThan(3)
    expect(r.totals.lost).toBe(0)
    expect(r.totals.delivered + r.totals.dlq).toBe(r.totals.created)
  })

  it('قطع‌کن مدار تعداد تلاش‌های مجدد را کم می‌کند', () => {
    const s = scenarioById('storm')
    const withB = run(s.graph, { seed: s.seed, faults: s.faults })
    const g = JSON.parse(JSON.stringify(s.graph))
    g.nodes = g.nodes.filter((n: { id: string }) => n.id !== 'br')
    g.edges = g.edges.filter((e: { from: string; to: string }) => e.from !== 'br' && e.to !== 'br')
    g.edges.push({ id: 'q>erp', from: 'q', to: 'erp', mode: 'sync', lat: 8, loss: 0, dup: 0 })
    const without = run(g, { seed: s.seed, faults: s.faults })
    expect(withB.nodes.br.extra.opens).toBeGreaterThan(0)
    expect(without.nodes.erp.received).toBeGreaterThan(withB.nodes.erp.received)
  })
})
