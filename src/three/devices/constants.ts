import type { Kind } from '../../engine/types'

export const KIND_COLOR: Record<Kind, number> = {
  source: 0x38e1c6,
  system: 0x5aa9ff,
  queue: 0xffb020,
  topic: 0xc77dff,
  router: 0xffd166,
  splitter: 0x7bdff2,
  aggregator: 0x8ef0dc,
  translator: 0xff9f68,
  enricher: 0x9ef01a,
  filter: 0xff6b9a,
  idem: 0x4cc9f0,
  breaker: 0xf4a261,
  dlq: 0xff4d5e,
}

export const KIND_CODE: Record<Kind, string> = {
  source: 'SRC',
  system: 'SYS',
  queue: 'MQ',
  topic: 'PUB',
  router: 'RTR',
  splitter: 'SPL',
  aggregator: 'AGG',
  translator: 'XLT',
  enricher: 'ENR',
  filter: 'FLT',
  idem: 'IDM',
  breaker: 'CB',
  dlq: 'DLQ',
}

export const KIND_FA: Record<Kind, string> = {
  source: 'تولیدکننده‌ی پیام',
  system: 'سیستم سازمانی',
  queue: 'صف پیام',
  topic: 'موضوع Pub/Sub',
  router: 'مسیریاب محتوا',
  splitter: 'شکننده',
  aggregator: 'تجمیع‌کننده',
  translator: 'مترجم پیام',
  enricher: 'غنی‌ساز',
  filter: 'فیلتر',
  idem: 'گیرنده‌ی یکتا',
  breaker: 'قطع‌کننده‌ی مدار',
  dlq: 'صف پیام مرده',
}
