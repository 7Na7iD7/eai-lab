import type { Cfg } from '../../engine/types'
import { FMTS, type Field } from '../kinds'

interface Props {
  f: Field
  cfg: Cfg
  set: (k: string, v: number | string | boolean) => void
}

export default function FieldRow({ f, cfg, set }: Props) {
  const v = cfg[f.k]
  if (f.type === 'bool')
    return (
      <div className="field">
        <label>{f.label}</label>
        <button className={`sw ${v ? 'on' : ''}`} onClick={() => set(f.k, !v)} aria-label={f.label} />
      </div>
    )
  if (f.type === 'fmt' || f.type === 'fmtAny')
    return (
      <div className="field">
        <label>{f.label}</label>
        <select value={String(v)} onChange={(e) => set(f.k, e.target.value)}>
          {f.type === 'fmtAny' && <option value="any">هر قالب</option>}
          {FMTS.map((x) => (
            <option key={x} value={x}>
              {x.toUpperCase()}
            </option>
          ))}
        </select>
      </div>
    )
  if (f.type === 'text')
    return (
      <div className="field">
        <label>{f.label}</label>
        <input type="text" value={String(v ?? '')} onChange={(e) => set(f.k, e.target.value)} />
      </div>
    )
  return (
    <div className="field">
      <label>
        {f.label}
        {f.unit ? <span style={{ opacity: 0.6 }}> ({f.unit})</span> : null}
      </label>
      <input
        type="number"
        min={f.min}
        max={f.max}
        step={f.step}
        value={Number(v ?? 0)}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (!isNaN(n)) set(f.k, Math.min(f.max ?? n, Math.max(f.min ?? n, n)))
        }}
      />
    </div>
  )
}
