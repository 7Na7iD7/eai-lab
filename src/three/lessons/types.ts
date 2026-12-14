export type V3 = [number, number, number]

export type Model =
  | 'client'
  | 'server'
  | 'db'
  | 'cloud'
  | 'router'
  | 'stub'
  | 'orb'
  | 'socket'
  | 'file'
  | 'queue'
  | 'layer'
  | 'building'
  | 'person'
  | 'door'

export interface ActorDef {
  id: string
  model: Model
  at: V3
  label: string
  sub?: string
  color?: number
  scale?: number
  hidden?: boolean
  w?: number
  d?: number
  h?: number
  yaw?: number
}

export interface LinkDef {
  a: string
  b: string
  color?: number
  dash?: boolean
}

export type Act =
  | {
      k: 'send'
      path: string[]
      label?: string
      color?: number
      lostAt?: number
      dur?: number
      delay?: number
      shape?: 'sphere' | 'box' | 'env'
    }
  | { k: 'glow'; id: string; color?: number }
  | { k: 'dim'; id: string }
  | { k: 'wake'; id: string }
  | { k: 'show'; id: string }
  | { k: 'hide'; id: string }
  | { k: 'fail'; id: string }
  | { k: 'heal'; id: string }
  | { k: 'meter'; id: string; v: number; color?: number }
  | { k: 'tag'; id: string; text: string; color?: string }
  | { k: 'untag'; id: string }
  | { k: 'ring'; id: string; color?: number }

export interface Step {
  t: string
  d: string
  acts: Act[]
  cam?: [V3, V3]
  ref?: string
}

export interface Lesson {
  id: string
  title: string
  ref: string
  blurb: string
  actors: ActorDef[]
  links: LinkDef[]
  steps: Step[]
  cam: [V3, V3]
  facts: string[]
}

export const PERSIST: Act['k'][] = ['dim', 'wake', 'show', 'hide', 'fail', 'heal', 'meter', 'tag', 'untag']

export function persistentActs(l: Lesson, upTo: number): Act[] {
  const out: Act[] = []
  for (let i = 0; i < upTo && i < l.steps.length; i++)
    for (const a of l.steps[i].acts) if (PERSIST.includes(a.k)) out.push(a)
  return out
}

export function actorIds(l: Lesson): Set<string> {
  return new Set(l.actors.map((a) => a.id))
}

export function validateLesson(l: Lesson): string[] {
  const errs: string[] = []
  const ids = actorIds(l)
  if (ids.size !== l.actors.length) errs.push(`${l.id}: duplicate actor id`)
  for (const k of l.links)
    if (!ids.has(k.a) || !ids.has(k.b)) errs.push(`${l.id}: link ${k.a}-${k.b} refers to unknown actor`)
  l.steps.forEach((s, i) => {
    if (!s.t || !s.d) errs.push(`${l.id}#${i}: empty text`)
    for (const a of s.acts) {
      if (a.k === 'send') {
        if (a.path.length < 2) errs.push(`${l.id}#${i}: send needs two points`)
        for (const p of a.path) if (!ids.has(p)) errs.push(`${l.id}#${i}: unknown actor ${p}`)
      } else if (!ids.has(a.id)) errs.push(`${l.id}#${i}: unknown actor ${a.id}`)
      if (a.k === 'meter' && (a.v < 0 || a.v > 1)) errs.push(`${l.id}#${i}: meter out of range`)
    }
  })
  return errs
}

export function lessonDuration(s: Step): number {
  let m = 1.4
  for (const a of s.acts) if (a.k === 'send') m = Math.max(m, (a.delay ?? 0) + (a.dur ?? 1.2) + 0.5)
  return m
}
