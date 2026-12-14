import { describe, expect, it } from 'vitest'
import { LESSONS, lessonById } from '../src/three/lessons/data'
import { actorIds, lessonDuration, persistentActs, validateLesson } from '../src/three/lessons/types'
import { ESB_STAGES, esbStage } from '../src/three/topo3d'

describe('lessons', () => {
  it('has ten lessons with unique ids', () => {
    expect(LESSONS).toHaveLength(10)
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(10)
  })

  it('every lesson is internally consistent', () => {
    for (const l of LESSONS) expect(validateLesson(l)).toEqual([])
  })

  it('every lesson has steps, facts and a jozve reference', () => {
    for (const l of LESSONS) {
      expect(l.steps.length).toBeGreaterThanOrEqual(4)
      expect(l.facts.length).toBeGreaterThanOrEqual(2)
      expect(l.ref.length).toBeGreaterThan(5)
    }
  })

  it('lookup falls back to the first lesson', () => {
    expect(lessonById('rpc').id).toBe('rpc')
    expect(lessonById('nope').id).toBe(LESSONS[0].id)
  })

  it('persistent acts accumulate only from earlier steps', () => {
    const l = lessonById('cs')
    expect(persistentActs(l, 0)).toHaveLength(0)
    const upTo2 = persistentActs(l, 2)
    expect(upTo2.every((a) => a.k !== 'send' && a.k !== 'glow' && a.k !== 'ring')).toBe(true)
    expect(upTo2.length).toBeGreaterThan(0)
  })

  it('step duration covers the longest delayed packet', () => {
    const l = lessonById('sockets')
    const dur = lessonDuration(l.steps[4])
    expect(dur).toBeGreaterThan(5)
    expect(lessonDuration({ t: 'a', d: 'b', acts: [] })).toBeGreaterThan(1)
  })

  it('rpc lesson models the full stub path', () => {
    const ids = actorIds(lessonById('rpc'))
    for (const id of ['app', 'cst', 'cos', 'net', 'sos', 'sst', 'proc']) expect(ids.has(id)).toBe(true)
  })

  it('validation catches broken data', () => {
    const bad = {
      ...lessonById('cs'),
      steps: [{ t: 'x', d: 'y', acts: [{ k: 'glow' as const, id: 'ghost' }] }],
    }
    expect(validateLesson(bad).length).toBeGreaterThan(0)
  })
})

describe('esb stages', () => {
  it('maps phase to six ordered stages', () => {
    expect(ESB_STAGES).toHaveLength(6)
    let prev = -1
    for (let p = 0; p < 1; p += 0.01) {
      const s = esbStage(p)
      expect(s).toBeGreaterThanOrEqual(prev)
      prev = s
    }
    expect(esbStage(0)).toBe(0)
    expect(esbStage(0.99)).toBe(5)
  })
})
