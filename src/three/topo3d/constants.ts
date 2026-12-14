import type { TopoKind } from '../../engine/topology'

export const ESB_STAGES = [
  'ارسال پیام',
  'امنیت و احراز هویت',
  'تبدیل قالب',
  'مسیریابی',
  'پخش به مقصدها',
  'ذخیره و تلاش مجدد',
]

export const KINDS: TopoKind[] = ['p2p', 'hub', 'bus']
export const COL: Record<TopoKind, number> = { p2p: 0xff7a59, hub: 0xffb020, bus: 0x38e1c6 }
export const NAME: Record<TopoKind, string> = { p2p: 'نقطه‌به‌نقطه', hub: 'هاب و پره', bus: 'باس پیام' }
export const DEAD = 0xff4d5e
export const X: Record<TopoKind, number> = { p2p: 15, hub: 0, bus: -15 }
export const R = 5.2
export const MAXP = 90
