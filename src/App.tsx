import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Fault, Finding, Graph } from './engine/types'
import { diagnoseCached, runCached } from './engine/cache'
import { SCENARIOS, scenarioById } from './engine/scenarios'
import { clone } from './engine/util'
import type { Action, Tab } from './engine/assistant'
import { usePlayback } from './hooks/usePlayback'
import { markSeen, readLast, readSeen, writeLast } from './lib/progress'
import Canvas, { type Sel } from './components/Canvas'
import Inspector from './components/Inspector'
import Insights from './components/Insights'
import Timeline from './components/Timeline'
import Palette from './components/Palette'

const Home = lazy(() => import('./components/Home'))
const loadCity = () => import('./components/Network3D')
const loadTopo = () => import('./components/TopoLab')
const loadLessons = () => import('./components/Lessons3D')
const Network3D = lazy(loadCity)
const TopoLab = lazy(loadTopo)
const Lessons3D = lazy(loadLessons)
const PRELOAD: Record<string, () => Promise<unknown>> = { city: loadCity, topo: loadTopo, lessons: loadLessons }

const TABS: [Tab, string][] = [
  ['home', 'خانه'],
  ['studio', 'استودیو'],
  ['city', 'شهر سه‌بعدی'],
  ['topo', 'مقایسه‌ی معماری'],
  ['lessons', 'آزمایشگاه مفاهیم'],
]

function initialTheme(): 'dark' | 'light' {
  try {
    const t = localStorage.getItem('eai-theme')
    if (t === 'light' || t === 'dark') return t
  } catch {
    return 'dark'
  }
  return 'dark'
}

export default function App() {
  const first = scenarioById('queue')
  const [sid, setSid] = useState(first.id)
  const [graph, setGraph] = useState<Graph>(() => clone(first.graph))
  const [faults, setFaults] = useState<Fault[]>(first.faults)
  const [seed, setSeed] = useState(first.seed)
  const [tab, setTab] = useState<Tab>('home')
  const [seen, setSeen] = useState(readSeen)
  const lastRef = useRef(readLast())
  const [sel, setSel] = useState<Sel>(null)
  const [follow, setFollow] = useState<string | null>(null)
  const [theme, setTheme] = useState<'dark' | 'light'>(initialTheme)
  const [palette, setPalette] = useState(false)
  const autoplay = useRef(true)

  const simKey = JSON.stringify({ n: graph.nodes.map((n) => [n.id, n.kind, n.cfg]), e: graph.edges, f: faults, s: seed })
  const result = useMemo(() => runCached(graph, { seed, faults }), [simKey])
  const findings = useMemo(() => diagnoseCached(result), [result])
  const pb = usePlayback(result.end + 200)

  useEffect(() => {
    const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    const queue = ['city', 'lessons', 'topo']
    let id = 0
    let tm = 0
    let dead = false
    const next = () => {
      const k = queue.shift()
      if (!k || dead) return
      void PRELOAD[k]()
        .catch(() => undefined)
        .then(() => {
          if (dead) return
          tm = window.setTimeout(() => {
            id = idle ? idle(next, { timeout: 6000 }) : window.setTimeout(next, 800)
          }, 2500)
        })
    }
    const t0 = window.setTimeout(() => {
      id = idle ? idle(next, { timeout: 8000 }) : window.setTimeout(next, 800)
    }, 5000)
    return () => {
      dead = true
      window.clearTimeout(t0)
      window.clearTimeout(tm)
      if (!idle) window.clearTimeout(id)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('eai-theme', theme)
    } catch {
      return
    }
  }, [theme])

  useEffect(() => {
    if (autoplay.current) {
      autoplay.current = false
      pb.restart()
    } else pb.reset()
  }, [result])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const load = useCallback((id: string) => {
    const s = scenarioById(id)
    autoplay.current = true
    setSid(id)
    setGraph(clone(s.graph))
    setFaults(s.faults.map((f) => ({ ...f })))
    setSeed(s.seed)
    setSel(null)
    setFollow(null)
  }, [])

  const changeGraph = useCallback((g: Graph) => setGraph(g), [])

  const applyFix = (f: Finding) => {
    if (!f.fix) return
    autoplay.current = true
    setGraph(f.fix.apply(graph))
  }

  const replay = (plan: Fault[], s: number) => {
    autoplay.current = true
    setFaults(plan)
    setSeed(s)
    setTab('studio')
  }

  const adopt = (g: Graph) => {
    autoplay.current = true
    setGraph(g)
    setTab('studio')
  }

  const actions = (list: Action[]): string | void => {
    let extra = ''
    let g = graph
    let fs = faults
    for (const a of list) {
      switch (a.type) {
        case 'scenario':
          load(a.id)
          g = clone(scenarioById(a.id).graph)
          fs = scenarioById(a.id).faults
          break
        case 'down':
          fs = [...fs, { id: `a${Date.now().toString(36)}`, kind: 'down', node: a.node, t0: a.t0, t1: a.t1, factor: 1 }]
          setFaults(fs)
          break
        case 'slow':
          fs = [...fs, { id: `a${Date.now().toString(36)}`, kind: 'slow', node: a.node, t0: a.t0, t1: a.t1, factor: a.factor }]
          setFaults(fs)
          break
        case 'count':
        case 'rate': {
          g = { ...g, nodes: g.nodes.map((n, i) => (n.kind === 'source' && g.nodes.findIndex((x) => x.kind === 'source') === i ? { ...n, cfg: { ...n.cfg, [a.type === 'count' ? 'count' : 'rate']: a.n } } : n)) }
          setGraph(g)
          break
        }
        case 'fix': {
          const f = findings.find((x) => x.fix)
          if (f) applyFix(f)
          else extra = 'راه‌حل خودکاری برای این اجرا پیدا نشد.'
          break
        }
        case 'run':
          autoplay.current = true
          pb.restart()
          break
        case 'play':
          pb.play()
          break
        case 'clear':
          fs = []
          setFaults([])
          break
        case 'tab':
          setTab(a.tab)
          break
        case 'explain':
          extra = findings.slice(0, 4).map((f) => `• ${f.title}. ${f.why}`).join('\n')
          break
      }
    }
    return extra || undefined
  }

  const LESSON_OF: Record<string, string> = { direct: 'rpc', fire: 'hohpe', queue: 'hohpe', exact: 'sockets', vip: 'cascade', split: 'saga', hospital: 'hospital', poison: 'cascade', storm: 'cascade', free: 'cs' }
  const openLesson = (id: string) => {
    try {
      localStorage.setItem('eai-lesson', id)
    } catch {
      return
    } finally {
      setTab('lessons')
    }
  }
  const sc = scenarioById(sid)
  const showSide = tab === 'studio' || tab === 'city'

  useEffect(() => {
    if (tab === 'studio' || tab === 'city') {
      markSeen('scenarios', sid)
      setSeen(readSeen())
    }
    if (tab !== 'home') writeLast({ tab, sid, lesson: (() => { try { return localStorage.getItem('eai-lesson') } catch { return null } })() })
  }, [tab, sid])

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <div className="logo">EAI</div>
          <div>
            آزمایشگاه یکپارچه‌سازی سازمانی
            <small>موتور پیام‌رسانی · الگوهای EIP · شهر سه‌بعدی · توپولوژی</small>
          </div>
        </div>
        <nav className="tabs">
          {TABS.map(([k, l]) => (
            <button key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)} onPointerEnter={() => void PRELOAD[k]?.()} onFocus={() => void PRELOAD[k]?.()}>
              {l}
            </button>
          ))}
        </nav>
        <span className="spacer" />
        <button className="btn" onClick={() => setPalette(true)}>
          دستیار <span className="mono" style={{ opacity: 0.6 }}>Ctrl K</span>
        </button>
        <button className="btn" onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))} aria-label="تم">
          {theme === 'dark' ? '☀' : '☾'}
        </button>
      </header>

      <div className="main" style={showSide ? undefined : { gridTemplateColumns: '1fr' }}>
        {showSide && (
          <aside className="col l">
            <div className="scroll">
              <div className="panel">
                <div className="ph">سناریوها</div>
                <div className="pad">
                  {SCENARIOS.map((s) => (
                    <button key={s.id} className={`scn ${s.id === sid ? 'on' : ''}`} onClick={() => load(s.id)}>
                      <div className="ch">{s.chapter}</div>
                      <div className="tt">{s.title}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="panel">
                <div className="ph">{sc.title}</div>
                <div className="pad">
                  <div>{sc.brief}</div>
                  <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => openLesson(LESSON_OF[sc.id] ?? 'cs')}>
                    درس سه‌بعدی مرتبط با این سناریو
                  </button>
                  <ul className="learn">
                    {sc.learn.map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </aside>
        )}

        <section className="center">
          <div className="stage" style={tab === 'studio' || tab === 'city' ? undefined : { background: 'var(--bg)' }}>
            {tab === 'home' && (
              <Suspense fallback={<div className="pad">در حال بارگذاری…</div>}>
                <Home
                  theme={theme}
                  onTab={setTab}
                  onScenario={(id) => {
                    load(id)
                    setTab('studio')
                  }}
                  onLesson={openLesson}
                  seen={seen}
                  last={lastRef.current}
                />
              </Suspense>
            )}
            {tab === 'studio' && (
              <Canvas
                graph={graph}
                result={result}
                time={pb.t}
                selected={sel}
                onSelect={setSel}
                onChange={changeGraph}
                followKey={follow}
                onFollow={(k) => setFollow(k)}
              />
            )}
            {tab === 'city' && (
              <Suspense fallback={<div className="pad">در حال بارگذاری صحنه…</div>}>
                <Network3D
                  graph={graph}
                  result={result}
                  time={pb.t}
                  subscribe={pb.subscribe}
                  getT={pb.getT}
                  playing={pb.playing}
                  theme={theme}
                  selected={sel?.type === 'node' ? sel.id : null}
                  onSelect={(id) => setSel(id ? { type: 'node', id } : null)}
                  followKey={follow}
                  onSeek={pb.seek}
                  onPlay={pb.play}
                  onPause={pb.pause}
                />
              </Suspense>
            )}
            {tab === 'topo' && (
              <Suspense fallback={<div className="pad">در حال بارگذاری صحنه…</div>}>
                <TopoLab theme={theme} />
              </Suspense>
            )}
            {tab === 'lessons' && (
              <Suspense fallback={<div className="pad">در حال بارگذاری صحنه…</div>}>
                <Lessons3D theme={theme} />
              </Suspense>
            )}
          </div>
          {showSide && (
            <Timeline
              result={result}
              faults={faults}
              t={pb.t}
              playing={pb.playing}
              speed={pb.speed}
              onSeek={pb.seek}
              onPlay={pb.play}
              onPause={pb.pause}
              onRestart={pb.restart}
              onSpeed={pb.setSpeed}
            />
          )}
        </section>

        {showSide && (
          <aside className="col r">
            <div className="scroll">
              <Inspector graph={graph} selected={sel} faults={faults} onGraph={changeGraph} onFaults={setFaults} end={result.end} />
              <Insights result={result} findings={findings} onFix={applyFix} onSeek={pb.seek} seekable />
            </div>
          </aside>
        )}
      </div>

      {palette && <Palette graph={graph} onClose={() => setPalette(false)} onActions={actions} />}
    </div>
  )
}
