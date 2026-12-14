import { Ic } from './icons'

interface Props {
  idx: number
  last: number
  playing: boolean
  smart: boolean
  orbit: boolean
  full: boolean
  onGo: (n: number) => void
  onPlayToggle: () => void
  onNext: () => void
  onResetView: () => void
  onAgain: () => void
  onSmart: () => void
  onOrbit: () => void
  onFull: () => void
}

export function ControlsBar(p: Props) {
  return (
    <div className="ls-ctl">
      <button onClick={() => p.onGo(p.idx - 1)} disabled={p.idx === 0} title="گام قبلی (→)">
        <Ic n="next" />
      </button>
      <button className="main" onClick={p.onPlayToggle} title="پخش و توقف (فاصله)">
        <Ic n={p.playing ? 'pause' : p.idx >= p.last ? 'replay' : 'play'} />
      </button>
      <button onClick={p.onNext} disabled={p.idx >= p.last} title="گام بعدی (←)">
        <Ic n="prev" />
      </button>
      <button onClick={p.onResetView} title="بازگشت دوربین">
        <Ic n="cam" />
      </button>
      <button onClick={p.onAgain} title="پخش دوباره‌ی همین گام">
        <Ic n="again" />
      </button>
      <button className={p.smart ? 'sel' : ''} onClick={p.onSmart} title="دوربین هوشمند: همراه پیام می‌رود">
        <Ic n="smart" />
      </button>
      <button className={p.orbit ? 'sel' : ''} onClick={p.onOrbit} title="چرخش خودکار دوربین هنگام اجرا (O)">
        <Ic n="orbit" />
      </button>
      <button className={p.full ? 'sel' : ''} onClick={p.onFull} title="تمام‌صفحه (F)">
        <Ic n="full" />
      </button>
    </div>
  )
}
