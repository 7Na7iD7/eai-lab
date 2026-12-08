import { useEffect, useMemo, useState } from 'react'
import { TOPO_FA, WINDOW, addCost, adapterCount, compareTopologies, linkCount, type TopoKind, type TopoParams, type TopoResult } from '../engine/topology'

const COL: Record<TopoKind, string> = { p2p: '#ff7a59', hub: '#ffb020', bus: '#38e1c6' }
const DESC: Record<TopoKind, string> = {
  p2p: 'هر سیستم مستقیم با هر سیستم دیگر حرف می‌زند. اتصال‌ها با مربع تعداد سیستم‌ها بزرگ می‌شوند و فرستنده منتظر پاسخ می‌ماند.',
  hub: 'همه‌ی ارتباط‌ها از یک واسط مرکزی می‌گذرد. ساده و قابل مدیریت است ولی گلوگاه و نقطه‌ی شکست یگانه است.',
  bus: 'خوشه‌ای از واسط‌ها پیام را بین سیستم‌ها پخش می‌کند. هم اتصال‌ها خطی‌اند و هم خرابی یک واسط را بقیه می‌پوشانند.',
}

function pos(i: number, n: number, r: number, cx: number, cy: number) {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }
}

function Diagram({ kind, n, phase, failure }: { kind: TopoKind; n: number; phase: number; failure: boolean }) {
  const cx = 150
  const cy = 130
  const R = 100
  const pts = Array.from({ length: n }, (_, i) => pos(i, n, R, cx, cy))
  const inFail = failure && phase >= 0.4 && phase < 0.6
  const col = COL[kind]
  const links: { a: { x: number; y: number }; b: { x: number; y: number } }[] = []
  if (kind === 'p2p') for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) links.push({ a: pts[i], b: pts[j] })
  else if (kind === 'hub') for (let i = 0; i < n; i++) links.push({ a: pts[i], b: { x: cx, y: cy } })
  const brokers = [0, 1, 2].map((i) => pos(i, 3, 52, cx, cy))
  if (kind === 'bus') for (let i = 0; i < n; i++) links.push({ a: pts[i], b: brokers[i % 3] })
  const t = phase * 40
  return (
    <svg viewBox="0 0 300 260" style={{ width: '100%', display: 'block' }}>
      {kind === 'bus' && <circle cx={cx} cy={cy} r={52} fill="none" stroke={col} strokeOpacity={0.35} strokeWidth={5} strokeDasharray="3 5" />}
      {links.map((l, i) => (
        <line key={i} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke={col} strokeOpacity={kind === 'p2p' ? 0.28 : 0.5} strokeWidth={1} />
      ))}
      {links.slice(0, kind === 'p2p' ? 60 : 40).map((l, i) => {
        if (i % (kind === 'p2p' ? 3 : 1) !== 0) return null
        const u = (t * (0.6 + (i % 5) * 0.12) + i * 0.37) % 1
        return <circle key={`p${i}`} cx={l.a.x + (l.b.x - l.a.x) * u} cy={l.a.y + (l.b.y - l.a.y) * u} r={2.4} fill={col} />
      })}
      {kind === 'hub' && (
        <g>
          <circle cx={cx} cy={cy} r={20} fill={inFail ? '#ff4d5e' : col} opacity={0.9} />
          <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fontWeight={800} fill="#04121a">
            HUB
          </text>
        </g>
      )}
      {kind === 'bus' &&
        brokers.map((b, i) => (
          <g key={i}>
            <circle cx={b.x} cy={b.y} r={10} fill={inFail && i === 0 ? '#ff4d5e' : col} />
            <text x={b.x} y={b.y + 3.5} textAnchor="middle" fontSize={9} fontWeight={800} fill="#04121a">
              B{i + 1}
            </text>
          </g>
        ))}
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={9} fill="var(--panel2)" stroke={inFail && kind === 'p2p' && i === 0 ? '#ff4d5e' : col} strokeWidth={2} />
          <text x={p.x} y={p.y + 3.5} textAnchor="middle" fontSize={9.5} fill="var(--ink)">
            {i + 1}
          </text>
        </g>
      ))}
      {inFail && (
        <text x={cx} y={252} textAnchor="middle" fontSize={11} fontWeight={700} fill="#ff4d5e">
          خرابی در جریان است
        </text>
      )}
    </svg>
  )
}

function Bars({ r }: { r: TopoResult }) {
  const mx = Math.max(1, ...r.series.map((s) => s.ok + s.bad))
  return (
    <svg viewBox="0 0 200 50" style={{ width: '100%', display: 'block' }} preserveAspectRatio="none">
      {r.series.map((s, i) => {
        const w = 200 / r.series.length
        const h1 = (s.ok / mx) * 46
        const h2 = (s.bad / mx) * 46
        return (
          <g key={i}>
            <rect x={i * w + 1} y={48 - h1} width={w - 2} height={h1} fill={COL[r.kind]} opacity={0.85} />
            <rect x={i * w + 1} y={48 - h1 - h2} width={w - 2} height={h2} fill="#ff4d5e" />
          </g>
        )
      })}
      <rect x={200 * 0.4} y={0} width={200 * 0.2} height={50} fill="#ff4d5e" opacity={0.08} />
    </svg>
  )
}

function LinksChart({ n }: { n: number }) {
  const maxN = 20
  const mx = linkCount('p2p', maxN)
  const pts = (k: TopoKind) =>
    Array.from({ length: maxN - 1 }, (_, i) => i + 2)
      .map((x, i) => `${i ? 'L' : 'M'}${((x - 2) / (maxN - 2)) * 280 + 10} ${150 - (linkCount(k, x) / mx) * 130}`)
      .join(' ')
  return (
    <svg viewBox="0 0 300 165" style={{ width: '100%', maxHeight: 230 }}>
      <path d={pts('p2p')} fill="none" stroke={COL.p2p} strokeWidth={2.4} />
      <path d={pts('hub')} fill="none" stroke={COL.hub} strokeWidth={2.4} />
      <line x1={10} x2={290} y1={150} y2={150} stroke="var(--line)" />
      <line x1={((n - 2) / (maxN - 2)) * 280 + 10} x2={((n - 2) / (maxN - 2)) * 280 + 10} y1={10} y2={150} stroke="var(--accent)" strokeDasharray="3 3" />
      <text x={290} y={162} textAnchor="end" fontSize={10} fill="var(--mute)">
        تعداد سیستم‌ها
      </text>
      <text x={12} y={16} fontSize={10} fill={COL.p2p}>
        n(n−1)/2 = {linkCount('p2p', n)}
      </text>
      <text x={12} y={30} fontSize={10} fill={COL.hub}>
        n = {n}
      </text>
    </svg>
  )
}

function Slider({ label, v, min, max, step = 1, set, unit }: { label: string; v: number; min: number; max: number; step?: number; set: (n: number) => void; unit?: string }) {
  return (
    <div className="field" style={{ gridTemplateColumns: '120px 1fr 54px' }}>
      <label>{label}</label>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} />
      <span className="mono" style={{ textAlign: 'left' }}>
        {v}
        {unit ?? ''}
      </span>
    </div>
  )
}

function best<T extends number>(vals: T[], low = true) {
  const m = low ? Math.min(...vals) : Math.max(...vals)
  return (v: T) => (v === m ? 'best' : v === (low ? Math.max(...vals) : Math.min(...vals)) ? 'worst' : '')
}

export default function TopoLab() {
  const [p, setP] = useState<TopoParams>({ n: 8, rate: 80, svc: 25, hubSvc: 5, hubC: 2, failure: true, seed: 1 })
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      setPhase((((now - t0) / 1000) % (WINDOW / 1000 + 2)) / (WINDOW / 1000 + 2))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  const res = useMemo(() => compareTopologies(p), [p])
  const set = (patch: Partial<TopoParams>) => setP((o) => ({ ...o, ...patch }))
  const kinds: TopoKind[] = ['p2p', 'hub', 'bus']
  const bP95 = best(res.map((r) => Math.round(r.p95)))
  const bFail = best(res.map((r) => r.failed))
  const bBlock = best(res.map((r) => Math.round(r.blockedAvg)))
  const bLinks = best(res.map((r) => r.links))
  const bAdd = best(res.map((r) => r.addCost))
  const bAd = best(res.map((r) => r.adapters))

  return (
    <div className="lab">
      <div className="cards" style={{ gridTemplateColumns: '340px 1fr' }}>
        <div className="card">
          <h3>پارامترهای بار و خرابی</h3>
          <Slider label="تعداد سیستم‌ها" v={p.n} min={3} max={20} set={(n) => set({ n })} />
          <Slider label="بار کل" v={p.rate} min={10} max={900} step={10} set={(rate) => set({ rate })} unit="/s" />
          <Slider label="زمان سرویس هر سیستم" v={p.svc} min={2} max={80} set={(svc) => set({ svc })} unit="ms" />
          <Slider label="زمان سرویس واسط" v={p.hubSvc} min={1} max={20} set={(hubSvc) => set({ hubSvc })} unit="ms" />
          <Slider label="باجه‌های واسط" v={p.hubC} min={1} max={4} set={(hubC) => set({ hubC })} />
          <Slider label="seed" v={p.seed} min={1} max={30} set={(seed) => set({ seed })} />
          <div className="field">
            <label>خرابی در ۴۰٪ تا ۶۰٪ زمان</label>
            <button className={`sw ${p.failure ? 'on' : ''}`} onClick={() => set({ failure: !p.failure })} />
          </div>
          <div style={{ color: 'var(--mute)', fontSize: 12, marginTop: 6 }}>
            خرابی: در نقطه‌به‌نقطه سیستم ۱، در هاب خود هاب، و در باس یکی از سه واسط از کار می‌افتد.
          </div>
        </div>
        <div className="card">
          <h3>رشد تعداد اتصال‌ها</h3>
          <LinksChart n={p.n} />
          <div style={{ color: 'var(--mute)', fontSize: 12 }}>
            با {p.n} سیستم: نقطه‌به‌نقطه <b className="mono">{linkCount('p2p', p.n)}</b> اتصال و <b className="mono">{adapterCount('p2p', p.n)}</b> آداپتور می‌خواهد، ولی با واسط فقط <b className="mono">{p.n}</b>. افزودن سیستم شماره‌ی {p.n + 1}: {addCost('p2p', p.n)} تغییر در برابر ۱ تغییر.
          </div>
        </div>
      </div>

      <div className="cards" style={{ marginTop: 12 }}>
        {kinds.map((k, i) => (
          <div key={k} className="card" style={{ borderTop: `3px solid ${COL[k]}` }}>
            <h3 style={{ color: COL[k] }}>{TOPO_FA[k]}</h3>
            <Diagram kind={k} n={p.n} phase={phase} failure={p.failure} />
            <div style={{ color: 'var(--mute)', fontSize: 12, minHeight: 56 }}>{DESC[k]}</div>
            <div style={{ fontSize: 11, color: 'var(--mute)', marginTop: 6 }}>تکمیل‌شده در هر ۵۰۰ms (قرمز: ناموفق)</div>
            <Bars r={res[i]} />
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>معیار</th>
              {kinds.map((k) => (
                <th key={k} style={{ color: COL[k] }}>
                  {TOPO_FA[k]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>تعداد اتصال</td>
              {res.map((r) => (
                <td key={r.kind} className={`num ${bLinks(r.links)}`}>{r.links}</td>
              ))}
            </tr>
            <tr>
              <td>آداپتور / مبدل لازم</td>
              {res.map((r) => (
                <td key={r.kind} className={`num ${bAd(r.adapters)}`}>{r.adapters}</td>
              ))}
            </tr>
            <tr>
              <td>تغییر لازم برای افزودن یک سیستم</td>
              {res.map((r) => (
                <td key={r.kind} className={`num ${bAdd(r.addCost)}`}>{r.addCost}</td>
              ))}
            </tr>
            <tr>
              <td>تأخیر میانه / p95 (ms)</td>
              {res.map((r) => (
                <td key={r.kind} className={`num ${bP95(Math.round(r.p95))}`}>
                  {Math.round(r.p50)} / {Math.round(r.p95)}
                </td>
              ))}
            </tr>
            <tr>
              <td>میانگین انتظار فرستنده (ms)</td>
              {res.map((r) => (
                <td key={r.kind} className={`num ${bBlock(Math.round(r.blockedAvg))}`}>{Math.round(r.blockedAvg)}</td>
              ))}
            </tr>
            <tr>
              <td>پیام ناموفق هنگام خرابی</td>
              {res.map((r) => (
                <td key={r.kind} className={`num ${bFail(r.failed)}`}>{r.failed}</td>
              ))}
            </tr>
            <tr>
              <td>سهم ترافیک وابسته به یک نقطه</td>
              {res.map((r) => (
                <td key={r.kind} className="num">{Math.round(r.spof * 100)}٪</td>
              ))}
            </tr>
            <tr>
              <td>بیشترین صف انتظار (ms)</td>
              {res.map((r) => (
                <td key={r.kind} className="num">{Math.round(r.maxBacklog)}</td>
              ))}
            </tr>
          </tbody>
        </table>
        <div style={{ color: 'var(--mute)', fontSize: 12, marginTop: 8 }}>
          مدل ساده‌شده: پیام‌ها بین جفت‌های تصادفی سیستم رد و بدل می‌شوند. در نقطه‌به‌نقطه فرستنده همگام منتظر می‌ماند؛ در هاب و باس فرستنده فقط تا تأیید واسط منتظر می‌ماند و واسط پیام را تا برگشت گیرنده نگه می‌دارد. بار را بالا ببر تا هاب تک‌باجه‌ای اشباع شود.
        </div>
      </div>
    </div>
  )
}
