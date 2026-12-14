import type { FaultKind } from '../../engine/types'

export const FK: Record<FaultKind, string> = {
  down: 'خاموشی',
  slow: 'کندی',
  lossy: 'گم‌شدن بسته',
  restart: 'راه‌اندازی مجدد',
}
