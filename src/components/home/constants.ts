import type { Tab } from '../../engine/assistant'

export const PATTERNS = [
  'Message Channel',
  'Pipes and Filters',
  'Content-Based Router',
  'Splitter',
  'Aggregator',
  'Message Translator',
  'Content Enricher',
  'Idempotent Receiver',
  'Circuit Breaker',
  'Dead Letter Channel',
  'Publish-Subscribe',
  'Saga',
  'RPC',
  'CORBA',
  'Sockets',
  'ESB',
  'Guaranteed Delivery',
  'Message Broker',
]

export const FILTERS: [string, string][] = [
  ['all', 'همه'],
  ['scenario', 'سناریوهای اجرا'],
  ['lesson', 'درس‌های سه‌بعدی'],
  ['tool', 'ابزارها'],
]

export const TOOLS: [Tab, string, string, string, number][] = [
  ['studio', 'استودیو', 'طراحی گراف، تزریق خطا و تشخیص خودکار', 'ابزار', 175],
  ['city', 'شهر سه‌بعدی', 'اجرای زنده با دوربین هوشمند، باران و ساعت روز', 'ابزار', 205],
  ['topo', 'مقایسه‌ی معماری', 'نقطه‌به‌نقطه، هاب و باس در شش سطح', 'ابزار', 28],
]
