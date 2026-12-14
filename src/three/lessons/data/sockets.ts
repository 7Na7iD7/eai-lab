import type { Lesson } from '../types'
import { C, A, L, send, glow, fail, tag, untag, ring, S } from './helpers'

export const sockets: Lesson = {
  id: 'sockets',
  title: 'سوکت، TCP و UDP',
  ref: 'جلسه ۱ — اتصال‌گرا در برابر بدون‌اتصال، سوکت = IP + Port',
  blurb:
    'دست‌دادن سه‌مرحله‌ای TCP، انتقال مطمئن و بستن اتصال، در برابر Datagramهای UDP که ترتیب و رسیدنشان تضمین نیست.',
  cam: [
    [0, 14, 16],
    [0, 0, 0],
  ],
  actors: [
    A('cl', 'client', -12, 0, 0, 'کلاینت', { sub: '192.168.1.20', scale: 0.8 }),
    A('cs', 'socket', -7, 0, 0, 'سوکت کلاینت', { color: C.blue }),
    A('r1', 'router', -0.5, 0, -4.5, 'مسیر ۱'),
    A('r2', 'router', -0.5, 0, 4.5, 'مسیر ۲'),
    A('ss', 'socket', 6.5, 0, 0, 'سوکت سرور', { color: C.amber }),
    A('sv', 'server', 11.5, 0, 0, 'سرور', { sub: '192.168.1.50', scale: 0.8 }),
  ],
  links: [L('cl', 'cs'), L('cs', 'r1'), L('cs', 'r2'), L('r1', 'ss'), L('r2', 'ss'), L('ss', 'sv')],
  steps: [
    S(
      'سوکت = IP + Port',
      'هر سوکت یک نقطه‌ی پایانی ارتباط است: نشانی IP به‌علاوه‌ی شماره‌ی درگاه. درگاه ۵۴۳۲ مثلاً به پایگاه داده می‌رسد.',
      [
        glow('cs', C.blue),
        glow('ss', C.amber),
        tag('cs', '192.168.1.20:51234'),
        tag('ss', '192.168.1.50:5432'),
      ],
      undefined,
      'سوکت',
    ),
    S(
      'TCP فاز ۱: SYN',
      'اتصال‌گرا یعنی پیش از داده باید اتصال برقرار شود. کلاینت درخواست اتصال می‌فرستد.',
      [send('cs>r1>ss', 'SYN', C.blue, { dur: 2 })],
      undefined,
      '3-Way Handshake',
    ),
    S(
      'TCP فاز ۱: SYN-ACK',
      'سرور می‌پذیرد و خودش هم درخواست هماهنگی می‌فرستد.',
      [send('ss>r1>cs', 'SYN-ACK', C.teal, { dur: 2 })],
      undefined,
      '3-Way Handshake',
    ),
    S(
      'TCP فاز ۱: ACK',
      'کلاینت تأیید می‌کند. اتصال برقرار شد و هر دو طرف آماده‌اند.',
      [
        send('cs>r1>ss', 'ACK', C.green, { dur: 2 }),
        tag('cs', 'ESTABLISHED', '#4be08a'),
        tag('ss', 'ESTABLISHED', '#4be08a'),
        ring('cs', C.green),
        ring('ss', C.green),
      ],
      undefined,
      '3-Way Handshake',
    ),
    S(
      'TCP فاز ۲: انتقال داده',
      'بسته‌ها به ترتیب می‌رسند. بسته‌ی سوم گم می‌شود و چون تأیید نمی‌رسد دوباره فرستاده می‌شود. تضمین رسیدن با هزینه‌ی تأخیر.',
      [
        send('cs>r1>ss', 'D1', C.blue, { dur: 1.6 }),
        send('cs>r1>ss', 'D2', C.blue, { dur: 1.6, delay: 0.5 }),
        send('cs>r1>ss', 'D3', C.blue, { dur: 1.6, delay: 1, lostAt: 0.5 }),
        send('ss>r1>cs', 'ACK 2', C.green, { dur: 1.6, delay: 2.4 }),
        send('cs>r1>ss', 'D3 (ارسال مجدد)', C.orange, { dur: 1.6, delay: 4.2 }),
      ],
      undefined,
      'انتقال مطمئن',
    ),
    S(
      'TCP فاز ۳: خاتمه',
      'اتصال با FIN و تأیید آن بسته می‌شود تا منابع آزاد شوند.',
      [
        send('cs>r1>ss', 'FIN', C.blue, { dur: 1.6 }),
        send('ss>r1>cs', 'FIN-ACK', C.teal, { dur: 1.6, delay: 1.7 }),
        tag('cs', 'CLOSED', '#7e8da0'),
        tag('ss', 'CLOSED', '#7e8da0'),
      ],
      undefined,
      'خاتمه',
    ),
    S(
      'UDP: بدون Handshake',
      'بدون اتصال: هر Datagram مستقل است و مسیر خودش را می‌رود. ترتیب نامعین است و بسته‌ی گم‌شده خبری ندارد (Best-Effort).',
      [
        untag('cs'),
        untag('ss'),
        send('cs>r1>ss', 'U1', C.violet, { dur: 3 }),
        send('cs>r2>ss', 'U2', C.violet, { dur: 1.3, delay: 0.3 }),
        send('cs>r1>ss', 'U3', C.violet, { dur: 1.6, delay: 0.6, lostAt: 0.55 }),
        tag('ss', 'U2 قبل از U1 رسید؛ U3 گم شد'),
      ],
      undefined,
      'Datagram',
    ),
    S(
      'قطعی مسیر',
      'در UDP مسیر پویا تغییر می‌کند و ارتباط ادامه دارد. در TCP قطع مسیر باید دوباره Handshake شود و تأخیر می‌سازد.',
      [
        fail('r1'),
        send('cs>r2>ss', 'U4', C.violet, { dur: 1.6 }),
        tag('ss', 'مسیر جایگزین: بدون اتصال دوباره'),
      ],
      undefined,
      'Dynamic Routing',
    ),
  ],
  facts: [
    'مالی و بانکی: TCP',
    'IoT، VoIP، DNS و Syslog: UDP',
    'TCP: اتصال، ترتیب و اطمینان با سربار بیشتر',
    'UDP: سبک و بدون تضمین',
  ],
}
