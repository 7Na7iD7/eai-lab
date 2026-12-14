import type { RefObject } from 'react'

interface Props {
  soundOn: boolean
  vol: number
  meterRef: RefObject<HTMLSpanElement>
  onToggle: () => void
  onVol: (v: number) => void
}

export default function SoundControl({ soundOn, vol, meterRef, onToggle, onVol }: Props) {
  return (
    <div className="n3d-seg n3d-snd">
      <button className={soundOn ? 'on' : ''} onClick={onToggle} title="M">
        صدای فضایی
      </button>
      {soundOn ? (
        <>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={vol}
            onChange={(e) => onVol(Number(e.target.value))}
          />
          <span ref={meterRef} className="n3d-meter" />
        </>
      ) : null}
    </div>
  )
}
