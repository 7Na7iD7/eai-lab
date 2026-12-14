import { useState } from 'react'
import type { Fault, FaultKind, Graph } from '../../engine/types'
import { FK } from './constants'

interface Props {
  graph: Graph
  faults: Fault[]
  onFaults: (f: Fault[]) => void
}

export default function FaultsPanel({ graph, faults, onFaults }: Props) {
  const [kind, setKind] = useState<FaultKind>('down')
  const [target, setTarget] = useState('')
  const [a, setA] = useState(2)
  const [b, setB] = useState(5)
  const [fac, setFac] = useState(3)

  const addFault = () => {
    const isEdge = kind === 'lossy'
    const id = target || (isEdge ? graph.edges[0]?.id : graph.nodes.find((n) => n.kind !== 'source')?.id)
    if (!id) return
    const f: Fault = {
      id: `u${Date.now().toString(36)}`,
      kind,
      node: isEdge ? undefined : id,
      edge: isEdge ? id : undefined,
      t0: a * 1000,
      t1: kind === 'restart' ? a * 1000 + 10 : Math.max(b, a + 0.3) * 1000,
      factor: kind === 'lossy' ? Math.min(1, fac / 10) : kind === 'slow' ? fac : 1,
    }
    onFaults([...faults, f])
  }

  const label = (f: Fault) => {
    const t = f.node ? graph.nodes.find((n) => n.id === f.node)?.label : f.edge
    return `${FK[f.kind]} · ${t}`
  }

  const nodeOpts = graph.nodes.filter((n) => n.kind !== 'source')

  return (
    <div className="panel">
      <div className="ph">
        خطاهای تزریقی <span className="sub">Chaos</span>
        <span className="spacer" />
        {faults.length > 0 && (
          <button className="btn sm" onClick={() => onFaults([])}>
            پاک‌کردن
          </button>
        )}
      </div>
      <div className="pad">
        {faults.map((f) => (
          <div key={f.id} className="row" style={{ marginBottom: 5, justifyContent: 'space-between' }}>
            <span>
              <span className="pill">{label(f)}</span>{' '}
              <span className="mono" style={{ color: 'var(--mute)' }}>
                {(f.t0 / 1000).toFixed(1)}–{(f.t1 / 1000).toFixed(1)}s
                {f.kind === 'slow' ? ` ×${f.factor.toFixed(1)}` : ''}
                {f.kind === 'lossy' ? ` ${Math.round(f.factor * 100)}%` : ''}
              </span>
            </span>
            <button className="btn sm danger" onClick={() => onFaults(faults.filter((x) => x.id !== f.id))}>
              ×
            </button>
          </div>
        ))}
        {!faults.length && <div style={{ color: 'var(--mute)', marginBottom: 6 }}>هیچ خطایی نیست.</div>}
        <div className="field">
          <label>نوع</label>
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as FaultKind)
              setTarget('')
            }}
          >
            {Object.entries(FK).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>هدف</label>
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            {kind === 'lossy'
              ? graph.edges.map((e) => (
                  <option key={e.id} value={e.id}>
                    {graph.nodes.find((n) => n.id === e.from)?.label} ←{' '}
                    {graph.nodes.find((n) => n.id === e.to)?.label}
                  </option>
                ))
              : nodeOpts.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
          </select>
        </div>
        <div className="field">
          <label>از ثانیه</label>
          <input
            type="number"
            min={0}
            step={0.5}
            value={a}
            onChange={(e) => setA(Number(e.target.value) || 0)}
          />
        </div>
        {kind !== 'restart' && (
          <div className="field">
            <label>تا ثانیه</label>
            <input
              type="number"
              min={0}
              step={0.5}
              value={b}
              onChange={(e) => setB(Number(e.target.value) || 0)}
            />
          </div>
        )}
        {(kind === 'slow' || kind === 'lossy') && (
          <div className="field">
            <label>{kind === 'slow' ? 'ضریب کندی' : 'گم‌شدن (از ۱۰)'}</label>
            <input
              type="number"
              min={1}
              max={10}
              step={1}
              value={fac}
              onChange={(e) => setFac(Number(e.target.value) || 1)}
            />
          </div>
        )}
        <button className="btn pri" style={{ width: '100%' }} onClick={addFault}>
          افزودن خطا
        </button>
      </div>
    </div>
  )
}
