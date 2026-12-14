import type { Tab } from '../../engine/assistant'

export interface Seen {
  scenarios: string[]
  lessons: string[]
}

export interface LastVisit {
  tab: Tab
  sid: string | null
  lesson: string | null
}

export interface HomeProps {
  theme: 'dark' | 'light'
  onTab: (t: Tab) => void
  onScenario: (id: string) => void
  onLesson: (id: string) => void
  seen: Seen
  last: LastVisit | null
}

export type CardKind = 'scenario' | 'lesson' | 'tool'

export interface Card {
  id: string
  kind: CardKind
  tag: string
  title: string
  sub: string
  hue: number
  go: () => void
}

export interface Suggestion {
  kind: 'lesson' | 'scenario'
  id: string
  title: string
  why: string
}
