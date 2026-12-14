import type { Lesson } from '../types'
import { C, A, L, send, glow, fail, tag, S } from './helpers'

export const saga: Lesson = {
  id: 'saga',
  title: 'Saga و جبران',
  ref: 'جلسه ۳ — Saga، Compensating Transaction و مثال لپ‌تاپ ۵ سیستم',
  blurb:
    'تراکنش طولانی بین ۵ سیستم؛ وقتی گام دوم شکست بخورد، گام‌های انجام‌شده با تراکنش‌های جبرانی برمی‌گردند.',
  cam: [
    [0, 15, 17],
    [0, 0, -1],
  ],
  actors: [
    A('ec', 'client', -13, 0, 3, 'فروشگاه', { scale: 0.75 }),
    A('pay', 'server', -6.5, 0, 3, 'پرداخت', { scale: 0.75 }),
    A('wm', 'building', 0, 0, 3, 'انبار WMS', { color: C.amber, scale: 0.8 }),
    A('erp', 'db', 6.5, 0, 3, 'ERP مالی', { scale: 0.7 }),
    A('lg', 'cloud', 13, 0, 3, 'ارسال'),
    A('or', 'orb', 0, 0, -6, 'Saga Orchestrator'),
  ],
  links: [
    L('ec', 'pay'),
    L('pay', 'wm'),
    L('wm', 'erp'),
    L('erp', 'lg'),
    L('or', 'ec', C.violet, true),
    L('or', 'pay', C.violet, true),
    L('or', 'wm', C.violet, true),
    L('or', 'erp', C.violet, true),
    L('or', 'lg', C.violet, true),
  ],
  steps: [
    S(
      'سفارش لپ‌تاپ',
      'مشتری سفارش می‌دهد. کار در پنج سیستم مستقل (فروشگاه، پرداخت، انبار، مالی و ارسال) و در چند دقیقه یا ساعت انجام می‌شود، بنابراین تراکنش بلندمدت است.',
      [send('ec>or', 'order', C.blue, { dur: 1.8 }), glow('or', C.violet), tag('or', 'Saga شروع شد')],
    ),
    S('گام ۱: پرداخت', 'درگاه پرداخت مبلغ را برمی‌دارد و تراکنش آن قطعی می‌شود.', [
      send('or>pay', 'charge', C.green, { dur: 1.8 }),
      glow('pay', C.green),
      tag('pay', 'پرداخت شد', '#4be08a'),
    ]),
    S(
      'گام ۲: انبار شکست می‌خورد',
      'کالا در انبار آسیب‌دیده است و رزرو انجام نمی‌شود. حالا پرداخت انجام‌شده است و نمی‌شود آن را مثل تراکنش پایگاه داده Rollback کرد.',
      [send('or>wm', 'reserve', C.amber, { dur: 2.2 }), fail('wm'), tag('wm', 'کالا آسیب‌دیده', '#ff4d5e')],
    ),
    S(
      'جبران ۱: برگشت پول',
      'Orchestrator تراکنش جبرانی گام‌های انجام‌شده را به‌ترتیب معکوس اجرا می‌کند. اول پول برگردانده می‌شود.',
      [send('or>pay', 'refund', C.red, { dur: 1.8 }), glow('pay', C.red), tag('pay', 'پول برگشت', '#ffb020')],
    ),
    S('جبران ۲: ابطال فاکتور', 'فاکتور صادرشده در سیستم مالی باطل می‌شود.', [
      send('or>erp', 'cancel invoice', C.red, { dur: 2 }),
      glow('erp', C.red),
      tag('erp', 'فاکتور باطل', '#ffb020'),
    ]),
    S(
      'جبران ۳: پیامک',
      'به مشتری پیامک می‌رود. سامانه در وضعیت سازگار است (Eventual Consistency) و هیچ‌چیز نصفه نمانده.',
      [
        send('or>ec', 'SMS', C.teal, { dur: 1.8 }),
        glow('ec', C.teal),
        tag('or', 'سازگار شد', '#4be08a'),
        glow('or', C.green),
      ],
    ),
  ],
  facts: [
    'Saga: دنباله‌ی تراکنش‌های محلی',
    'برای هر گام یک تراکنش جبرانی',
    'جبران به ترتیب معکوس اجرا می‌شود',
  ],
}
