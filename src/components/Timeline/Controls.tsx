import { SPEEDS } from './constants'

interface Props {
  playing: boolean
  speed: number
  onPlay: () => void
  onPause: () => void
  onRestart: () => void
  onSpeed: (s: number) => void
}

export default function Controls({ playing, speed, onPlay, onPause, onRestart, onSpeed }: Props) {
  return (
    <div className="row">
      <button className="btn pri" onClick={playing ? onPause : onPlay} style={{ minWidth: 70 }}>
        {playing ? 'مکث' : 'پخش'}
      </button>
      <button className="btn" onClick={onRestart} title="از اول">
        ↺
      </button>
      <select
        className="btn"
        value={speed}
        onChange={(e) => onSpeed(Number(e.target.value))}
        style={{ direction: 'ltr' }}
      >
        {SPEEDS.map((v) => (
          <option key={v} value={v}>
            {v}×
          </option>
        ))}
      </select>
    </div>
  )
}
