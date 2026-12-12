import { useEffect, useMemo, useRef, useState } from 'react'
import type { Graph, RunResult } from '../engine/types'
import { Scene3D, type Quality, type SmartStyle, type ViewName } from '../three/Scene3D'
import { sampleIndex } from '../three/math'
import type { Fx } from '../three/gpu'
import { Sound } from '../three/sound'
import { buildStory, stepAt } from '../three/cues'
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
  onSeek?: (t: number) => void
  onPlay?: () => void
  onPause?: () => void
  subscribe?: (f: (t: number) => void) => () => void
  getT?: () => number
}

const VIEWS: [ViewName, string][] = [
  ['smart', 'هوشمند'],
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

const HOURS: [number, string][] = [
  [8, 'صبح'],
  [13, 'ظهر'],
  [18.5, 'غروب'],
  [22, 'شب'],
]

function gpuHint(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator
}

export default function Network3D({ graph, result, time, playing, theme, selected, onSelect, followKey, onSeek, onPlay, onPause, subscribe, getT }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene3D | null>(null)
  const fpsRef = useRef<HTMLSpanElement>(null)
  const selectRef = useRef(onSelect)
  const [ok] = useState(webglOk)
  const [view, setView] = useState<ViewName>('smart')
  const [smartStyle, setSmartStyle] = useState<SmartStyle>('mid')
  const [quality, setQuality] = useState<Quality>('auto')
  const [err, setErr] = useState<string | null>(null)
  const [gen, setGen] = useState(0)
  const [engine, setEngine] = useState<'gpu' | 'webgl'>(gpuHint() ? 'gpu' : 'webgl')
  const [live, setLive] = useState<'gpu' | 'webgl' | null>(null)
  const [fx, setFx] = useState<Fx>(initialFx)

  const [ready, setReady] = useState(0)
  const [soundOn, setSoundOn] = useState(false)
  const [hour, setHour] = useState(theme === 'dark' ? 21.5 : 13)
  const [rain, setRain] = useState(false)
  const [orbit, setOrbit] = useState(true)
  const [vol, setVol] = useState(0.6)
  const [cinema, setCinema] = useState(false)
  const [storyOpen, setStoryOpen] = useState(true)
  const [full, setFull] = useState(false)
  const soundRef = useRef<Sound | null>(null)
  const meterRef = useRef<HTMLSpanElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const story = useMemo(() => (result ? buildStory(result) : []), [result])
  const step = stepAt(story, time)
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
    scene.current?.setTime(playing && getT ? getT() : time, playing)
  }, [time, playing, result, graph, gen, ready, getT])

  useEffect(() => {
    if (!subscribe || !playing) return
    return subscribe((t) => scene.current?.setTime(t, true))
  }, [subscribe, playing, ready])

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

  useEffect(() => {
    if (!soundOn) {
      scene.current?.setSound(null)
      soundRef.current?.dispose()
      soundRef.current = null
      return
    }
    const snd = new Sound()
    snd.resume()
    snd.setVolume(vol)
    soundRef.current = snd
    scene.current?.setSound(snd)
    const iv = window.setInterval(() => {
      if (meterRef.current) meterRef.current.style.setProperty('--lv', String(snd.level()))
    }, 80)
    return () => {
      window.clearInterval(iv)
      scene.current?.setSound(null)
      snd.dispose()
      soundRef.current = null
    }
  }, [soundOn, ready, gen])

  useEffect(() => {
    setHour(theme === 'dark' ? 21.5 : 13)
  }, [theme])

  useEffect(() => {
    scene.current?.setHour(hour)
  }, [hour, ready, theme])

  useEffect(() => {
    scene.current?.setRain(rain)
  }, [rain, ready])

  useEffect(() => {
    scene.current?.setOrbit(orbit && playing)
  }, [orbit, playing, ready])

  useEffect(() => {
    soundRef.current?.setVolume(vol)
  }, [vol])

  useEffect(() => {
    scene.current?.setCinema(cinema)
    if (!cinema) return
    const st = story[step]
    if (st && st.node) {
      setView('node')
      scene.current?.focusNode(st.node, 1.9)
    } else {
      setView('overview')
      scene.current?.setView('overview')
    }
  }, [cinema, step, story, ready])

  useEffect(() => {
    const f = () => setFull(document.fullscreenElement === wrapRef.current)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key === 'c' || e.key === 'C') setCinema((v) => !v)
      if (e.key === 'm' || e.key === 'M') setSoundOn((v) => !v)
      if (e.key === 'f' || e.key === 'F') toggleFull()
      if (e.key === 'o' || e.key === 'O') setOrbit((v) => !v)
      if (e.key === 'r' || e.key === 'R') setRain((v) => !v)
      if (e.key === 'h' || e.key === 'H') setHour((h) => HOURS.find(([x]) => x > h + 0.5)?.[0] ?? HOURS[0][0])
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const toggleFull = () => {
    const el = wrapRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void el.requestFullscreen?.()
  }

  const startCinema = () => {
    const on = !cinema
    setCinema(on)
    if (on) {
      onSeek?.(0)
      onPlay?.()
    } else onPause?.()
  }

  const pickView = (v: ViewName) => {
    setView(v)
    const s = scene.current
    if (!s) return
    s.setView(v)
    if (v === 'node') s.focusNode(selected)
  }

  useEffect(() => {
    scene.current?.setSmartStyle(smartStyle)
  }, [smartStyle, ready])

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
    <div className="n3d-wrap" ref={wrapRef}>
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
        {view === 'smart' && (
          <div className="n3d-seg" title="فاصله‌ی دوربین هوشمند">
            {([['close', 'نزدیک'], ['mid', 'متوسط'], ['wide', 'دور']] as [SmartStyle, string][]).map(([k, l]) => (
              <button key={k} className={smartStyle === k ? 'on' : ''} onClick={() => setSmartStyle(k)}>
                {l}
              </button>
            ))}
          </div>
        )}
        <button className={`n3d-q ${cinema ? 'hot' : ''}`} onClick={startCinema} title="C">
          {cinema ? 'توقف سینما' : 'حالت سینما'}
        </button>
        <div className="n3d-seg n3d-snd">
          <button className={soundOn ? 'on' : ''} onClick={() => setSoundOn((v) => !v)} title="M">
            صدای فضایی
          </button>
          {soundOn ? (
            <>
              <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(Number(e.target.value))} />
              <span ref={meterRef} className="n3d-meter" />
            </>
          ) : null}
        </div>
        <div className="n3d-seg n3d-hour">
          {HOURS.map(([h, l]) => (
            <button key={l} className={Math.abs(hour - h) < 0.75 ? 'on' : ''} onClick={() => setHour(h)}>
              {l}
            </button>
          ))}
          <input type="range" min={0} max={24} step={0.25} value={hour} onChange={(e) => setHour(Number(e.target.value))} title="ساعت روز" />
          <button className={orbit ? 'on' : ''} onClick={() => setOrbit((v) => !v)} title="چرخش خودکار دوربین هنگام اجرا (O)">
            چرخش
          </button>
          <button className={rain ? 'on' : ''} onClick={() => setRain((r) => !r)} title="باران (R)">
            باران
          </button>
          <span className="mono n3d-clock">{`${String(Math.floor(hour) % 24).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`}</span>
        </div>
        <button className="n3d-q" onClick={toggleFull} title="F">
          {full ? 'خروج' : 'تمام‌صفحه'}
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
      {story.length > 0 ? (
        <div className={`n3d-story ${storyOpen ? '' : 'shut'}`}>
          <button className="n3d-story-h" onClick={() => setStoryOpen((v) => !v)}>
            داستان اجرا {storyOpen ? '▾' : '▸'}
          </button>
          {storyOpen
            ? story.map((st, i) => (
                <button key={i} className={`n3d-step ${st.level} ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`} onClick={() => onSeek?.(st.t)}>
                  <i />
                  <b>{st.title}</b>
                  <small className="mono">{(st.t / 1000).toFixed(1)}s</small>
                </button>
              ))
            : null}
        </div>
      ) : null}
      {cinema && story[step] ? (
        <div className={`n3d-cap ${story[step].level}`} key={step}>
          <b>{story[step].title}</b>
          <span>{story[step].text}</span>
        </div>
      ) : null}
      <div className="n3d-hint">کلیک روی هر ساختمان: اطلاعات زنده · C سینما · M صدا · F تمام‌صفحه</div>
      <span ref={fpsRef} className="n3d-fps" />
    </div>
  )
}
