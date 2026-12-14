import { LEVELS } from '../constants'

export function LevelBar({ level, setLevel }: { level: number; setLevel: (n: number) => void }) {
  return (
    <div className="lv-bar">
      {LEVELS.map((l) => (
        <button
          key={l.id}
          className={`lv ${level === l.id ? 'on' : ''} ${level > l.id ? 'done' : ''}`}
          onClick={() => setLevel(l.id)}
        >
          <i>{l.id}</i>
          <b>{l.title}</b>
          <span>{l.sub}</span>
        </button>
      ))}
    </div>
  )
}
