import { SCENARIOS } from '../../engine/scenarios'
import { LESSONS } from '../../three/lessons/data'
import type { Tab } from '../../engine/assistant'
import { TOOLS } from './constants'
import { hash } from './hash'
import type { Card, Seen, Suggestion } from './types'

interface Handlers {
  onTab: (t: Tab) => void
  onScenario: (id: string) => void
  onLesson: (id: string) => void
}

export function buildCards({ onTab, onScenario, onLesson }: Handlers): Card[] {
  const out: Card[] = SCENARIOS.map((s) => ({
    id: s.id,
    kind: 'scenario',
    tag: s.chapter,
    title: s.title,
    sub: s.brief,
    hue: 160 + (hash(s.id) % 60),
    go: () => onScenario(s.id),
  }))
  LESSONS.forEach((l, i) =>
    out.push({
      id: l.id,
      kind: 'lesson',
      tag: `درس ${(i + 1).toLocaleString('fa-IR')} · ${l.ref}`,
      title: l.title,
      sub: l.blurb,
      hue: 200 + (hash(l.id) % 90),
      go: () => onLesson(l.id),
    }),
  )
  for (const [t, ti, su, tg, hue] of TOOLS)
    out.push({ id: `tool-${t}`, kind: 'tool', tag: tg, title: ti, sub: su, hue, go: () => onTab(t) })
  return out
}

export function suggest(seen: Seen): Suggestion | null {
  const l = LESSONS.find((x) => !seen.lessons.includes(x.id))
  if (l) return { kind: 'lesson', id: l.id, title: l.title, why: `هنوز درس «${l.title}» را ندیده‌ای` }
  const s = SCENARIOS.find((x) => !seen.scenarios.includes(x.id))
  if (s)
    return { kind: 'scenario', id: s.id, title: s.title, why: `هنوز سناریوی «${s.title}» را اجرا نکرده‌ای` }
  return null
}

export function isDone(c: Card, seen: Seen): boolean {
  if (c.kind === 'lesson') return seen.lessons.includes(c.id)
  if (c.kind === 'scenario') return seen.scenarios.includes(c.id)
  return false
}
