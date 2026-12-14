import type { TopoKind } from '../../engine/topology'

export const COL: Record<TopoKind, string> = { p2p: '#ff7a59', hub: '#ffb020', bus: '#38e1c6' }
export const KINDS: TopoKind[] = ['p2p', 'hub', 'bus']
export const DESC: Record<TopoKind, string> = {
  p2p: 'هر سیستم مستقیم با هر سیستم دیگر حرف می‌زند. اتصال‌ها با مربع تعداد سیستم‌ها بزرگ می‌شوند.',
  hub: 'همه‌ی ارتباط‌ها از یک واسط مرکزی می‌گذرد. ساده است ولی گلوگاه و نقطه‌ی شکست یگانه است.',
  bus: 'خوشه‌ای از واسط‌ها پیام را پخش می‌کند. اتصال‌ها خطی‌اند و خرابی یک واسط پوشانده می‌شود.',
}

export const LEVELS: { id: number; title: string; sub: string }[] = [
  { id: 1, title: 'اتصال‌ها', sub: 'رشد مربعی در برابر خطی' },
  { id: 2, title: 'اوج بار', sub: 'گلوگاه واسط' },
  { id: 3, title: 'خرابی', sub: 'نقطه‌ی شکست یگانه' },
  { id: 4, title: 'سیستم جدید', sub: 'هزینه‌ی افزودن' },
  { id: 5, title: 'درون میان‌افزار', sub: 'سه وظیفه و Persist' },
  { id: 6, title: 'جمع‌بندی', sub: 'رادار و آزمون' },
]

export const ESB_NOTES = [
  'برنامه‌ی پرداخت فقط با میان‌افزار حرف می‌زند، نه با چهار سیستم.',
  'Security & Authentication: هویت فرستنده و مجوز او بررسی می‌شود.',
  'Message Transformation: JSON به قالب مقصد (مثلاً XML) تبدیل می‌شود.',
  'Message Routing: میان‌افزار می‌داند پیام به کدام مقصدها برود.',
  'پیام هم‌زمان به SMS، فاکتور و بسته‌بندی می‌رسد.',
  'مقصد خاموش است؛ پیام در صف ذخیره می‌ماند (Persist) و با تلاش مجدد تحویل می‌شود. هیچ پیامی گم نمی‌شود.',
]

export const INITIAL_PARAMS = {
  n: 6,
  rate: 80,
  svc: 25,
  hubSvc: 5,
  hubC: 2,
  failure: true,
  seed: 1,
}
