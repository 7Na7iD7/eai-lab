export function Slider({
  label,
  v,
  min,
  max,
  step = 1,
  set,
  unit,
}: {
  label: string
  v: number
  min: number
  max: number
  step?: number
  set: (n: number) => void
  unit?: string
}) {
  return (
    <div className="field" style={{ gridTemplateColumns: '120px 1fr 54px' }}>
      <label>{label}</label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => set(Number(e.target.value))}
      />
      <span className="mono" style={{ textAlign: 'left' }}>
        {v}
        {unit ?? ''}
      </span>
    </div>
  )
}
