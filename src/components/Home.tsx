import { useEffect, useMemo, useRef, useState } from 'react'
import { SCENARIOS } from '../engine/scenarios'
import { LESSONS } from '../three/lessons/data'
import type { Tab } from '../engine/assistant'
import HeroShader from './HeroShader'
import './home.css'

interface Props {
  theme: 'dark' | 'light'
  onTab: (t: Tab) => void
  onScenario: (id: string) => void
  onLesson: (id: string) => void
  seen: { scenarios: string[]; lessons: string[] }
  last: { tab: Tab; sid: string | null; lesson: string | null } | null
}

const PATTERNS = ['Message Channel', 'Pipes and Filters', 'Content-Based Router', 'Splitter', 'Aggregator', 'Message Translator', 'Content Enricher', 'Idempotent Receiver', 'Circuit Breaker', 'Dead Letter Channel', 'Publish-Subscribe', 'Saga', 'RPC', 'CORBA', 'Sockets', 'ESB', 'Guaranteed Delivery', 'Message Broker']

type Kind = 'scenario' | 'lesson' | 'tool'
interface Card {
  id: string
  kind: Kind
  tag: string
  title: string
  sub: string
  hue: number
  go: () => void
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function Thumb({ id, hue, kind }: { id: string; hue: number; kind: Kind }) {
  const g = useMemo(() => {
    let s = hash(id)
    const r = () => {
      s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0
      return (s % 1000) / 1000
    }
    const pts = Array.from({ length: 7 }, () => ({ x: 14 + r() * 172, y: 12 + r() * 76 }))
    const links: [number, number][] = []
    for (let i = 1; i < pts.length; i++) links.push([i, Math.floor(r() * i)])
    if (r() > 0.4) links.push([0, pts.length - 1])
    return { pts, links }
  }, [id])
  const c = `hsl(${hue} 85% 62%)`
  return (
    <svg viewBox="0 0 200 100" className={`thumb ${kind}`} aria-hidden>
      <defs>
        <radialGradient id={`g${id}`} cx="50%" cy="50%" r="70%">
          <stop offset="0" stopColor={c} stopOpacity="0.28" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="100" fill={`url(#g${id})`} />
      {g.links.map(([a, b], i) => (
        <line key={i} x1={g.pts[a].x} y1={g.pts[a].y} x2={g.pts[b].x} y2={g.pts[b].y} stroke={c} strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="3 3" className="tl" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
      {g.pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={i === 0 ? 5 : 3.4} fill={c} className="tn" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
    </svg>
  )
}

function useReveal() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const els = root.querySelectorAll<HTMLElement>('[data-rv]')
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
      },
      { root: root.closest('.home'), threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return ref
}

function Count({ to, dur = 1100 }: { to: number; dur?: number }) {
  const [v, setV] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const step = (now: number) => {
        const u = Math.min(1, (now - t0) / dur)
        setV(Math.round(to * (1 - Math.pow(1 - u, 3))))
        if (u < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to, dur])
  return <span ref={ref}>{v.toLocaleString('fa-IR')}</span>
}

const FILTERS: [string, string][] = [
  ['all', 'همه'],
  ['scenario', 'سناریوهای اجرا'],
  ['lesson', 'درس‌های سه‌بعدی'],
  ['tool', 'ابزارها'],
]

export default function Home({ theme, onTab, onScenario, onLesson, seen, last }: Props) {
  const root = useReveal()
  const scroll = useRef(0)
  const heroRef = useRef<HTMLDivElement>(null)
  const [filter, setFilter] = useState('all')

  const cards = useMemo<Card[]>(() => {
    const out: Card[] = SCENARIOS.map((s) => ({ id: s.id, kind: 'scenario', tag: s.chapter, title: s.title, sub: s.brief, hue: 160 + (hash(s.id) % 60), go: () => onScenario(s.id) }))
    LESSONS.forEach((l, i) => out.push({ id: l.id, kind: 'lesson', tag: `درس ${(i + 1).toLocaleString('fa-IR')} · ${l.ref}`, title: l.title, sub: l.blurb, hue: 200 + (hash(l.id) % 90), go: () => onLesson(l.id) }))
    const tools: [Tab, string, string, string, number][] = [
      ['studio', 'استودیو', 'طراحی گراف، تزریق خطا و تشخیص خودکار', 'ابزار', 175],
      ['city', 'شهر سه‌بعدی', 'اجرای زنده با دوربین هوشمند، باران و ساعت روز', 'ابزار', 205],
      ['topo', 'مقایسه‌ی معماری', 'نقطه‌به‌نقطه، هاب و باس در شش سطح', 'ابزار', 28],
    ]
    for (const [t, ti, su, tg, hue] of tools) out.push({ id: `tool-${t}`, kind: 'tool', tag: tg, title: ti, sub: su, hue, go: () => onTab(t) })
    return out
  }, [onScenario, onLesson, onTab])

  const shown = filter === 'all' ? cards : cards.filter((c) => c.kind === filter)

  const suggestion = useMemo(() => {
    const l = LESSONS.find((x) => !seen.lessons.includes(x.id))
    if (l) return { kind: 'lesson' as const, id: l.id, title: l.title, why: `هنوز درس «${l.title}» را ندیده‌ای` }
    const s = SCENARIOS.find((x) => !seen.scenarios.includes(x.id))
    if (s) return { kind: 'scenario' as const, id: s.id, title: s.title, why: `هنوز سناریوی «${s.title}» را اجرا نکرده‌ای` }
    return null
  }, [seen])

  const doneCount = seen.lessons.length + seen.scenarios.length
  const totalCount = LESSONS.length + SCENARIOS.length

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const y = e.currentTarget.scrollTop
    scroll.current = y / 400
    const hero = heroRef.current
    if (hero) {
      hero.style.setProperty('--py', `${Math.min(y, 700) * 0.28}px`)
      hero.style.setProperty('--po', `${Math.max(0, 1 - y / 520)}`)
    }
  }

  const tilt = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }

  return (
    <div className="home" onScroll={onScroll}>
      <div ref={root}>
        <section className="hero" ref={heroRef}>
          <HeroShader dark={theme === 'dark'} scroll={scroll} />
          <div className="hero-fade" />
          <div className="hero-in">
            <span className="hero-pill">
              <i /> دوربین هوشمند · شهر سه‌بعدی · ۱۰ درس تعاملی
            </span>
            <h1>
              پیام‌ها را <em>ببین</em>،
              <br />
              معماری را <em>بفهم</em>.
            </h1>
            <p>آزمایشگاه یکپارچه‌سازی سازمانی؛ از الگوهای Hohpe &amp; Woolf تا RPC، CORBA و Saga. همه‌چیز را اجرا کن، خراب کن و در شهری سه‌بعدی تماشا کن.</p>
            <div className="hero-cta">
              <button className="cta pri" onClick={() => onTab('city')}>
                ورود به شهر سه‌بعدی
                <span aria-hidden>←</span>
              </button>
              <button className="cta" onClick={() => onTab('lessons')}>
                شروع درس‌ها
              </button>
            </div>
            <div className="hero-meta">
              <span>
                <b className="mono">WebGL / WebGPU</b> رندر
              </span>
              <span>
                <b className="mono">۶۰ fps</b> هدف روانی
              </span>
              <span>
                <b>کار آفلاین</b> بعد از اولین بازدید
              </span>
            </div>
          </div>
        </section>

        <div className="marquee" aria-hidden>
          <div className="track">
            {[...PATTERNS, ...PATTERNS].map((p, i) => (
              <span key={i}>{p}</span>
            ))}
          </div>
        </div>

        <section className="sec resume" data-rv>
          <div className="resume-card">
            <div className="rc-l">
              <small>پیشنهاد هوشمند</small>
              {suggestion ? (
                <>
                  <h3>{suggestion.why}</h3>
                  <div className="rc-prog">
                    <div style={{ width: `${Math.round((doneCount / totalCount) * 100)}%` }} />
                  </div>
                  <span className="rc-note">
                    {doneCount.toLocaleString('fa-IR')} از {totalCount.toLocaleString('fa-IR')} مورد را دیده‌ای
                  </span>
                </>
              ) : (
                <>
                  <h3>همه‌چیز را دیده‌ای؛ حالا در شهر سه‌بعدی خرابکاری کن</h3>
                  <span className="rc-note">تزریق خطا، باران و دوربین هوشمند منتظرند</span>
                </>
              )}
            </div>
            <div className="rc-r">
              {suggestion && (
                <button className="cta pri" onClick={() => (suggestion.kind === 'lesson' ? onLesson(suggestion.id) : onScenario(suggestion.id))}>
                  برو به {suggestion.kind === 'lesson' ? 'درس' : 'سناریو'}
                </button>
              )}
              {last && last.tab !== 'home' && (
                <button className="cta" onClick={() => (last.lesson && last.tab === 'lessons' ? onLesson(last.lesson) : last.sid && last.tab === 'studio' ? onScenario(last.sid) : onTab(last.tab))}>
                  ادامه از جایی که بودی
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="sec stats" data-rv>
          <div>
            <b>
              <Count to={SCENARIOS.length} />
            </b>
            <span>سناریوی اجرا</span>
          </div>
          <div>
            <b>
              <Count to={LESSONS.length} />
            </b>
            <span>درس سه‌بعدی</span>
          </div>
          <div>
            <b>
              <Count to={6} />
            </b>
            <span>سطح مقایسه‌ی معماری</span>
          </div>
          <div>
            <b>
              <Count to={13} />
            </b>
            <span>نوع گره‌ی واقع‌گرایانه</span>
          </div>
        </section>

        <section className="sec" data-rv>
          <div className="sec-h">
            <div>
              <h2>کتابخانه</h2>
              <p>هر کارت یک تجربه‌ی اجراشدنی است؛ کلیک کن تا همان‌جا باز شود.</p>
            </div>
            <div className="chips">
              {FILTERS.map(([k, l]) => (
                <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="grid">
            {shown.map((c, i) => {
              const done = c.kind === 'lesson' ? seen.lessons.includes(c.id) : c.kind === 'scenario' ? seen.scenarios.includes(c.id) : false
              return (
                <button key={c.kind + c.id} className="lib" onPointerMove={tilt} onClick={c.go} style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
                  <div className="lib-thumb">
                    <Thumb id={c.id} hue={c.hue} kind={c.kind} />
                    <span className="lib-go">باز کن ←</span>
                    {done && <span className="lib-done">دیده‌شده</span>}
                  </div>
                  <div className="lib-b">
                    <small>{c.tag}</small>
                    <b>{c.title}</b>
                    <p>{c.sub}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        <section className="sec flow" data-rv>
          <h2>سه قدم تا فهمیدن</h2>
          <div className="steps">
            <div>
              <i>۰۱</i>
              <h4>انتخاب کن</h4>
              <p>یک سناریو، یک درس یا یک معماری. هر کدام مثال مشخصی از جزوه دارد.</p>
            </div>
            <div>
              <i>۰۲</i>
              <h4>اجرا و تماشا</h4>
              <p>دوربین هوشمند خودش به سمت رویدادهای مهم می‌رود؛ هر لحظه می‌توانی کنترل را بگیری.</p>
            </div>
            <div>
              <i>۰۳</i>
              <h4>خراب کن و مقایسه کن</h4>
              <p>خطا تزریق کن، باران بیاور و ببین کدام معماری زنده می‌ماند.</p>
            </div>
          </div>
        </section>

        <footer className="foot">
          <div className="foot-brand">
            <div className="logo">EAI</div>
            <span>آزمایشگاه یکپارچه‌سازی سازمانی</span>
          </div>
          <div className="foot-links">
            <button onClick={() => onTab('studio')}>استودیو</button>
            <button onClick={() => onTab('city')}>شهر سه‌بعدی</button>
            <button onClick={() => onTab('topo')}>مقایسه‌ی معماری</button>
            <button onClick={() => onTab('lessons')}>آزمایشگاه مفاهیم</button>
          </div>
          <small>درس یکپارچه‌سازی سیستم‌ها · مراجع: Enterprise Integration Patterns (Hohpe &amp; Woolf)</small>
        </footer>
      </div>
    </div>
  )
}
