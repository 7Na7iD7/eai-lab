import { useEffect, useMemo, useRef, useState } from 'react'
import { useFullscreen } from './useFullscreen'
import { RADAR_AXES, TOPO_FA, radarScores, addCost, adapterCount, compareTopologies, linkCount, type TopoKind, type TopoParams, type TopoResult } from '../engine/topology'
import { ESB_STAGES, Topo3D, esbStage, type TopoView } from '../three/topo3d'

const COL: Record<TopoKind, string> = { p2p: '#ff7a59', hub: '#ffb020', bus: '#38e1c6' }
const KINDS: TopoKind[] = ['p2p', 'hub', 'bus']
const DESC: Record<TopoKind, string> = {
  p2p: 'هر سیستم مستقیم با هر سیستم دیگر حرف می‌زند. اتصال‌ها با مربع تعداد سیستم‌ها بزرگ می‌شوند.',
  hub: 'همه‌ی ارتباط‌ها از یک واسط مرکزی می‌گذرد. ساده است ولی گلوگاه و نقطه‌ی شکست یگانه است.',
  bus: 'خوشه‌ای از واسط‌ها پیام را پخش می‌کند. اتصال‌ها خطی‌اند و خرابی یک واسط پوشانده می‌شود.',
}

const LEVELS: { id: number; title: string; sub: string }[] = [
  { id: 1, title: 'اتصال‌ها', sub: 'رشد مربعی در برابر خطی' },
  { id: 2, title: 'اوج بار', sub: 'گلوگاه واسط' },
  { id: 3, title: 'خرابی', sub: 'نقطه‌ی شکست یگانه' },
  { id: 4, title: 'سیستم جدید', sub: 'هزینه‌ی افزودن' },
  { id: 5, title: 'درون میان‌افزار', sub: 'سه وظیفه و Persist' },
  { id: 6, title: 'جمع‌بندی', sub: 'رادار و آزمون' },
]

const QUIZ: { q: string; o: string[]; a: number; why: string }[] = [
  {
    q: 'سازمانی ۳۰ سیستم دارد و هر ماه سیستم تازه اضافه می‌شود. کدام معماری کمترین هزینه‌ی تغییر را دارد؟',
    o: ['نقطه‌به‌نقطه', 'واسط (هاب یا باس)', 'هر دو یکسان‌اند'],
    a: 1,
    why: 'در نقطه‌به‌نقطه هر سیستم تازه به همه‌ی قبلی‌ها وصل می‌شود، با واسط فقط یک اتصال و یک آداپتور لازم است.',
  },
  {
    q: 'شبکه‌ای که نباید با خرابی یک جزء از کار بیفتد، کدام را انتخاب می‌کند؟',
    o: ['هاب تک‌نقطه‌ای', 'خوشه‌ی واسط (باس)', 'هیچ‌کدام'],
    a: 1,
    why: 'در هاب خرابی واسط کل ترافیک را قطع می‌کند، در باس بقیه‌ی واسط‌ها بار را می‌گیرند.',
  },
  {
    q: 'در اوج بار کدام یک زودتر اشباع می‌شود وقتی ظرفیت واسط کم است؟',
    o: ['هاب مرکزی', 'باس سه‌تایی', 'نقطه‌به‌نقطه'],
    a: 0,
    why: 'تمام پیام‌ها از یک نقطه می‌گذرند و صف همان‌جا ساخته می‌شود.',
  },
]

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

function best<T extends number>(vals: T[]) {
  const lo = Math.min(...vals)
  const hi = Math.max(...vals)
  return (v: T) => (v === lo && lo !== hi ? 'best' : v === hi && lo !== hi ? 'worst' : '')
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
      <rect x={80} y={0} width={40} height={50} fill="#ff4d5e" opacity={0.08} />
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
  const cx = ((Math.min(n, maxN) - 2) / (maxN - 2)) * 280 + 10
  return (
    <svg viewBox="0 0 300 165" style={{ width: '100%', maxHeight: 190 }}>
      <path d={pts('p2p')} fill="none" stroke={COL.p2p} strokeWidth={2.4} />
      <path d={pts('hub')} fill="none" stroke={COL.hub} strokeWidth={2.4} />
      <line x1={10} x2={290} y1={150} y2={150} stroke="var(--line)" />
      <line x1={cx} x2={cx} y1={10} y2={150} stroke="var(--accent)" strokeDasharray="3 3" />
      <text x={12} y={16} fontSize={10} fill={COL.p2p}>
        n(n−1)/2 = {linkCount('p2p', n)}
      </text>
      <text x={12} y={30} fontSize={10} fill={COL.hub}>
        n = {n}
      </text>
    </svg>
  )
}

function Radar({ res }: { res: TopoResult[] }) {
  const axes = RADAR_AXES
  const scores = radarScores(res)
  const val = (r: TopoResult) => scores[r.kind]
  const cx = 150
  const cy = 120
  const Rr = 88
  const pt = (i: number, v: number) => {
    const a = (i / axes.length) * Math.PI * 2 - Math.PI / 2
    return [cx + Math.cos(a) * Rr * v, cy + Math.sin(a) * Rr * v]
  }
  return (
    <svg viewBox="0 0 300 250" style={{ width: '100%', maxHeight: 290 }}>
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <polygon key={g} points={axes.map((_, i) => pt(i, g).join(',')).join(' ')} fill="none" stroke="var(--line)" />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pt(i, 1.16)
        return (
          <text key={a} x={x} y={y + 3} textAnchor="middle" fontSize={10} fill="var(--mute)">
            {a}
          </text>
        )
      })}
      {res.map((r) => (
        <polygon key={r.kind} points={val(r).map((v, i) => pt(i, Math.max(0.04, v)).join(',')).join(' ')} fill={COL[r.kind]} fillOpacity={0.16} stroke={COL[r.kind]} strokeWidth={2} />
      ))}
    </svg>
  )
}

export default function TopoLab({ theme = 'dark' }: { theme?: 'dark' | 'light' }) {
  const [level, setLevel] = useState(1)
  const [p, setP] = useState<TopoParams>({ n: 6, rate: 80, svc: 25, hubSvc: 5, hubC: 2, failure: true, seed: 1 })
  const [fresh, setFresh] = useState(0)
  const [failT, setFailT] = useState(0.3)
  const [auto, setAuto] = useState(true)
  const [esbT, setEsbT] = useState(0)
  const [esbPlay, setEsbPlay] = useState(true)
  const [focus, setFocus] = useState<TopoKind | null>(null)
  const [ans, setAns] = useState<Record<number, number>>({})
  const [orbit, setOrbit] = useState(true)
  const cv = useRef<HTMLCanvasElement>(null)
  const stageBox = useRef<HTMLDivElement>(null)
  const { full, toggle: toggleFull } = useFullscreen(stageBox)
  const scene = useRef<Topo3D | null>(null)

  const eff = { ...p, n: p.n + fresh }
  const res = useMemo(() => compareTopologies(eff), [p, fresh])
  const set = (patch: Partial<TopoParams>) => setP((o) => ({ ...o, ...patch }))

  useEffect(() => {
    if (level !== 3 || !auto) return
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      setFailT(((now - t0) / 9000) % 1)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [level, auto])

  useEffect(() => {
    if (level !== 5 || !esbPlay) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setEsbT((x) => (x + dt / 14) % 1)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [level, esbPlay])

  const util = useMemo<Record<TopoKind, number>>(
    () => ({
      p2p: (eff.rate / eff.n) * (eff.svc / 1000) / 2,
      hub: (eff.rate * eff.hubSvc) / 1000 / eff.hubC,
      bus: (eff.rate * eff.hubSvc) / 1000 / (eff.hubC * 3),
    }),
    [p, fresh],
  )

  useEffect(() => {
    scene.current?.setOrbit(orbit)
  }, [orbit, level, theme])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key.toLowerCase() === 'o' && stageBox.current?.offsetParent) setOrbit((v) => !v)
      if (full && e.key === 'ArrowLeft') setLevel((l) => Math.min(6, l + 1))
      if (full && e.key === 'ArrowRight') setLevel((l) => Math.max(1, l - 1))
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [full])

  useEffect(() => {
    const c = cv.current
    if (!c) return
    const s = new Topo3D(c, theme)
    scene.current = s
    const ro = new ResizeObserver(() => s.resize())
    ro.observe(c)
    return () => {
      ro.disconnect()
      s.dispose()
      scene.current = null
    }
  }, [theme])

  useEffect(() => {
    const v: TopoView = {
      n: eff.n,
      fresh,
      rate: eff.rate,
      heat: level === 2 ? util : { p2p: 0, hub: 0, bus: 0 },
      failT: level === 3 ? failT : null,
      focus,
      esb: level === 5 ? esbT : null,
      summary: level === 6 ? radarScores(res) : null,
    }
    scene.current?.set(v)
  }, [p, fresh, level, failT, util, focus, theme, esbT, res])

  useEffect(() => {
    if (level !== 4) setFresh(0)
  }, [level])

  const bP95 = best(res.map((r) => Math.round(r.p95)))
  const bFail = best(res.map((r) => r.failed))
  const bBlock = best(res.map((r) => Math.round(r.blockedAvg)))
  const bLinks = best(res.map((r) => r.links))
  const bAdd = best(res.map((r) => r.addCost))
  const bAd = best(res.map((r) => r.adapters))
  const score = Object.keys(ans).filter((i) => ans[Number(i)] === QUIZ[Number(i)].a).length

  return (
    <div className="lab topo3">
      <div className="lv-bar">
        {LEVELS.map((l) => (
          <button key={l.id} className={`lv ${level === l.id ? 'on' : ''} ${level > l.id ? 'done' : ''}`} onClick={() => setLevel(l.id)}>
            <i>{l.id}</i>
            <b>{l.title}</b>
            <span>{l.sub}</span>
          </button>
        ))}
      </div>

      <div className="topo-main">
        <div className={`topo-stage ${level === 5 ? 'esb' : ''}`} ref={stageBox}>
          <canvas ref={cv} className="topo-canvas" />
          <div className="topo-tools">
            <button className={orbit ? 'on' : ''} onClick={() => setOrbit((v) => !v)} title="چرخش خودکار دوربین (O)">
              چرخش
            </button>
            <button className={full ? 'on' : ''} onClick={toggleFull} title="تمام‌صفحه (F)">
              {full ? 'خروج' : 'تمام‌صفحه'}
            </button>
          </div>
          <div className="topo-fs">
            <div className="topo-fs-head">
              <i>{level}</i>
              <div>
                <b>{LEVELS[level - 1].title}</b>
                <small>{LEVELS[level - 1].sub}</small>
              </div>
            </div>
            <div className="topo-fs-nav">
              <button disabled={level <= 1} onClick={() => setLevel(level - 1)}>
                ‹ قبلی
              </button>
              <button disabled={level >= 6} onClick={() => setLevel(level + 1)}>
                بعدی ›
              </button>
            </div>
            {level <= 4 ? (
              <label>
                تعداد سیستم‌ها: <b className="mono">{p.n}</b>
                <input type="range" min={2} max={12} step={1} value={p.n} onChange={(e) => setP({ ...p, n: Number(e.target.value) })} />
              </label>
            ) : null}
            {level === 5 ? (
              <label>
                <button onClick={() => setEsbPlay((v) => !v)}>{esbPlay ? 'توقف' : 'پخش'}</button>
                <input type="range" min={0} max={0.999} step={0.001} value={esbT} onChange={(e) => (setEsbPlay(false), setEsbT(Number(e.target.value)))} />
              </label>
            ) : null}
            <div className="topo-fs-keys">
              <kbd>←</kbd>
              <kbd>→</kbd> سطح
              <kbd>O</kbd> چرخش
              <kbd>F</kbd> خروج
            </div>
          </div>
          <div className="topo-titles">
            {KINDS.map((k) => (
              <button key={k} className={focus === k ? 'on' : ''} style={{ color: COL[k], borderColor: focus === k ? COL[k] : 'transparent' }} onClick={() => setFocus(focus === k ? null : k)}>
                {TOPO_FA[k]}
                <small>{DESC[k]}</small>
              </button>
            ))}
          </div>
          <div className="topo-hud" style={level === 6 ? { display: 'none' } : undefined}>
            {KINDS.map((k, i) => (
              <div key={k} style={{ color: COL[k] }}>
                <b className="mono">{level === 2 ? `${Math.round(Math.min(1, util[k]) * 100)}٪` : level === 3 ? res[i].failed : level === 4 ? (k === 'p2p' ? p.n : 1) : res[i].links}</b>
                <span>{level === 2 ? 'بار واسط' : level === 3 ? 'پیام ناموفق' : level === 4 ? 'تغییر لازم' : 'اتصال'}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="topo-side">
          {level === 1 && (
            <div className="card">
              <h3>سطح ۱ · چرا اتصال‌ها منفجر می‌شوند؟</h3>
              <Slider label="تعداد سیستم‌ها" v={p.n} min={3} max={14} set={(n) => set({ n })} />
              <LinksChart n={p.n} />
              <div className="note">
                با {p.n} سیستم: نقطه‌به‌نقطه <b className="mono">{linkCount('p2p', p.n)}</b> اتصال و <b className="mono">{adapterCount('p2p', p.n)}</b> آداپتور می‌خواهد، ولی واسط فقط <b className="mono">{p.n}</b> اتصال.
              </div>
            </div>
          )}
          {level === 2 && (
            <div className="card">
              <h3>سطح ۲ · اوج بار و گلوگاه</h3>
              <Slider label="بار کل" v={p.rate} min={10} max={900} step={10} set={(rate) => set({ rate })} unit="/s" />
              <Slider label="زمان سرویس واسط" v={p.hubSvc} min={1} max={20} set={(hubSvc) => set({ hubSvc })} unit="ms" />
              <Slider label="باجه‌های واسط" v={p.hubC} min={1} max={4} set={(hubC) => set({ hubC })} />
              {KINDS.map((k, i) => (
                <div key={k} className="ubar">
                  <span style={{ color: COL[k] }}>{TOPO_FA[k]}</span>
                  <div>
                    <i style={{ width: `${Math.min(100, util[k] * 100)}%`, background: util[k] >= 1 ? '#ff4d5e' : COL[k] }} />
                  </div>
                  <em className="mono">p95 {Math.round(res[i].p95)}ms</em>
                </div>
              ))}
              <div className="note">رنگ واسط‌ها با فشار بار از رنگ خودشان به قرمز می‌رود. بار را بالا ببر تا هاب تک‌نقطه‌ای اول سرخ شود.</div>
            </div>
          )}
          {level === 3 && (
            <div className="card">
              <h3>سطح ۳ · وقتی یک نقطه می‌میرد</h3>
              <div className="field" style={{ gridTemplateColumns: '120px 1fr 54px' }}>
                <label>زمان</label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={failT}
                  onChange={(e) => {
                    setAuto(false)
                    setFailT(Number(e.target.value))
                  }}
                />
                <button className={`sw ${auto ? 'on' : ''}`} onClick={() => setAuto(!auto)} />
              </div>
              {KINDS.map((k, i) => (
                <div key={k}>
                  <div style={{ color: COL[k], fontSize: 12, fontWeight: 700 }}>{TOPO_FA[k]}</div>
                  <Bars r={res[i]} />
                </div>
              ))}
              <div className="note">ناحیه‌ی قرمز کم‌رنگ ۴۰٪ تا ۶۰٪ زمان است. نقطه‌به‌نقطه سیستم ۱، هاب خود واسط و باس یکی از سه واسط را از دست می‌دهد.</div>
            </div>
          )}
          {level === 4 && (
            <div className="card">
              <h3>سطح ۴ · افزودن سیستم شماره‌ی {p.n + fresh + 1}</h3>
              <div style={{ display: 'flex', gap: 8, margin: '6px 0' }}>
                <button className="btn" disabled={fresh >= 4} onClick={() => setFresh(fresh + 1)}>
                  + سیستم جدید
                </button>
                <button className="btn ghost" onClick={() => setFresh(0)}>
                  بازنشانی
                </button>
              </div>
              {KINDS.map((k) => (
                <div key={k} className="ubar">
                  <span style={{ color: COL[k] }}>{TOPO_FA[k]}</span>
                  <div>
                    <i style={{ width: `${Math.min(100, (addCost(k, p.n + fresh) / (p.n + fresh)) * 100)}%`, background: COL[k] }} />
                  </div>
                  <em className="mono">{addCost(k, p.n + fresh)} تغییر</em>
                </div>
              ))}
              <div className="note">خطوط سفید اتصال‌های تازه‌اند. در نقطه‌به‌نقطه سیستم جدید باید با همه‌ی {p.n + fresh} سیستم قبلی هماهنگ شود، در واسط فقط یک آداپتور به واسط.</div>
            </div>
          )}
          {level === 5 && (
            <div className="card">
              <h3>سطح ۵ · درون میان‌افزار</h3>
              <div className="note" style={{ marginBottom: 8 }}>
                سناریوی «پرداخت و نهایی‌سازی سفارش»: یک پیام JSON باید هم‌زمان به چهار مقصد برسد و انبار قدیمی (Oracle) خاموش است.
              </div>
              <div className="esb-steps">
                {ESB_STAGES.map((n, i) => (
                  <div key={n} className={esbStage(esbT) === i ? 'on' : esbStage(esbT) > i ? 'done' : ''}>
                    <i>{i + 1}</i>
                    <span>{n}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, margin: '8px 0' }}>
                <button className="btn" onClick={() => setEsbPlay(!esbPlay)}>
                  {esbPlay ? 'توقف' : 'پخش'}
                </button>
                <input type="range" min={0} max={0.999} step={0.001} value={esbT} onChange={(e) => (setEsbPlay(false), setEsbT(Number(e.target.value)))} style={{ flex: 1 }} />
              </div>
              <div className="note">
                {[
                  'برنامه‌ی پرداخت فقط با میان‌افزار حرف می‌زند، نه با چهار سیستم.',
                  'Security & Authentication: هویت فرستنده و مجوز او بررسی می‌شود.',
                  'Message Transformation: JSON به قالب مقصد (مثلاً XML) تبدیل می‌شود.',
                  'Message Routing: میان‌افزار می‌داند پیام به کدام مقصدها برود.',
                  'پیام هم‌زمان به SMS، فاکتور و بسته‌بندی می‌رسد.',
                  'مقصد خاموش است؛ پیام در صف ذخیره می‌ماند (Persist) و با تلاش مجدد تحویل می‌شود. هیچ پیامی گم نمی‌شود.',
                ][esbStage(esbT)]}
              </div>
            </div>
          )}
          {level === 6 && (
            <div className="card">
              <h3>سطح ۶ · جمع‌بندی</h3>
              <Radar res={res} />
              <div className="legend">
                {KINDS.map((k) => (
                  <span key={k} style={{ marginInlineEnd: 10 }}>
                    <i style={{ background: COL[k] }} />
                    {TOPO_FA[k]}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {level === 6 && (
        <div className="cards" style={{ gridTemplateColumns: '1.3fr 1fr', marginTop: 12 }}>
          <div className="card">
            <table className="tbl">
              <thead>
                <tr>
                  <th>معیار</th>
                  {KINDS.map((k) => (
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
                  <td>آداپتور لازم</td>
                  {res.map((r) => (
                    <td key={r.kind} className={`num ${bAd(r.adapters)}`}>{r.adapters}</td>
                  ))}
                </tr>
                <tr>
                  <td>تغییر برای افزودن یک سیستم</td>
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
                  <td>انتظار فرستنده (ms)</td>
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
              </tbody>
            </table>
          </div>
          <div className="card">
            <h3>آزمون انتخاب معماری ({score}/{QUIZ.length})</h3>
            {QUIZ.map((q, qi) => (
              <div key={qi} className="quiz">
                <div>{q.q}</div>
                {q.o.map((o, oi) => {
                  const picked = ans[qi] === oi
                  const done = ans[qi] !== undefined
                  return (
                    <button key={oi} className={`opt ${done && oi === q.a ? 'right' : picked ? 'wrong' : ''}`} disabled={done} onClick={() => setAns({ ...ans, [qi]: oi })}>
                      {o}
                    </button>
                  )
                })}
                {ans[qi] !== undefined && <div className="note">{q.why}</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
