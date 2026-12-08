import { lookup, resolve, typeName, type Field, type IdlType, type Symbols } from './ast'

export interface Seg {
  offset: number
  len: number
  label: string
  type: string
  value: string
  pad?: boolean
}

export interface Encoded {
  bytes: Uint8Array
  segs: Seg[]
}

const enc = new TextEncoder()
const dec = new TextDecoder()

const SIZES: Record<string, number> = { short: 2, long: 4, longlong: 8, float: 4, double: 8, boolean: 1, char: 1, octet: 1 }

class Writer {
  bytes: number[] = []
  segs: Seg[] = []

  align(n: number) {
    const pad = (n - (this.bytes.length % n)) % n
    if (pad) {
      this.segs.push({ offset: this.bytes.length, len: pad, label: 'pad', type: 'alignment', value: `${pad}`, pad: true })
      for (let i = 0; i < pad; i++) this.bytes.push(0)
    }
  }

  put(raw: number[], label: string, type: string, value: string) {
    this.segs.push({ offset: this.bytes.length, len: raw.length, label, type, value })
    this.bytes.push(...raw)
  }
}

function num(v: unknown, path: string, t: string): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v)
  throw new Error(`مقدار «${path}» باید عدد باشد (${t})`)
}

function int(v: unknown, path: string, t: string, lo: number, hi: number): number {
  const n = num(v, path, t)
  if (!Number.isInteger(n) || n < lo || n > hi) throw new Error(`مقدار «${path}» باید عدد صحیح بین ${lo} و ${hi} باشد (${t})`)
  return n
}

function big(v: unknown, path: string): bigint {
  try {
    if (typeof v === 'bigint') return v
    if (typeof v === 'number' && Number.isInteger(v)) return BigInt(v)
    if (typeof v === 'string' && /^-?\d+$/.test(v.trim())) return BigInt(v.trim())
  } catch {
    throw new Error(`مقدار «${path}» باید عدد صحیح باشد (long long)`)
  }
  throw new Error(`مقدار «${path}» باید عدد صحیح باشد (long long)`)
}

function writeVal(w: Writer, t0: IdlType, v: unknown, path: string, sym: Symbols) {
  const t = resolve(t0, sym)
  const tn = typeName(t0)
  if (t.k === 'prim') {
    const dv = new DataView(new ArrayBuffer(8))
    switch (t.name) {
      case 'short': {
        const n = int(v, path, tn, -32768, 32767)
        w.align(2)
        dv.setInt16(0, n)
        w.put([...new Uint8Array(dv.buffer, 0, 2)], path, tn, String(n))
        return
      }
      case 'long': {
        const n = int(v, path, tn, -2147483648, 2147483647)
        w.align(4)
        dv.setInt32(0, n)
        w.put([...new Uint8Array(dv.buffer, 0, 4)], path, tn, String(n))
        return
      }
      case 'longlong': {
        const n = big(v, path)
        w.align(8)
        dv.setBigInt64(0, BigInt.asIntN(64, n))
        w.put([...new Uint8Array(dv.buffer, 0, 8)], path, tn, n.toString())
        return
      }
      case 'float': {
        const n = num(v, path, tn)
        w.align(4)
        dv.setFloat32(0, n)
        w.put([...new Uint8Array(dv.buffer, 0, 4)], path, tn, String(n))
        return
      }
      case 'double': {
        const n = num(v, path, tn)
        w.align(8)
        dv.setFloat64(0, n)
        w.put([...new Uint8Array(dv.buffer, 0, 8)], path, tn, String(n))
        return
      }
      case 'boolean': {
        if (typeof v !== 'boolean') throw new Error(`مقدار «${path}» باید true یا false باشد`)
        w.put([v ? 1 : 0], path, tn, String(v))
        return
      }
      case 'octet': {
        const n = int(v, path, tn, 0, 255)
        w.put([n], path, tn, String(n))
        return
      }
      case 'char': {
        if (typeof v !== 'string' || v.length !== 1 || v.charCodeAt(0) > 255) throw new Error(`مقدار «${path}» باید یک نویسه‌ی لاتین باشد`)
        w.put([v.charCodeAt(0)], path, tn, JSON.stringify(v))
        return
      }
      case 'string': {
        if (typeof v !== 'string') throw new Error(`مقدار «${path}» باید رشته باشد`)
        const raw = [...enc.encode(v), 0]
        w.align(4)
        const dv4 = new DataView(new ArrayBuffer(4))
        dv4.setUint32(0, raw.length)
        w.put([...new Uint8Array(dv4.buffer)], `${path}.length`, 'ulong', String(raw.length))
        w.put(raw, path, tn, JSON.stringify(v))
        return
      }
      default:
        throw new Error(`نوع void مقدار ندارد (${path})`)
    }
  }
  if (t.k === 'seq') {
    if (!Array.isArray(v)) throw new Error(`مقدار «${path}» باید آرایه باشد`)
    w.align(4)
    const dv4 = new DataView(new ArrayBuffer(4))
    dv4.setUint32(0, v.length)
    w.put([...new Uint8Array(dv4.buffer)], `${path}.length`, 'ulong', String(v.length))
    v.forEach((x, i) => writeVal(w, t.of, x, `${path}[${i}]`, sym))
    return
  }
  const d = lookup(sym, t.name)
  if (!d) throw new Error(`نوع «${t.name}» تعریف نشده است`)
  if (d.kind === 'enum') {
    const idx = typeof v === 'number' ? v : d.values.indexOf(String(v))
    if (!Number.isInteger(idx) || idx < 0 || idx >= d.values.length) throw new Error(`مقدار «${path}» باید یکی از ${d.values.join('، ')} باشد`)
    w.align(4)
    const dv4 = new DataView(new ArrayBuffer(4))
    dv4.setUint32(0, idx)
    w.put([...new Uint8Array(dv4.buffer)], path, t.name, `${d.values[idx]}(${idx})`)
    return
  }
  if (d.kind === 'struct' || d.kind === 'exception') {
    if (typeof v !== 'object' || v === null) throw new Error(`مقدار «${path}» باید شیء ${d.name} باشد`)
    for (const m of d.members) writeVal(w, m.type, (v as Record<string, unknown>)[m.name], `${path}.${m.name}`, sym)
    return
  }
  throw new Error(`نوع «${t.name}» قابل ارسال نیست`)
}

export function encode(fields: Field[], values: Record<string, unknown>, sym: Symbols): Encoded {
  const w = new Writer()
  for (const f of fields) writeVal(w, f.type, values[f.name], f.name, sym)
  return { bytes: Uint8Array.from(w.bytes), segs: w.segs }
}

class Reader {
  o = 0
  dv: DataView
  constructor(public b: Uint8Array) {
    this.dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
  }
  align(n: number) {
    this.o += (n - (this.o % n)) % n
  }
  need(n: number, what: string) {
    if (this.o + n > this.b.length) throw new Error(`داده‌ی ناقص است؛ برای «${what}» ${n} بایت لازم بود ولی فقط ${Math.max(0, this.b.length - this.o)} بایت مانده`)
  }
}

function readVal(r: Reader, t0: IdlType, path: string, sym: Symbols): unknown {
  const t = resolve(t0, sym)
  if (t.k === 'prim') {
    switch (t.name) {
      case 'short':
        r.align(2)
        r.need(2, path)
        r.o += 2
        return r.dv.getInt16(r.o - 2)
      case 'long':
        r.align(4)
        r.need(4, path)
        r.o += 4
        return r.dv.getInt32(r.o - 4)
      case 'longlong': {
        r.align(8)
        r.need(8, path)
        r.o += 8
        const n = r.dv.getBigInt64(r.o - 8)
        return n >= BigInt(Number.MIN_SAFE_INTEGER) && n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : n
      }
      case 'float':
        r.align(4)
        r.need(4, path)
        r.o += 4
        return r.dv.getFloat32(r.o - 4)
      case 'double':
        r.align(8)
        r.need(8, path)
        r.o += 8
        return r.dv.getFloat64(r.o - 8)
      case 'boolean':
        r.need(1, path)
        r.o += 1
        return r.b[r.o - 1] !== 0
      case 'octet':
        r.need(1, path)
        r.o += 1
        return r.b[r.o - 1]
      case 'char':
        r.need(1, path)
        r.o += 1
        return String.fromCharCode(r.b[r.o - 1])
      case 'string': {
        r.align(4)
        r.need(4, `${path}.length`)
        const n = r.dv.getUint32(r.o)
        r.o += 4
        if (n < 1) throw new Error(`طول رشته‌ی «${path}» نامعتبر است`)
        r.need(n, path)
        const s = dec.decode(r.b.subarray(r.o, r.o + n - 1))
        if (r.b[r.o + n - 1] !== 0) throw new Error(`رشته‌ی «${path}» با صفر پایان نمی‌یابد`)
        r.o += n
        return s
      }
      default:
        throw new Error('void مقدار ندارد')
    }
  }
  if (t.k === 'seq') {
    r.align(4)
    r.need(4, `${path}.length`)
    const n = r.dv.getUint32(r.o)
    r.o += 4
    if (n > r.b.length) throw new Error(`تعداد عناصر «${path}» از اندازه‌ی داده بیشتر است`)
    const out: unknown[] = []
    for (let i = 0; i < n; i++) out.push(readVal(r, t.of, `${path}[${i}]`, sym))
    return out
  }
  const d = lookup(sym, t.name)
  if (!d) throw new Error(`نوع «${t.name}» تعریف نشده است`)
  if (d.kind === 'enum') {
    r.align(4)
    r.need(4, path)
    const i = r.dv.getUint32(r.o)
    r.o += 4
    if (i >= d.values.length) throw new Error(`مقدار enum «${path}» خارج از بازه است`)
    return d.values[i]
  }
  if (d.kind === 'struct' || d.kind === 'exception') {
    const o: Record<string, unknown> = {}
    for (const m of d.members) o[m.name] = readVal(r, m.type, `${path}.${m.name}`, sym)
    return o
  }
  throw new Error(`نوع «${t.name}» قابل خواندن نیست`)
}

export function decode(bytes: Uint8Array, fields: Field[], sym: Symbols): Record<string, unknown> {
  const r = new Reader(bytes)
  const out: Record<string, unknown> = {}
  for (const f of fields) out[f.name] = readVal(r, f.type, f.name, sym)
  return out
}

export function toHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(' ')
}

export function defaultValue(t0: IdlType, sym: Symbols): unknown {
  const t = resolve(t0, sym)
  if (t.k === 'prim') {
    if (t.name === 'boolean') return false
    if (t.name === 'string') return ''
    if (t.name === 'char') return 'A'
    return 0
  }
  if (t.k === 'seq') return []
  const d = lookup(sym, t.name)
  if (!d) return null
  if (d.kind === 'enum') return d.values[0]
  if (d.kind === 'struct' || d.kind === 'exception') {
    const o: Record<string, unknown> = {}
    for (const m of d.members) o[m.name] = defaultValue(m.type, sym)
    return o
  }
  return null
}

export function sampleValue(t0: IdlType, sym: Symbols, name = '', depth = 0): unknown {
  const t = resolve(t0, sym)
  if (t.k === 'prim') {
    switch (t.name) {
      case 'boolean':
        return true
      case 'string':
        return /sku/i.test(name) ? 'A-1024' : /name/i.test(name) ? 'Sara' : /pan/i.test(name) ? '6037997700112233' : /pin/i.test(name) ? '1234' : /flight/i.test(name) ? 'IR721' : 'ok'
      case 'char':
        return 'X'
      case 'double':
      case 'float':
        return 125.5
      case 'short':
        return 29
      case 'octet':
        return 7
      default:
        return /qty/i.test(name) ? 5 : 42
    }
  }
  if (t.k === 'seq') return depth > 2 ? [] : [sampleValue(t.of, sym, name, depth + 1), sampleValue(t.of, sym, name, depth + 1)].slice(0, 2)
  const d = lookup(sym, t.name)
  if (!d) return null
  if (d.kind === 'enum') return d.values[Math.min(1, d.values.length - 1)]
  if (d.kind === 'struct' || d.kind === 'exception') {
    const o: Record<string, unknown> = {}
    for (const m of d.members) o[m.name] = sampleValue(m.type, sym, m.name, depth + 1)
    return o
  }
  return null
}

export function sizeOfPrim(name: string): number {
  return SIZES[name] ?? 0
}
