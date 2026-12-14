import type { Lesson } from '../types'
import { show, C, A, L, send, fail, heal, tag, untag, ring, S } from './helpers'

export const hospital: Lesson = {
  id: 'hospital',
  title: 'جزیره‌ها و E2E',
  ref: 'جلسه ۳ — بیمارستان چهار جزیره‌ای در برابر ارتباط سرتاسری',
  blurb:
    'چهار بخش بیمارستان هرکدام سیستم جدایی دارند و بیمار مجبور است پیام‌رسان باشد. با EAI یک ثبت برای همه کافی است.',
  cam: [
    [0, 22, 15],
    [0, 0, 0],
  ],
  actors: [
    A('rec', 'building', -8, 0, -5, 'پذیرش', { color: C.blue }),
    A('lab', 'building', 8, 0, -5, 'آزمایشگاه', { color: C.teal }),
    A('fin', 'building', -8, 0, 5, 'مالی', { color: C.amber }),
    A('pha', 'building', 8, 0, 5, 'داروخانه', { color: C.violet }),
    A('pat', 'person', 0, 0, -10, 'بیمار'),
    A('hub', 'orb', 0, 0, 0, 'میان‌افزار EAI', { hidden: true, scale: 1.2 }),
  ],
  links: [
    L('hub', 'rec', C.orange),
    L('hub', 'lab', C.orange),
    L('hub', 'fin', C.orange),
    L('hub', 'pha', C.orange),
  ],
  steps: [
    S(
      'چهار جزیره',
      'پذیرش، آزمایشگاه، مالی و داروخانه هرکدام نرم‌افزار و پایگاه داده‌ی خودشان را دارند و با هم حرف نمی‌زنند.',
      [tag('rec', 'DB جدا'), tag('lab', 'DB جدا'), tag('fin', 'DB جدا'), tag('pha', 'DB جدا')],
    ),
    S(
      'بیمار پیام‌رسان است',
      'برای انتقال اطلاعات، بیمار با کاغذ از بخشی به بخش دیگر می‌رود و هر بار اطلاعات دوباره وارد می‌شود.',
      [
        send('rec>pat>lab', 'کاغذ', C.white, { dur: 3 }),
        send('lab>pat>pha', 'کاغذ', C.white, { dur: 3, delay: 3.2 }),
        tag('lab', 'ورود دوباره‌ی اطلاعات', '#ffb020'),
      ],
    ),
    S(
      'خطا و تأخیر',
      'اطلاعات جاافتاده یا ناسازگار می‌شود: نام تکراری، نتیجه‌ی آزمایش دیررس و فاکتور اشتباه.',
      [
        fail('lab'),
        tag('lab', 'نام ناسازگار', '#ff4d5e'),
        tag('fin', 'فاکتور دیرهنگام', '#ff4d5e'),
        fail('fin'),
      ],
    ),
    S(
      'میان‌افزار E2E',
      'یک لایه‌ی یکپارچه‌سازی بین همه‌ی سیستم‌ها قرار می‌گیرد، بدون اینکه هرکدام را از نو بنویسیم.',
      [
        ...show('hub'),
        heal('lab'),
        heal('fin'),
        untag('lab'),
        untag('fin'),
        untag('rec'),
        untag('pha'),
        ring('hub', C.orange),
      ],
    ),
    S('یک ثبت، همه‌جا', 'پذیرش بیمار را یک‌بار ثبت می‌کند و میان‌افزار آن را برای همه‌ی بخش‌ها پخش می‌کند.', [
      send('rec>hub', 'ثبت بیمار', C.blue, { dur: 1.4 }),
      send('hub>lab', 'بیمار', C.green, { dur: 1.4, delay: 1.4 }),
      send('hub>pha', 'بیمار', C.green, { dur: 1.4, delay: 1.4 }),
      send('hub>fin', 'بیمار', C.green, { dur: 1.4, delay: 1.4 }),
      tag('hub', 'Single Source'),
    ]),
  ],
  facts: [
    'EAI: ارتباط End-to-End بین سیستم‌های ناهمگن',
    'بدون بازنویسی سیستم‌های موجود',
    'میان‌افزار از جزیره‌ها شبکه می‌سازد',
  ],
}
