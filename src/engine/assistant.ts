import type { Graph } from './types'
import { SCENARIOS } from './scenarios'

export type Tab = 'studio' | 'city' | 'topo' | 'prove' | 'rpc' | 'fmt'

export type Action =
  | { type: 'scenario'; id: string }
  | { type: 'down'; node: string; t0: number; t1: number }
  | { type: 'slow'; node: string; t0: number; t1: number; factor: number }
  | { type: 'count'; n: number }
  | { type: 'rate'; n: number }
  | { type: 'prove' }
  | { type: 'fix' }
  | { type: 'run' }
  | { type: 'clear' }
  | { type: 'play' }
  | { type: 'tab'; tab: Tab }
  | { type: 'explain' }

export interface Understood {
  actions: Action[]
  reply: string
}

export function normalize(s: string) {
  return s
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[‌‏‎]/g, ' ')
    .replace(/[،,؟?!.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

const ALIAS: Record<string, string[]> = {
  erp: ['erp', 'مالی', 'سیستم مالی'],
  inv: ['انبار'],
  bill: ['فاکتور', 'صدور'],
  main: ['mainframe', 'مین فریم', 'مین‌فریم', 'قدیمی', 'رزرو mainframe'],
  vip: ['vip', 'ویژه'],
  lab: ['آزمایشگاه'],
  ph: ['داروخانه'],
  fin: ['مالی'],
  ship: ['ارسال'],
  shop: ['فروشگاه'],
  q: ['صف'],
}

function findNode(g: Graph, text: string): string | null {
  const t = normalize(text)
  let best: { id: string; score: number } | null = null
  for (const n of g.nodes) {
    const lab = normalize(n.label)
    let score = 0
    if (t.includes(lab)) score = 10 + lab.length
    for (const w of lab.split(' ')) if (w.length > 2 && t.includes(w)) score = Math.max(score, w.length)
    for (const a of ALIAS[n.id] ?? []) if (t.includes(normalize(a))) score = Math.max(score, normalize(a).length + 1)
    if (t.includes(n.id) && n.id.length > 2) score = Math.max(score, 5)
    if (score > 0 && (!best || score > best.score)) best = { id: n.id, score }
  }
  return best ? best.id : null
}

function numbers(t: string) {
  return (t.match(/\d+(\.\d+)?/g) ?? []).map(Number)
}

const SC_WORDS: Record<string, string[]> = {
  direct: ['مستقیم', 'همگام', 'rpc'],
  fire: ['آتش', 'ناپایدار', 'فراموشی'],
  queue: ['صف پایدار', 'تحویل تضمین'],
  exact: ['دقیقا', 'دقیقاً', 'یک بار', 'یکبار'],
  vip: ['vip', 'هواپیما', 'سفر', 'مسیریاب'],
  split: ['تقسیم', 'تجمیع', 'چندقلمی', 'splitter'],
  hospital: ['بیمارستان', 'انتشار', 'اشتراک', 'pub'],
  poison: ['مسموم', 'صف مرده', 'dlq'],
  storm: ['طوفان', 'قطع کن', 'قطع‌کن', 'breaker', 'مدار'],
  free: ['آزاد', 'خالی'],
}

export function understand(input: string, g: Graph): Understood {
  const t = normalize(input)
  const actions: Action[] = []
  const say: string[] = []
  if (!t) return { actions, reply: 'دستورت را بنویس. مثلاً «ERP را از ثانیه ۲ تا ۵ قطع کن» یا «اثبات کن».' }

  const sc = /سناریو|برو به|باز کن|نشان بده|بارگذاری/.test(t)
  if (sc || Object.values(SC_WORDS).some((ws) => ws.some((w) => t.includes(normalize(w))))) {
    let best: { id: string; s: number } | null = null
    for (const [id, ws] of Object.entries(SC_WORDS)) {
      const s = ws.reduce((a, w) => a + (t.includes(normalize(w)) ? w.length : 0), 0)
      if (s > 0 && (!best || s > best.s)) best = { id, s }
    }
    if (best && !/قطع|خاموش|کند/.test(t.replace('قطع کن مدار', '').replace('قطع‌کن مدار', ''))) {
      actions.push({ type: 'scenario', id: best.id })
      say.push(`سناریوی «${SCENARIOS.find((x) => x.id === best!.id)!.title}» بارگذاری شد.`)
    }
  }

  const down = /قطع|خاموش|از کار بنداز|خراب کن|بخوابون|بیفت|down/.test(t) && !/قطع کن مدار/.test(t)
  const slow = /کند|slow/.test(t)
  if (down || slow) {
    const node = findNode(g, t)
    const ns = numbers(t)
    if (node) {
      const t0 = (ns[0] ?? 2) * 1000
      const t1 = (ns[1] ?? (ns[0] !== undefined ? ns[0] + 3 : 5)) * 1000
      const nm = g.nodes.find((n) => n.id === node)!.label
      if (down) {
        actions.push({ type: 'down', node, t0, t1: Math.max(t1, t0 + 500) })
        say.push(`«${nm}» از ثانیه ${t0 / 1000} تا ${Math.max(t1, t0 + 500) / 1000} از کار می‌افتد.`)
      } else {
        actions.push({ type: 'slow', node, t0, t1: Math.max(t1, t0 + 500), factor: 4 })
        say.push(`«${nm}» از ثانیه ${t0 / 1000} تا ${Math.max(t1, t0 + 500) / 1000} چهار برابر کند می‌شود.`)
      }
      actions.push({ type: 'run' })
    } else say.push('نفهمیدم کدام سیستم را می‌گویی. نام سیستم را همان‌طور که روی بوم هست بنویس.')
  }

  const mc = t.match(/(\d+)\s*(پیام|سفارش)/)
  if (mc) {
    actions.push({ type: 'count', n: Math.min(600, Math.max(5, Number(mc[1]))) })
    say.push(`تعداد پیام‌ها ${mc[1]} شد.`)
  }
  const mr = t.match(/نرخ\s*(\d+)|(\d+)\s*(در ثانیه|تا در ثانیه)/)
  if (mr) {
    const n = Number(mr[1] ?? mr[2])
    actions.push({ type: 'rate', n: Math.min(200, Math.max(1, n)) })
    say.push(`نرخ ارسال ${n} پیام در ثانیه شد.`)
  }

  if (/اثبات|تست کن|چندبار|چند بار|prove|پایدار هست|مطمئن/.test(t)) {
    actions.push({ type: 'tab', tab: 'prove' }, { type: 'prove' })
    say.push('Chaos Prover با خطاهای تصادفی اجرا می‌شود.')
  }
  if (/درست|اصلاح|راه ?حل|fix|بهبود|چطور درستش/.test(t)) {
    actions.push({ type: 'fix' })
    say.push('اولین راه‌حل پیشنهادی اعمال می‌شود.')
  }
  if (/چرا|علت|دلیل|توضیح/.test(t)) {
    actions.push({ type: 'explain' })
    say.push('نتیجه‌ی تحلیل اجرای فعلی:')
  }
  if (/سه ?بعدی|شهر|3d/.test(t)) {
    actions.push({ type: 'tab', tab: 'city' })
    say.push('نمای سه‌بعدی شهر سازمانی باز شد.')
  } else if (/مقایسه|توپولوژی|هاب|باس/.test(t) && !actions.some((a) => a.type === 'scenario')) {
    actions.push({ type: 'tab', tab: 'topo' })
    say.push('مقایسه‌ی توپولوژی‌ها باز شد.')
  } else if (/idl|rpc|stub|استاب|مارشال/.test(t) && !actions.some((a) => a.type === 'scenario')) {
    actions.push({ type: 'tab', tab: 'rpc' })
    say.push('آزمایشگاه RPC و IDL باز شد.')
  } else if (/قالب|فرمت|xml|wsdl|soap/.test(t)) {
    actions.push({ type: 'tab', tab: 'fmt' })
    say.push('آزمایشگاه قالب پیام باز شد.')
  } else if (/بوم|استودیو/.test(t)) {
    actions.push({ type: 'tab', tab: 'studio' })
  }
  if (/پاک کن خطا|بدون خطا|خطاها را پاک/.test(t)) {
    actions.push({ type: 'clear' }, { type: 'run' })
    say.push('همه‌ی خطاها پاک شد.')
  }
  if (/اجرا|شروع|پخش|ران/.test(t) && !actions.some((a) => a.type === 'run')) {
    actions.push({ type: 'run' }, { type: 'play' })
    say.push('اجرا شروع شد.')
  }
  if (!actions.length && say.length) return { actions, reply: say.join(' ') }
  if (!actions.length) {
    return {
      actions,
      reply: 'این را نفهمیدم. نمونه‌ها: «سناریوی بیمارستان»، «انبار را از ثانیه ۳ تا ۶ قطع کن»، «چرا پیام گم شد؟»، «درستش کن»، «اثبات کن»، «نمایش سه‌بعدی».',
    }
  }
  return { actions, reply: say.join(' ') }
}
