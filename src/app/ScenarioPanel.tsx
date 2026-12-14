import { SCENARIOS, scenarioById } from '../engine/scenarios'
import { LESSON_OF } from './tabs'

interface Props {
  sid: string
  onLoad: (id: string) => void
  onLesson: (id: string) => void
}

export default function ScenarioPanel({ sid, onLoad, onLesson }: Props) {
  const sc = scenarioById(sid)
  return (
    <aside className="col l">
      <div className="scroll">
        <div className="panel">
          <div className="ph">سناریوها</div>
          <div className="pad">
            {SCENARIOS.map((s) => (
              <button key={s.id} className={`scn ${s.id === sid ? 'on' : ''}`} onClick={() => onLoad(s.id)}>
                <div className="ch">{s.chapter}</div>
                <div className="tt">{s.title}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="ph">{sc.title}</div>
          <div className="pad">
            <div>{sc.brief}</div>
            <button
              className="btn ghost"
              style={{ marginTop: 8 }}
              onClick={() => onLesson(LESSON_OF[sc.id] ?? 'cs')}
            >
              درس سه‌بعدی مرتبط با این سناریو
            </button>
            <ul className="learn">
              {sc.learn.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </aside>
  )
}
