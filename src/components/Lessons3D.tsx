import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LESSONS, lessonById } from '../three/lessons/data'
import { lessonDuration } from '../three/lessons/types'
import { Stage } from '../three/lessons/stage'
import { useFullscreen } from './useFullscreen'
import { markSeen } from '../lib/progress'
import './lessons.css'

const PATHS: Record<string, string> = {
  play: 'M8 5v14l11-7z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  prev: 'M16 5v14l-9-7zM6 5h2v14H6z',
  next: 'M8 5v14l9-7zM16 5h2v14h-2z',
  again: 'M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z',
  cam: 'M4 7h3l2-2h6l2 2h3v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1z',
  smart: 'M12 2l2.2 6.3L21 10l-5.4 3.8L17 21l-5-3.6L7 21l1.4-7.2L3 10l6.8-1.7z',
  orbit: 'M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6V9l4-4-4-4z',
  full: 'M5 5h5v2H7v3H5zM14 5h5v5h-2V7h-3zM5 14h2v3h3v2H5zM17 14h2v5h-5v-2h3z',
  replay: 'M12 6V3L8 7l4 4V8a4 4 0 1 1-4 4H6a6 6 0 1 0 6-6z',
}

function Ic({ n }: { n: keyof typeof PATHS }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
      <path d={PATHS[n]} />
    </svg>
  )
}

function readingMs(text: string, dur: number): number {
  return Math.round(Math.max(dur * 1000 + 700, text.length * 42))
}

export default function Lessons3D({ theme }: { theme: 'dark' | 'light' }) {
  const [lid, setLid] = useState(() => {
    try {
      return localStorage.getItem('eai-lesson') ?? LESSONS[0].id
    } catch {
      return LESSONS[0].id
    }
  })
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [ready, setReady] = useState(false)
  const [orbit, setOrbit] = useState(true)
  const [smart, setSmart] = useState(true)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Stage | null>(null)
  const { full, toggle: toggleFull } = useFullscreen(boxRef)
  useEffect(() => {
    markSeen('lessons', lid)
  }, [lid])
  const lesson = useMemo(() => lessonById(lid), [lid])
  const step = lesson.steps[Math.min(idx, lesson.steps.length - 1)]
  const last = lesson.steps.length - 1

  useEffect(() => {
    const cv = canvasRef.current
    const box = boxRef.current
    if (!cv || !box) return
    const st = new Stage(cv, theme)
    stageRef.current = st
    const fit = () => st.resize(box.clientWidth, box.clientHeight)
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    fit()
    setReady(true)
    return () => {
      ro.disconnect()
      st.dispose()
      stageRef.current = null
      setReady(false)
    }
  }, [theme])

  useEffect(() => {
    const st = stageRef.current
    if (!st || !ready) return
    st.load(lesson)
    setIdx(0)
    try {
      localStorage.setItem('eai-lesson', lesson.id)
    } catch {
      return
    }
  }, [lesson, ready])

  useEffect(() => {
    const st = stageRef.current
    if (!st || !ready) return
    st.goto(idx, true)
  }, [idx, ready, lesson])

  useEffect(() => {
    if (!playing || !ready) return
    const s = lesson.steps[idx]
    if (!s) return
    const ms = readingMs(s.d, lessonDuration(s))
    const h = window.setTimeout(() => {
      if (idx >= last) setPlaying(false)
      else setIdx(idx + 1)
    }, ms)
    return () => window.clearTimeout(h)
  }, [playing, idx, lesson, last, ready])

  const go = useCallback(
    (n: number) => {
      setIdx(Math.max(0, Math.min(last, n)))
    },
    [last],
  )

  const replay = useCallback(() => {
    setIdx(0)
    stageRef.current?.goto(0, true)
    setPlaying(true)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key === 'ArrowLeft') {
        setPlaying(false)
        go(idx + 1)
      } else if (e.key === 'ArrowRight') {
        setPlaying(false)
        go(idx - 1)
      } else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault()
        setPlaying((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [idx, go])

  useEffect(() => {
    stageRef.current?.setOrbit(orbit && playing)
  }, [orbit, playing, ready, lid])

  useEffect(() => {
    stageRef.current?.setSmart(smart)
  }, [smart, ready, lid])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key.toLowerCase() === 'o' && boxRef.current?.offsetParent) setOrbit((v) => !v)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const pick = (id: string) => {
    setLid(id)
    setPlaying(true)
  }

  return (
    <div className="ls">
      <div className="ls-bar">
        {LESSONS.map((l, i) => (
          <button key={l.id} className={`ls-chip ${l.id === lid ? 'on' : ''}`} onClick={() => pick(l.id)}>
            <i>{i + 1}</i>
            <b>{l.title}</b>
          </button>
        ))}
      </div>
      <div className="ls-main">
        <div className="ls-stage" ref={boxRef}>
          <canvas ref={canvasRef} className="ls-canvas" />
          <div className="ls-cap">
            <span className="ls-num">
              گام {idx + 1} از {lesson.steps.length}
            </span>
            <b>{step.t}</b>
          </div>
          <div className="ls-ctl">
            <button onClick={() => go(idx - 1)} disabled={idx === 0} title="گام قبلی (→)">
              <Ic n="next" />
            </button>
            <button className="main" onClick={() => (idx >= last && !playing ? replay() : setPlaying((p) => !p))} title="پخش و توقف (فاصله)">
              <Ic n={playing ? 'pause' : idx >= last ? 'replay' : 'play'} />
            </button>
            <button onClick={() => (setPlaying(false), go(idx + 1))} disabled={idx >= last} title="گام بعدی (←)">
              <Ic n="prev" />
            </button>
            <button onClick={() => stageRef.current?.resetView()} title="بازگشت دوربین">
              <Ic n="cam" />
            </button>
            <button onClick={() => stageRef.current?.goto(idx, true)} title="پخش دوباره‌ی همین گام">
              <Ic n="again" />
            </button>
            <button className={smart ? 'sel' : ''} onClick={() => setSmart((v) => !v)} title="دوربین هوشمند: همراه پیام می‌رود">
              <Ic n="smart" />
            </button>
            <button className={orbit ? 'sel' : ''} onClick={() => setOrbit((v) => !v)} title="چرخش خودکار دوربین هنگام اجرا (O)">
              <Ic n="orbit" />
            </button>
            <button className={full ? 'sel' : ''} onClick={toggleFull} title="تمام‌صفحه (F)">
              <Ic n="full" />
            </button>
          </div>
          <div className="ls-fs">
            <div className="ls-fs-title">
              <i>{LESSONS.findIndex((l) => l.id === lid) + 1}</i>
              <b>{lesson.title}</b>
              <span>{lesson.ref}</span>
            </div>
            <h4>{step.t}</h4>
            <p>{step.d}</p>
            <div className="ls-fs-keys">
              <kbd>Space</kbd> پخش
              <kbd>←</kbd>
              <kbd>→</kbd> گام
              <kbd>O</kbd> چرخش
              <kbd>F</kbd> خروج
            </div>
          </div>
          <div className="ls-dots">
            {lesson.steps.map((s, i) => (
              <button key={i} className={i === idx ? 'on' : i < idx ? 'done' : ''} title={s.t} onClick={() => (setPlaying(false), go(i))} />
            ))}
          </div>
        </div>
        <aside className="ls-side">
          <div className="card">
            <h3>
              {lesson.title}
            </h3>
            <p className="ls-blurb">{lesson.blurb}</p>
            <div className="ls-ref">
              <Ic n="book" /> {lesson.ref}
            </div>
          </div>
          <div className="card ls-now">
            <h3>{step.t}</h3>
            <p>{step.d}</p>
            {step.ref && <div className="ls-ref small">{step.ref}</div>}
          </div>
          <div className="card ls-steps">
            {lesson.steps.map((s, i) => (
              <button key={i} className={i === idx ? 'on' : ''} onClick={() => (setPlaying(false), go(i))}>
                <i>{i + 1}</i>
                <span>{s.t}</span>
              </button>
            ))}
          </div>
          <div className="card">
            <h3>نکته‌های جزوه</h3>
            <ul className="ls-facts">
              {lesson.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
