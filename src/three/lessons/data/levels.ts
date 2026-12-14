import type { Lesson } from '../types'
import { C, A, L, send, glow, tag, S } from './helpers'

export const levels: Lesson = {
  id: 'levels',
  title: 'چهار سطح یکپارچه‌سازی',
  ref: 'جلسه ۳ — UI، Data، Method، Process',
  blurb:
    'یکپارچه‌سازی را می‌شود در چهار لایه انجام داد؛ هر چه بالاتر برویم به فرایند کسب‌وکار نزدیک‌تر و از جزئیات فنی دورتر می‌شویم.',
  cam: [
    [18, 17, 21],
    [0, 6, 0],
  ],
  actors: [
    A('sl1', 'layer', 0, 0, 0, 'سطح ۱: رابط کاربری (UI)', { w: 14, d: 5.5, h: 0.3, color: C.blue }),
    A('sl2', 'layer', 0, 4, 0, 'سطح ۲: داده (Data)', { w: 14, d: 5.5, h: 0.3, color: C.teal }),
    A('sl3', 'layer', 0, 8, 0, 'سطح ۳: متد (Method)', { w: 14, d: 5.5, h: 0.3, color: C.amber }),
    A('sl4', 'layer', 0, 12, 0, 'سطح ۴: فرایند (Process)', { w: 14, d: 5.5, h: 0.3, color: C.violet }),
    A('u1', 'client', -4.5, 0.3, 0, 'پورتال', { scale: 0.6 }),
    A('u2', 'client', 4.5, 0.3, 0, 'برنامه‌ی قدیمی', { scale: 0.6 }),
    A('d1', 'db', -4.5, 4.3, 0, 'DB فروش', { scale: 0.55 }),
    A('d2', 'db', 4.5, 4.3, 0, 'انبار داده', { scale: 0.55 }),
    A('m1', 'server', -4.5, 8.3, 0, 'سرویس الف', { scale: 0.55 }),
    A('m2', 'server', 4.5, 8.3, 0, 'سرویس ب', { scale: 0.55 }),
    A('p1', 'orb', 0, 12.3, 0, 'BPM / Orchestrator', { scale: 0.8 }),
  ],
  links: [
    L('u1', 'u2'),
    L('d1', 'd2'),
    L('m1', 'm2'),
    L('p1', 'm1', C.violet, true),
    L('p1', 'm2', C.violet, true),
  ],
  steps: [
    S(
      'سطح ۱: رابط کاربری',
      'Portal و Portlet چند برنامه را در یک صفحه کنار هم می‌گذارند، SSO ورود یک‌باره می‌دهد. وقتی برنامه API ندارد، Screen Scraping (RPA) از روی صفحه می‌خواند؛ شکننده است و آخرین راه.',
      [
        glow('sl1', C.blue),
        send('u2>u1', 'Screen Scraping', C.blue, { dur: 2 }),
        tag('u1', 'Portal · SSO'),
        tag('u2', 'شکننده', '#ff4d5e'),
      ],
      undefined,
      'iFrame، Portlet، RPA',
    ),
    S(
      'سطح ۲: داده',
      'ETL، Replication و CDC داده را بین پایگاه‌ها منتقل می‌کنند و انبار داده یک منبع حقیقت واحد می‌سازد. خطر: دور زدن قوانین کسب‌وکار برنامه.',
      [
        glow('sl2', C.teal),
        send('d1>d2', 'ETL / CDC', C.teal, { dur: 2 }),
        tag('d2', 'Single Source of Truth'),
        tag('d1', 'دور زدن Business Logic', '#ffb020'),
      ],
      undefined,
      'ETL، DWH',
    ),
    S(
      'سطح ۳: متد',
      'برنامه‌ها قابلیت‌هایشان را با API و فراخوانی (REST، SOAP، gRPC، RPC) در اختیار هم می‌گذارند. ESB وسط می‌ایستد.',
      [
        glow('sl3', C.amber),
        send('m1>m2', 'API / RPC', C.amber, { dur: 2 }),
        tag('m1', 'REST · SOAP · gRPC'),
      ],
      undefined,
      'API، ESB',
    ),
    S(
      'سطح ۴: فرایند',
      'موتور BPM با BPMN یا BPEL کل جریان کسب‌وکار را هماهنگ می‌کند (Orchestration). تراکنش‌های طولانی با Saga و جبران مدیریت می‌شوند.',
      [
        glow('sl4', C.violet),
        send('p1>m1', 'Orchestration', C.violet, { dur: 1.8 }),
        send('p1>m2', 'Orchestration', C.violet, { dur: 1.8, delay: 0.4 }),
        tag('p1', 'Saga · BPMN'),
      ],
      undefined,
      'BPMN، Saga',
    ),
    S(
      'دید سرتاسری',
      'برای دیدن کل فرایند، از رأس تا رابط کاربری یک مسیر کامل دیده می‌شود (End-to-End Visibility).',
      [send('p1>m1>d1>u1', 'E2E', C.white, { dur: 3.4 })],
    ),
  ],
  facts: [
    'UI: Portal، SSO، Mashup، Screen Scraping',
    'Data: ETL، Replication، CDC، DWH',
    'Method: API، RPC، ESB',
    'Process: BPM، Orchestration، Saga',
  ],
}
