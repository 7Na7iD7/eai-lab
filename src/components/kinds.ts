import type { Kind } from '../engine/types'

export const KIND_COLOR: Record<Kind, string> = {
  source: '#38e1c6',
  system: '#5aa9ff',
  queue: '#ffb020',
  topic: '#c77dff',
  router: '#ff7a59',
  splitter: '#7be07b',
  aggregator: '#4fc86b',
  translator: '#f2d04b',
  enricher: '#4dd0e1',
  filter: '#9aa7b5',
  idem: '#ff6bb5',
  breaker: '#ff8a4d',
  dlq: '#ff4d5e',
}

export const KIND_GLYPH: Record<Kind, string> = {
  source: '⏵',
  system: '▤',
  queue: '☰',
  topic: '◎',
  router: '⑂',
  splitter: '⇶',
  aggregator: '⇉',
  translator: '⇄',
  enricher: '✚',
  filter: '▽',
  idem: '✓',
  breaker: '⏻',
  dlq: '☠',
}

export const FMT_COLOR: Record<string, string> = {
  json: '#38e1c6',
  xml: '#ffb020',
  soap: '#ff7a59',
  fixed: '#c77dff',
  csv: '#7be07b',
}

export interface Field {
  k: string
  label: string
  type: 'num' | 'bool' | 'fmt' | 'fmtAny' | 'text'
  min?: number
  max?: number
  step?: number
  unit?: string
}

export const FIELDS: Record<Kind, Field[]> = {
  source: [
    { k: 'count', label: 'تعداد پیام', type: 'num', min: 5, max: 600, step: 5 },
    { k: 'rate', label: 'نرخ ارسال', type: 'num', min: 1, max: 200, step: 1, unit: 'در ثانیه' },
    { k: 'fmt', label: 'قالب پیام', type: 'fmt' },
    { k: 'window', label: 'پنجره‌ی درخواست منتظر', type: 'num', min: 1, max: 100, step: 1 },
    { k: 'retries', label: 'تلاش مجدد فرستنده', type: 'num', min: 0, max: 6, step: 1 },
    { k: 'timeout', label: 'مهلت پاسخ', type: 'num', min: 100, max: 5000, step: 100, unit: 'ms' },
    { k: 'poison', label: 'سهم پیام معیوب', type: 'num', min: 0, max: 0.5, step: 0.01 },
    { k: 'items', label: 'حداکثر اقلام سفارش', type: 'num', min: 1, max: 8, step: 1 },
    { k: 'burst', label: 'سهم موج ناگهانی', type: 'num', min: 0, max: 1, step: 0.05 },
  ],
  system: [
    { k: 'ms', label: 'زمان سرویس', type: 'num', min: 5, max: 400, step: 5, unit: 'ms' },
    { k: 'c', label: 'باجه‌های هم‌زمان', type: 'num', min: 1, max: 16, step: 1 },
    { k: 'inbox', label: 'ظرفیت انتظار', type: 'num', min: 0, max: 200, step: 1 },
    { k: 'accepts', label: 'قالب پذیرفته‌شده', type: 'fmtAny' },
    { k: 'err', label: 'احتمال خطای گذرا', type: 'num', min: 0, max: 0.6, step: 0.01 },
  ],
  queue: [
    { k: 'durable', label: 'پایدار (روی دیسک)', type: 'bool' },
    { k: 'prefetch', label: 'پیام در راه به ازای هر مصرف‌کننده', type: 'num', min: 1, max: 20, step: 1 },
    { k: 'vis', label: 'مهلت تأیید', type: 'num', min: 100, max: 5000, step: 100, unit: 'ms' },
    { k: 'attempts', label: 'حداکثر تلاش', type: 'num', min: 1, max: 60, step: 1 },
    { k: 'backoff', label: 'پایه‌ی backoff', type: 'num', min: 20, max: 1000, step: 10, unit: 'ms' },
    { k: 'capacity', label: 'ظرفیت', type: 'num', min: 10, max: 5000, step: 10 },
  ],
  topic: [],
  router: [],
  splitter: [{ k: 'cost', label: 'هزینه‌ی هر جزء', type: 'num', min: 0, max: 50, step: 1, unit: 'ms' }],
  aggregator: [
    { k: 'timeout', label: 'مهلت جمع‌کردن', type: 'num', min: 200, max: 8000, step: 100, unit: 'ms' },
    { k: 'cost', label: 'هزینه', type: 'num', min: 0, max: 50, step: 1, unit: 'ms' },
  ],
  translator: [
    { k: 'to', label: 'قالب مقصد', type: 'fmt' },
    { k: 'cost', label: 'هزینه‌ی تبدیل', type: 'num', min: 0, max: 100, step: 1, unit: 'ms' },
  ],
  enricher: [{ k: 'cost', label: 'هزینه‌ی جستجو', type: 'num', min: 0, max: 100, step: 1, unit: 'ms' }],
  filter: [{ k: 'when', label: 'شرط عبور', type: 'text' }],
  idem: [{ k: 'durable', label: 'حافظه‌ی پایدار', type: 'bool' }],
  breaker: [
    { k: 'threshold', label: 'تعداد خطا تا باز شدن', type: 'num', min: 1, max: 20, step: 1 },
    { k: 'cooldown', label: 'مدت نیمه‌باز', type: 'num', min: 200, max: 8000, step: 100, unit: 'ms' },
  ],
  dlq: [],
}

export const FMTS = ['json', 'xml', 'soap', 'fixed', 'csv']
