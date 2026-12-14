import type { DropReason } from '../types'

export const DROP_WHY: Record<DropReason, string> = {
  link: 'در مسیر شبکه گم شد',
  'receiver-down': 'گیرنده خاموش بود و پیام بدون ذخیره دور ریخته شد',
  crash: 'هنگام پردازش سیستم از کار افتاد',
  restart: 'با راه‌اندازی مجدد واسط، حافظه‌ی ناپایدار پاک شد',
  overflow: 'ظرفیت صف پر بود',
  exhausted: 'تلاش‌ها تمام شد و صف مرده‌ای نبود',
  inbox: 'ورودی سیستم پر بود',
  'no-route': 'مسیری برای پیام پیدا نشد',
}

export const MAX_LOG = 500
export const MAX_DROP_LOGS = 40
