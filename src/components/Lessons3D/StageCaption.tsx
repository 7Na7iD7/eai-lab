import type { Step } from '../../three/lessons/types'

export function StageCaption({ idx, total, step }: { idx: number; total: number; step: Step }) {
  return (
    <div className="ls-cap">
      <span className="ls-num">
        گام {idx + 1} از {total}
      </span>
      <b>{step.t}</b>
    </div>
  )
}
