import type { Lesson } from '../types'
import { C, A, L, send, glow, dim, wake, fail, tag, ring, S } from './helpers'

export const rpc: Lesson = {
  id: 'rpc',
  title: 'مسیر یک RPC',
  ref: 'جلسه ۲ و ۸ — ۲۰ مرحله و شکل Passing Value Parameter',
  blurb:
    'فراخوانی get_balance از موبایل بانک تا تابع روی سرور؛ Stubها، Marshalling و شبکه گام‌به‌گام. این ۱۰ گام تصویری، ۲۰ مرحله‌ی جزوه را فشرده می‌کنند.',
  cam: [
    [0, 15, 15],
    [0, 0, 0.5],
  ],
  actors: [
    A('mA', 'layer', -8, -0.25, 0, 'ماشین کلاینت', { w: 6.4, d: 8.2, h: 0.2, color: C.blue }),
    A('mB', 'layer', 8, -0.25, 0, 'ماشین سرور', { w: 6.4, d: 8.2, h: 0.2, color: C.amber }),
    A('app', 'client', -8, 0, -2.8, 'برنامه‌ی کلاینت', { scale: 0.7, sub: 'get_balance(acc)' }),
    A('cst', 'stub', -8, 0, 0, 'Client Stub', { color: C.violet }),
    A('cos', 'layer', -8, 0, 2.8, 'OS کلاینت', { w: 4, d: 1.6, h: 0.3, color: C.blue }),
    A('net', 'router', 0, 0, 2.8, 'شبکه'),
    A('sos', 'layer', 8, 0, 2.8, 'OS سرور', { w: 4, d: 1.6, h: 0.3, color: C.amber }),
    A('sst', 'stub', 8, 0, 0, 'Server Stub', { color: C.violet }),
    A('proc', 'server', 8, 0, -2.8, 'تابع واقعی', { scale: 0.7, sub: 'get_balance' }),
  ],
  links: [
    L('app', 'cst'),
    L('cst', 'cos'),
    L('cos', 'net'),
    L('net', 'sos'),
    L('sos', 'sst'),
    L('sst', 'proc'),
  ],
  steps: [
    S(
      'فراخوانی مثل تابع محلی',
      'برنامه get_balance(acc=125) را صدا می‌زند، انگار تابع در همین ماشین است. برنامه‌نویس هیچ پیام و شبکه‌ای نمی‌بیند.',
      [glow('app', C.blue), tag('app', 'get_balance(125)')],
      undefined,
      'مراحل ۱ تا ۲ از ۲۰',
    ),
    S(
      'Marshalling در Client Stub',
      'Stub جای تابع واقعی نشسته است. پارامترها را به قالب مشترک (مثلاً JSON یا بایت) بسته‌بندی می‌کند و پیام می‌سازد.',
      [
        send('app>cst', 'acc=125', C.blue),
        glow('cst', C.violet),
        tag('cst', 'Marshalling → JSON', '#a78bfa'),
        dim('app'),
        tag('app', 'منتظر نتیجه…'),
      ],
      undefined,
      'مراحل ۳ تا ۵ از ۲۰',
    ),
    S(
      'ارسال از OS کلاینت',
      'Stub پیام را به سیستم‌عامل می‌دهد و OS آن را روی شبکه می‌فرستد. فرایند برنامه تا بازگشت پاسخ معلق می‌ماند.',
      [
        send('cst>cos', 'msg', C.violet),
        glow('cos', C.blue),
        send('cos>net>sos', 'JSON', C.orange, { delay: 1, dur: 2.2 }),
      ],
      undefined,
      'مراحل ۶ تا ۹ از ۲۰',
    ),
    S(
      'رسیدن به OS سرور',
      'OS سرور پیام را دریافت می‌کند و بر اساس درگاه و برنامه‌ی هدف، آن را به Server Stub تحویل می‌دهد.',
      [glow('sos', C.amber), send('sos>sst', 'msg', C.violet), glow('sst', C.violet)],
      undefined,
      'مراحل ۱۰ تا ۱۱ از ۲۰',
    ),
    S(
      'Unmarshalling',
      'Server Stub پیام را باز می‌کند و پارامترها را به نوع واقعی تابع برمی‌گرداند. فرمت‌های ناهمسان (مثل Big/Little-Endian) در همین نقطه حل می‌شوند.',
      [tag('sst', 'Unmarshalling', '#a78bfa'), ring('sst', C.violet)],
      undefined,
      'مرحله ۱۲ از ۲۰',
    ),
    S(
      'اجرای تابع واقعی',
      'Stub تابع را به‌صورت محلی صدا می‌زند. تابع کارش را می‌کند و نتیجه را (مثلاً 500) به Stub برمی‌گرداند.',
      [
        send('sst>proc', 'acc=125', C.violet),
        glow('proc', C.amber),
        send('proc>sst', 'balance=500', C.green, { delay: 1.2 }),
      ],
      undefined,
      'مراحل ۱۳ تا ۱۴ از ۲۰',
    ),
    S(
      'بسته‌بندی نتیجه',
      'Server Stub نتیجه را Marshal می‌کند و برای ارسال به OS سرور می‌دهد.',
      [tag('sst', 'Marshalling نتیجه', '#a78bfa'), send('sst>sos', 'reply', C.green)],
      undefined,
      'مراحل ۱۵ تا ۱۶ از ۲۰',
    ),
    S(
      'بازگشت از شبکه',
      'پاسخ از شبکه به OS کلاینت می‌رسد و از آن‌جا به Client Stub می‌رود.',
      [
        send('sos>net>cos', 'reply', C.green, { dur: 2.2 }),
        send('cos>cst', 'reply', C.green, { delay: 2.3 }),
      ],
      undefined,
      'مراحل ۱۷ تا ۱۸ از ۲۰',
    ),
    S(
      'بازگشت به برنامه',
      'Client Stub پاسخ را Unmarshal می‌کند و مقدار 500 را مثل بازگشت یک تابع معمولی به برنامه می‌دهد. برنامه بیدار می‌شود.',
      [
        send('cst>app', 'return 500', C.green),
        wake('app'),
        glow('app', C.green),
        tag('app', 'balance = 500', '#4be08a'),
      ],
      undefined,
      'مراحل ۱۹ تا ۲۰ از ۲۰',
    ),
    S(
      'اگر ماشینی از کار بیفتد',
      'برنامه نمی‌تواند خراب بودن را از کند بودن تشخیص دهد. خرابی یک یا هر دو ماشین از مشکلات اصلی RPC کلاسیک (نلسون و بیرل) است.',
      [
        fail('sos'),
        tag('sos', 'خرابی؟ یا فقط کند؟', '#ff4d5e'),
        send('cos>net>sos', 'retry', C.red, { lostAt: 0.7, dur: 2 }),
      ],
    ),
  ],
  facts: [
    'Stub = نماینده‌ی تابع در ماشین مقابل',
    'Marshalling: تبدیل پارامتر به پیام و برعکس',
    'فراخوانی تا رسیدن پاسخ معلق است',
    'فضای آدرس دو ماشین جداست',
  ],
}
