import { describe, expect, it } from 'vitest'
import { run } from '../src/engine/sim'
import { SCENARIOS, scenarioById } from '../src/engine/scenarios'
import { diagnose } from '../src/engine/diagnose'
import { prove, randomPlan } from '../src/engine/chaos'
import { compareTopologies, linkCount } from '../src/engine/topology'
import { understand } from '../src/engine/assistant'
import { evalWhen, Heap, insertOnEdge, makeNode, rng } from '../src/engine/util'

const go = (id: string) => {
  const s = scenarioById(id)
  return run(s.graph, { seed: s.seed, faults: s.faults })
}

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
    const p = { orderId: 'a', customer: 'x', amount: 700, region: 'تهران', type: 'order', items: [], vip: true }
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
      expect(r.totals.delivered + r.totals.lost + r.totals.rejected + r.totals.dlq + r.totals.filtered).toBeGreaterThanOrEqual(r.totals.created - r.totals.deduped)
      expect(r.samples.length).toBeGreaterThan(5)
    }
  })
})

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
    const r = run(g, { seed: 2, faults: [{ id: 'r', kind: 'down', node: 'erp', t0: 1500, t1: 4500, factor: 1 }, { id: 'x', kind: 'restart', node: 'q', t0: 3000, t1: 3010, factor: 1 }] })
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
    g.edges.push({ id: 'rt>main', from: 'rt', to: 'main', mode: 'sync', lat: 8, loss: 0, dup: 0, when: 'else' })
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

describe('مقایسه‌ی توپولوژی', () => {
  it('تعداد اتصال‌ها با فرمول جزوه می‌خواند', () => {
    expect(linkCount('p2p', 8)).toBe(28)
    expect(linkCount('hub', 8)).toBe(8)
    expect(linkCount('bus', 8)).toBe(8)
  })

  it('خرابی هاب همه‌ی ترافیک را می‌اندازد ولی باس تحمل می‌کند', () => {
    const [p2p, hub, bus] = compareTopologies({ n: 8, rate: 60, svc: 25, hubSvc: 4, hubC: 2, failure: true, seed: 1 })
    expect(hub.failed).toBeGreaterThan(bus.failed)
    expect(hub.failed).toBeGreaterThan(p2p.failed)
    expect(bus.failed).toBe(0)
  })

  it('هاب زیر بار زیاد گلوگاه می‌شود', () => {
    const [, hub, bus] = compareTopologies({ n: 8, rate: 600, svc: 5, hubSvc: 6, hubC: 1, failure: false, seed: 1 })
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
    expect(understand('مفاهیم جزوه را نشان بده', g).actions.some((a) => a.type === 'tab' && a.tab === 'lessons')).toBe(true)
  })
  it('رشته‌ی نامفهوم پاسخ راهنما می‌دهد', () => {
    expect(understand('بلبلبل', g).actions.length).toBe(0)
  })
  it('rng قطعی است', () => {
    expect(rng(4).next()).toBe(rng(4).next())
  })
})
