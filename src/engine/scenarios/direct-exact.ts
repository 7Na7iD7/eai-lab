import type { Graph, Scenario } from '../types'
import { E, F, N } from './builders'

const direct: Graph = {
  nodes: [
    N('source', 'shop', 'فروشگاه آنلاین', 90, 280, { count: 140, rate: 28, window: 10, timeout: 900 }),
    N('system', 'erp', 'ERP مالی', 560, 110, { ms: 60, c: 3 }),
    N('system', 'inv', 'انبار', 560, 280, { ms: 50, c: 3 }),
    N('system', 'bill', 'صدور فاکتور', 560, 450, { ms: 80, c: 3 }),
  ],
  edges: [E('shop', 'erp'), E('shop', 'inv'), E('shop', 'bill')],
}

const fire: Graph = {
  nodes: [
    N('source', 'shop', 'فروشگاه آنلاین', 120, 280, { count: 150, rate: 30 }),
    N('system', 'erp', 'ERP مالی', 640, 280, { ms: 45, c: 4 }),
  ],
  edges: [E('shop', 'erp', { mode: 'fire', lat: 10 })],
}

const queued: Graph = {
  nodes: [
    N('source', 'shop', 'فروشگاه آنلاین', 90, 280, { count: 150, rate: 30, window: 40, timeout: 1500 }),
    N('queue', 'q', 'صف سفارش', 360, 280, { durable: true, vis: 500, attempts: 20, backoff: 120 }),
    N('system', 'erp', 'ERP مالی', 650, 280, { ms: 45, c: 4 }),
  ],
  edges: [E('shop', 'q'), E('q', 'erp', { loss: 0.18 })],
}

const exact: Graph = {
  nodes: [
    N('source', 'shop', 'فروشگاه آنلاین', 70, 280, { count: 150, rate: 30, window: 40, poison: 0.05 }),
    N('queue', 'q', 'صف سفارش', 270, 280, { durable: true, vis: 500, attempts: 6, backoff: 120 }),
    N('idem', 'idem', 'حذف تکراری', 470, 280),
    N('system', 'erp', 'ERP مالی', 700, 280, { ms: 45, c: 4 }),
    N('dlq', 'dlq', 'صف مرده', 470, 470),
  ],
  edges: [
    E('shop', 'q'),
    E('q', 'idem', { loss: 0.18 }),
    E('idem', 'erp'),
    E('q', 'dlq', { mode: 'fire', lat: 3 }),
  ],
}

export const DIRECT_EXACT: Scenario[] = [
  {
    id: 'direct',
    chapter: 'فصل ۳ · نقطه‌به‌نقطه',
    title: 'اتصال مستقیم و همگام',
    brief: 'فروشگاه برای هر سفارش سه سیستم را مستقیم و منتظرِ پاسخ صدا می‌زند. ERP چند ثانیه از کار می‌افتد.',
    learn: [
      'در ارتباط همگام، فرستنده تا رسیدن پاسخ منتظر می‌ماند و خرابی یک سیستم به همه می‌رسد.',
      'پنجره‌ی درخواست‌های منتظر پر می‌شود و سفارش‌های سالم هم رد می‌شوند.',
      'با افزودن هر سیستم جدید، تعداد اتصال‌ها سریع زیاد می‌شود.',
    ],
    graph: direct,
    faults: [F('f1', 'down', 'erp', 2200, 5200)],
    seed: 3,
  },
  {
    id: 'fire',
    chapter: 'فصل ۲ · ارتباط ناپایدار',
    title: 'پیام آتش‌وفراموشی',
    brief: 'پیام بدون صف و بدون تأیید دریافت فرستاده می‌شود. وقتی ERP خاموش است پیام‌ها بی‌صدا گم می‌شوند.',
    learn: [
      'ارتباط ناپایدار فقط وقتی کار می‌کند که فرستنده و گیرنده هم‌زمان روشن باشند.',
      'فرستنده هیچ‌وقت نمی‌فهمد پیام گم شده است.',
    ],
    graph: fire,
    faults: [F('f1', 'down', 'erp', 2500, 5000)],
    seed: 5,
  },
  {
    id: 'queue',
    chapter: 'فصل ۲ · ارتباط پایدار',
    title: 'صف پایدار و تحویل تضمین‌شده',
    brief: 'صف پایدار پیام‌ها را تا تأیید ERP نگه می‌دارد. ولی لینک صف تا ERP گاهی تأیید را گم می‌کند.',
    learn: [
      'صف پایدار جلوی گم‌شدن پیام را می‌گیرد: ERP که برگردد صف خالی می‌شود.',
      'تحویل «حداقل یک‌بار» یعنی تکرار ممکن است: وقتی تأیید گم شود، پیام دوباره می‌رسد.',
      'نتیجه: بدون گم‌شدن ولی با اثر تکراری روی ERP.',
    ],
    graph: queued,
    faults: [F('f1', 'down', 'erp', 2200, 5200)],
    seed: 7,
  },
  {
    id: 'exact',
    chapter: 'فصل ۴ · طراحی',
    title: 'اثر دقیقاً یک‌بار',
    brief: 'صف پایدار، حذف تکراری و صف مرده کنار هم. پیام مسموم هم در جریان است.',
    learn: [
      'حداقل یک‌بار به‌علاوه‌ی گیرنده‌ی تکرارناپذیر برابر است با اثر دقیقاً یک‌بار.',
      'پیام مسموم بعد از چند تلاش به صف مرده می‌رود و جریان اصلی را نمی‌بندد.',
    ],
    graph: exact,
    faults: [F('f1', 'down', 'erp', 2200, 5200)],
    seed: 7,
  },
]
