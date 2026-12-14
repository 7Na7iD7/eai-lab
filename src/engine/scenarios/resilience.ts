import type { Graph, Scenario } from '../types'
import { E, F, N } from './builders'

const poison: Graph = {
  nodes: [
    N('source', 'shop', 'فروشگاه آنلاین', 70, 280, { count: 150, rate: 30, window: 40, poison: 0.08 }),
    N('queue', 'q', 'صف سفارش', 300, 280, { durable: true, attempts: 4, backoff: 100 }),
    N('system', 'erp', 'ERP مالی', 620, 280, { ms: 45, c: 4 }),
    N('dlq', 'dlq', 'صف مرده', 300, 470),
  ],
  edges: [E('shop', 'q'), E('q', 'erp'), E('q', 'dlq', { mode: 'fire', lat: 3 })],
}

const storm: Graph = {
  nodes: [
    N('source', 'shop', 'فروشگاه آنلاین', 60, 280, { count: 260, rate: 50, window: 60 }),
    N('queue', 'q', 'صف سفارش', 270, 280, {
      durable: true,
      attempts: 40,
      backoff: 60,
      prefetch: 6,
      vis: 400,
    }),
    N('breaker', 'br', 'قطع‌کن مدار', 480, 280, { threshold: 3, cooldown: 1400 }),
    N('system', 'erp', 'ERP مالی', 700, 280, { ms: 45, c: 4 }),
    N('dlq', 'dlq', 'صف مرده', 270, 470),
  ],
  edges: [E('shop', 'q'), E('q', 'br'), E('br', 'erp'), E('q', 'dlq', { mode: 'fire', lat: 3 })],
}

const free: Graph = {
  nodes: [
    N('source', 'shop', 'فروشگاه آنلاین', 120, 280, { count: 100, rate: 20 }),
    N('system', 'erp', 'ERP مالی', 620, 280),
  ],
  edges: [E('shop', 'erp')],
}

export const RESILIENCE: Scenario[] = [
  {
    id: 'poison',
    chapter: 'فصل ۵ · مدیریت خطا',
    title: 'پیام مسموم و صف مرده',
    brief: 'چند سفارش معیوب هستند و هر بار پردازششان خطا می‌دهد.',
    learn: [
      'بدون صف مرده، پیام مسموم تا ابد دوباره تلاش می‌شود یا بی‌خبر دور ریخته می‌شود.',
      'صف مرده برای بررسی دستی نگه می‌دارد و بقیه پیام‌ها به کارشان ادامه می‌دهند.',
    ],
    graph: poison,
    faults: [],
    seed: 4,
  },
  {
    id: 'storm',
    chapter: 'فصل ۵ · بازیابی',
    title: 'طوفان تلاش مجدد و قطع‌کن مدار',
    brief: 'ERP مدتی خاموش است و صف مدام دوباره تلاش می‌کند. قطع‌کن مدار فشار را کم می‌کند.',
    learn: [
      'تلاش مجدد بی‌حساب، فشار اضافه روی سیستم در حال بهبود می‌گذارد.',
      'قطع‌کن مدار بعد از چند خطا باز می‌شود و فقط گاهی یک پیام آزمایشی می‌فرستد.',
    ],
    graph: storm,
    faults: [F('f1', 'down', 'erp', 2000, 6500)],
    seed: 6,
  },
  {
    id: 'free',
    chapter: 'بوم آزاد',
    title: 'طراحی خودت',
    brief: 'از نوار ابزار بوم گره بیفزا، وصل کن و بساز. خطا اضافه کن و ببین چه می‌شود.',
    learn: ['هر گره را انتخاب کن تا تنظیماتش را در پنل راست ببینی.'],
    graph: free,
    faults: [],
    seed: 1,
  },
]
