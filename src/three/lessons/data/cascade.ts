import type { Lesson } from '../types'
import { C, A, L, send, glow, fail, heal, meter, tag, untag, S } from './helpers'

export const cascade: Lesson = {
  id: 'cascade',
  title: 'خرابی آبشاری',
  ref: 'جلسه ۲ — چهار دلیل ضعف مقیاس RPC (Thread Exhaustion، Cascading Failure)',
  blurb:
    'یک سرویس کند در انتهای زنجیره‌ی RPC همگام، Threadها را یکی‌یکی پر می‌کند و کل سیستم فروش از کار می‌افتد.',
  cam: [
    [0, 12, 17],
    [0, 0, 0],
  ],
  actors: [
    A('u', 'person', -12, 0, 0, '۱۰۰۰ کاربر'),
    A('sa', 'client', -6, 0, 0, 'فروش', { scale: 0.75 }),
    A('st', 'server', 0, 0, 0, 'انبار', { scale: 0.8 }),
    A('fi', 'server', 6, 0, 0, 'مالی', { scale: 0.8 }),
    A('sh', 'server', 12, 0, 0, 'ارسال', { scale: 0.8 }),
  ],
  links: [L('u', 'sa'), L('sa', 'st'), L('st', 'fi'), L('fi', 'sh')],
  steps: [
    S(
      'زنجیره‌ی همگام',
      'هر فراخوانی فروش، یک Thread در هر سرویس را تا رسیدن پاسخ نگه می‌دارد. در حالت عادی همه‌چیز روان است.',
      [
        send('u>sa', 'سفارش', C.blue, { dur: 1.4 }),
        send('sa>st>fi>sh', 'RPC', C.orange, { dur: 3, delay: 1.2 }),
        meter('sa', 0.15, C.green),
        meter('st', 0.15, C.green),
        meter('fi', 0.15, C.green),
        meter('sh', 0.15, C.green),
      ],
    ),
    S(
      'ارسال کند می‌شود',
      'سرویس ارسال به‌جای چند میلی‌ثانیه، ۲ ثانیه جواب می‌دهد. هر درخواست مدت بیشتری Thread می‌گیرد.',
      [meter('sh', 0.7, C.amber), glow('sh', C.amber), tag('sh', 'کند: ۲ ثانیه')],
    ),
    S(
      'Threadهای مالی پر می‌شوند',
      'مالی منتظر ارسال است و Thread آزاد ندارد. Thread per Request با درخواست‌های هم‌زمان زیاد تمام می‌شود.',
      [
        send('fi>sh', 'wait', C.amber, { dur: 1.6 }),
        send('fi>sh', 'wait', C.amber, { dur: 1.6, delay: 0.3 }),
        send('fi>sh', 'wait', C.amber, { dur: 1.6, delay: 0.6 }),
        meter('fi', 1, C.red),
        tag('fi', 'Thread Pool پر'),
        glow('fi', C.red),
      ],
    ),
    S('انبار هم گیر می‌کند', 'انبار منتظر مالی است و خودش هم Thread آزاد ندارد. خرابی به عقب پخش می‌شود.', [
      send('st>fi', 'wait', C.amber, { dur: 1.6, lostAt: 0.8 }),
      meter('st', 1, C.red),
      tag('st', 'Thread Pool پر'),
      glow('st', C.red),
    ]),
    S(
      'فروش از کار می‌افتد',
      'در نهایت سرویس فروش هم پر می‌شود و درخواست هزار کاربر رد می‌شود، با اینکه خودش سالم بود. این همان Cascading Failure است.',
      [
        send('u>sa', 'سفارش', C.blue, { dur: 1.4, lostAt: 0.85 }),
        send('u>sa', 'سفارش', C.blue, { dur: 1.4, delay: 0.3, lostAt: 0.85 }),
        send('u>sa', 'سفارش', C.blue, { dur: 1.4, delay: 0.6, lostAt: 0.85 }),
        meter('sa', 1, C.red),
        fail('sa'),
        tag('u', 'سفارش‌ها رد می‌شوند'),
      ],
    ),
    S(
      'Timeout و Circuit Breaker',
      'با Timeout کوتاه و Circuit Breaker، انبار به‌جای انتظار سریع شکست می‌خورد (fail-fast) و Threadها آزاد می‌شوند. خرابی ارسال مهار می‌شود.',
      [
        heal('sa'),
        meter('sa', 0.2, C.green),
        meter('st', 0.25, C.green),
        meter('fi', 0.35, C.amber),
        tag('st', 'Circuit Breaker: OPEN', '#4be08a'),
        untag('u'),
        send('sa>st', 'req', C.blue, { dur: 1.4 }),
        send('st>sa', 'fail-fast', C.amber, { dur: 1.2, delay: 1.5 }),
      ],
    ),
  ],
  facts: [
    'Thread per Request با ۱۰۰۰ کاربر و ۲ ثانیه تأخیر تمام می‌شود',
    'راه‌حل: Timeout و Circuit Breaker',
    'راه‌حل بنیادی: پیام‌رسانی ناهمگام با صف',
  ],
}
