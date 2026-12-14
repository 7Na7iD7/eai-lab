import type { Lesson, Step } from '../../three/lessons/types'
import { Ic } from './icons'

interface Props {
  lesson: Lesson
  step: Step
  idx: number
  onPick: (i: number) => void
}

export function InfoCards({ lesson, step, idx, onPick }: Props) {
  return (
    <aside className="ls-side">
      <div className="card">
        <h3>{lesson.title}</h3>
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
          <button key={i} className={i === idx ? 'on' : ''} onClick={() => onPick(i)}>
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
  )
}
