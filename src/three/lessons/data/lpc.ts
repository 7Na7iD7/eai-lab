import type { Lesson } from '../types'
import { C, A, L, send, fail, meter, tag, S } from './helpers'

export const lpc: Lesson = {
  id: 'lpc',
  title: 'LPC، Door و RPC',
  ref: 'جلسه ۲ و ۸ — Local، Controlled Remote (Door) و Remote',
  blurb:
    'سه شکل فراخوانی: داخل یک فرایند، بین دو فرایند یک ماشین، و بین دو ماشین. هرچه دورتر، کندتر و خطاخیزتر.',
  cam: [
    [2, 20, 16],
    [1, 0, 0],
  ],
  actors: [
    A('m1', 'layer', 0, -0.25, -7, 'LPC: فراخوانی محلی', { w: 9, d: 4, h: 0.2, color: C.green }),
    A('c1', 'client', -2.5, 0, -7, 'فراخوان', { scale: 0.55 }),
    A('f1', 'server', 2.5, 0, -7, 'add(a, b)', { scale: 0.55 }),
    A('g1', 'layer', 12, 0, -7, 'تأخیر', { w: 3, d: 1.4, h: 0.3, color: C.green }),
    A('m2', 'layer', 0, -0.25, 0, 'Door: فراخوانی کنترل‌شده', { w: 12, d: 4, h: 0.2, color: C.amber }),
    A('p1', 'client', -4, 0, 0, 'فرایند ۱', { scale: 0.55 }),
    A('dr', 'door', 0, 0, 0, 'door_call()'),
    A('p2', 'server', 4, 0, 0, 'فرایند ۲', { scale: 0.55 }),
    A('g2', 'layer', 12, 0, 0, 'تأخیر', { w: 3, d: 1.4, h: 0.3, color: C.amber }),
    A('mA', 'layer', -7, -0.25, 7, 'ماشین ۱', { w: 4.5, d: 4, h: 0.2, color: C.blue }),
    A('mB', 'layer', 7, -0.25, 7, 'ماشین ۲', { w: 4.5, d: 4, h: 0.2, color: C.orange }),
    A('c3', 'client', -7, 0, 7, 'کلاینت', { scale: 0.55 }),
    A('r3', 'router', 0, 0, 7, 'شبکه'),
    A('s3', 'server', 7, 0, 7, 'سرور', { scale: 0.55 }),
    A('g3', 'layer', 12, 0, 7, 'تأخیر', { w: 3, d: 1.4, h: 0.3, color: C.orange }),
  ],
  links: [L('c1', 'f1'), L('p1', 'dr'), L('dr', 'p2'), L('c3', 'r3'), L('r3', 's3')],
  steps: [
    S(
      'LPC: داخل یک فرایند',
      'تابع محلی add(2, 3) در همان فضای آدرس صدا زده می‌شود. پارامتر با پشته منتقل می‌شود و شبکه‌ای در کار نیست. سریع‌ترین حالت.',
      [
        send('c1>f1', 'add(2,3)', C.green, { dur: 1 }),
        send('f1>c1', '5', C.green, { dur: 1, delay: 1.1 }),
        meter('g1', 0.08, C.green),
        tag('g1', 'سریع'),
      ],
      [
        [1, 17, 15],
        [1, 0, -7],
      ],
    ),
    S(
      'Door: بین دو فرایند',
      'در Solaris، door_call() فرایند اول را به یک تابع در فرایند دوم روی همان ماشین وصل می‌کند (IPC). فضای آدرس جداست ولی شبکه ندارد.',
      [
        send('p1>dr>p2', 'door_call()', C.amber, { dur: 1.8 }),
        send('p2>dr>p1', 'result', C.amber, { dur: 1.8, delay: 1.9 }),
        meter('g2', 0.35, C.amber),
        tag('g2', 'متوسط'),
      ],
      [
        [1, 17, 22],
        [1, 0, 0],
      ],
    ),
    S(
      'RPC: بین دو ماشین',
      'پارامتر باید در پیام بسته‌بندی و از شبکه رد شود. کند است و خطای شبکه و خرابی ماشین هم دارد.',
      [
        send('c3>r3>s3', 'call', C.orange, { dur: 2.6 }),
        send('s3>r3>c3', 'reply', C.orange, { dur: 2.6, delay: 2.7 }),
        meter('g3', 1, C.orange),
        tag('g3', 'کند'),
      ],
      [
        [1, 17, 29],
        [1, 0, 7],
      ],
    ),
    S(
      'خطای شبکه فقط در RPC',
      'LPC و Door هرگز بسته‌ی شبکه را گم نمی‌کنند. فقط RPC باید با قطع و تأخیر شبکه کنار بیاید.',
      [
        fail('r3'),
        send('c3>r3>s3', 'call', C.red, { dur: 2.2, lostAt: 0.5 }),
        tag('r3', 'احتمال خطای شبکه', '#ff4d5e'),
      ],
      [
        [1, 26, 22],
        [1, 0, 0],
      ],
    ),
  ],
  facts: [
    'LPC: همان فرایند، بدون شبکه، سریع‌ترین',
    'Door: IPC روی همان ماشین (door_call)',
    'RPC: شبکه، کندتر، خطاخیز',
  ],
}
