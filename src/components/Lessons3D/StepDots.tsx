import type { Step } from '../../three/lessons/types'

interface Props {
  steps: Step[]
  idx: number
  onPick: (i: number) => void
}

export function StepDots({ steps, idx, onPick }: Props) {
  return (
    <div className="ls-dots">
      {steps.map((s, i) => (
        <button
          key={i}
          className={i === idx ? 'on' : i < idx ? 'done' : ''}
          title={s.t}
          onClick={() => onPick(i)}
        />
      ))}
    </div>
  )
}
