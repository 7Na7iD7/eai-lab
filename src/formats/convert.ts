import type { Fmt, Payload } from '../engine/types'
import { el, elements, esc, find, findAll, localName, parseXml, serializeXml, textOf, type XmlNode } from './xml'

export const FMT_LABEL: Record<Fmt, string> = {
  json: 'JSON',
  xml: 'XML',
  soap: 'SOAP 1.1',
  fixed: 'Fixed-width (COBOL)',
  csv: 'CSV',
}

export const FORMATS: Fmt[] = ['json', 'xml', 'soap', 'fixed', 'csv']

export interface CopyField {
  name: string
  pic: 'X' | '9'
  len: number
  align: 'L' | 'R'
  pad: ' ' | '0'
  dec?: number
}

export const MAX_ITEMS = 4

export const COPYBOOK: CopyField[] = [
  { name: 'ORDER-ID', pic: 'X', len: 10, align: 'L', pad: ' ' },
  { name: 'CUSTOMER', pic: 'X', len: 24, align: 'L', pad: ' ' },
  { name: 'AMOUNT', pic: '9', len: 12, align: 'R', pad: '0', dec: 2 },
  { name: 'REGION', pic: 'X', len: 4, align: 'L', pad: ' ' },
  { name: 'TYPE', pic: 'X', len: 8, align: 'L', pad: ' ' },
  { name: 'VIP-FLAG', pic: 'X', len: 1, align: 'L', pad: ' ' },
  { name: 'BAD-FLAG', pic: 'X', len: 1, align: 'L', pad: ' ' },
  { name: 'ITEM-COUNT', pic: '9', len: 2, align: 'R', pad: '0' },
]

export function expandCopybook(): CopyField[] {
  const out = [...COPYBOOK]
  for (let i = 1; i <= MAX_ITEMS; i++) {
    out.push({ name: `ITEM-SKU-${i}`, pic: 'X', len: 8, align: 'L', pad: ' ' })
    out.push({ name: `ITEM-QTY-${i}`, pic: '9', len: 4, align: 'R', pad: '0' })
  }
  return out
}

export function recordLength(): number {
  return expandCopybook().reduce((a, f) => a + f.len, 0)
}

export function picOf(f: CopyField): string {
  if (f.pic === 'X') return `PIC X(${f.len})`
  return f.dec ? `PIC 9(${f.len - f.dec})V9(${f.dec})` : `PIC 9(${f.len})`
}

export function normalize(p: Payload): Payload {
  return {
    orderId: String(p.orderId),
    customer: String(p.customer),
    amount: Number(p.amount),
    region: String(p.region),
    type: String(p.type),
    items: (p.items ?? []).map((i) => ({ sku: String(i.sku), qty: Number(i.qty) })),
    vip: !!p.vip,
    bad: !!p.bad,
  }
}

export type Parsed = { ok: true; payload: Payload } | { ok: false; error: string }

function validate(o: unknown): Parsed {
  if (typeof o !== 'object' || o === null) return { ok: false, error: 'محتوا یک شیء سفارش نیست' }
  const r = o as Record<string, unknown>
  for (const k of ['orderId', 'customer', 'region', 'type']) {
    if (typeof r[k] !== 'string' || (r[k] as string) === '') return { ok: false, error: `فیلد «${k}» وجود ندارد یا رشته نیست` }
  }
  const amount = typeof r.amount === 'string' && r.amount.trim() !== '' ? Number(r.amount) : r.amount
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return { ok: false, error: 'فیلد «amount» باید عدد باشد' }
  if (!Array.isArray(r.items)) return { ok: false, error: 'فیلد «items» باید آرایه باشد' }
  const items: Payload['items'] = []
  for (const it of r.items) {
    const x = it as Record<string, unknown>
    const qty = typeof x?.qty === 'string' ? Number(x.qty) : x?.qty
    if (typeof x?.sku !== 'string' || typeof qty !== 'number' || !Number.isFinite(qty)) return { ok: false, error: 'هر قلم باید sku (رشته) و qty (عدد) داشته باشد' }
    items.push({ sku: x.sku, qty })
  }
  return {
    ok: true,
    payload: normalize({
      orderId: r.orderId as string,
      customer: r.customer as string,
      amount,
      region: r.region as string,
      type: r.type as string,
      items,
      vip: r.vip === true || r.vip === 'true',
      bad: r.bad === true || r.bad === 'true',
    }),
  }
}

export function toJson(p: Payload): string {
  const n = normalize(p)
  return JSON.stringify(n, null, 2)
}

export function fromJson(s: string): Parsed {
  try {
    return validate(JSON.parse(s))
  } catch (e) {
    return { ok: false, error: `JSON نامعتبر است: ${(e as Error).message}` }
  }
}

function orderNode(p: Payload): XmlNode {
  const n = normalize(p)
  return el('order', { id: n.orderId }, [
    el('customer', {}, [n.customer]),
    el('amount', {}, [String(n.amount)]),
    el('region', {}, [n.region]),
    el('type', {}, [n.type]),
    el('vip', {}, [String(n.vip)]),
    el('bad', {}, [String(n.bad)]),
    el(
      'items',
      {},
      n.items.map((i) => el('item', { sku: i.sku, qty: String(i.qty) })),
    ),
  ])
}

export function toXml(p: Payload): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n${serializeXml(orderNode(p))}`
}

function orderFromNode(o: XmlNode): Parsed {
  if (localName(o.name) !== 'order') return { ok: false, error: `عنصر ریشه باید <order> باشد ولی <${o.name}> است` }
  const txt = (n: string) => {
    const e = find(o, n)
    return e ? textOf(e).trim() : undefined
  }
  const itemsEl = find(o, 'items')
  const items = itemsEl ? findAll(itemsEl, 'item').map((i) => ({ sku: i.attrs.sku, qty: i.attrs.qty })) : []
  return validate({
    orderId: o.attrs.id,
    customer: txt('customer'),
    amount: txt('amount'),
    region: txt('region'),
    type: txt('type'),
    vip: txt('vip') === 'true',
    bad: txt('bad') === 'true',
    items,
  })
}

export function fromXml(s: string): Parsed {
  try {
    return orderFromNode(parseXml(s))
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

export const SOAP_NS = 'http://schemas.xmlsoap.org/soap/envelope/'

export function toSoap(p: Payload): string {
  const order = orderNode(p)
  const env = el('soap:Envelope', { 'xmlns:soap': SOAP_NS }, [
    el('soap:Header'),
    el('soap:Body', {}, [el('SubmitOrder', { xmlns: 'urn:eai:order' }, [order])]),
  ])
  return `<?xml version="1.0" encoding="UTF-8"?>\n${serializeXml(env)}`
}

export function fromSoap(s: string): Parsed {
  try {
    const root = parseXml(s)
    if (localName(root.name) !== 'Envelope') return { ok: false, error: 'پاکت SOAP (Envelope) پیدا نشد' }
    const body = find(root, 'Body')
    if (!body) return { ok: false, error: 'عنصر Body در پاکت SOAP نیست' }
    const first = elements(body)[0]
    if (!first) return { ok: false, error: 'Body خالی است' }
    if (localName(first.name) === 'Fault') {
      const fs = find(first, 'faultstring')
      return { ok: false, error: `SOAP Fault: ${fs ? textOf(fs) : 'نامشخص'}` }
    }
    const order = find(first, 'order')
    if (!order) return { ok: false, error: `داخل <${first.name}> عنصر <order> نیست` }
    return orderFromNode(order)
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

export function toFixed(p: Payload): string {
  const n = normalize(p)
  if (n.items.length > MAX_ITEMS) throw new Error(`رکورد ثابت حداکثر ${MAX_ITEMS} قلم دارد`)
  const vals: Record<string, string> = {
    'ORDER-ID': n.orderId,
    CUSTOMER: n.customer,
    AMOUNT: String(Math.round(n.amount * 100)),
    REGION: n.region,
    TYPE: n.type,
    'VIP-FLAG': n.vip ? 'Y' : 'N',
    'BAD-FLAG': n.bad ? 'Y' : 'N',
    'ITEM-COUNT': String(n.items.length),
  }
  for (let i = 0; i < MAX_ITEMS; i++) {
    vals[`ITEM-SKU-${i + 1}`] = n.items[i]?.sku ?? ''
    vals[`ITEM-QTY-${i + 1}`] = n.items[i] ? String(n.items[i].qty) : '0'
  }
  return expandCopybook()
    .map((f) => {
      const v = vals[f.name]
      if (v.length > f.len) throw new Error(`مقدار «${f.name}» از ${f.len} نویسه بلندتر است`)
      return f.align === 'L' ? v.padEnd(f.len, f.pad) : v.padStart(f.len, f.pad)
    })
    .join('')
}

export function sliceFixed(s: string): { field: CopyField; from: number; raw: string }[] {
  let at = 0
  return expandCopybook().map((f) => {
    const raw = s.slice(at, at + f.len)
    const r = { field: f, from: at, raw }
    at += f.len
    return r
  })
}

export function fromFixed(s: string): Parsed {
  const line = s.replace(/\r?\n$/, '')
  const need = recordLength()
  if (line.length !== need) return { ok: false, error: `طول رکورد ${line.length} است ولی copybook ${need} نویسه می‌خواهد` }
  const v: Record<string, string> = {}
  for (const { field, raw } of sliceFixed(line)) {
    if (field.pic === '9' && !/^\d+$/.test(raw)) return { ok: false, error: `فیلد ${field.name} باید فقط رقم باشد ولی «${raw}» است` }
    v[field.name] = field.pic === 'X' ? raw.trimEnd() : raw
  }
  const count = parseInt(v['ITEM-COUNT'], 10)
  if (count > MAX_ITEMS) return { ok: false, error: `ITEM-COUNT برابر ${count} است و از ${MAX_ITEMS} بیشتر است` }
  const items: { sku: string; qty: number }[] = []
  for (let i = 1; i <= count; i++) items.push({ sku: v[`ITEM-SKU-${i}`], qty: parseInt(v[`ITEM-QTY-${i}`], 10) })
  return validate({
    orderId: v['ORDER-ID'],
    customer: v.CUSTOMER,
    amount: parseInt(v.AMOUNT, 10) / 100,
    region: v.REGION,
    type: v.TYPE,
    vip: v['VIP-FLAG'] === 'Y',
    bad: v['BAD-FLAG'] === 'Y',
    items,
  })
}

const CSV_HEAD = ['orderId', 'customer', 'amount', 'region', 'type', 'vip', 'bad', 'sku', 'qty']

function csvCell(s: string): string {
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(p: Payload): string {
  const n = normalize(p)
  const base = [n.orderId, n.customer, String(n.amount), n.region, n.type, String(n.vip), String(n.bad)]
  const rows = n.items.length ? n.items.map((i) => [...base, i.sku, String(i.qty)]) : [[...base, '', '']]
  return [CSV_HEAD, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
}

export function parseCsvRows(s: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let q = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cell += '"'
          i++
        } else q = false
      } else cell += c
    } else if (c === '"') q = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (q) throw new Error('نقل‌قول در CSV بسته نشده است')
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''))
}

export function fromCsv(s: string): Parsed {
  let rows: string[][]
  try {
    rows = parseCsvRows(s)
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
  if (rows.length < 2) return { ok: false, error: 'CSV باید یک سطر عنوان و حداقل یک سطر داده داشته باشد' }
  const head = rows[0]
  const idx = (k: string) => head.indexOf(k)
  for (const k of CSV_HEAD) if (idx(k) < 0) return { ok: false, error: `ستون «${k}» در عنوان CSV نیست` }
  const data = rows.slice(1)
  for (const r of data) if (r.length !== head.length) return { ok: false, error: `تعداد ستون‌ها ${r.length} است ولی عنوان ${head.length} ستون دارد` }
  const first = data[0]
  const items = data.filter((r) => r[idx('sku')] !== '').map((r) => ({ sku: r[idx('sku')], qty: r[idx('qty')] }))
  return validate({
    orderId: first[idx('orderId')],
    customer: first[idx('customer')],
    amount: first[idx('amount')],
    region: first[idx('region')],
    type: first[idx('type')],
    vip: first[idx('vip')] === 'true',
    bad: first[idx('bad')] === 'true',
    items,
  })
}

export function serialize(fmt: Fmt, p: Payload): string {
  switch (fmt) {
    case 'json':
      return toJson(p)
    case 'xml':
      return toXml(p)
    case 'soap':
      return toSoap(p)
    case 'fixed':
      return toFixed(p)
    default:
      return toCsv(p)
  }
}

export function parseAny(fmt: Fmt, text: string): Parsed {
  switch (fmt) {
    case 'json':
      return fromJson(text)
    case 'xml':
      return fromXml(text)
    case 'soap':
      return fromSoap(text)
    case 'fixed':
      return fromFixed(text)
    default:
      return fromCsv(text)
  }
}

export function detectFormat(text: string): Fmt | null {
  const t = text.trim()
  if (!t) return null
  if (t[0] === '{' || t[0] === '[') return 'json'
  if (t[0] === '<' || t.startsWith('<?xml')) return /Envelope/.test(t) ? 'soap' : 'xml'
  if (t.split('\n')[0].includes('orderId') && t.includes(',')) return 'csv'
  if (t.length === recordLength() && !t.includes('\n')) return 'fixed'
  return null
}

export function escapeText(s: string): string {
  return esc(s)
}
