import { useEffect, useMemo, useRef, useState } from 'react'
import './fmt.css'
import type { Fmt, Payload } from '../engine/types'
import { FMT_LABEL, FORMATS, detectFormat, expandCopybook, normalize, parseAny, picOf, recordLength, serialize, sliceFixed } from '../formats/convert'
import { ORDER_SAMPLES, ORDER_WSDL } from '../formats/samples'
import { parseWsdl } from '../formats/wsdl'

type Texts = Record<Fmt, string>

function allTexts(p: Payload): Texts {
  const o = {} as Texts
  for (const f of FORMATS) {
    try {
      o[f] = serialize(f, p)
    } catch (e) {
      o[f] = `⚠ ${(e as Error).message}`
    }
  }
  return o
}

const PANE_ORDER: Fmt[] = ['json', 'xml', 'soap', 'csv', 'fixed']

const PICK: Record<Fmt, string> = {
  json: 'REST / JSON',
  xml: 'XML ساده',
  soap: 'SOAP 1.1',
  fixed: 'COBOL ثابت‌طول',
  csv: 'CSV',
}

const MISMATCH_TARGETS: { id: string; label: string; accepts: Fmt; note: string }[] = [
  { id: 'erp', label: 'ERP قدیمی (فقط XML)', accepts: 'xml', note: 'سیستم‌های ERP نسل قبل معمولاً پیام XML می‌خواهند' },
  { id: 'main', label: 'Mainframe بانک (فقط رکورد ثابت‌طول)', accepts: 'fixed', note: 'برنامه‌ی COBOL هر فیلد را با موقعیت ثابت می‌خواند' },
  { id: 'crm', label: 'CRM مدرن (فقط JSON)', accepts: 'json', note: 'سرویس‌های REST امروزی JSON می‌پذیرند' },
  { id: 'soap', label: 'درگاه سازمانی (فقط SOAP)', accepts: 'soap', note: 'WS-* و WSDL هنوز در بسیاری از سازمان‌ها زنده است' },
]

function Mismatch({ texts }: { texts: Texts }) {
  const [src, setSrc] = useState<Fmt>('json')
  const [tid, setTid] = useState('erp')
  const [translate, setTranslate] = useState(false)
  const target = MISMATCH_TARGETS.find((t) => t.id === tid)!
  const sent = translate ? texts[target.accepts] : texts[src]
  const sentFmt: Fmt = translate ? target.accepts : src
  const res = parseAny(target.accepts, sent)
  const same = sentFmt === target.accepts
  return (
    <div className="fmt-card">
      <div className="fmt-ch">
        <b>ناسازگاری فرمت و نقش Message Translator</b>
        <span className="mute">همان پیام، دو مقصد با زبان متفاوت</span>
      </div>
      <div className="fmt-mm">
        <label>
          فرستنده پیام را به صورت
          <select value={src} onChange={(e) => setSrc(e.target.value as Fmt)}>
            {FORMATS.map((f) => (
              <option key={f} value={f}>
                {PICK[f]}
              </option>
            ))}
          </select>
          می‌فرستد
        </label>
        <label>
          مقصد
          <select value={tid} onChange={(e) => setTid(e.target.value)}>
            {MISMATCH_TARGETS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <button className={`fmt-b ${translate ? 'p' : ''}`} onClick={() => setTranslate((v) => !v)}>
          {translate ? 'Translator فعال است' : 'افزودن Translator وسط راه'}
        </button>
      </div>
      <div className="fmt-flow">
        <div className="fmt-node">
          <b>فرستنده</b>
          <code>{FMT_LABEL[src]}</code>
        </div>
        <div className="fmt-arrow">→</div>
        <div className={`fmt-node ${translate ? 'on' : 'off'}`}>
          <b>Translator</b>
          <code>{translate ? `${FMT_LABEL[src]} ⇒ ${FMT_LABEL[target.accepts]}` : 'ندارد'}</code>
        </div>
        <div className="fmt-arrow">→</div>
        <div className={`fmt-node ${res.ok ? 'ok' : 'err'}`}>
          <b>{target.label}</b>
          <code>می‌پذیرد: {FMT_LABEL[target.accepts]}</code>
        </div>
      </div>
      <div className={`fmt-res ${res.ok ? 'good' : 'bad'}`}>
        {res.ok ? (
          <span>
            ✓ پیام {same && !translate ? 'مستقیم' : 'پس از ترجمه'} پذیرفته شد و سفارش {res.payload.orderId} ثبت شد.
          </span>
        ) : (
          <span>✗ مقصد پیام را رد کرد (Permanent failure): {res.error}</span>
        )}
        <small>{target.note}</small>
      </div>
      <pre className="fmt-pre small">{sent.length > 700 ? sent.slice(0, 700) + '…' : sent}</pre>
    </div>
  )
}

function Fixed({ text }: { text: string }) {
  const fields = expandCopybook()
  const cols = useMemo(() => {
    if (text.startsWith('⚠')) return []
    try {
      return sliceFixed(text)
    } catch {
      return []
    }
  }, [text])
  const len = recordLength()
  const [hov, setHov] = useState<number | null>(null)
  return (
    <div className="fmt-fixed">
      <div className="fmt-ruler" dir="ltr" style={{ ["--len" as string]: len }}>
        {Array.from({ length: Math.ceil(len / 10) }, (_, i) => (
          <span key={i} style={{ left: `${i * 10}ch` }}>
            {i * 10}
          </span>
        ))}
      </div>
      <pre className="fmt-rec" dir="ltr">
        {cols.length
          ? cols.map((c, i) => (
              <span key={i} className={`c${i % 4} ${hov === i ? 'on' : ''}`} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} title={c.field.name}>
                {c.raw}
              </span>
            ))
          : text}
      </pre>
      <div className="fmt-copy">
        <table dir="ltr">
          <thead>
            <tr>
              <th>level</th>
              <th>name</th>
              <th>picture</th>
              <th>from</th>
              <th>len</th>
              <th>value</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f, i) => (
              <tr key={f.name} className={hov === i ? 'on' : ''} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
                <td>05</td>
                <td>{f.name}</td>
                <td>{picOf(f)}</td>
                <td>{cols[i] ? cols[i].from + 1 : ''}</td>
                <td>{f.len}</td>
                <td className="v">{cols[i] ? cols[i].raw.replace(/ /g, '·') : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function WsdlTab() {
  const [text, setText] = useState(ORDER_WSDL)
  const res = useMemo(() => parseWsdl(text), [text])
  return (
    <div className="fmt-wsdl">
      <div className="fmt-col">
        <div className="fmt-ph">
          <b>WSDL</b>
          <div className="fmt-sp" />
          <button className="fmt-b" onClick={() => setText(ORDER_WSDL)}>
            نمونه
          </button>
          <button className="fmt-b" onClick={() => setText('')}>
            پاک‌کردن
          </button>
        </div>
        <textarea className="fmt-ta" dir="ltr" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} aria-label="WSDL" />
      </div>
      <div className="fmt-col">
        <div className="fmt-ph">
          <b>نتیجه‌ی تحلیل</b>
        </div>
        <div className="fmt-pad">
          {!res.ok ? (
            <div className="fmt-res bad">
              <span>{res.error}</span>
            </div>
          ) : (
            <>
              <dl className="fmt-kv">
                <dt>سرویس</dt>
                <dd dir="ltr">{res.doc.name || '—'}</dd>
                <dt>Namespace</dt>
                <dd dir="ltr">{res.doc.targetNamespace || '—'}</dd>
                <dt>نوع‌ها</dt>
                <dd dir="ltr">{res.doc.types.join(', ') || '—'}</dd>
              </dl>
              <table className="fmt-tbl" dir="ltr">
                <thead>
                  <tr>
                    <th>operation</th>
                    <th>input</th>
                    <th>output</th>
                    <th>soapAction</th>
                  </tr>
                </thead>
                <tbody>
                  {res.doc.operations.map((o) => (
                    <tr key={o.portType + o.name}>
                      <td>{o.name}</td>
                      <td>{o.input}</td>
                      <td>{o.oneway ? 'oneway' : o.output}</td>
                      <td>{o.soapAction}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {res.doc.services.map((s) => (
                <div key={s.name} className="fmt-svc" dir="ltr">
                  <b>{s.name}</b>
                  {s.ports.map((p) => (
                    <code key={p.name}>
                      {p.name} → {p.address}
                    </code>
                  ))}
                </div>
              ))}
            </>
          )}
          <h4 className="fmt-h">نگاشت REST و SOAP</h4>
          <table className="fmt-tbl rtl">
            <thead>
              <tr>
                <th>مفهوم</th>
                <th>SOAP / WSDL</th>
                <th>REST</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>قرارداد</td>
                <td>WSDL (سخت‌گیر، قابل تولید خودکار)</td>
                <td>OpenAPI (اختیاری)</td>
              </tr>
              <tr>
                <td>عمل</td>
                <td>operation در بدنه‌ی پیام</td>
                <td>فعل HTTP روی یک منبع</td>
              </tr>
              <tr>
                <td>قالب</td>
                <td>فقط XML داخل Envelope</td>
                <td>JSON، XML و غیره</td>
              </tr>
              <tr>
                <td>خطا</td>
                <td>Fault</td>
                <td>کد وضعیت HTTP</td>
              </tr>
              <tr>
                <td>حالت</td>
                <td>می‌تواند Stateful باشد (WS-*)</td>
                <td>بدون حالت</td>
              </tr>
              <tr>
                <td>امنیت</td>
                <td>WS-Security</td>
                <td>TLS و توکن</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Convert() {
  const [sampleId, setSampleId] = useState(ORDER_SAMPLES[0].id)
  const [texts, setTexts] = useState<Texts>(() => allTexts(normalize(ORDER_SAMPLES[0].payload)))
  const [errors, setErrors] = useState<Partial<Record<Fmt, string>>>({})
  const [edited, setEdited] = useState<Fmt | null>(null)
  const [payload, setPayload] = useState<Payload>(() => normalize(ORDER_SAMPLES[0].payload))
  const [pasteInfo, setPasteInfo] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const loadSample = (id: string) => {
    const s = ORDER_SAMPLES.find((x) => x.id === id)
    if (!s) return
    const p = normalize(s.payload)
    setSampleId(id)
    setPayload(p)
    setTexts(allTexts(p))
    setErrors({})
    setEdited(null)
  }

  const onEdit = (fmt: Fmt, text: string) => {
    setEdited(fmt)
    setTexts((t) => ({ ...t, [fmt]: text }))
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const r = parseAny(fmt, text)
      if (r.ok) {
        const p = normalize(r.payload)
        setPayload(p)
        const next = allTexts(p)
        setTexts({ ...next, [fmt]: text })
        setErrors({})
      } else {
        setErrors({ [fmt]: r.error })
      }
    }, 220)
  }

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const paste = () => {
    const t = (document.querySelector('.fmt-paste') as HTMLTextAreaElement | null)?.value ?? ''
    const f = detectFormat(t)
    if (!f) {
      setPasteInfo('قالب پیام تشخیص داده نشد')
      return
    }
    setPasteInfo(`قالب تشخیص‌داده‌شده: ${FMT_LABEL[f]}`)
    onEdit(f, t)
  }

  const sizes = useMemo(() => FORMATS.map((f) => ({ f, n: new TextEncoder().encode(texts[f]).length })), [texts])
  const maxSize = Math.max(...sizes.map((s) => s.n), 1)

  return (
    <>
      <div className="fmt-bar">
        <label>
          سفارش نمونه
          <select value={sampleId} onChange={(e) => loadSample(e.target.value)}>
            {ORDER_SAMPLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <div className="fmt-sizes">
          {sizes.map((s) => (
            <div key={s.f} title={`${s.n} بایت`}>
              <span>{s.f}</span>
              <i style={{ width: `${(s.n / maxSize) * 100}%` }} />
              <code>{s.n}</code>
            </div>
          ))}
        </div>
        <details className="fmt-det">
          <summary>چسباندن پیام دلخواه</summary>
          <textarea className="fmt-paste" dir="ltr" placeholder="JSON، XML، SOAP، CSV یا رکورد ثابت‌طول را اینجا بچسبانید" />
          <button className="fmt-b" onClick={paste}>
            تشخیص و تبدیل
          </button>
          <span className="mute">{pasteInfo}</span>
        </details>
        <div className="fmt-note">
          <b>{payload.orderId}</b> · {payload.customer} · {payload.amount.toLocaleString('en')} · {payload.items.length} قلم
        </div>
      </div>
      <div className="fmt-grid">
        {PANE_ORDER.map((f) => (
          <div key={f} className={`fmt-pane ${f === 'fixed' ? 'wide' : ''} ${errors[f] ? 'err' : ''} ${edited === f ? 'ed' : ''}`}>
            <div className="fmt-ph">
              <b>{PICK[f]}</b>
              <span className="mute">{FMT_LABEL[f]}</span>
              <div className="fmt-sp" />
              <code>{new TextEncoder().encode(texts[f]).length} B</code>
            </div>
            <textarea className="fmt-ta" dir="ltr" spellCheck={false} value={texts[f]} onChange={(e) => onEdit(f, e.target.value)} aria-label={PICK[f]} wrap={f === 'fixed' ? 'off' : 'soft'} />
            {errors[f] && <div className="fmt-err">{errors[f]}</div>}
            {f === 'fixed' && <Fixed text={texts.fixed} />}
          </div>
        ))}
      </div>
      <Mismatch texts={texts} />
    </>
  )
}

export default function FormatLab() {
  const [tab, setTab] = useState<'conv' | 'wsdl'>('conv')
  return (
    <div className="fmt">
      <div className="fmt-tabs">
        <button className={tab === 'conv' ? 'on' : ''} onClick={() => setTab('conv')}>
          تبدیل قالب پیام
        </button>
        <button className={tab === 'wsdl' ? 'on' : ''} onClick={() => setTab('wsdl')}>
          WSDL و REST
        </button>
        <span className="mute">همان داده، قالب‌های متفاوت؛ هر پنجره را ویرایش کنید تا بقیه بازسازی شوند</span>
      </div>
      <div className="fmt-body">{tab === 'conv' ? <Convert /> : <WsdlTab />}</div>
    </div>
  )
}
