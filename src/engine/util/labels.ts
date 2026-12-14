import type { Kind } from '../types'

export const KIND_FA: Record<Kind, string> = {
  source: 'منبع',
  system: 'سیستم',
  queue: 'صف',
  topic: 'موضوع',
  router: 'مسیریاب',
  splitter: 'تقسیم‌کننده',
  aggregator: 'تجمیع‌کننده',
  translator: 'مترجم',
  enricher: 'غنی‌ساز',
  filter: 'فیلتر',
  idem: 'گیرنده‌ی تکرارناپذیر',
  breaker: 'قطع‌کن مدار',
  dlq: 'صف مرده',
}

export const KIND_HINT: Record<Kind, string> = {
  source: 'تولید پیام‌های سفارش با نرخ و حجم مشخص',
  system: 'برنامه‌ی کاربردی سازمان با زمان سرویس و ظرفیت',
  queue: 'Guaranteed Delivery: ذخیره تا تأیید دریافت، تلاش مجدد با backoff',
  topic: 'Publish-Subscribe: نسخه‌ی پیام برای همه‌ی مشترکین',
  router: 'Content-Based Router: مسیر بر اساس محتوای پیام',
  splitter: 'Splitter: شکستن سفارش چندقلمی به پیام‌های جدا',
  aggregator: 'Aggregator: جمع‌کردن اجزای یک سفارش',
  translator: 'Message Translator: تبدیل قالب پیام',
  enricher: 'Content Enricher: افزودن داده از منبع دیگر',
  filter: 'Message Filter: حذف پیام‌های نامطلوب',
  idem: 'Idempotent Receiver: حذف پیام‌های تکراری',
  breaker: 'Circuit Breaker: جلوگیری از فشار روی سیستم خراب',
  dlq: 'Dead Letter Channel: نگهداری پیام‌های ناموفق',
}

let counter = 0
