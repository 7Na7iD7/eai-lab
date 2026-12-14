import type { MutableRefObject, RefObject } from 'react'
import type { Tab } from '../../engine/assistant'
import HeroShader from '../HeroShader'

interface Props {
  heroRef: RefObject<HTMLDivElement>
  dark: boolean
  scroll: MutableRefObject<number>
  onTab: (t: Tab) => void
}

export default function Hero({ heroRef, dark, scroll, onTab }: Props) {
  return (
    <section className="hero" ref={heroRef}>
      <HeroShader dark={dark} scroll={scroll} />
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
        <p>
          آزمایشگاه یکپارچه‌سازی سازمانی؛ از الگوهای Hohpe &amp; Woolf تا RPC، CORBA و Saga. همه‌چیز را اجرا
          کن، خراب کن و در شهری سه‌بعدی تماشا کن.
        </p>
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
  )
}
