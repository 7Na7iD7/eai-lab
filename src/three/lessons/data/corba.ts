import type { Lesson } from '../types'
import { C, A, L, send, glow, tag, S } from './helpers'

export const corba: Lesson = {
  id: 'corba',
  title: 'CORBA و ORB',
  ref: 'جلسه ۷ — توالی ۶ گامی IDL / Stub / ORB / IIOP / Skeleton',
  blurb:
    'فروش (C++) با انبار (Java) از راه یک قرارداد IDL و ORB حرف می‌زند و هیچ‌کدام از زبان دیگری خبر ندارد.',
  cam: [
    [0, 15, 18],
    [0, 0, -0.5],
  ],
  actors: [
    A('cl', 'client', -14, 0, 0, 'فروش', { sub: 'C++', scale: 0.8 }),
    A('cst', 'stub', -9, 0, 0, 'Stub', { color: C.violet }),
    A('o1', 'orb', -3.5, 0, 0, 'ORB کلاینت'),
    A('o2', 'orb', 3.5, 0, 0, 'ORB سرور'),
    A('ske', 'stub', 9, 0, 0, 'Skeleton', { color: C.violet }),
    A('sv', 'server', 14, 0, 0, 'انبار', { sub: 'Java', scale: 0.8 }),
    A('ns', 'cloud', 0, 0, -7, 'Naming Service'),
    A('idl', 'file', 0, 0, 7, 'IDL: StockManager', { color: C.amber }),
  ],
  links: [
    L('cl', 'cst'),
    L('cst', 'o1'),
    L('o1', 'o2', C.orange),
    L('o2', 'ske'),
    L('ske', 'sv'),
    L('o1', 'ns', C.teal, true),
    L('o2', 'ns', C.teal, true),
    L('idl', 'cst', C.amber, true),
    L('idl', 'ske', C.amber, true),
  ],
  steps: [
    S(
      'قرارداد IDL',
      'رابط شیء یک‌بار به زبان IDL نوشته می‌شود (مستقل از Java و C++). از روی آن Stub برای کلاینت و Skeleton برای سرور ساخته می‌شود.',
      [
        glow('idl', C.amber),
        tag('idl', 'reduceStock(itemId, count)'),
        send('idl>cst', 'Stub', C.violet, { dur: 1.6 }),
        send('idl>ske', 'Skeleton', C.violet, { dur: 1.6 }),
      ],
      undefined,
      'گام صفر',
    ),
    S(
      'ثبت در Naming Service',
      'شیء انبار خود را با یک نام در Naming Service ثبت می‌کند تا کلاینت بدون دانستن آدرس بتواند آن را پیدا کند. این همان شفافیت مکان است.',
      [send('sv>ske>o2>ns', 'register', C.teal, { dur: 2.4 }), glow('ns', C.teal)],
      [
        [2, 14, 16],
        [0, 0, -2],
      ],
      'گام ۱',
    ),
    S(
      'درخواست روی Stub',
      'کلاینت شیء را از Naming Service می‌گیرد و روی Stub صدا می‌زند: StockManager.reduceStock(1234, 5). برای کلاینت یک فراخوانی محلی است.',
      [
        send('cl>ns', 'lookup', C.teal, { dur: 1.8 }),
        send('ns>cl', 'IOR', C.teal, { dur: 1.8, delay: 1.9 }),
        send('cl>cst', 'reduceStock(1234,5)', C.blue, { delay: 3.9 }),
        glow('cst', C.violet),
      ],
      undefined,
      'گام ۲',
    ),
    S(
      'Marshaling',
      'Stub پارامترها را به قالب استاندارد CDR تبدیل می‌کند تا هر زبان و پلتفرمی بتواند آن را بخواند.',
      [tag('cst', 'CDR', '#a78bfa'), send('cst>o1', 'CDR bytes', C.violet), glow('o1', C.orange)],
      undefined,
      'گام ۳',
    ),
    S(
      'ORB و IIOP',
      'ORB کلاینت پیام را روی پروتکل IIOP (قالب استاندارد CORBA روی TCP/IP) به ORB سرور می‌رساند. ORB کار مسیریابی و یافتن شیء را انجام می‌دهد.',
      [
        send('o1>o2', 'IIOP', C.orange, { shape: 'box', dur: 2 }),
        glow('o2', C.orange),
        tag('o1', 'IIOP — مستقل از زبان', '#ff7a59'),
      ],
      [
        [0, 14, 19],
        [0, 0, 0],
      ],
      'گام ۴',
    ),
    S(
      'Skeleton',
      'ORB سرور پیام را به Skeleton می‌دهد. Skeleton پارامترها را باز می‌کند و متد واقعی شیء Java را صدا می‌زند.',
      [
        send('o2>ske', 'msg', C.violet),
        glow('ske', C.violet),
        send('ske>sv', 'reduceStock(1234,5)', C.amber, { delay: 1.1 }),
        glow('sv', C.amber),
      ],
      [
        [5, 14, 18],
        [4, 0, 0],
      ],
      'گام ۵',
    ),
    S(
      'بازگشت نتیجه',
      'نتیجه همان مسیر را برمی‌گردد: Skeleton ← ORB ← IIOP ← ORB ← Stub ← برنامه‌ی C++.',
      [send('sv>ske>o2>o1>cst>cl', 'OK', C.green, { dur: 4.2 }), glow('cl', C.green)],
      [
        [0, 15, 18],
        [0, 0, -0.5],
      ],
      'گام ۶',
    ),
  ],
  facts: [
    'IDL: قرارداد مستقل از زبان',
    'ORB: واسطه‌ی یافتن شیء و ارسال فراخوانی',
    'IIOP: پروتکل استاندارد ORBها',
    'Naming Service: ثبت و یافتن شیء با نام',
  ],
}
