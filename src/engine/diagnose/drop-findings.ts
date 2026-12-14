import type { Finding, RunResult } from '../types'
import { inEdges, nodeOf } from '../util'
import { addDlqTo, addQueueOn, setDurable } from './fixes'
import { labelOf } from './label'

export function dropFindings(r: RunResult, out: Finding[]) {
  const g = r.graph
  const label = (id: string) => labelOf(g, id)
  const used = new Set<string>()

  for (const [nid, reasons] of Object.entries(r.dropByNode)) {
    const node = nodeOf(g, nid)
    if (!node) continue
    for (const [reason, count] of Object.entries(reasons)) {
      if (!count) continue
      if (reason === 'receiver-down') {
        const ie = inEdges(g, nid).find((e) => e.mode === 'fire') ?? inEdges(g, nid)[0]
        out.push({
          id: `rd-${nid}`,
          level: 'bad',
          title: `${count} پیام هنگام خاموشی «${label(nid)}» بی‌صدا گم شد`,
          why: 'ارتباط ناپایدار است: پیام جایی ذخیره نمی‌شود و فرستنده تأیید دریافت نمی‌خواهد. باید پیام تا تأیید گیرنده در یک صف پایدار بماند.',
          fix:
            ie && !used.has(ie.id)
              ? { label: `افزودن صف پایدار قبل از «${label(nid)}»`, apply: addQueueOn(ie.id) }
              : undefined,
        })
        if (ie) used.add(ie.id)
      } else if (reason === 'restart') {
        out.push({
          id: `rs-${nid}`,
          level: 'bad',
          title: `${count} پیام با راه‌اندازی مجدد «${label(nid)}» پاک شد`,
          why: 'صف در حافظه نگه‌داری می‌شد. صف پایدار روی دیسک می‌نویسد و بعد از راه‌اندازی دوباره پیام‌ها را برمی‌گرداند.',
          fix: node.kind === 'queue' ? { label: 'پایدار کردن صف', apply: setDurable(nid) } : undefined,
        })
      } else if (reason === 'exhausted') {
        out.push({
          id: `ex-${nid}`,
          level: 'bad',
          title: `${count} پیام بعد از چند تلاش ناموفق دور ریخته شد`,
          why: 'وقتی تلاش‌ها تمام می‌شود و صف مرده‌ای نیست، پیام ناپدید می‌شود. Dead Letter Channel آن را برای بررسی نگه می‌دارد.',
          fix: node.kind === 'queue' ? { label: 'افزودن صف مرده', apply: addDlqTo(nid) } : undefined,
        })
      } else if (reason === 'link') {
        const e = g.edges.find((x) => x.from === nid && x.mode === 'fire')
        out.push({
          id: `lk-${nid}`,
          level: 'warn',
          title: `${count} بسته در شبکه گم شد`,
          why: 'گم‌شدن بسته در لینک‌های غیرقابل‌اعتماد طبیعی است. فرستنده‌ای که تأیید دریافت نمی‌خواهد از آن بی‌خبر می‌ماند.',
          fix:
            e && !used.has(e.id)
              ? { label: 'افزودن صف پایدار روی این لینک', apply: addQueueOn(e.id) }
              : undefined,
        })
        if (e) used.add(e.id)
      } else if (reason === 'crash') {
        out.push({
          id: `cr-${nid}`,
          level: 'warn',
          title: `${count} پردازش نیمه‌کاره در «${label(nid)}» قطع شد`,
          why: 'سیستم وسط کار خاموش شد. اگر فرستنده تأیید دریافت می‌خواست دوباره می‌فرستاد، وگرنه پیام می‌ماند و گم می‌شود.',
        })
      } else if (reason === 'overflow' || reason === 'inbox') {
        out.push({
          id: `ov-${nid}`,
          level: 'warn',
          title: `ظرفیت «${label(nid)}» پر شد و ${count} پیام رد شد`,
          why: 'ظرفیت یا زمان سرویس کم است. صف بزرگ‌تر یا مصرف‌کننده‌ی بیشتر (Competing Consumers) فشار لحظه‌ای را می‌گیرد.',
        })
      } else if (reason === 'no-route') {
        out.push({
          id: `nr-${nid}`,
          level: 'bad',
          title: `${count} پیام مسیر نداشت`,
          why: 'هیچ شرطی از مسیریاب برقرار نشد. یک مسیر پیش‌فرض (else) اضافه کن.',
        })
      }
    }
  }
}
