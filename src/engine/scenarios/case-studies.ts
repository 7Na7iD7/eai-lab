import type { Graph, Scenario } from '../types'
import { E, F, N } from './builders'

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
  edges: [
    E('adm', 'tp'),
    E('tp', 'q1'),
    E('tp', 'q2'),
    E('tp', 'q3'),
    E('q1', 'lab'),
    E('q2', 'ph'),
    E('q3', 'tx'),
    E('tx', 'fin'),
  ],
}

export const CASE_STUDIES: Scenario[] = [
  {
    id: 'vip',
    chapter: 'فصل ۶ · مطالعه‌ی موردی',
    title: 'سفر هوایی VIP',
    brief:
      'مثال جزوه: مسافر VIP باید با اولویت به میز ویژه برود و بقیه به سیستم قدیمی Mainframe که فقط قالب COBOL می‌فهمد.',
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
]
