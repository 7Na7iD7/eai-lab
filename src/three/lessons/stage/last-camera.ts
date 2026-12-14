import type { Lesson, V3 } from '../types'

export function lastCamera(l: Lesson, i: number): [V3, V3] {
  for (let k = i; k >= 0; k--) {
    const c = l.steps[k].cam
    if (c) return c
  }
  return l.cam
}
