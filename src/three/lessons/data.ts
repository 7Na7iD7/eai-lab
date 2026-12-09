import type { Act, ActorDef, LinkDef, Lesson, Model, Step, V3 } from './types'

export const C = {
  blue: 0x4aa8ff,
  amber: 0xffb020,
  teal: 0x38e1c6,
  red: 0xff4d5e,
  green: 0x4be08a,
  violet: 0xa78bfa,
  orange: 0xff7a59,
  white: 0xf2f6fa,
}

type Opt = Partial<Omit<ActorDef, 'id' | 'model' | 'at' | 'label'>>

function A(id: string, model: Model, x: number, y: number, z: number, label: string, o: Opt = {}): ActorDef {
  return { id, model, at: [x, y, z], label, ...o }
}

function L(a: string, b: string, color?: number, dash = false): LinkDef {
  return { a, b, color, dash }
}

type SendOpt = Partial<Pick<Extract<Act, { k: 'send' }>, 'lostAt' | 'dur' | 'delay' | 'shape'>>

function send(path: string, label?: string, color?: number, o: SendOpt = {}): Act {
  return { k: 'send', path: path.split('>'), label, color, ...o }
}

const glow = (id: string, color?: number): Act => ({ k: 'glow', id, color })
const dim = (id: string): Act => ({ k: 'dim', id })
const wake = (id: string): Act => ({ k: 'wake', id })
const show = (...ids: string[]): Act[] => ids.map((id) => ({ k: 'show', id }))
const fail = (id: string): Act => ({ k: 'fail', id })
const heal = (id: string): Act => ({ k: 'heal', id })
const meter = (id: string, v: number, color?: number): Act => ({ k: 'meter', id, v, color })
const tag = (id: string, text: string, color?: string): Act => ({ k: 'tag', id, text, color })
const untag = (id: string): Act => ({ k: 'untag', id })
const ring = (id: string, color?: number): Act => ({ k: 'ring', id, color })

function S(t: string, d: string, acts: (Act | Act[])[], cam?: [V3, V3], ref?: string): Step {
  return { t, d, acts: acts.flat(), cam, ref }
}

const cs: Lesson = {
  id: 'cs',
  title: 'کلاینت و سرور',
  ref: 'جلسه ۲ و ۸ — نمودار Client / Server',
  blurb: 'پایه‌ی همه‌ی ارتباط‌های توزیع‌شده: کلاینت درخواست می‌دهد، منتظر می‌ماند و سرور پاسخ می‌دهد.',
  cam: [[0, 11, 17], [-1, 0, 0]],
  actors: [
    A('c1', 'client', -10, 0, 2, 'کلاینت ۱'),
    A('c2', 'client', -10, 0, -5, 'کلاینت ۲', { hidden: true }),
    A('c3', 'client', -10, 0, 9, 'کلاینت ۳', { hidden: true }),
    A('r', 'router', -2, 0, 2, 'شبکه'),
    A('s', 'server', 7, 0, 2, 'سرور'),
    A('db', 'db', 7, 0, -6, 'پایگاه داده'),
  ],
  links: [L('c1', 'r'), L('c2', 'r'), L('c3', 'r'), L('r', 's'), L('s', 'db')],
  steps: [
    S('درخواست', 'کلاینت تابع get_price(100) را صدا می‌زند، درخواست را می‌فرستد و تا رسیدن جواب معلق می‌ماند (Wait for result).', [
      tag('c1', 'get_price(100)'),
      send('c1>r>s', 'Request', C.blue, { dur: 1.8 }),
      dim('c1'),
    ]),
    S('پردازش در سرور', 'سرور درخواست را می‌گیرد، تابع را اجرا می‌کند و در صورت نیاز از پایگاه داده می‌پرسد.', [
      glow('s', C.amber),
      send('s>db', 'SELECT', C.amber),
      send('db>s', 'row', C.teal, { delay: 1.2 }),
    ]),
    S('پاسخ', 'نتیجه برمی‌گردد (Reply)، کلاینت بیدار می‌شود و اجرای برنامه از همان‌جا ادامه می‌یابد.', [
      send('s>r>c1', 'Reply', C.green, { dur: 1.8 }),
      wake('c1'),
      tag('c1', 'price = 75', '#4be08a'),
      glow('c1', C.green),
    ]),
    S('چند کلاینت، یک سرور', 'همه‌ی کلاینت‌ها با یک سرور حرف می‌زنند. نقش‌ها ثابت‌اند: کلاینت می‌خواهد، سرور می‌دهد.', [
      show('c2', 'c3'),
      send('c2>r>s', 'Request', C.blue, { dur: 1.8 }),
      send('c3>r>s', 'Request', C.blue, { dur: 1.8, delay: 0.4 }),
      meter('s', 0.7, C.amber),
      tag('s', 'صف درخواست‌ها'),
    ], [[0, 14, 20], [-1, 0, 2]]),
    S('وقتی سرور کند شود', 'ارتباط همگام است: هر کلاینت منتظر می‌ماند و منابعش درگیر می‌شود. این ریشه‌ی مشکل مقیاس‌پذیری RPC است.', [
      meter('s', 1, C.red),
      dim('c2'),
      dim('c3'),
      dim('c1'),
      tag('c2', 'منتظر…'),
      tag('c3', 'منتظر…'),
      tag('c1', 'منتظر…'),
    ]),
  ],
  facts: ['کلاینت و سرور نقش ثابت دارند', 'فراخوانی همگام: کلاینت تا رسیدن جواب معلق است', 'یک سرور برای چند کلاینت گلوگاه می‌شود'],
}

const rpc: Lesson = {
  id: 'rpc',
  title: 'مسیر یک RPC',
  ref: 'جلسه ۲ و ۸ — ۲۰ مرحله و شکل Passing Value Parameter',
  blurb: 'فراخوانی get_balance از موبایل بانک تا تابع روی سرور؛ Stubها، Marshalling و شبکه گام‌به‌گام. این ۱۰ گام تصویری، ۲۰ مرحله‌ی جزوه را فشرده می‌کنند.',
  cam: [[0, 15, 15], [0, 0, 0.5]],
  actors: [
    A('mA', 'layer', -8, -0.25, 0, 'ماشین کلاینت', { w: 6.4, d: 8.2, h: 0.2, color: C.blue }),
    A('mB', 'layer', 8, -0.25, 0, 'ماشین سرور', { w: 6.4, d: 8.2, h: 0.2, color: C.amber }),
    A('app', 'client', -8, 0, -2.8, 'برنامه‌ی کلاینت', { scale: 0.7, sub: 'get_balance(acc)' }),
    A('cst', 'stub', -8, 0, 0, 'Client Stub', { color: C.violet }),
    A('cos', 'layer', -8, 0, 2.8, 'OS کلاینت', { w: 4, d: 1.6, h: 0.3, color: C.blue }),
    A('net', 'router', 0, 0, 2.8, 'شبکه'),
    A('sos', 'layer', 8, 0, 2.8, 'OS سرور', { w: 4, d: 1.6, h: 0.3, color: C.amber }),
    A('sst', 'stub', 8, 0, 0, 'Server Stub', { color: C.violet }),
    A('proc', 'server', 8, 0, -2.8, 'تابع واقعی', { scale: 0.7, sub: 'get_balance' }),
  ],
  links: [L('app', 'cst'), L('cst', 'cos'), L('cos', 'net'), L('net', 'sos'), L('sos', 'sst'), L('sst', 'proc')],
  steps: [
    S('فراخوانی مثل تابع محلی', 'برنامه get_balance(acc=125) را صدا می‌زند، انگار تابع در همین ماشین است. برنامه‌نویس هیچ پیام و شبکه‌ای نمی‌بیند.', [
      glow('app', C.blue),
      tag('app', 'get_balance(125)'),
    ], undefined, 'مراحل ۱ تا ۲ از ۲۰'),
    S('Marshalling در Client Stub', 'Stub جای تابع واقعی نشسته است. پارامترها را به قالب مشترک (مثلاً JSON یا بایت) بسته‌بندی می‌کند و پیام می‌سازد.', [
      send('app>cst', 'acc=125', C.blue),
      glow('cst', C.violet),
      tag('cst', 'Marshalling → JSON', '#a78bfa'),
      dim('app'),
      tag('app', 'منتظر نتیجه…'),
    ], undefined, 'مراحل ۳ تا ۵ از ۲۰'),
    S('ارسال از OS کلاینت', 'Stub پیام را به سیستم‌عامل می‌دهد و OS آن را روی شبکه می‌فرستد. فرایند برنامه تا بازگشت پاسخ معلق می‌ماند.', [
      send('cst>cos', 'msg', C.violet),
      glow('cos', C.blue),
      send('cos>net>sos', 'JSON', C.orange, { delay: 1, dur: 2.2 }),
    ], undefined, 'مراحل ۶ تا ۹ از ۲۰'),
    S('رسیدن به OS سرور', 'OS سرور پیام را دریافت می‌کند و بر اساس درگاه و برنامه‌ی هدف، آن را به Server Stub تحویل می‌دهد.', [
      glow('sos', C.amber),
      send('sos>sst', 'msg', C.violet),
      glow('sst', C.violet),
    ], undefined, 'مراحل ۱۰ تا ۱۱ از ۲۰'),
    S('Unmarshalling', 'Server Stub پیام را باز می‌کند و پارامترها را به نوع واقعی تابع برمی‌گرداند. فرمت‌های ناهمسان (مثل Big/Little-Endian) در همین نقطه حل می‌شوند.', [
      tag('sst', 'Unmarshalling', '#a78bfa'),
      ring('sst', C.violet),
    ], undefined, 'مرحله ۱۲ از ۲۰'),
    S('اجرای تابع واقعی', 'Stub تابع را به‌صورت محلی صدا می‌زند. تابع کارش را می‌کند و نتیجه را (مثلاً 500) به Stub برمی‌گرداند.', [
      send('sst>proc', 'acc=125', C.violet),
      glow('proc', C.amber),
      send('proc>sst', 'balance=500', C.green, { delay: 1.2 }),
    ], undefined, 'مراحل ۱۳ تا ۱۴ از ۲۰'),
    S('بسته‌بندی نتیجه', 'Server Stub نتیجه را Marshal می‌کند و برای ارسال به OS سرور می‌دهد.', [
      tag('sst', 'Marshalling نتیجه', '#a78bfa'),
      send('sst>sos', 'reply', C.green),
    ], undefined, 'مراحل ۱۵ تا ۱۶ از ۲۰'),
    S('بازگشت از شبکه', 'پاسخ از شبکه به OS کلاینت می‌رسد و از آن‌جا به Client Stub می‌رود.', [
      send('sos>net>cos', 'reply', C.green, { dur: 2.2 }),
      send('cos>cst', 'reply', C.green, { delay: 2.3 }),
    ], undefined, 'مراحل ۱۷ تا ۱۸ از ۲۰'),
    S('بازگشت به برنامه', 'Client Stub پاسخ را Unmarshal می‌کند و مقدار 500 را مثل بازگشت یک تابع معمولی به برنامه می‌دهد. برنامه بیدار می‌شود.', [
      send('cst>app', 'return 500', C.green),
      wake('app'),
      glow('app', C.green),
      tag('app', 'balance = 500', '#4be08a'),
    ], undefined, 'مراحل ۱۹ تا ۲۰ از ۲۰'),
    S('اگر ماشینی از کار بیفتد', 'برنامه نمی‌تواند خراب بودن را از کند بودن تشخیص دهد. خرابی یک یا هر دو ماشین از مشکلات اصلی RPC کلاسیک (نلسون و بیرل) است.', [
      fail('sos'),
      tag('sos', 'خرابی؟ یا فقط کند؟', '#ff4d5e'),
      send('cos>net>sos', 'retry', C.red, { lostAt: 0.7, dur: 2 }),
    ]),
  ],
  facts: ['Stub = نماینده‌ی تابع در ماشین مقابل', 'Marshalling: تبدیل پارامتر به پیام و برعکس', 'فراخوانی تا رسیدن پاسخ معلق است', 'فضای آدرس دو ماشین جداست'],
}

const corba: Lesson = {
  id: 'corba',
  title: 'CORBA و ORB',
  ref: 'جلسه ۷ — توالی ۶ گامی IDL / Stub / ORB / IIOP / Skeleton',
  blurb: 'فروش (C++) با انبار (Java) از راه یک قرارداد IDL و ORB حرف می‌زند و هیچ‌کدام از زبان دیگری خبر ندارد.',
  cam: [[0, 15, 18], [0, 0, -0.5]],
  actors: [
    A('cl', 'client', -14, 0, 0, 'فروش', { sub: 'C++', scale: 0.8 }),
    A('cst', 'stub', -9, 0, 0, 'Stub', { color: C.violet }),
    A('o1', 'orb', -3.5, 0, 0, 'ORB کلاینت'),
    A('o2', 'orb', 3.5, 0, 0, 'ORB سرور'),
    A('ske', 'stub', 9, 0, 0, 'Skeleton', { color: C.violet }),
    A('sv', 'server', 14, 0, 0, 'انبار', { sub: 'Java', scale: 0.8 }),
    A('ns', 'cloud', 0, 0, -7, 'Naming Service'),
    A('idl', 'file', 0, 0, 7, 'IDL: StockManager', { color: C.amber }),
  ],
  links: [L('cl', 'cst'), L('cst', 'o1'), L('o1', 'o2', C.orange), L('o2', 'ske'), L('ske', 'sv'), L('o1', 'ns', C.teal, true), L('o2', 'ns', C.teal, true), L('idl', 'cst', C.amber, true), L('idl', 'ske', C.amber, true)],
  steps: [
    S('قرارداد IDL', 'رابط شیء یک‌بار به زبان IDL نوشته می‌شود (مستقل از Java و C++). از روی آن Stub برای کلاینت و Skeleton برای سرور ساخته می‌شود.', [
      glow('idl', C.amber),
      tag('idl', 'reduceStock(itemId, count)'),
      send('idl>cst', 'Stub', C.violet, { dur: 1.6 }),
      send('idl>ske', 'Skeleton', C.violet, { dur: 1.6 }),
    ], undefined, 'گام صفر'),
    S('ثبت در Naming Service', 'شیء انبار خود را با یک نام در Naming Service ثبت می‌کند تا کلاینت بدون دانستن آدرس بتواند آن را پیدا کند. این همان شفافیت مکان است.', [
      send('sv>ske>o2>ns', 'register', C.teal, { dur: 2.4 }),
      glow('ns', C.teal),
    ], [[2, 14, 16], [0, 0, -2]], 'گام ۱'),
    S('درخواست روی Stub', 'کلاینت شیء را از Naming Service می‌گیرد و روی Stub صدا می‌زند: StockManager.reduceStock(1234, 5). برای کلاینت یک فراخوانی محلی است.', [
      send('cl>ns', 'lookup', C.teal, { dur: 1.8 }),
      send('ns>cl', 'IOR', C.teal, { dur: 1.8, delay: 1.9 }),
      send('cl>cst', 'reduceStock(1234,5)', C.blue, { delay: 3.9 }),
      glow('cst', C.violet),
    ], undefined, 'گام ۲'),
    S('Marshaling', 'Stub پارامترها را به قالب استاندارد CDR تبدیل می‌کند تا هر زبان و پلتفرمی بتواند آن را بخواند.', [
      tag('cst', 'CDR', '#a78bfa'),
      send('cst>o1', 'CDR bytes', C.violet),
      glow('o1', C.orange),
    ], undefined, 'گام ۳'),
    S('ORB و IIOP', 'ORB کلاینت پیام را روی پروتکل IIOP (قالب استاندارد CORBA روی TCP/IP) به ORB سرور می‌رساند. ORB کار مسیریابی و یافتن شیء را انجام می‌دهد.', [
      send('o1>o2', 'IIOP', C.orange, { shape: 'box', dur: 2 }),
      glow('o2', C.orange),
      tag('o1', 'IIOP — مستقل از زبان', '#ff7a59'),
    ], [[0, 14, 19], [0, 0, 0]], 'گام ۴'),
    S('Skeleton', 'ORB سرور پیام را به Skeleton می‌دهد. Skeleton پارامترها را باز می‌کند و متد واقعی شیء Java را صدا می‌زند.', [
      send('o2>ske', 'msg', C.violet),
      glow('ske', C.violet),
      send('ske>sv', 'reduceStock(1234,5)', C.amber, { delay: 1.1 }),
      glow('sv', C.amber),
    ], [[5, 14, 18], [4, 0, 0]], 'گام ۵'),
    S('بازگشت نتیجه', 'نتیجه همان مسیر را برمی‌گردد: Skeleton ← ORB ← IIOP ← ORB ← Stub ← برنامه‌ی C++.', [
      send('sv>ske>o2>o1>cst>cl', 'OK', C.green, { dur: 4.2 }),
      glow('cl', C.green),
    ], [[0, 15, 18], [0, 0, -0.5]], 'گام ۶'),
  ],
  facts: ['IDL: قرارداد مستقل از زبان', 'ORB: واسطه‌ی یافتن شیء و ارسال فراخوانی', 'IIOP: پروتکل استاندارد ORBها', 'Naming Service: ثبت و یافتن شیء با نام'],
}

const sockets: Lesson = {
  id: 'sockets',
  title: 'سوکت، TCP و UDP',
  ref: 'جلسه ۱ — اتصال‌گرا در برابر بدون‌اتصال، سوکت = IP + Port',
  blurb: 'دست‌دادن سه‌مرحله‌ای TCP، انتقال مطمئن و بستن اتصال، در برابر Datagramهای UDP که ترتیب و رسیدنشان تضمین نیست.',
  cam: [[0, 14, 16], [0, 0, 0]],
  actors: [
    A('cl', 'client', -12, 0, 0, 'کلاینت', { sub: '192.168.1.20', scale: 0.8 }),
    A('cs', 'socket', -7, 0, 0, 'سوکت کلاینت', { color: C.blue }),
    A('r1', 'router', -0.5, 0, -4.5, 'مسیر ۱'),
    A('r2', 'router', -0.5, 0, 4.5, 'مسیر ۲'),
    A('ss', 'socket', 6.5, 0, 0, 'سوکت سرور', { color: C.amber }),
    A('sv', 'server', 11.5, 0, 0, 'سرور', { sub: '192.168.1.50', scale: 0.8 }),
  ],
  links: [L('cl', 'cs'), L('cs', 'r1'), L('cs', 'r2'), L('r1', 'ss'), L('r2', 'ss'), L('ss', 'sv')],
  steps: [
    S('سوکت = IP + Port', 'هر سوکت یک نقطه‌ی پایانی ارتباط است: نشانی IP به‌علاوه‌ی شماره‌ی درگاه. درگاه ۵۴۳۲ مثلاً به پایگاه داده می‌رسد.', [
      glow('cs', C.blue),
      glow('ss', C.amber),
      tag('cs', '192.168.1.20:51234'),
      tag('ss', '192.168.1.50:5432'),
    ], undefined, 'سوکت'),
    S('TCP فاز ۱: SYN', 'اتصال‌گرا یعنی پیش از داده باید اتصال برقرار شود. کلاینت درخواست اتصال می‌فرستد.', [
      send('cs>r1>ss', 'SYN', C.blue, { dur: 2 }),
    ], undefined, '3-Way Handshake'),
    S('TCP فاز ۱: SYN-ACK', 'سرور می‌پذیرد و خودش هم درخواست هماهنگی می‌فرستد.', [
      send('ss>r1>cs', 'SYN-ACK', C.teal, { dur: 2 }),
    ], undefined, '3-Way Handshake'),
    S('TCP فاز ۱: ACK', 'کلاینت تأیید می‌کند. اتصال برقرار شد و هر دو طرف آماده‌اند.', [
      send('cs>r1>ss', 'ACK', C.green, { dur: 2 }),
      tag('cs', 'ESTABLISHED', '#4be08a'),
      tag('ss', 'ESTABLISHED', '#4be08a'),
      ring('cs', C.green),
      ring('ss', C.green),
    ], undefined, '3-Way Handshake'),
    S('TCP فاز ۲: انتقال داده', 'بسته‌ها به ترتیب می‌رسند. بسته‌ی سوم گم می‌شود و چون تأیید نمی‌رسد دوباره فرستاده می‌شود. تضمین رسیدن با هزینه‌ی تأخیر.', [
      send('cs>r1>ss', 'D1', C.blue, { dur: 1.6 }),
      send('cs>r1>ss', 'D2', C.blue, { dur: 1.6, delay: 0.5 }),
      send('cs>r1>ss', 'D3', C.blue, { dur: 1.6, delay: 1, lostAt: 0.5 }),
      send('ss>r1>cs', 'ACK 2', C.green, { dur: 1.6, delay: 2.4 }),
      send('cs>r1>ss', 'D3 (ارسال مجدد)', C.orange, { dur: 1.6, delay: 4.2 }),
    ], undefined, 'انتقال مطمئن'),
    S('TCP فاز ۳: خاتمه', 'اتصال با FIN و تأیید آن بسته می‌شود تا منابع آزاد شوند.', [
      send('cs>r1>ss', 'FIN', C.blue, { dur: 1.6 }),
      send('ss>r1>cs', 'FIN-ACK', C.teal, { dur: 1.6, delay: 1.7 }),
      tag('cs', 'CLOSED', '#7e8da0'),
      tag('ss', 'CLOSED', '#7e8da0'),
    ], undefined, 'خاتمه'),
    S('UDP: بدون Handshake', 'بدون اتصال: هر Datagram مستقل است و مسیر خودش را می‌رود. ترتیب نامعین است و بسته‌ی گم‌شده خبری ندارد (Best-Effort).', [
      untag('cs'),
      untag('ss'),
      send('cs>r1>ss', 'U1', C.violet, { dur: 3 }),
      send('cs>r2>ss', 'U2', C.violet, { dur: 1.3, delay: 0.3 }),
      send('cs>r1>ss', 'U3', C.violet, { dur: 1.6, delay: 0.6, lostAt: 0.55 }),
      tag('ss', 'U2 قبل از U1 رسید؛ U3 گم شد'),
    ], undefined, 'Datagram'),
    S('قطعی مسیر', 'در UDP مسیر پویا تغییر می‌کند و ارتباط ادامه دارد. در TCP قطع مسیر باید دوباره Handshake شود و تأخیر می‌سازد.', [
      fail('r1'),
      send('cs>r2>ss', 'U4', C.violet, { dur: 1.6 }),
      tag('ss', 'مسیر جایگزین: بدون اتصال دوباره'),
    ], undefined, 'Dynamic Routing'),
  ],
  facts: ['مالی و بانکی: TCP', 'IoT، VoIP، DNS و Syslog: UDP', 'TCP: اتصال، ترتیب و اطمینان با سربار بیشتر', 'UDP: سبک و بدون تضمین'],
}

const hohpe: Lesson = {
  id: 'hohpe',
  title: 'چهار الگوی بنیادی',
  ref: 'جلسه ۳ و ۱ — Shared File، Shared DB، RPC، Messaging (Hohpe)',
  blurb: 'چهار راه برای یکپارچه‌سازی دو برنامه و میزان وابستگی (Coupling) هر کدام، کنار هم و روی چهار خط.',
  cam: [[3, 30, 20], [3, 0, 0]],
  actors: [
    A('fa', 'client', -9, 0, -9, 'الگوی ۱: فایل', { scale: 0.6 }),
    A('ff', 'file', 0, 0, -9, 'فایل مشترک', { color: C.amber }),
    A('fb', 'client', 9, 0, -9, 'سیستم ب', { scale: 0.6 }),
    A('g1', 'layer', 15, 0, -9, 'وابستگی', { w: 3, d: 1.4, h: 0.3, color: C.amber }),
    A('da', 'client', -9, 0, -3, 'الگوی ۲: پایگاه مشترک', { scale: 0.6 }),
    A('dd', 'db', 0, 0, -3, 'DB مشترک', { scale: 0.7 }),
    A('db', 'client', 9, 0, -3, 'سیستم ب', { scale: 0.6 }),
    A('g2', 'layer', 15, 0, -3, 'وابستگی', { w: 3, d: 1.4, h: 0.3, color: C.amber }),
    A('ra', 'client', -9, 0, 3, 'الگوی ۳: RPC', { scale: 0.6 }),
    A('rb', 'server', 9, 0, 3, 'سیستم ب', { scale: 0.6 }),
    A('g3', 'layer', 15, 0, 3, 'وابستگی', { w: 3, d: 1.4, h: 0.3, color: C.amber }),
    A('ma', 'client', -9, 0, 9, 'الگوی ۴: پیام‌رسانی', { scale: 0.6 }),
    A('mq', 'queue', 0, 0, 9, 'صف پیام', { scale: 0.7 }),
    A('mb', 'server', 9, 0, 9, 'سیستم ب', { scale: 0.6 }),
    A('g4', 'layer', 15, 0, 9, 'وابستگی', { w: 3, d: 1.4, h: 0.3, color: C.amber }),
  ],
  links: [L('fa', 'ff'), L('ff', 'fb'), L('da', 'dd'), L('dd', 'db'), L('ra', 'rb', C.orange), L('ma', 'mq'), L('mq', 'mb')],
  steps: [
    S('۱. فایل مشترک', 'یک برنامه فایل (CSV، XML، TXT) می‌نویسد و دیگری بعداً می‌خواند. ساده است ولی دسته‌ای و دیرهنگام است و قفل فایل لازم دارد.', [
      send('fa>ff', 'CSV', C.amber, { dur: 1.6 }),
      tag('ff', 'قفل فایل'),
      send('ff>fb', 'خواندن دسته‌ای', C.amber, { dur: 1.8, delay: 2.3 }),
      meter('g1', 0.55, C.amber),
    ], [[3, 16, 14], [3, 0, -9]]),
    S('۲. پایگاه داده‌ی مشترک', 'هر دو برنامه یک پایگاه را می‌خوانند و می‌نویسند. تا وقتی ساختار جدول ثابت است کار می‌کند.', [
      send('da>dd', 'INSERT', C.teal, { dur: 1.6 }),
      send('dd>db', 'SELECT', C.teal, { dur: 1.6, delay: 1.2 }),
      meter('g2', 0.7, C.amber),
    ], [[3, 16, 20], [3, 0, -3]]),
    S('تغییر Schema همه را می‌شکند', 'با ALTER TABLE روی یک ستون، هر برنامه‌ای که آن را می‌شناخت خراب می‌شود. وابستگی به ساختار داده سنگین است.', [
      tag('dd', 'ALTER TABLE'),
      fail('db'),
      fail('da'),
      meter('g2', 0.95, C.red),
    ], [[3, 16, 20], [3, 0, -3]]),
    S('۳. RPC', 'فراخوانی مستقیم تابع. سیستم الف باید نشانی، نام تابع و قالب پارامتر ب را بداند و هم‌زمان با آن بالا باشد (Tight Coupling).', [
      send('ra>rb', 'call()', C.orange, { dur: 1.8 }),
      meter('g3', 0.85, C.red),
      tag('ra', 'منتظر پاسخ…'),
    ], [[3, 16, 26], [3, 0, 3]]),
    S('خرابی در RPC', 'اگر سیستم ب پایین باشد، فراخوانی همان لحظه شکست می‌خورد و الف هم خراب می‌شود.', [
      fail('rb'),
      send('ra>rb', 'call()', C.red, { dur: 1.6, lostAt: 0.75 }),
      fail('ra'),
      meter('g3', 1, C.red),
    ], [[3, 16, 26], [3, 0, 3]]),
    S('۴. پیام‌رسانی ناهمگام', 'الف پیام را در صف می‌گذارد و کارش تمام است. صف پیام را نگه می‌دارد و بعداً تحویل می‌دهد، حتی اگر ب خاموش باشد.', [
      fail('mb'),
      send('ma>mq', 'msg', C.teal, { dur: 1.6 }),
      tag('mq', '۱ پیام ذخیره‌شده'),
      tag('mb', 'خاموش'),
      meter('g4', 0.2, C.teal),
    ], [[3, 16, 32], [3, 0, 9]]),
    S('تحویل تضمین‌شده', 'وقتی ب بالا آمد پیام تحویل می‌شود. دو طرف به هم وابسته نیستند (Loose Coupling).', [
      heal('mb'),
      untag('mb'),
      send('mq>mb', 'تحویل', C.green, { dur: 1.6 }),
      glow('mb', C.green),
      meter('g4', 0.15, C.green),
    ], [[3, 16, 32], [3, 0, 9]]),
    S('جمع‌بندی', 'به ترتیب وابستگی: RPC بیشترین، پایگاه مشترک شکننده، فایل مشترک دیرهنگام و پیام‌رسانی کمترین وابستگی را دارد.', [
      tag('g1', 'دیرهنگام'),
      tag('g2', 'شکننده'),
      tag('g3', 'Tight'),
      tag('g4', 'Loose'),
    ], [[3, 30, 20], [3, 0, 0]]),
  ],
  facts: ['Shared File: قفل فایل و تأخیر', 'Shared DB: تغییر schema همه را می‌شکند', 'RPC: Tight Coupling', 'Messaging: Loose Coupling و تضمین تحویل'],
}

const cascade: Lesson = {
  id: 'cascade',
  title: 'خرابی آبشاری',
  ref: 'جلسه ۲ — چهار دلیل ضعف مقیاس RPC (Thread Exhaustion، Cascading Failure)',
  blurb: 'یک سرویس کند در انتهای زنجیره‌ی RPC همگام، Threadها را یکی‌یکی پر می‌کند و کل سیستم فروش از کار می‌افتد.',
  cam: [[0, 12, 17], [0, 0, 0]],
  actors: [
    A('u', 'person', -12, 0, 0, '۱۰۰۰ کاربر'),
    A('sa', 'client', -6, 0, 0, 'فروش', { scale: 0.75 }),
    A('st', 'server', 0, 0, 0, 'انبار', { scale: 0.8 }),
    A('fi', 'server', 6, 0, 0, 'مالی', { scale: 0.8 }),
    A('sh', 'server', 12, 0, 0, 'ارسال', { scale: 0.8 }),
  ],
  links: [L('u', 'sa'), L('sa', 'st'), L('st', 'fi'), L('fi', 'sh')],
  steps: [
    S('زنجیره‌ی همگام', 'هر فراخوانی فروش، یک Thread در هر سرویس را تا رسیدن پاسخ نگه می‌دارد. در حالت عادی همه‌چیز روان است.', [
      send('u>sa', 'سفارش', C.blue, { dur: 1.4 }),
      send('sa>st>fi>sh', 'RPC', C.orange, { dur: 3, delay: 1.2 }),
      meter('sa', 0.15, C.green),
      meter('st', 0.15, C.green),
      meter('fi', 0.15, C.green),
      meter('sh', 0.15, C.green),
    ]),
    S('ارسال کند می‌شود', 'سرویس ارسال به‌جای چند میلی‌ثانیه، ۲ ثانیه جواب می‌دهد. هر درخواست مدت بیشتری Thread می‌گیرد.', [
      meter('sh', 0.7, C.amber),
      glow('sh', C.amber),
      tag('sh', 'کند: ۲ ثانیه'),
    ]),
    S('Threadهای مالی پر می‌شوند', 'مالی منتظر ارسال است و Thread آزاد ندارد. Thread per Request با درخواست‌های هم‌زمان زیاد تمام می‌شود.', [
      send('fi>sh', 'wait', C.amber, { dur: 1.6 }),
      send('fi>sh', 'wait', C.amber, { dur: 1.6, delay: 0.3 }),
      send('fi>sh', 'wait', C.amber, { dur: 1.6, delay: 0.6 }),
      meter('fi', 1, C.red),
      tag('fi', 'Thread Pool پر'),
      glow('fi', C.red),
    ]),
    S('انبار هم گیر می‌کند', 'انبار منتظر مالی است و خودش هم Thread آزاد ندارد. خرابی به عقب پخش می‌شود.', [
      send('st>fi', 'wait', C.amber, { dur: 1.6, lostAt: 0.8 }),
      meter('st', 1, C.red),
      tag('st', 'Thread Pool پر'),
      glow('st', C.red),
    ]),
    S('فروش از کار می‌افتد', 'در نهایت سرویس فروش هم پر می‌شود و درخواست هزار کاربر رد می‌شود، با اینکه خودش سالم بود. این همان Cascading Failure است.', [
      send('u>sa', 'سفارش', C.blue, { dur: 1.4, lostAt: 0.85 }),
      send('u>sa', 'سفارش', C.blue, { dur: 1.4, delay: 0.3, lostAt: 0.85 }),
      send('u>sa', 'سفارش', C.blue, { dur: 1.4, delay: 0.6, lostAt: 0.85 }),
      meter('sa', 1, C.red),
      fail('sa'),
      tag('u', 'سفارش‌ها رد می‌شوند'),
    ]),
    S('Timeout و Circuit Breaker', 'با Timeout کوتاه و Circuit Breaker، انبار به‌جای انتظار سریع شکست می‌خورد (fail-fast) و Threadها آزاد می‌شوند. خرابی ارسال مهار می‌شود.', [
      heal('sa'),
      meter('sa', 0.2, C.green),
      meter('st', 0.25, C.green),
      meter('fi', 0.35, C.amber),
      tag('st', 'Circuit Breaker: OPEN', '#4be08a'),
      untag('u'),
      send('sa>st', 'req', C.blue, { dur: 1.4 }),
      send('st>sa', 'fail-fast', C.amber, { dur: 1.2, delay: 1.5 }),
    ]),
  ],
  facts: ['Thread per Request با ۱۰۰۰ کاربر و ۲ ثانیه تأخیر تمام می‌شود', 'راه‌حل: Timeout و Circuit Breaker', 'راه‌حل بنیادی: پیام‌رسانی ناهمگام با صف'],
}

const levels: Lesson = {
  id: 'levels',
  title: 'چهار سطح یکپارچه‌سازی',
  ref: 'جلسه ۳ — UI، Data، Method، Process',
  blurb: 'یکپارچه‌سازی را می‌شود در چهار لایه انجام داد؛ هر چه بالاتر برویم به فرایند کسب‌وکار نزدیک‌تر و از جزئیات فنی دورتر می‌شویم.',
  cam: [[18, 17, 21], [0, 6, 0]],
  actors: [
    A('sl1', 'layer', 0, 0, 0, 'سطح ۱: رابط کاربری (UI)', { w: 14, d: 5.5, h: 0.3, color: C.blue }),
    A('sl2', 'layer', 0, 4, 0, 'سطح ۲: داده (Data)', { w: 14, d: 5.5, h: 0.3, color: C.teal }),
    A('sl3', 'layer', 0, 8, 0, 'سطح ۳: متد (Method)', { w: 14, d: 5.5, h: 0.3, color: C.amber }),
    A('sl4', 'layer', 0, 12, 0, 'سطح ۴: فرایند (Process)', { w: 14, d: 5.5, h: 0.3, color: C.violet }),
    A('u1', 'client', -4.5, 0.3, 0, 'پورتال', { scale: 0.6 }),
    A('u2', 'client', 4.5, 0.3, 0, 'برنامه‌ی قدیمی', { scale: 0.6 }),
    A('d1', 'db', -4.5, 4.3, 0, 'DB فروش', { scale: 0.55 }),
    A('d2', 'db', 4.5, 4.3, 0, 'انبار داده', { scale: 0.55 }),
    A('m1', 'server', -4.5, 8.3, 0, 'سرویس الف', { scale: 0.55 }),
    A('m2', 'server', 4.5, 8.3, 0, 'سرویس ب', { scale: 0.55 }),
    A('p1', 'orb', 0, 12.3, 0, 'BPM / Orchestrator', { scale: 0.8 }),
  ],
  links: [L('u1', 'u2'), L('d1', 'd2'), L('m1', 'm2'), L('p1', 'm1', C.violet, true), L('p1', 'm2', C.violet, true)],
  steps: [
    S('سطح ۱: رابط کاربری', 'Portal و Portlet چند برنامه را در یک صفحه کنار هم می‌گذارند، SSO ورود یک‌باره می‌دهد. وقتی برنامه API ندارد، Screen Scraping (RPA) از روی صفحه می‌خواند؛ شکننده است و آخرین راه.', [
      glow('sl1', C.blue),
      send('u2>u1', 'Screen Scraping', C.blue, { dur: 2 }),
      tag('u1', 'Portal · SSO'),
      tag('u2', 'شکننده', '#ff4d5e'),
    ], undefined, 'iFrame، Portlet، RPA'),
    S('سطح ۲: داده', 'ETL، Replication و CDC داده را بین پایگاه‌ها منتقل می‌کنند و انبار داده یک منبع حقیقت واحد می‌سازد. خطر: دور زدن قوانین کسب‌وکار برنامه.', [
      glow('sl2', C.teal),
      send('d1>d2', 'ETL / CDC', C.teal, { dur: 2 }),
      tag('d2', 'Single Source of Truth'),
      tag('d1', 'دور زدن Business Logic', '#ffb020'),
    ], undefined, 'ETL، DWH'),
    S('سطح ۳: متد', 'برنامه‌ها قابلیت‌هایشان را با API و فراخوانی (REST، SOAP، gRPC، RPC) در اختیار هم می‌گذارند. ESB وسط می‌ایستد.', [
      glow('sl3', C.amber),
      send('m1>m2', 'API / RPC', C.amber, { dur: 2 }),
      tag('m1', 'REST · SOAP · gRPC'),
    ], undefined, 'API، ESB'),
    S('سطح ۴: فرایند', 'موتور BPM با BPMN یا BPEL کل جریان کسب‌وکار را هماهنگ می‌کند (Orchestration). تراکنش‌های طولانی با Saga و جبران مدیریت می‌شوند.', [
      glow('sl4', C.violet),
      send('p1>m1', 'Orchestration', C.violet, { dur: 1.8 }),
      send('p1>m2', 'Orchestration', C.violet, { dur: 1.8, delay: 0.4 }),
      tag('p1', 'Saga · BPMN'),
    ], undefined, 'BPMN، Saga'),
    S('دید سرتاسری', 'برای دیدن کل فرایند، از رأس تا رابط کاربری یک مسیر کامل دیده می‌شود (End-to-End Visibility).', [
      send('p1>m1>d1>u1', 'E2E', C.white, { dur: 3.4 }),
    ]),
  ],
  facts: ['UI: Portal، SSO، Mashup، Screen Scraping', 'Data: ETL، Replication، CDC، DWH', 'Method: API، RPC، ESB', 'Process: BPM، Orchestration، Saga'],
}

const hospital: Lesson = {
  id: 'hospital',
  title: 'جزیره‌ها و E2E',
  ref: 'جلسه ۳ — بیمارستان چهار جزیره‌ای در برابر ارتباط سرتاسری',
  blurb: 'چهار بخش بیمارستان هرکدام سیستم جدایی دارند و بیمار مجبور است پیام‌رسان باشد. با EAI یک ثبت برای همه کافی است.',
  cam: [[0, 22, 15], [0, 0, 0]],
  actors: [
    A('rec', 'building', -8, 0, -5, 'پذیرش', { color: C.blue }),
    A('lab', 'building', 8, 0, -5, 'آزمایشگاه', { color: C.teal }),
    A('fin', 'building', -8, 0, 5, 'مالی', { color: C.amber }),
    A('pha', 'building', 8, 0, 5, 'داروخانه', { color: C.violet }),
    A('pat', 'person', 0, 0, -10, 'بیمار'),
    A('hub', 'orb', 0, 0, 0, 'میان‌افزار EAI', { hidden: true, scale: 1.2 }),
  ],
  links: [L('hub', 'rec', C.orange), L('hub', 'lab', C.orange), L('hub', 'fin', C.orange), L('hub', 'pha', C.orange)],
  steps: [
    S('چهار جزیره', 'پذیرش، آزمایشگاه، مالی و داروخانه هرکدام نرم‌افزار و پایگاه داده‌ی خودشان را دارند و با هم حرف نمی‌زنند.', [
      tag('rec', 'DB جدا'),
      tag('lab', 'DB جدا'),
      tag('fin', 'DB جدا'),
      tag('pha', 'DB جدا'),
    ]),
    S('بیمار پیام‌رسان است', 'برای انتقال اطلاعات، بیمار با کاغذ از بخشی به بخش دیگر می‌رود و هر بار اطلاعات دوباره وارد می‌شود.', [
      send('rec>pat>lab', 'کاغذ', C.white, { dur: 3 }),
      send('lab>pat>pha', 'کاغذ', C.white, { dur: 3, delay: 3.2 }),
      tag('lab', 'ورود دوباره‌ی اطلاعات', '#ffb020'),
    ]),
    S('خطا و تأخیر', 'اطلاعات جاافتاده یا ناسازگار می‌شود: نام تکراری، نتیجه‌ی آزمایش دیررس و فاکتور اشتباه.', [
      fail('lab'),
      tag('lab', 'نام ناسازگار', '#ff4d5e'),
      tag('fin', 'فاکتور دیرهنگام', '#ff4d5e'),
      fail('fin'),
    ]),
    S('میان‌افزار E2E', 'یک لایه‌ی یکپارچه‌سازی بین همه‌ی سیستم‌ها قرار می‌گیرد، بدون اینکه هرکدام را از نو بنویسیم.', [
      ...show('hub'),
      heal('lab'),
      heal('fin'),
      untag('lab'),
      untag('fin'),
      untag('rec'),
      untag('pha'),
      ring('hub', C.orange),
    ]),
    S('یک ثبت، همه‌جا', 'پذیرش بیمار را یک‌بار ثبت می‌کند و میان‌افزار آن را برای همه‌ی بخش‌ها پخش می‌کند.', [
      send('rec>hub', 'ثبت بیمار', C.blue, { dur: 1.4 }),
      send('hub>lab', 'بیمار', C.green, { dur: 1.4, delay: 1.4 }),
      send('hub>pha', 'بیمار', C.green, { dur: 1.4, delay: 1.4 }),
      send('hub>fin', 'بیمار', C.green, { dur: 1.4, delay: 1.4 }),
      tag('hub', 'Single Source'),
    ]),
  ],
  facts: ['EAI: ارتباط End-to-End بین سیستم‌های ناهمگن', 'بدون بازنویسی سیستم‌های موجود', 'میان‌افزار از جزیره‌ها شبکه می‌سازد'],
}

const lpc: Lesson = {
  id: 'lpc',
  title: 'LPC، Door و RPC',
  ref: 'جلسه ۲ و ۸ — Local، Controlled Remote (Door) و Remote',
  blurb: 'سه شکل فراخوانی: داخل یک فرایند، بین دو فرایند یک ماشین، و بین دو ماشین. هرچه دورتر، کندتر و خطاخیزتر.',
  cam: [[2, 20, 16], [1, 0, 0]],
  actors: [
    A('m1', 'layer', 0, -0.25, -7, 'LPC: فراخوانی محلی', { w: 9, d: 4, h: 0.2, color: C.green }),
    A('c1', 'client', -2.5, 0, -7, 'فراخوان', { scale: 0.55 }),
    A('f1', 'server', 2.5, 0, -7, 'add(a, b)', { scale: 0.55 }),
    A('g1', 'layer', 12, 0, -7, 'تأخیر', { w: 3, d: 1.4, h: 0.3, color: C.green }),
    A('m2', 'layer', 0, -0.25, 0, 'Door: فراخوانی کنترل‌شده', { w: 12, d: 4, h: 0.2, color: C.amber }),
    A('p1', 'client', -4, 0, 0, 'فرایند ۱', { scale: 0.55 }),
    A('dr', 'door', 0, 0, 0, 'door_call()'),
    A('p2', 'server', 4, 0, 0, 'فرایند ۲', { scale: 0.55 }),
    A('g2', 'layer', 12, 0, 0, 'تأخیر', { w: 3, d: 1.4, h: 0.3, color: C.amber }),
    A('mA', 'layer', -7, -0.25, 7, 'ماشین ۱', { w: 4.5, d: 4, h: 0.2, color: C.blue }),
    A('mB', 'layer', 7, -0.25, 7, 'ماشین ۲', { w: 4.5, d: 4, h: 0.2, color: C.orange }),
    A('c3', 'client', -7, 0, 7, 'کلاینت', { scale: 0.55 }),
    A('r3', 'router', 0, 0, 7, 'شبکه'),
    A('s3', 'server', 7, 0, 7, 'سرور', { scale: 0.55 }),
    A('g3', 'layer', 12, 0, 7, 'تأخیر', { w: 3, d: 1.4, h: 0.3, color: C.orange }),
  ],
  links: [L('c1', 'f1'), L('p1', 'dr'), L('dr', 'p2'), L('c3', 'r3'), L('r3', 's3')],
  steps: [
    S('LPC: داخل یک فرایند', 'تابع محلی add(2, 3) در همان فضای آدرس صدا زده می‌شود. پارامتر با پشته منتقل می‌شود و شبکه‌ای در کار نیست. سریع‌ترین حالت.', [
      send('c1>f1', 'add(2,3)', C.green, { dur: 1 }),
      send('f1>c1', '5', C.green, { dur: 1, delay: 1.1 }),
      meter('g1', 0.08, C.green),
      tag('g1', 'سریع'),
    ], [[1, 17, 15], [1, 0, -7]]),
    S('Door: بین دو فرایند', 'در Solaris، door_call() فرایند اول را به یک تابع در فرایند دوم روی همان ماشین وصل می‌کند (IPC). فضای آدرس جداست ولی شبکه ندارد.', [
      send('p1>dr>p2', 'door_call()', C.amber, { dur: 1.8 }),
      send('p2>dr>p1', 'result', C.amber, { dur: 1.8, delay: 1.9 }),
      meter('g2', 0.35, C.amber),
      tag('g2', 'متوسط'),
    ], [[1, 17, 22], [1, 0, 0]]),
    S('RPC: بین دو ماشین', 'پارامتر باید در پیام بسته‌بندی و از شبکه رد شود. کند است و خطای شبکه و خرابی ماشین هم دارد.', [
      send('c3>r3>s3', 'call', C.orange, { dur: 2.6 }),
      send('s3>r3>c3', 'reply', C.orange, { dur: 2.6, delay: 2.7 }),
      meter('g3', 1, C.orange),
      tag('g3', 'کند'),
    ], [[1, 17, 29], [1, 0, 7]]),
    S('خطای شبکه فقط در RPC', 'LPC و Door هرگز بسته‌ی شبکه را گم نمی‌کنند. فقط RPC باید با قطع و تأخیر شبکه کنار بیاید.', [
      fail('r3'),
      send('c3>r3>s3', 'call', C.red, { dur: 2.2, lostAt: 0.5 }),
      tag('r3', 'احتمال خطای شبکه', '#ff4d5e'),
    ], [[1, 26, 22], [1, 0, 0]]),
  ],
  facts: ['LPC: همان فرایند، بدون شبکه، سریع‌ترین', 'Door: IPC روی همان ماشین (door_call)', 'RPC: شبکه، کندتر، خطاخیز'],
}

const saga: Lesson = {
  id: 'saga',
  title: 'Saga و جبران',
  ref: 'جلسه ۳ — Saga، Compensating Transaction و مثال لپ‌تاپ ۵ سیستم',
  blurb: 'تراکنش طولانی بین ۵ سیستم؛ وقتی گام دوم شکست بخورد، گام‌های انجام‌شده با تراکنش‌های جبرانی برمی‌گردند.',
  cam: [[0, 15, 17], [0, 0, -1]],
  actors: [
    A('ec', 'client', -13, 0, 3, 'فروشگاه', { scale: 0.75 }),
    A('pay', 'server', -6.5, 0, 3, 'پرداخت', { scale: 0.75 }),
    A('wm', 'building', 0, 0, 3, 'انبار WMS', { color: C.amber, scale: 0.8 }),
    A('erp', 'db', 6.5, 0, 3, 'ERP مالی', { scale: 0.7 }),
    A('lg', 'cloud', 13, 0, 3, 'ارسال'),
    A('or', 'orb', 0, 0, -6, 'Saga Orchestrator'),
  ],
  links: [L('ec', 'pay'), L('pay', 'wm'), L('wm', 'erp'), L('erp', 'lg'), L('or', 'ec', C.violet, true), L('or', 'pay', C.violet, true), L('or', 'wm', C.violet, true), L('or', 'erp', C.violet, true), L('or', 'lg', C.violet, true)],
  steps: [
    S('سفارش لپ‌تاپ', 'مشتری سفارش می‌دهد. کار در پنج سیستم مستقل (فروشگاه، پرداخت، انبار، مالی و ارسال) و در چند دقیقه یا ساعت انجام می‌شود، بنابراین تراکنش بلندمدت است.', [
      send('ec>or', 'order', C.blue, { dur: 1.8 }),
      glow('or', C.violet),
      tag('or', 'Saga شروع شد'),
    ]),
    S('گام ۱: پرداخت', 'درگاه پرداخت مبلغ را برمی‌دارد و تراکنش آن قطعی می‌شود.', [
      send('or>pay', 'charge', C.green, { dur: 1.8 }),
      glow('pay', C.green),
      tag('pay', 'پرداخت شد', '#4be08a'),
    ]),
    S('گام ۲: انبار شکست می‌خورد', 'کالا در انبار آسیب‌دیده است و رزرو انجام نمی‌شود. حالا پرداخت انجام‌شده است و نمی‌شود آن را مثل تراکنش پایگاه داده Rollback کرد.', [
      send('or>wm', 'reserve', C.amber, { dur: 2.2 }),
      fail('wm'),
      tag('wm', 'کالا آسیب‌دیده', '#ff4d5e'),
    ]),
    S('جبران ۱: برگشت پول', 'Orchestrator تراکنش جبرانی گام‌های انجام‌شده را به‌ترتیب معکوس اجرا می‌کند. اول پول برگردانده می‌شود.', [
      send('or>pay', 'refund', C.red, { dur: 1.8 }),
      glow('pay', C.red),
      tag('pay', 'پول برگشت', '#ffb020'),
    ]),
    S('جبران ۲: ابطال فاکتور', 'فاکتور صادرشده در سیستم مالی باطل می‌شود.', [
      send('or>erp', 'cancel invoice', C.red, { dur: 2 }),
      glow('erp', C.red),
      tag('erp', 'فاکتور باطل', '#ffb020'),
    ]),
    S('جبران ۳: پیامک', 'به مشتری پیامک می‌رود. سامانه در وضعیت سازگار است (Eventual Consistency) و هیچ‌چیز نصفه نمانده.', [
      send('or>ec', 'SMS', C.teal, { dur: 1.8 }),
      glow('ec', C.teal),
      tag('or', 'سازگار شد', '#4be08a'),
      glow('or', C.green),
    ]),
  ],
  facts: ['Saga: دنباله‌ی تراکنش‌های محلی', 'برای هر گام یک تراکنش جبرانی', 'جبران به ترتیب معکوس اجرا می‌شود'],
}

export const LESSONS: Lesson[] = [cs, rpc, corba, sockets, hohpe, cascade, levels, hospital, lpc, saga]

export function lessonById(id: string): Lesson {
  return LESSONS.find((l) => l.id === id) ?? LESSONS[0]
}
