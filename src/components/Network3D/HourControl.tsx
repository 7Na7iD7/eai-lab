import { HOURS } from './constants'
import { formatClock } from './env'

interface Props {
  hour: number
  orbit: boolean
  rain: boolean
  onHour: (h: number) => void
  onOrbit: () => void
  onRain: () => void
}

export default function HourControl({ hour, orbit, rain, onHour, onOrbit, onRain }: Props) {
  return (
    <div className="n3d-seg n3d-hour">
      {HOURS.map(([h, l]) => (
        <button key={l} className={Math.abs(hour - h) < 0.75 ? 'on' : ''} onClick={() => onHour(h)}>
          {l}
        </button>
      ))}
      <input
        type="range"
        min={0}
        max={24}
        step={0.25}
        value={hour}
        onChange={(e) => onHour(Number(e.target.value))}
        title="ساعت روز"
      />
      <button className={orbit ? 'on' : ''} onClick={onOrbit} title="چرخش خودکار دوربین هنگام اجرا (O)">
        چرخش
      </button>
      <button className={rain ? 'on' : ''} onClick={onRain} title="باران (R)">
        باران
      </button>
      <span className="mono n3d-clock">{formatClock(hour)}</span>
    </div>
  )
}
