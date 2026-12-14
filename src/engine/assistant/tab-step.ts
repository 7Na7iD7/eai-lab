import type { Draft } from './steps'

export function helpStep(t: string, d: Draft) {
  if (/درست|اصلاح|راه ?حل|fix|بهبود|چطور درستش/.test(t)) {
    d.actions.push({ type: 'fix' })
    d.say.push('اولین راه‌حل پیشنهادی اعمال می‌شود.')
  }
  if (/چرا|علت|دلیل|توضیح/.test(t)) {
    d.actions.push({ type: 'explain' })
    d.say.push('نتیجه‌ی تحلیل اجرای فعلی:')
  }
}

export function tabStep(t: string, d: Draft) {
  const hasScenario = () => d.actions.some((a) => a.type === 'scenario')
  if (/سه ?بعدی|شهر|3d/.test(t)) {
    d.actions.push({ type: 'tab', tab: 'city' })
    d.say.push('نمای سه‌بعدی شهر سازمانی باز شد.')
  } else if (
    /جزوه|مفاهیم|rpc|corba|سوکت|tcp|udp|saga|ساگا|stub|استاب|اشتراک فایل/i.test(t) &&
    !hasScenario()
  ) {
    d.actions.push({ type: 'tab', tab: 'lessons' })
    d.say.push('آزمایشگاه مفاهیم جزوه باز شد.')
  } else if (/مقایسه|توپولوژی|هاب|باس/.test(t) && !hasScenario()) {
    d.actions.push({ type: 'tab', tab: 'topo' })
    d.say.push('مقایسه‌ی توپولوژی‌ها باز شد.')
  } else if (/بوم|استودیو/.test(t)) {
    d.actions.push({ type: 'tab', tab: 'studio' })
  }
}

export function runStep(t: string, d: Draft) {
  if (/پاک کن خطا|بدون خطا|خطاها را پاک/.test(t)) {
    d.actions.push({ type: 'clear' }, { type: 'run' })
    d.say.push('همه‌ی خطاها پاک شد.')
  }
  if (/اجرا|شروع|پخش|ران/.test(t) && !d.actions.some((a) => a.type === 'run')) {
    d.actions.push({ type: 'run' }, { type: 'play' })
    d.say.push('اجرا شروع شد.')
  }
}
