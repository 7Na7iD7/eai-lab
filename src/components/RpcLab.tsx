import { useEffect, useMemo, useRef, useState } from 'react'
import './rpc.css'
import { parseIdl } from '../idl/parser'
import { allOps, isVoid, replyFields, requestFields, resolve, lookup, symbolsOf, typeName } from '../idl/ast'
import type { Field, IdlType, Method, Spec, Symbols, IfaceInfo } from '../idl/ast'
import { decode, defaultValue, encode, sampleValue } from '../idl/cdr'
import type { Encoded, Seg } from '../idl/cdr'
import { genClientStub, genRest, genServerSkeleton, genWsdl } from '../idl/generator'
import { LANES, SEM_FAILURES, SEM_MODES, buildCallTrace, simulateSemantics } from '../idl/rpc'
import type { SemFailure, SemMode, SemResult } from '../idl/rpc'
import { IDL_SAMPLES } from '../idl/samples'

type Vals = Record<string, unknown>

const KEYWORDS = new Set(['module', 'interface', 'struct', 'enum', 'typedef', 'exception', 'sequence', 'in', 'out', 'inout', 'oneway', 'raises', 'attribute', 'readonly', 'const'])
const TYPES = new Set(['short', 'long', 'float', 'double', 'boolean', 'char', 'string', 'octet', 'void', 'unsigned'])

function highlight(src: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return (
    src
      .split('\n')
      .map((line) => {
        const ci = line.indexOf('//')
        const code = ci >= 0 ? line.slice(0, ci) : line
        const com = ci >= 0 ? line.slice(ci) : ''
        const out = code.replace(/[A-Za-z_][A-Za-z0-9_]*|\d+|[^\sA-Za-z0-9_]+|\s+/g, (w) => {
          if (KEYWORDS.has(w)) return `<i class="k">${w}</i>`
          if (TYPES.has(w)) return `<i class="t">${w}</i>`
          if (/^\d+$/.test(w)) return `<i class="n">${w}</i>`
          return esc(w)
        })
        return out + (com ? `<i class="c">${esc(com)}</i>` : '')
      })
      .join('\n') + '\n'
  )
}

function jsonText(v: unknown): string {
  return JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? x.toString() : x), 2)
}

function Editor({ value, onChange, errorLines }: { value: string; onChange: (s: string) => void; errorLines: Set<number> }) {
  const taRef = useRef<HTMLTextAreaElement>(null)
  const preRef = useRef<HTMLPreElement>(null)
  const gutRef = useRef<HTMLDivElement>(null)
  const lines = value.split('\n').length
  const sync = () => {
    const ta = taRef.current
    if (!ta) return
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop
      preRef.current.scrollLeft = ta.scrollLeft
    }
    if (gutRef.current) gutRef.current.scrollTop = ta.scrollTop
  }
  return (
    <div className="rpc-ed">
      <div className="rpc-gut" ref={gutRef} aria-hidden>
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} className={errorLines.has(i + 1) ? 'err' : ''}>
            {i + 1}
          </div>
        ))}
      </div>
      <div className="rpc-code">
        <pre ref={preRef} aria-hidden dangerouslySetInnerHTML={{ __html: highlight(value) }} />
        <textarea
          ref={taRef}
          value={value}
          spellCheck={false}
          wrap="off"
          onScroll={sync}
          onChange={(e) => onChange(e.target.value)}
          aria-label="ویرایشگر IDL"
        />
      </div>
    </div>
  )
}

function ValueInput({ name, type, value, onChange, sym, depth }: { name: string; type: IdlType; value: unknown; onChange: (v: unknown) => void; sym: Symbols; depth: number }) {
  const t = resolve(type, sym)
  if (t.k === 'prim') {
    if (t.name === 'boolean') {
      return (
        <label className="rpc-f">
          <span>{name}</span>
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <em>boolean</em>
        </label>
      )
    }
    if (t.name === 'string' || t.name === 'char') {
      return (
        <label className="rpc-f">
          <span>{name}</span>
          <input value={String(value ?? '')} maxLength={t.name === 'char' ? 1 : 200} onChange={(e) => onChange(e.target.value)} />
          <em>{t.name}</em>
        </label>
      )
    }
    return (
      <label className="rpc-f">
        <span>{name}</span>
        <input type="number" step={t.name === 'float' || t.name === 'double' ? 'any' : 1} value={Number(value ?? 0)} onChange={(e) => onChange(Number(e.target.value))} />
        <em>{typeName(t)}</em>
      </label>
    )
  }
  if (t.k === 'seq') {
    const arr = Array.isArray(value) ? value : []
    return (
      <fieldset className="rpc-fs">
        <legend>
          {name} <em>{typeName(t)}</em>
        </legend>
        {arr.map((it, i) => (
          <div className="rpc-row" key={i}>
            <ValueInput
              name={`[${i}]`}
              type={t.of}
              value={it}
              sym={sym}
              depth={depth + 1}
              onChange={(v) => onChange(arr.map((x, j) => (j === i ? v : x)))}
            />
            <button className="rpc-x" onClick={() => onChange(arr.filter((_, j) => j !== i))} aria-label="حذف">
              ×
            </button>
          </div>
        ))}
        {depth < 3 && (
          <button className="rpc-add" onClick={() => onChange([...arr, sampleValue(t.of, sym, name, depth + 1)])}>
            + افزودن
          </button>
        )}
      </fieldset>
    )
  }
  const d = lookup(sym, t.name)
  if (d && d.kind === 'enum') {
    return (
      <label className="rpc-f">
        <span>{name}</span>
        <select value={String(value)} onChange={(e) => onChange(e.target.value)}>
          {d.values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <em>{d.name}</em>
      </label>
    )
  }
  if (d && (d.kind === 'struct' || d.kind === 'exception')) {
    const obj = (value && typeof value === 'object' ? value : {}) as Vals
    return (
      <fieldset className="rpc-fs">
        <legend>
          {name} <em>{d.name}</em>
        </legend>
        {d.members.map((m) => (
          <ValueInput key={m.name} name={m.name} type={m.type} value={obj[m.name]} sym={sym} depth={depth + 1} onChange={(v) => onChange({ ...obj, [m.name]: v })} />
        ))}
      </fieldset>
    )
  }
  return null
}

function HexDump({ enc, title }: { enc: Encoded | null; title: string }) {
  const [hov, setHov] = useState<number | null>(null)
  if (!enc) return null
  const segOf: number[] = new Array(enc.bytes.length).fill(-1)
  enc.segs.forEach((s, i) => {
    for (let k = 0; k < s.len; k++) segOf[s.offset + k] = i
  })
  const rows: number[][] = []
  for (let i = 0; i < enc.bytes.length; i += 16) rows.push(Array.from({ length: Math.min(16, enc.bytes.length - i) }, (_, k) => i + k))
  const seg: Seg | null = hov !== null ? enc.segs[hov] : null
  const cls = (i: number) => {
    const s = enc.segs[i]
    return s.pad ? 'pad' : `c${i % 6}`
  }
  return (
    <div className="rpc-hex">
      <div className="rpc-hh">
        <b>{title}</b>
        <span>{enc.bytes.length.toLocaleString('fa')} بایت</span>
      </div>
      <div className="rpc-hx" onMouseLeave={() => setHov(null)}>
        {rows.map((r) => (
          <div className="rpc-hr" key={r[0]}>
            <span className="off">{r[0].toString(16).padStart(4, '0')}</span>
            <span className="by">
              {r.map((i) => (
                <b key={i} className={`${segOf[i] >= 0 ? cls(segOf[i]) : ''} ${hov === segOf[i] ? 'on' : ''}`} onMouseEnter={() => setHov(segOf[i])}>
                  {enc.bytes[i].toString(16).padStart(2, '0')}
                </b>
              ))}
            </span>
            <span className="as">
              {r.map((i) => (
                <b key={i} className={`${segOf[i] >= 0 ? cls(segOf[i]) : ''} ${hov === segOf[i] ? 'on' : ''}`} onMouseEnter={() => setHov(segOf[i])}>
                  {enc.bytes[i] >= 32 && enc.bytes[i] < 127 ? String.fromCharCode(enc.bytes[i]) : '·'}
                </b>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="rpc-hi">
        {seg ? (
          <>
            <span className={`dot ${seg.pad ? 'pad' : `c${hov! % 6}`}`} />
            <b>{seg.pad ? 'پدینگ' : seg.label}</b>
            <code>{seg.type}</code>
            <code>offset {seg.offset}</code>
            <code>{seg.len} بایت</code>
            {!seg.pad && <code className="val">{seg.value}</code>}
            {seg.pad && <span>برای هم‌ترازی با نوع بعدی</span>}
          </>
        ) : (
          <span className="mute">نشانگر را روی بایت‌ها ببرید تا فیلد، نوع و مقدار را ببینید</span>
        )}
      </div>
    </div>
  )
}

const LANE_X = LANES.map((_, i) => 70 + i * 125)

function Sequence({ method, iface, reqBytes, repBytes }: { method: Method; iface: string; reqBytes: number; repBytes: number }) {
  const [net, setNet] = useState(20)
  const [exec, setExec] = useState(8)
  const [idx, setIdx] = useState(-1)
  const [play, setPlay] = useState(false)
  const trace = useMemo(
    () => buildCallTrace({ iface, method: method.name, requestBytes: reqBytes, replyBytes: repBytes, oneway: method.oneway, netMs: net, execMs: exec }),
    [iface, method, reqBytes, repBytes, net, exec],
  )
  useEffect(() => {
    setIdx(-1)
    setPlay(false)
  }, [method, iface])
  useEffect(() => {
    if (!play) return
    const h = setInterval(() => {
      setIdx((i) => {
        if (i + 1 >= trace.steps.length) {
          setPlay(false)
          return i
        }
        return i + 1
      })
    }, 650)
    return () => clearInterval(h)
  }, [play, trace.steps.length])
  const H = 32
  const top = 54
  const height = top + trace.steps.length * H + 20
  const cur = idx >= 0 ? trace.steps[idx] : null
  const colorOf = (p: string) => (p === 'call' ? 'var(--accent)' : p === 'exec' ? 'var(--accent2)' : '#c77dff')
  return (
    <div className="rpc-card">
      <div className="rpc-ch">
        <b>مسیر یک فراخوانی RPC</b>
        <span className="mute">Stub، Marshalling، سیستم‌عامل، شبکه و برگشت</span>
        <div className="rpc-sp" />
        <button className="rpc-b" onClick={() => setIdx((i) => Math.max(-1, i - 1))}>
          قبلی
        </button>
        <button
          className="rpc-b p"
          onClick={() => {
            if (idx + 1 >= trace.steps.length) setIdx(-1)
            setPlay((p) => !p)
          }}
        >
          {play ? 'مکث' : 'پخش'}
        </button>
        <button className="rpc-b" onClick={() => setIdx((i) => Math.min(trace.steps.length - 1, i + 1))}>
          بعدی
        </button>
      </div>
      <div className="rpc-seq">
        <svg viewBox={`0 0 ${LANE_X[LANE_X.length - 1] + 70} ${height}`} role="img" aria-label="نمودار توالی">
          <defs>
            <marker id="rpcArr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0L8 4L0 8z" fill="context-stroke" />
            </marker>
          </defs>
          {LANES.map((l, i) => (
            <g key={l.id}>
              <rect x={LANE_X[i] - 54} y={6} width={108} height={30} rx={4} className={`rpc-lane ${l.side}`} />
              <text x={LANE_X[i]} y={26} textAnchor="middle" className="rpc-lt">
                {l.label}
              </text>
              <line x1={LANE_X[i]} y1={38} x2={LANE_X[i]} y2={height - 6} className="rpc-life" />
            </g>
          ))}
          {trace.steps.map((s, i) => {
            const a = LANE_X[LANES.findIndex((l) => l.id === s.from)]
            const b = LANE_X[LANES.findIndex((l) => l.id === s.to)]
            const y = top + i * H + 12
            const on = i <= idx
            const now = i === idx
            const col = colorOf(s.phase)
            return (
              <g key={s.id} opacity={on ? 1 : 0.18} className={now ? 'rpc-now' : ''}>
                {a === b ? (
                  <>
                    <rect x={a - 6} y={y - 9} width={12} height={18} rx={2} fill={col} opacity={0.85} />
                    <text x={a + 14} y={y + 4} className="rpc-al" direction="ltr">
                      {s.label}
                    </text>
                  </>
                ) : (
                  <>
                    <line x1={a} y1={y} x2={b + (b > a ? -3 : 3)} y2={y} stroke={col} strokeWidth={now ? 2.6 : 1.6} markerEnd="url(#rpcArr)" />
                    <text x={(a + b) / 2} y={y - 5} textAnchor="middle" className="rpc-al">
                      {s.label}
                    </text>
                  </>
                )}
                {s.ms >= 1 && (
                  <text x={Math.max(a, b) + 10} y={y + 4} className="rpc-ms">
                    {s.ms} ms
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="rpc-cur">{cur ? (
        <>
          <b>{cur.label}</b>
          <span>{cur.detail}</span>
          {cur.bytes !== undefined && <code>{cur.bytes} بایت</code>}
        </>
      ) : (
        <span className="mute">دکمه‌ی پخش را بزنید یا گام‌به‌گام جلو بروید</span>
      )}</div>
      <div className="rpc-cmp">
        <div className="rpc-sl">
          <label>
            تأخیر شبکه
            <input type="range" min={1} max={200} value={net} onChange={(e) => setNet(+e.target.value)} />
            <code>{net} ms</code>
          </label>
          <label>
            زمان اجرا
            <input type="range" min={1} max={300} value={exec} onChange={(e) => setExec(+e.target.value)} />
            <code>{exec} ms</code>
          </label>
        </div>
        <div className="rpc-bars">
          <div>
            <span>RPC همگام: مشتری منتظر می‌ماند</span>
            <i style={{ width: `${Math.max(4, (trace.blocked / Math.max(trace.blocked, 1)) * 100)}%` }} className="sync" />
            <code>{trace.blocked.toFixed(1)} ms</code>
          </div>
          <div>
            <span>پیام ناهمگام: فقط تا تحویل به صف</span>
            <i style={{ width: `${Math.max(4, (trace.asyncBlocked / Math.max(trace.blocked, 1)) * 100)}%` }} className="async" />
            <code>{trace.asyncBlocked.toFixed(1)} ms</code>
          </div>
        </div>
      </div>
    </div>
  )
}

function Semantics() {
  const [mode, setMode] = useState<SemMode>('at-least-once')
  const [failure, setFailure] = useState<SemFailure>('lose-reply')
  const [retries, setRetries] = useState(3)
  const [seed, setSeed] = useState(1)
  const [shown, setShown] = useState(0)
  const [play, setPlay] = useState(false)
  const res: SemResult = useMemo(() => simulateSemantics({ mode, failure, retries, seed }), [mode, failure, retries, seed])
  useEffect(() => {
    setShown(res.events.length)
    setPlay(false)
  }, [res])
  useEffect(() => {
    if (!play) return
    const h = setInterval(() => {
      setShown((n) => {
        if (n >= res.events.length) {
          setPlay(false)
          return n
        }
        return n + 1
      })
    }, 380)
    return () => clearInterval(h)
  }, [play, res.events.length])
  const matrix = useMemo(
    () =>
      SEM_MODES.map((m) =>
        SEM_FAILURES.map((f) => {
          const r = simulateSemantics({ mode: m.id, failure: f.id, retries: 3, seed: 1 })
          return { m: m.id, f: f.id, ex: r.executions, out: r.outcome }
        }),
      ),
    [],
  )
  const maxT = Math.max(1, ...res.events.map((e) => e.t))
  const laneY = { client: 30, net: 80, server: 130 }
  const visible = res.events.slice(0, shown)
  const outLabel: Record<string, string> = { success: 'موفق', error: 'خطا', unknown: 'نامعلوم', failed: 'شکست' }
  return (
    <div className="rpc-card">
      <div className="rpc-ch">
        <b>معناشناسی فراخوانی: وقتی شبکه خراب می‌شود</b>
        <span className="mute">چند بار کد سرور اجرا می‌شود؟</span>
      </div>
      <div className="rpc-sem-ctl">
        <label>
          معناشناسی
          <select value={mode} onChange={(e) => setMode(e.target.value as SemMode)}>
            {SEM_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          خطا
          <select value={failure} onChange={(e) => setFailure(e.target.value as SemFailure)}>
            {SEM_FAILURES.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          تلاش مجدد
          <input type="number" min={0} max={6} value={retries} onChange={(e) => setRetries(Math.max(0, Math.min(6, +e.target.value)))} />
        </label>
        <button
          className="rpc-b p"
          onClick={() => {
            setShown(0)
            setPlay(true)
          }}
        >
          اجرا
        </button>
        <button className="rpc-b" onClick={() => setSeed((s) => s + 1)}>
          بذر دیگر
        </button>
      </div>
      <div className="rpc-sem">
        <svg viewBox="0 0 760 160" role="img" aria-label="خط زمان">
          {(['client', 'net', 'server'] as const).map((l) => (
            <g key={l}>
              <line x1={90} x2={750} y1={laneY[l]} y2={laneY[l]} className="rpc-life" />
              <text x={84} y={laneY[l] + 4} textAnchor="end" className="rpc-lt">
                {l === 'client' ? 'مشتری' : l === 'net' ? 'شبکه' : 'سرور'}
              </text>
            </g>
          ))}
          {visible.map((e, i) => {
            const x = 100 + (e.t / maxT) * 630
            const y = laneY[e.lane]
            const bad = e.kind === 'lose' || e.kind === 'crash' || e.kind === 'timeout' || e.kind === 'reject'
            const exec = e.kind === 'exec'
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={exec ? 8 : 5} className={`rpc-ev ${bad ? 'bad' : exec ? 'exec' : e.kind === 'dedupe' ? 'dd' : ''}`} />
                {exec && (
                  <text x={x} y={y + 3.5} textAnchor="middle" className="rpc-n">
                    {visible.slice(0, i + 1).filter((z) => z.kind === 'exec').length}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        <div className="rpc-log">
          {visible.map((e, i) => (
            <div key={i} className={e.kind}>
              <code>{Math.round(e.t)}ms</code>
              <span>{e.text}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rpc-sumrow">
        <div className={`rpc-big ${res.executions === 1 ? 'good' : res.executions === 0 ? 'warn' : 'bad'}`}>
          <b>{res.executions.toLocaleString('fa')}</b>
          <span>بار اجرای متد روی سرور</span>
        </div>
        <div className={`rpc-big ${res.outcome === 'success' ? 'good' : 'bad'}`}>
          <b>{outLabel[res.outcome]}</b>
          <span>نتیجه برای مشتری</span>
        </div>
        <div className="rpc-big">
          <b>{res.attempts.toLocaleString('fa')}</b>
          <span>تعداد ارسال</span>
        </div>
        <p className="rpc-note">{res.note}</p>
      </div>
      <div className="rpc-mx">
        <table>
          <thead>
            <tr>
              <th />
              {SEM_FAILURES.map((f) => (
                <th key={f.id}>{f.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SEM_MODES.map((m, i) => (
              <tr key={m.id}>
                <th>{m.short}</th>
                {matrix[i].map((c) => (
                  <td
                    key={c.f}
                    className={`${c.ex > 1 ? 'bad' : c.out === 'success' && c.ex === 1 ? 'good' : 'warn'} ${c.m === mode && c.f === failure ? 'sel' : ''}`}
                    onClick={() => {
                      setMode(c.m)
                      setFailure(c.f)
                    }}
                  >
                    <b>{c.ex.toLocaleString('fa')}×</b>
                    <small>{outLabel[c.out]}</small>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mute">هر خانه تعداد اجرا و نتیجه را نشان می‌دهد؛ روی خانه بزنید تا خط زمانش را ببینید. با صف پایدار و گیرنده‌ی Idempotent در EAI به همین رفتار «اثر دقیقاً یک‌بار» می‌رسیم.</p>
      </div>
    </div>
  )
}

function CodeTabs({ spec, info }: { spec: Spec; info: IfaceInfo }) {
  const [tab, setTab] = useState(0)
  const [copied, setCopied] = useState(false)
  const outs = useMemo(
    () => [
      { id: 'stub', label: 'Client Stub', text: genClientStub(spec, info) },
      { id: 'skel', label: 'Server Skeleton', text: genServerSkeleton(spec, info) },
      { id: 'wsdl', label: 'WSDL', text: genWsdl(spec, info) },
      { id: 'rest', label: 'REST / OpenAPI', text: genRest(spec, info) },
    ],
    [spec, info],
  )
  const cur = outs[tab]
  return (
    <div className="rpc-card">
      <div className="rpc-ch">
        <b>خروجی کامپایلر IDL</b>
        <div className="rpc-tabs">
          {outs.map((o, i) => (
            <button key={o.id} className={i === tab ? 'on' : ''} onClick={() => setTab(i)}>
              {o.label}
            </button>
          ))}
        </div>
        <div className="rpc-sp" />
        <span className="mute">{cur.text.split('\n').length.toLocaleString('fa')} خط</span>
        <button
          className="rpc-b"
          onClick={() => {
            try {
              void navigator.clipboard.writeText(cur.text)
              setCopied(true)
              setTimeout(() => setCopied(false), 1200)
            } catch {
              setCopied(false)
            }
          }}
        >
          {copied ? 'کپی شد' : 'کپی'}
        </button>
      </div>
      <pre className="rpc-out">{cur.text}</pre>
    </div>
  )
}

function initVals(fields: Field[], sym: Symbols): Vals {
  const v: Vals = {}
  for (const f of fields) v[f.name] = sampleValue(f.type, sym, f.name)
  return v
}

export default function RpcLab() {
  const [sampleId, setSampleId] = useState(IDL_SAMPLES[0].id)
  const [src, setSrc] = useState(IDL_SAMPLES[0].src)
  const parsed = useMemo(() => parseIdl(src), [src])
  const spec = parsed.spec
  const sym = useMemo(() => (spec ? symbolsOf(spec) : null), [spec])
  const [ifaceName, setIfaceName] = useState('')
  const [methodName, setMethodName] = useState('')
  const [vals, setVals] = useState<Vals>({})
  const last = useRef<{ spec: Spec | null; sym: Symbols | null }>({ spec: null, sym: null })
  if (spec && sym) last.current = { spec, sym }
  const useSpec = spec ?? last.current.spec
  const useSym = sym ?? last.current.sym

  const info = useMemo(() => {
    if (!useSym) return null
    return useSym.ifaces.find((i) => i.qname === ifaceName) ?? useSym.ifaces[0] ?? null
  }, [useSym, ifaceName])
  const ops = useMemo(() => (info && useSym ? allOps(info.def, useSym) : []), [info, useSym])
  const method: Method | null = useMemo(() => ops.find((m) => m.name === methodName) ?? ops[0] ?? null, [ops, methodName])

  useEffect(() => {
    if (!useSym || !method) return
    setVals(initVals(requestFields(method), useSym))
  }, [method?.name, info?.qname, sampleId])

  const reqFields = useMemo(() => (method ? requestFields(method) : []), [method])
  const repFields = useMemo(() => (method ? replyFields(method) : []), [method])

  const enc = useMemo(() => {
    if (!useSym || !method) return { req: null as Encoded | null, rep: null as Encoded | null, err: '', ok: false, back: '' }
    try {
      const req = encode(reqFields, vals, useSym)
      const rep = repFields.length ? encode(repFields, initVals(repFields, useSym), useSym) : { bytes: new Uint8Array(0), segs: [] }
      const back = decode(req.bytes, reqFields, useSym)
      const ok = jsonText(back) === jsonText(Object.fromEntries(reqFields.map((f) => [f.name, vals[f.name]])))
      return { req, rep, err: '', ok, back: jsonText(back) }
    } catch (e) {
      return { req: null, rep: null, err: (e as Error).message, ok: false, back: '' }
    }
  }, [useSym, method, reqFields, repFields, vals])

  const errorLines = useMemo(() => new Set(parsed.errors.map((e) => e.line)), [parsed.errors])

  const pickSample = (id: string) => {
    const s = IDL_SAMPLES.find((x) => x.id === id)
    if (!s) return
    setSampleId(id)
    setSrc(s.src)
    setIfaceName('')
    setMethodName('')
  }

  return (
    <div className="rpc">
      <aside className="rpc-left">
        <div className="rpc-card fill">
          <div className="rpc-ch">
            <b>IDL</b>
            <span className="mute">قرارداد مستقل از زبان</span>
            <div className="rpc-sp" />
            <select value={sampleId} onChange={(e) => pickSample(e.target.value)} aria-label="نمونه">
              {IDL_SAMPLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
          <Editor value={src} onChange={setSrc} errorLines={errorLines} />
          <div className={`rpc-diag ${parsed.errors.length ? 'bad' : 'good'}`}>
            {parsed.errors.length === 0 ? (
              <span>
                ✓ کامپایل موفق · {info ? ops.length.toLocaleString('fa') : '۰'} متد در {useSym ? useSym.ifaces.length.toLocaleString('fa') : '۰'} رابط
              </span>
            ) : (
              parsed.errors.map((e, i) => (
                <div key={i}>
                  <code>
                    {e.line}:{e.col}
                  </code>
                  <span>{e.message}</span>
                </div>
              ))
            )}
          </div>
          <p className="rpc-hint">{IDL_SAMPLES.find((s) => s.id === sampleId)?.note}</p>
        </div>
      </aside>
      <main className="rpc-main">
        {!useSpec || !useSym || !info || !method ? (
          <div className="rpc-card">
            <div className="rpc-empty">یک رابط (interface) با حداقل یک متد در IDL بنویسید تا خروجی‌ها ساخته شود.</div>
          </div>
        ) : (
          <>
            <div className="rpc-card">
              <div className="rpc-ch">
                <b>فراخوانی و Marshalling</b>
                <span className="mute">مقدارها را عوض کنید، بایت‌ها همان لحظه ساخته می‌شوند</span>
              </div>
              <div className="rpc-pick">
                <label>
                  رابط
                  <select value={info.qname} onChange={(e) => (setIfaceName(e.target.value), setMethodName(''))}>
                    {useSym.ifaces.map((i) => (
                      <option key={i.qname} value={i.qname}>
                        {i.qname}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  متد
                  <select value={method.name} onChange={(e) => setMethodName(e.target.value)}>
                    {ops.map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <code className="rpc-sig">
                  {method.oneway ? 'oneway ' : ''}
                  {typeName(method.ret)} {method.name}({method.params.map((p) => `${p.dir} ${typeName(p.type)} ${p.name}`).join(', ')})
                  {method.raises.length ? ` raises (${method.raises.map((r) => r.name).join(', ')})` : ''}
                </code>
              </div>
              <div className="rpc-two">
                <div className="rpc-args">
                  <h4>آرگومان‌های درخواست</h4>
                  {reqFields.length === 0 && <p className="mute">این متد پارامتر ورودی ندارد.</p>}
                  {reqFields.map((f) => (
                    <ValueInput key={f.name} name={f.name} type={f.type} value={vals[f.name]} sym={useSym} depth={0} onChange={(v) => setVals((o) => ({ ...o, [f.name]: v }))} />
                  ))}
                  {reqFields.length > 0 && (
                    <button className="rpc-b" onClick={() => setVals(Object.fromEntries(reqFields.map((f) => [f.name, defaultValue(f.type, useSym)])))}>
                      مقدار پیش‌فرض
                    </button>
                  )}
                </div>
                <div className="rpc-bytes">
                  {enc.err ? (
                    <div className="rpc-diag bad">
                      <span>{enc.err}</span>
                    </div>
                  ) : (
                    <>
                      <HexDump enc={enc.req} title="درخواست · CDR بیگ‌اندین" />
                      <div className={`rpc-badge ${enc.ok ? 'good' : 'bad'}`}>{enc.ok ? '✓ Unmarshalling همان مقدارها را برگرداند' : '✗ مقدارهای بازیابی‌شده با ورودی فرق دارد'}</div>
                      {repFields.length > 0 && <HexDump enc={enc.rep} title="پاسخ · مقدار نمونه" />}
                      {isVoid(method.ret) && repFields.length === 0 && <p className="mute">پاسخ خالی است (void).</p>}
                    </>
                  )}
                </div>
              </div>
              <ul className="rpc-facts">
                <li>
                  <b>هم‌ترازی:</b> هر نوع باید روی مضرب اندازه‌ی خودش شروع شود؛ بایت‌های خاکستری پدینگ‌اند.
                </li>
                <li>
                  <b>رشته:</b> ۴ بایت طول (با NUL پایانی) و بعد خود نویسه‌ها.
                </li>
                <li>
                  <b>دنباله:</b> ۴ بایت تعداد و بعد عنصرها؛ struct یعنی عضوها پشت هم.
                </li>
              </ul>
            </div>
            <Sequence method={method} iface={info.def.name} reqBytes={enc.req ? enc.req.bytes.length : 0} repBytes={enc.rep ? enc.rep.bytes.length : 0} />
            <Semantics />
            <CodeTabs spec={useSpec} info={info} />
          </>
        )}
      </main>
    </div>
  )
}
