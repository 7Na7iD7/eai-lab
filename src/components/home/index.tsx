import { useMemo, useRef } from 'react'
import { SCENARIOS } from '../../engine/scenarios'
import { LESSONS } from '../../three/lessons/data'
import '../home.css'
import { buildCards, suggest } from './cards'
import Footer from './Footer'
import Hero from './Hero'
import Library from './Library'
import Marquee from './Marquee'
import ResumeCard from './ResumeCard'
import Stats from './Stats'
import Steps from './Steps'
import type { HomeProps } from './types'
import { useReveal } from './useReveal'

export default function Home({ theme, onTab, onScenario, onLesson, seen, last }: HomeProps) {
  const root = useReveal()
  const scroll = useRef(0)
  const heroRef = useRef<HTMLDivElement>(null)
  const cards = useMemo(() => buildCards({ onTab, onScenario, onLesson }), [onScenario, onLesson, onTab])
  const suggestion = useMemo(() => suggest(seen), [seen])

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const y = e.currentTarget.scrollTop
    scroll.current = y / 400
    const hero = heroRef.current
    if (hero) {
      hero.style.setProperty('--py', `${Math.min(y, 700) * 0.28}px`)
      hero.style.setProperty('--po', `${Math.max(0, 1 - y / 520)}`)
    }
  }

  return (
    <div className="home" onScroll={onScroll}>
      <div ref={root}>
        <Hero heroRef={heroRef} dark={theme === 'dark'} scroll={scroll} onTab={onTab} />
        <Marquee />
        <ResumeCard
          suggestion={suggestion}
          doneCount={seen.lessons.length + seen.scenarios.length}
          totalCount={LESSONS.length + SCENARIOS.length}
          last={last}
          onTab={onTab}
          onScenario={onScenario}
          onLesson={onLesson}
        />
        <Stats />
        <Library cards={cards} seen={seen} />
        <Steps />
        <Footer onTab={onTab} />
      </div>
    </div>
  )
}
