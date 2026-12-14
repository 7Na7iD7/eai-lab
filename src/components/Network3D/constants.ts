import type { Quality, ViewName } from '../../three/Scene3D'
import type { SmartStyle } from '../../three/Scene3D'
import type { Fx } from '../../three/gpu'

export const VIEWS: [ViewName, string][] = [
  ['smart', 'هوشمند'],
  ['overview', 'کلی'],
  ['top', 'از بالا'],
  ['follow', 'دنبال پیام'],
  ['node', 'تمرکز'],
]

export const QUALITY: Quality[] = ['auto', 'high', 'mid', 'low']
export const QLABEL: Record<Quality, string> = { auto: 'خودکار', high: 'بالا', mid: 'متوسط', low: 'کم' }

export const SMART_STYLES: [SmartStyle, string][] = [
  ['close', 'نزدیک'],
  ['mid', 'متوسط'],
  ['wide', 'دور'],
]

export const KIND_FA: Record<string, string> = {
  source: 'منبع پیام',
  system: 'سیستم',
  queue: 'صف',
  topic: 'موضوع (Pub/Sub)',
  router: 'مسیریاب',
  splitter: 'تقسیم‌کننده',
  aggregator: 'تجمیع‌کننده',
  translator: 'مترجم قالب',
  enricher: 'غنی‌ساز',
  filter: 'فیلتر',
  idem: 'گیرنده‌ی یکتا',
  breaker: 'قطع‌کن مدار',
  dlq: 'صف پیام مرده',
}

export const FX_LABEL: [keyof Fx, string, string][] = [
  ['ao', 'انسداد محیطی', 'XeGTAO'],
  ['bloom', 'درخشش', 'Bloom'],
  ['blur', 'محوشدگی حرکتی', 'Motion Blur'],
]

export const HOURS: [number, string][] = [
  [8, 'صبح'],
  [13, 'ظهر'],
  [18.5, 'غروب'],
  [22, 'شب'],
]
