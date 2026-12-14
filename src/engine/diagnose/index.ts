import type { Finding, RunResult } from '../types'
import { dropFindings } from './drop-findings'
import { flowFindings } from './flow-findings'
import { runtimeFindings } from './runtime-findings'

export function diagnose(r: RunResult): Finding[] {
  const t = r.totals
  const out: Finding[] = []
  dropFindings(r, out)
  flowFindings(r, out)
  runtimeFindings(r, out)
  if (!out.some((f) => f.level === 'bad') && t.lost === 0 && t.duplicated === 0) {
    out.unshift({
      id: 'clean',
      level: 'good',
      title: 'هیچ پیامی گم یا تکراری نشد',
      why: `از ${t.created} پیام، ${t.delivered} پیام اثر خود را گذاشت${t.dlq ? ` و ${t.dlq} پیام در صف مرده نگه‌داری شد` : ''}.`,
    })
  }
  return out.slice(0, 8)
}
