import type { Graph } from '../types'
import { normalize } from './normalize'
import { faultStep, loadStep, scenarioStep } from './steps'
import type { Draft } from './steps'
import { helpStep, runStep, tabStep } from './tab-step'
import type { Understood } from './types'

const EMPTY_REPLY = 'دستورت را بنویس. مثلاً «ERP را از ثانیه ۲ تا ۵ قطع کن» یا «اثبات کن».'
const UNKNOWN_REPLY =
  'این را نفهمیدم. نمونه‌ها: «سناریوی بیمارستان»، «انبار را از ثانیه ۳ تا ۶ قطع کن»، «چرا پیام گم شد؟»، «درستش کن»، «اثبات کن»، «نمایش سه‌بعدی».'

export function understand(input: string, g: Graph): Understood {
  const t = normalize(input)
  const d: Draft = { actions: [], say: [] }
  if (!t) return { actions: d.actions, reply: EMPTY_REPLY }
  scenarioStep(t, d)
  faultStep(t, g, d)
  loadStep(t, d)
  helpStep(t, d)
  tabStep(t, d)
  runStep(t, d)
  if (!d.actions.length && !d.say.length) return { actions: d.actions, reply: UNKNOWN_REPLY }
  return { actions: d.actions, reply: d.say.join(' ') }
}
