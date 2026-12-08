import { useEffect, useMemo, useRef, useState } from 'react'
import type { Graph, RunResult } from '../engine/types'
import { Scene3D, type Quality, type ViewName } from '../three/Scene3D'
import { sampleIndex } from '../three/math'
import type { Fx } from '../three/gpu'
import './net3d.css'

interface Props {
  graph: Graph
  result: RunResult | null
  time: number
  playing: boolean
  theme: 'dark' | 'light'
  selected: string | null
  onSelect: (id: string | null) => void
  followKey: string | null
}

const VIEWS: [ViewName, string][] = [
  ['overview', 'کلی'],
  ['top', 'از بالا'],
  ['follow', 'دنبال پیام'],
  ['node', 'تمرکز'],
]

const QUALITY: Quality[] = ['auto', 'high', 'mid', 'low']
const QLABEL: Record<Quality, string> = { auto: 'خودکار', high: 'بالا', mid: 'متوسط', low: 'کم' }

const KIND_FA: Record<string, string> = {
  source: 'منبع پیام',
  system: 'سیستم',
  queue: 'صف',
  topic: 'موضوع (Pub/Sub)',
  router: 'مسیریاب',
  splitter: 'تقسیم‌کننده',
  aggregator: 'تجمیع‌کننده',
  translator: 'مترجم قالب',
  enricher: 'غنی‌ساز',
  filter: 'فیلتر',
  idem: 'گیرنده‌ی یکتا',
  breaker: 'قطع‌کن مدار',
  dlq: 'صف پیام مرده',
}

function webglOk(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const FX_LABEL: [keyof Fx, string, string][] = [
  ['ao', 'انسداد محیطی', 'XeGTAO'],
  ['bloom', 'درخشش', 'Bloom'],
  ['blur', 'محوشدگی حرکتی', 'Motion Blur'],
]

function initialFx(): Fx {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('fx') : null
  if (q === null) return { ao: true, bloom: true, blur: true }
  const l = q.split(',')
  return { ao: l.includes('ao'), bloom: l.includes('bloom'), blur: l.includes('blur') }
}

function gpuHint(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator
}

export default function Network3D({ graph, result, time, playing, theme, selected, onSelect, followKey }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene3D | null>(null)
  const fpsRef = useRef<HTMLSpanElement>(null)
  const selectRef = useRef(onSelect)
  const [ok] = useState(webglOk)
  const [view, setView] = useState<ViewName>('overview')
  const [quality, setQuality] = useState<Quality>('auto')
  const [err, setErr] = useState<string | null>(null)
  const [gen, setGen] = useState(0)
  const [engine, setEngine] = useState<'gpu' | 'webgl'>(gpuHint() ? 'gpu' : 'webgl')
  const [live, setLive] = useState<'gpu' | 'webgl' | null>(null)
  const [fx, setFx] = useState<Fx>(initialFx)

  const [ready, setReady] = useState(0)
  const fxRef = useRef(fx)
  fxRef.current = fx
  selectRef.current = onSelect

  useEffect(() => {
    const cv = canvas.current
    if (!cv || !ok) return
    let s: Scene3D | null = null
    let dead = false
    let ro: ResizeObserver | null = null
    let iv = 0
    Scene3D.create(cv, theme, engine === 'gpu')
      .then((sc) => {
        if (dead) {
          sc.dispose()
          return
        }
        s = sc
        scene.current = sc
        setLive(sc.isGPU ? 'gpu' : 'webgl')
        sc.setFx(fxRef.current)
        sc.onPick((id) => selectRef.current(id))
        sc.resize()
        ro = new ResizeObserver(() => sc.resize())
        ro.observe(cv.parentElement as HTMLElement)
        iv = window.setInterval(() => {
          const st = sc.getStats()
          if (fpsRef.current) fpsRef.current.textContent = `${st.fps.toFixed(0)} FPS · ${QLABEL[st.quality as Quality] ?? st.quality}`
        }, 600)
        setReady((r) => r + 1)
      })
      .catch((e) => {
        if (dead) return
        if (engine === 'gpu') {
          setEngine('webgl')
          return
        }
        setErr(String((e as Error)?.message || e))
      })
    return () => {
      dead = true
      window.clearInterval(iv)
      ro?.disconnect()
      s?.dispose()
      scene.current = null
    }
  }, [ok, gen, engine])

  useEffect(() => {
    scene.current?.setTheme(theme)
  }, [theme, gen, ready])

  useEffect(() => {
    scene.current?.setGraph(graph)
  }, [graph, gen, ready])

  useEffect(() => {
    scene.current?.setResult(result)
  }, [result, graph, gen, ready])

  useEffect(() => {
    scene.current?.setTime(time, playing)
  }, [time, playing, result, graph, gen, ready])

  useEffect(() => {
    const s = scene.current
    if (!s) return
    s.highlight(selected ? [selected] : [])
    if (view === 'node') s.focusNode(selected)
  }, [selected, view, gen, ready])

  useEffect(() => {
    scene.current?.follow(followKey)
    if (followKey) {
      setView('follow')
      scene.current?.setView('follow')
    }
  }, [followKey, gen, ready])

  useEffect(() => {
    scene.current?.setFx(fx)
  }, [fx, ready])

  useEffect(() => {
    scene.current?.setQuality(quality)
  }, [quality, gen, ready])

  const pickView = (v: ViewName) => {
    setView(v)
    const s = scene.current
    if (!s) return
    s.setView(v)
    if (v === 'node') s.focusNode(selected)
  }

  const cycleQuality = () => setQuality((q) => QUALITY[(QUALITY.indexOf(q) + 1) % QUALITY.length])

  const card = useMemo(() => {
    if (!selected) return null
    const n = graph.nodes.find((x) => x.id === selected)
    if (!n) return null
    const st = result?.nodes[n.id]
    const sm = result && result.samples.length ? result.samples[sampleIndex(result.samples, time)] : null
    const down = sm ? sm.down[n.id] === 1 : false
    return { n, st, depth: sm ? sm.depth[n.id] ?? 0 : 0, busy: sm ? sm.busy[n.id] ?? 0 : 0, down }
  }, [selected, graph, result, time])

  if (!ok || err) {
    return (
      <div className="n3d-wrap">
        <div className="n3d-msg">
          <div>
            نمایش سه‌بعدی روی این دستگاه در دسترس نیست.
            <br />
            WebGL فعال نیست یا مرورگر آن را پشتیبانی نمی‌کند.
            {err ? <div style={{ direction: 'ltr', fontSize: 11 }}>{err}</div> : null}
            <br />
            <button
              onClick={() => {
                setErr(null)
                setGen((g) => g + 1)
              }}
            >
              تلاش دوباره
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="n3d-wrap">
      <canvas key={`${gen}-${engine}`} ref={canvas} className="n3d-canvas" />
      <div className="n3d-bar">
        <div className="n3d-seg">
          {VIEWS.map(([v, l]) => (
            <button key={v} className={view === v ? 'on' : ''} onClick={() => pickView(v)} disabled={v === 'follow' && !followKey}>
              {l}
            </button>
          ))}
        </div>
        <div className="n3d-seg n3d-fx">
          <button className={live === 'gpu' ? 'on' : ''} onClick={() => setEngine((e) => (e === 'gpu' ? 'webgl' : 'gpu'))} title="WebGPU + TSL">
            {live === 'gpu' ? 'WebGPU' : 'WebGL'}
          </button>
          {live === 'gpu'
            ? FX_LABEL.map(([k, l, en]) => (
                <button key={k} className={fx[k] ? 'on' : ''} title={en} onClick={() => setFx((f) => ({ ...f, [k]: !f[k] }))}>
                  {l}
                </button>
              ))
            : null}
        </div>
        <button className="n3d-q" onClick={cycleQuality}>
          کیفیت: {QLABEL[quality]}
        </button>
      </div>
      {card ? (
        <div className={card.down ? 'n3d-card down' : 'n3d-card'}>
          <b>{card.n.label}</b>
          <span>
            نوع <i>{KIND_FA[card.n.kind] ?? card.n.kind}</i>
          </span>
          <span>
            وضعیت <i>{card.down ? 'قطع' : 'سالم'}</i>
          </span>
          <span>
            صف <i>{card.depth.toLocaleString('fa')}</i>
          </span>
          <span>
            در حال پردازش <i>{card.busy.toLocaleString('fa')}</i>
          </span>
          {card.st ? (
            <>
              <span>
                دریافتی <i>{card.st.received.toLocaleString('fa')}</i>
              </span>
              <span>
                پردازش‌شده <i>{card.st.processed.toLocaleString('fa')}</i>
              </span>
              <span>
                ازدست‌رفته <i>{card.st.dropped.toLocaleString('fa')}</i>
              </span>
            </>
          ) : null}
        </div>
      ) : null}
      <div className="n3d-hint">کلیک روی هر ساختمان: اطلاعات زنده · چرخش با ماوس · زوم با چرخ</div>
      <span ref={fpsRef} className="n3d-fps" />
    </div>
  )
}
