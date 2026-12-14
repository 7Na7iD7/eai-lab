import { LESSONS } from '../../three/lessons/data'

interface Props {
  lid: string
  onPick: (id: string) => void
}

export function LessonChips({ lid, onPick }: Props) {
  return (
    <div className="ls-bar">
      {LESSONS.map((l, i) => (
        <button key={l.id} className={`ls-chip ${l.id === lid ? 'on' : ''}`} onClick={() => onPick(l.id)}>
          <i>{i + 1}</i>
          <b>{l.title}</b>
        </button>
      ))}
    </div>
  )
}
