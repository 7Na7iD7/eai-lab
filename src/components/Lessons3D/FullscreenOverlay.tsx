import { LESSONS } from '../../three/lessons/data'
import type { Lesson, Step } from '../../three/lessons/types'

interface Props {
  lesson: Lesson
  step: Step
}

export function FullscreenOverlay({ lesson, step }: Props) {
  return (
    <div className="ls-fs">
      <div className="ls-fs-title">
        <i>{LESSONS.findIndex((l) => l.id === lesson.id) + 1}</i>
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
  )
}
