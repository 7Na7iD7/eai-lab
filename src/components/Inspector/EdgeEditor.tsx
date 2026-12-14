import type { EdgeDef, Graph } from '../../engine/types'

interface Props {
  graph: Graph
  edge: EdgeDef
  onEdge: (patch: Partial<EdgeDef>) => void
}

const clamp01 = (v: string) => Math.min(1, Math.max(0, Number(v) || 0))

export default function EdgeEditor({ graph, edge, onEdge }: Props) {
  return (
    <>
      <div className="field">
        <label>نوع ارتباط</label>
        <select value={edge.mode} onChange={(e) => onEdge({ mode: e.target.value as EdgeDef['mode'] })}>
          <option value="sync">همگام با تأیید</option>
          <option value="fire">آتش‌وفراموشی</option>
        </select>
      </div>
      <div className="field">
        <label>تأخیر شبکه (ms)</label>
        <input
          type="number"
          min={1}
          max={500}
          value={edge.lat}
          onChange={(e) => onEdge({ lat: Math.max(1, Number(e.target.value) || 1) })}
        />
      </div>
      <div className="field">
        <label>احتمال گم‌شدن</label>
        <input
          type="number"
          min={0}
          max={1}
          step={0.01}
          value={edge.loss}
          onChange={(e) => onEdge({ loss: clamp01(e.target.value) })}
        />
      </div>
      <div className="field">
        <label>احتمال تکثیر</label>
        <input
          type="number"
          min={0}
          max={1}
          step={0.01}
          value={edge.dup}
          onChange={(e) => onEdge({ dup: clamp01(e.target.value) })}
        />
      </div>
      {graph.nodes.find((n) => n.id === edge.from)?.kind === 'router' && (
        <div className="field">
          <label>شرط مسیر</label>
          <input
            type="text"
            placeholder="vip==true"
            value={edge.when ?? ''}
            onChange={(e) => onEdge({ when: e.target.value })}
          />
        </div>
      )}
      <div style={{ color: 'var(--mute)', fontSize: 11.5 }}>
        شرط‌ها: amount&gt;500000 · region==تهران · vip==true · else
      </div>
    </>
  )
}
