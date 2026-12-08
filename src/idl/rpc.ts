export type Lane = 'app' | 'cstub' | 'cos' | 'net' | 'sos' | 'sstub' | 'srv'

export const LANES: { id: Lane; label: string; side: 'client' | 'net' | 'server' }[] = [
  { id: 'app', label: 'برنامه‌ی مشتری', side: 'client' },
  { id: 'cstub', label: 'Client Stub', side: 'client' },
  { id: 'cos', label: 'سیستم‌عامل مشتری', side: 'client' },
  { id: 'net', label: 'شبکه', side: 'net' },
  { id: 'sos', label: 'سیستم‌عامل سرور', side: 'server' },
  { id: 'sstub', label: 'Server Skeleton', side: 'server' },
  { id: 'srv', label: 'پیاده‌سازی سرویس', side: 'server' },
]

export interface TraceStep {
  id: number
  from: Lane
  to: Lane
  label: string
  detail: string
  ms: number
  t0: number
  t1: number
  bytes?: number
  phase: 'call' | 'exec' | 'return'
}

export interface CallSpec {
  iface: string
  method: string
  requestBytes: number
  replyBytes: number
  oneway?: boolean
  netMs?: number
  execMs?: number
}

export interface CallTrace {
  steps: TraceStep[]
  total: number
  blocked: number
  asyncBlocked: number
}

export function buildCallTrace(c: CallSpec): CallTrace {
  const net = c.netMs ?? 20
  const exec = c.execMs ?? 8
  const m = `${c.iface}.${c.method}`
  const raw: Omit<TraceStep, 'id' | 't0' | 't1'>[] = [
    { from: 'app', to: 'cstub', label: `فراخوانی ${m}()`, detail: 'برنامه تابع را مثل یک تابع محلی صدا می‌زند', ms: 0.02, phase: 'call' },
    { from: 'cstub', to: 'cstub', label: 'Marshalling', detail: `پارامترها به ${c.requestBytes} بایت CDR تبدیل می‌شوند`, ms: 0.15, bytes: c.requestBytes, phase: 'call' },
    { from: 'cstub', to: 'cos', label: 'send()', detail: 'بسته‌ی درخواست به سیستم‌عامل داده می‌شود', ms: 0.05, bytes: c.requestBytes, phase: 'call' },
    { from: 'cos', to: 'net', label: 'ارسال بسته', detail: 'سرآیند TCP/IP و GIOP اضافه می‌شود', ms: 0.1, bytes: c.requestBytes + 52, phase: 'call' },
    { from: 'net', to: 'sos', label: 'عبور از شبکه', detail: 'تأخیر انتشار و صف‌شدن در مسیریاب‌ها', ms: net, bytes: c.requestBytes + 52, phase: 'call' },
    { from: 'sos', to: 'sstub', label: 'recv()', detail: 'بسته به Skeleton می‌رسد', ms: 0.1, bytes: c.requestBytes, phase: 'call' },
    { from: 'sstub', to: 'sstub', label: 'Unmarshalling', detail: 'بایت‌ها دوباره به پارامتر تبدیل می‌شوند', ms: 0.15, phase: 'call' },
    { from: 'sstub', to: 'srv', label: `اجرای ${c.method}()`, detail: 'Skeleton متد واقعی را صدا می‌زند', ms: 0.02, phase: 'exec' },
    { from: 'srv', to: 'srv', label: 'پردازش', detail: 'منطق کسب‌وکار روی سرور اجرا می‌شود', ms: exec, phase: 'exec' },
  ]
  if (!c.oneway) {
    raw.push(
      { from: 'srv', to: 'sstub', label: 'بازگشت نتیجه', detail: 'مقدار برگشتی به Skeleton می‌رسد', ms: 0.02, phase: 'return' },
      { from: 'sstub', to: 'sstub', label: 'Marshalling پاسخ', detail: `نتیجه به ${c.replyBytes} بایت CDR تبدیل می‌شود`, ms: 0.12, bytes: c.replyBytes, phase: 'return' },
      { from: 'sos', to: 'net', label: 'ارسال پاسخ', detail: 'بسته‌ی پاسخ از سرور خارج می‌شود', ms: 0.1, bytes: c.replyBytes + 40, phase: 'return' },
      { from: 'net', to: 'cos', label: 'عبور از شبکه', detail: 'پاسخ در مسیر برگشت', ms: net, bytes: c.replyBytes + 40, phase: 'return' },
      { from: 'cos', to: 'cstub', label: 'recv()', detail: 'پاسخ به Stub تحویل می‌شود', ms: 0.1, bytes: c.replyBytes, phase: 'return' },
      { from: 'cstub', to: 'cstub', label: 'Unmarshalling پاسخ', detail: 'بایت‌ها به مقدار برگشتی تبدیل می‌شوند', ms: 0.12, phase: 'return' },
      { from: 'cstub', to: 'app', label: 'بازگشت به برنامه', detail: 'برنامه از انتظار خارج می‌شود و ادامه می‌دهد', ms: 0.02, phase: 'return' },
    )
  }
  let t = 0
  const steps: TraceStep[] = raw.map((s, i) => {
    const t0 = t
    t += s.ms
    return { ...s, id: i, t0, t1: t }
  })
  const sendDone = steps.find((s) => s.label === 'ارسال بسته')
  return {
    steps,
    total: t,
    blocked: c.oneway ? (sendDone ? sendDone.t1 : t) : t,
    asyncBlocked: sendDone ? sendDone.t1 : 0.3,
  }
}

export type SemMode = 'maybe' | 'at-least-once' | 'at-most-once' | 'exactly-once'
export type SemFailure =
  | 'none'
  | 'lose-request'
  | 'lose-reply'
  | 'server-crash-after-exec'
  | 'server-crash-before-exec'
  | 'slow-reply'
  | 'server-dead'

export const SEM_MODES: { id: SemMode; label: string; short: string }[] = [
  { id: 'maybe', label: 'شاید (Maybe)', short: 'Maybe' },
  { id: 'at-least-once', label: 'حداقل یک‌بار', short: 'At-least-once' },
  { id: 'at-most-once', label: 'حداکثر یک‌بار', short: 'At-most-once' },
  { id: 'exactly-once', label: 'دقیقاً یک‌بار', short: 'Exactly-once' },
]

export const SEM_FAILURES: { id: SemFailure; label: string }[] = [
  { id: 'none', label: 'بدون خطا' },
  { id: 'lose-request', label: 'گم‌شدن درخواست' },
  { id: 'lose-reply', label: 'گم‌شدن پاسخ' },
  { id: 'server-crash-before-exec', label: 'خرابی سرور قبل از اجرا' },
  { id: 'server-crash-after-exec', label: 'خرابی سرور بعد از اجرا' },
  { id: 'slow-reply', label: 'پاسخ دیررس' },
  { id: 'server-dead', label: 'سرور برای همیشه خاموش' },
]

export type SemKind = 'send' | 'recv' | 'exec' | 'lose' | 'crash' | 'restart' | 'timeout' | 'dedupe' | 'reply' | 'result' | 'reject' | 'late'

export interface SemEvent {
  t: number
  lane: 'client' | 'net' | 'server'
  kind: SemKind
  attempt: number
  text: string
}

export type SemOutcome = 'success' | 'error' | 'unknown' | 'failed'

export interface SemParams {
  mode: SemMode
  failure: SemFailure
  retries: number
  seed?: number
}

export interface SemResult {
  events: SemEvent[]
  executions: number
  outcome: SemOutcome
  attempts: number
  duration: number
  note: string
}

const TIMEOUT = 100
const RESTART = 60
const EXEC = 10
const LAT = 20

function rng(seed: number) {
  let a = seed >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function simulateSemantics(p: SemParams): SemResult {
  const rand = rng(p.seed ?? 1)
  const jit = () => Math.round(rand() * 4)
  const events: SemEvent[] = []
  const queue: { t: number; seq: number; fn: () => void }[] = []
  let seq = 0
  const at = (t: number, fn: () => void) => {
    queue.push({ t, seq: seq++, fn })
  }
  const log = (t: number, lane: SemEvent['lane'], kind: SemKind, attempt: number, text: string) => {
    events.push({ t: Math.round(t * 10) / 10, lane, kind, attempt, text })
  }
  const maxAttempts = p.mode === 'maybe' ? 1 : 1 + Math.max(0, p.retries)
  const dedupe = p.mode === 'at-most-once' || p.mode === 'exactly-once'
  const persistent = p.mode === 'exactly-once'
  let executions = 0
  let done = false
  let outcome: SemOutcome = 'failed'
  let attempts = 0
  let endT = 0
  let downUntil = -1
  let crashedOnce = false
  let serverEpoch = 0
  const clientEpoch = 0
  let table = false

  const finish = (t: number, o: SemOutcome) => {
    if (done) return
    done = true
    outcome = o
    endT = t
    log(t, 'client', 'result', attempts, o === 'success' ? 'نتیجه رسید؛ مشتری از انتظار خارج شد' : o === 'error' ? 'مشتری خطای صریح گرفت' : o === 'unknown' ? 'مشتری نمی‌داند عملیات انجام شد یا نه' : 'مشتری ناموفق اعلام کرد')
  }

  const crash = (t: number, why: string) => {
    crashedOnce = true
    downUntil = t + RESTART
    log(t, 'server', 'crash', attempts, why)
    at(downUntil, () => {
      serverEpoch++
      if (!persistent) table = false
      log(downUntil, 'server', 'restart', attempts, persistent ? 'سرور بالا آمد؛ جدول درخواست‌ها از لاگ پایدار خوانده شد' : 'سرور بالا آمد؛ حافظه‌ی موقت پاک شده است')
    })
  }

  const sendReply = (t: number, attempt: number, isDup: boolean) => {
    if (p.failure === 'lose-reply' && attempt === 1) {
      log(t + LAT / 2, 'net', 'lose', attempt, 'پاسخ در شبکه گم شد')
      return
    }
    const extra = p.failure === 'slow-reply' && attempt === 1 ? 150 : 0
    const arrive = t + LAT + extra + jit()
    log(t, 'server', 'reply', attempt, isDup ? 'پاسخ ذخیره‌شده دوباره ارسال شد' : 'پاسخ ارسال شد')
    at(arrive, () => {
      if (done) {
        log(arrive, 'client', 'late', attempt, 'پاسخ دیرهنگام رسید و نادیده گرفته شد')
        return
      }
      log(arrive, 'client', 'recv', attempt, 'پاسخ رسید')
      finish(arrive, 'success')
    })
  }

  const onRequest = (t: number, attempt: number) => {
    if (t < downUntil) {
      log(t, 'net', 'lose', attempt, 'سرور هنوز بالا نیامده؛ درخواست بی‌پاسخ ماند')
      return
    }
    log(t, 'server', 'recv', attempt, 'درخواست رسید')
    if (p.mode === 'at-most-once' && clientEpoch !== serverEpoch) {
      log(t, 'server', 'reject', attempt, 'نسخه‌ی سرور عوض شده؛ درخواست قدیمی رد شد')
      at(t + LAT, () => {
        if (!done) {
          log(t + LAT, 'client', 'recv', attempt, 'پیام خطا رسید')
          finish(t + LAT, 'error')
        }
      })
      return
    }
    if (p.failure === 'server-crash-before-exec' && !crashedOnce) {
      crash(t, 'سرور قبل از اجرای متد از کار افتاد')
      return
    }
    if (dedupe && table) {
      log(t, 'server', 'dedupe', attempt, 'شناسه‌ی درخواست در جدول بود؛ متد دوباره اجرا نشد')
      sendReply(t + 1, attempt, true)
      return
    }
    executions++
    if (dedupe) table = true
    log(t + EXEC, 'server', 'exec', attempt, `متد اجرا شد (اجرای شماره‌ی ${executions})`)
    if (p.failure === 'server-crash-after-exec' && !crashedOnce) {
      crash(t + EXEC + 1, 'سرور بعد از اجرا و پیش از ارسال پاسخ از کار افتاد')
      return
    }
    sendReply(t + EXEC, attempt, false)
  }

  const attempt = (t: number) => {
    attempts++
    const a = attempts
    log(t, 'client', 'send', a, a === 1 ? 'درخواست ارسال شد' : `ارسال مجدد (تلاش ${a})`)
    const lost = p.failure === 'server-dead' || (p.failure === 'lose-request' && a === 1)
    if (lost) log(t + LAT / 2, 'net', 'lose', a, p.failure === 'server-dead' ? 'سرور پاسخ نمی‌دهد' : 'درخواست در شبکه گم شد')
    else at(t + LAT + jit(), () => onRequest(t + LAT, a))
    at(t + TIMEOUT, () => {
      if (done || a !== attempts) return
      log(t + TIMEOUT, 'client', 'timeout', a, 'مهلت تمام شد')
      if (attempts < maxAttempts) attempt(t + TIMEOUT)
      else finish(t + TIMEOUT, p.mode === 'maybe' ? 'unknown' : 'failed')
    })
  }

  attempt(0)
  while (queue.length) {
    queue.sort((x, y) => x.t - y.t || x.seq - y.seq)
    const e = queue.shift()!
    e.fn()
  }
  events.sort((x, y) => x.t - y.t)
  return { events, executions, outcome, attempts, duration: endT, note: semanticsNote(p.mode, p.failure, executions, outcome) }
}

export function semanticsNote(mode: SemMode, failure: SemFailure, executions: number, outcome: SemOutcome): string {
  if (executions > 1) return `خطرناک: متد ${executions} بار اجرا شد. اگر متد «برداشت پول» یا «کم‌کردن موجودی» باشد، کار دو بار انجام شده است. فقط عملیات idempotent مثل خواندن را می‌شود با این معناشناسی اجرا کرد.`
  if (outcome === 'success' && executions === 1) return mode === 'exactly-once' || mode === 'at-most-once' ? 'ایدئال: متد دقیقاً یک بار اجرا شد و مشتری هم از نتیجه باخبر شد؛ جدول شناسه‌ی درخواست جلوی اجرای دوباره را گرفت.' : 'همه‌چیز درست پیش رفت و متد یک بار اجرا شد.'
  if (outcome === 'unknown') return `مشتری نمی‌داند چه شد؛ متد ${executions} بار اجرا شده است. «Maybe» ساده‌ترین معناشناسی است ولی هیچ تضمینی نمی‌دهد.`
  if (outcome === 'error') return `مشتری خطای صریح گرفت و متد ${executions} بار اجرا شد. «حداکثر یک‌بار» هیچ‌وقت دو بار اجرا نمی‌کند ولی ممکن است اجرا نکند.`
  if (failure === 'server-dead') return 'سرور برای همیشه خاموش است؛ هیچ معناشناسی‌ای نمی‌تواند عملیات را انجام دهد. این‌جا فقط یک صف پایدار (Message Queue) می‌توانست درخواست را نگه دارد.'
  return `نتیجه: ${outcome === 'success' ? 'موفق' : 'ناموفق'} با ${executions} بار اجرا.`
}
