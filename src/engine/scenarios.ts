import type { Cfg, EdgeDef, Fault, Graph, Kind, NodeDef, Scenario } from './types'
import { makeEdge, makeNode } from './util'

const N = (kind: Kind, id: string, label: string, x: number, y: number, cfg: Cfg = {}): NodeDef => makeNode(kind, label, x, y, cfg, id)
const E = (from: string, to: string, o: Partial<EdgeDef> = {}): EdgeDef => makeEdge(from, to, o)
const F = (id: string, kind: Fault['kind'], node: string | undefined, t0: number, t1: number, factor = 1, edge?: string): Fault => ({
  id,
  kind,
  node,
  edge,
  t0,
  t1,
  factor,
})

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
  edges: [E('shop', 'q'), E('q', 'idem', { loss: 0.18 }), E('idem', 'erp'), E('q', 'dlq', { mode: 'fire', lat: 3 })],
}

const vip: Graph = {
  nodes: [
    N('source', 'book', 'سامانه‌ی رزرو', 50, 280, { count: 120, rate: 24, window: 40 }),
    N('queue', 'q', 'صف رزرو', 220, 280, { durable: true, attempts: 6 }),
    N('enricher', 'enr', 'غنی‌ساز باشگاه مشتریان', 400, 280),
    N('router', 'rt', 'مسیریاب محتوا‌محور', 580, 280),
    N('system', 'vip', 'میز ویژه VIP', 800, 120, { ms: 35, c: 3 }),
    N('translator', 'tr', 'مترجم به COBOL', 700, 440, { to: 'fixed', cost: 10 }),
    N('system', 'main', 'رزرو Mainframe', 900, 440, { ms: 90, c: 2, accepts: 'fixed' }),
  ],
  edges: [
    E('book', 'q'),
    E('q', 'enr'),
    E('enr', 'rt'),
    E('rt', 'vip', { when: 'vip==true' }),
    E('rt', 'tr', { when: 'else' }),
    E('tr', 'main'),
  ],
}

const split: Graph = {
  nodes: [
    N('source', 'ord', 'سفارش چندقلمی', 50, 280, { count: 70, rate: 12, items: 4, window: 40 }),
    N('queue', 'q', 'صف سفارش', 200, 280, { durable: true }),
    N('splitter', 'sp', 'تقسیم‌کننده', 350, 280),
    N('system', 'inv', 'انبار (۲ باجه)', 560, 280, { ms: 70, c: 2 }),
    N('aggregator', 'ag', 'تجمیع‌کننده', 740, 280, { timeout: 2500 }),
    N('system', 'ship', 'ارسال', 920, 280, { ms: 40, c: 3 }),
  ],
  edges: [E('ord', 'q'), E('q', 'sp'), E('sp', 'inv'), E('inv', 'ag', { mode: 'fire' }), E('ag', 'ship')],
}

const hospital: Graph = {
  nodes: [
    N('source', 'adm', 'پذیرش بیمارستان', 50, 280, { count: 90, rate: 18, window: 40 }),
    N('topic', 'tp', 'موضوع بیمار پذیرش‌شده', 230, 280),
    N('queue', 'q1', 'صف آزمایشگاه', 430, 110, { durable: true, attempts: 25 }),
    N('queue', 'q2', 'صف داروخانه', 430, 280, { durable: true, attempts: 25 }),
    N('queue', 'q3', 'صف مالی', 430, 450, { durable: true, attempts: 25 }),
    N('system', 'lab', 'آزمایشگاه', 700, 110, { ms: 60, c: 3 }),
    N('system', 'ph', 'داروخانه', 700, 280, { ms: 50, c: 3 }),
    N('translator', 'tx', 'مترجم به XML', 700, 450, { to: 'xml' }),
    N('system', 'fin', 'سیستم مالی (XML)', 900, 450, { ms: 55, c: 3, accepts: 'xml' }),
  ],
  edges: [E('adm', 'tp'), E('tp', 'q1'), E('tp', 'q2'), E('tp', 'q3'), E('q1', 'lab'), E('q2', 'ph'), E('q3', 'tx'), E('tx', 'fin')],
}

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
    N('queue', 'q', 'صف سفارش', 270, 280, { durable: true, attempts: 40, backoff: 60, prefetch: 6, vis: 400 }),
    N('breaker', 'br', 'قطع‌کن مدار', 480, 280, { threshold: 3, cooldown: 1400 }),
    N('system', 'erp', 'ERP مالی', 700, 280, { ms: 45, c: 4 }),
    N('dlq', 'dlq', 'صف مرده', 270, 470),
  ],
  edges: [E('shop', 'q'), E('q', 'br'), E('br', 'erp'), E('q', 'dlq', { mode: 'fire', lat: 3 })],
}

const free: Graph = {
  nodes: [N('source', 'shop', 'فروشگاه آنلاین', 120, 280, { count: 100, rate: 20 }), N('system', 'erp', 'ERP مالی', 620, 280)],
  edges: [E('shop', 'erp')],
}

export const SCENARIOS: Scenario[] = [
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
  {
    id: 'vip',
    chapter: 'فصل ۶ · مطالعه‌ی موردی',
    title: 'سفر هوایی VIP',
    brief: 'مثال جزوه: مسافر VIP باید با اولویت به میز ویژه برود و بقیه به سیستم قدیمی Mainframe که فقط قالب COBOL می‌فهمد.',
    learn: [
      'غنی‌ساز از باشگاه مشتریان وضعیت VIP را به پیام اضافه می‌کند.',
      'مسیریاب بر اساس محتوا تصمیم می‌گیرد، نه بر اساس آدرس.',
      'مترجم قالب را برای سیستم قدیمی عوض می‌کند بدون دست‌زدن به آن.',
    ],
    graph: vip,
    faults: [F('f1', 'down', 'main', 3000, 5500)],
    seed: 11,
  },
  {
    id: 'split',
    chapter: 'فصل ۳ · پیام‌محور',
    title: 'سفارش چندقلمی: تقسیم و تجمیع',
    brief: 'هر سفارش چند قلم دارد. اقلام جدا پردازش می‌شوند و بعد دوباره یک پیام می‌شوند.',
    learn: [
      'Splitter و Aggregator کار را موازی می‌کنند و با شناسه‌ی همبستگی دوباره به هم می‌رسانند.',
      'اگر یک جزء گم شود، تجمیع‌کننده بعد از مهلت، سفارش ناقص را رها می‌کند.',
      'وقتی انبار کند شود، مهلت تأیید تمام می‌شود و بعضی اقلام دو بار پردازش می‌شوند.',
    ],
    graph: split,
    faults: [F('f1', 'slow', 'inv', 2000, 5000, 3)],
    seed: 9,
  },
  {
    id: 'hospital',
    chapter: 'فصل ۲ · انتشار و اشتراک',
    title: 'بیمارستان: Publish-Subscribe',
    brief: 'پذیرش یک پیام می‌فرستد و سه واحد هر کدام با صف خودشان آن را می‌گیرند. داروخانه خاموش می‌شود.',
    learn: [
      'فرستنده از تعداد مشترکین خبر ندارد: افزودن واحد جدید بدون تغییر پذیرش ممکن است.',
      'صف جدا برای هر مشترک باعث می‌شود خرابی داروخانه روی بقیه اثر نگذارد.',
    ],
    graph: hospital,
    faults: [F('f1', 'down', 'ph', 2500, 6000)],
    seed: 13,
  },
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

export function scenarioById(id: string) {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0]
}
