import type { Fault, FaultKind, NodeDef } from '../../engine/types'
import { KIND_HINT } from '../../engine/util'
import { FIELDS } from '../kinds'
import FieldRow from './FieldRow'

interface Props {
  node: NodeDef
  faults: Fault[]
  end: number
  onNode: (patch: Partial<NodeDef>) => void
  onFaults: (f: Fault[]) => void
}

export default function NodeEditor({ node, faults, end, onNode, onFaults }: Props) {
  const setCfg = (k: string, v: number | string | boolean) => onNode({ cfg: { ...node.cfg, [k]: v } })

  const nodeFault = (k: FaultKind) => {
    const t0 = Math.max(500, Math.round((end * 0.25) / 100) * 100)
    const f: Fault = {
      id: `u${Date.now().toString(36)}`,
      kind: k,
      node: node.id,
      t0,
      t1: k === 'restart' ? t0 + 10 : t0 + 3000,
      factor: k === 'slow' ? 4 : 1,
    }
    onFaults([...faults, f])
  }

  return (
    <>
      <div style={{ color: 'var(--mute)', fontSize: 12, marginBottom: 8 }}>{KIND_HINT[node.kind]}</div>
      <div className="field">
        <label>نام</label>
        <input
          type="text"
          style={{ direction: 'rtl', textAlign: 'right' }}
          value={node.label}
          onChange={(e) => onNode({ label: e.target.value })}
        />
      </div>
      {FIELDS[node.kind].map((f) => (
        <FieldRow key={f.k} f={f} cfg={node.cfg} set={setCfg} />
      ))}
      {node.kind !== 'source' && node.kind !== 'dlq' && (
        <div className="row" style={{ marginTop: 6 }}>
          <button className="btn sm danger" onClick={() => nodeFault('down')}>
            خاموشش کن
          </button>
          <button className="btn sm" onClick={() => nodeFault('slow')}>
            کندش کن
          </button>
          {(node.kind === 'queue' || node.kind === 'system') && (
            <button className="btn sm" onClick={() => nodeFault('restart')}>
              راه‌اندازی مجدد
            </button>
          )}
        </div>
      )}
    </>
  )
}
