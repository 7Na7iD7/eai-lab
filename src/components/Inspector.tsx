import { useState } from 'react'
import type { Cfg, EdgeDef, Fault, FaultKind, Graph, NodeDef } from '../engine/types'
import { KIND_FA, KIND_HINT } from '../engine/util'
import { FIELDS, FMTS, KIND_COLOR, type Field } from './kinds'
import type { Sel } from './Canvas'

interface Props {
  graph: Graph
  selected: Sel
  faults: Fault[]
  onGraph: (g: Graph) => void
  onFaults: (f: Fault[]) => void
  end: number
}

const FK: Record<FaultKind, string> = { down: 'خاموشی', slow: 'کندی', lossy: 'گم‌شدن بسته', restart: 'راه‌اندازی مجدد' }

function FieldRow({ f, cfg, set }: { f: Field; cfg: Cfg; set: (k: string, v: number | string | boolean) => void }) {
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

export default function Inspector({ graph, selected, faults, onGraph, onFaults, end }: Props) {
  const [kind, setKind] = useState<FaultKind>('down')
  const [target, setTarget] = useState('')
  const [a, setA] = useState(2)
  const [b, setB] = useState(5)
  const [fac, setFac] = useState(3)

  const node = selected?.type === 'node' ? graph.nodes.find((n) => n.id === selected.id) : undefined
  const edge = selected?.type === 'edge' ? graph.edges.find((e) => e.id === selected.id) : undefined

  const setNode = (patch: Partial<NodeDef>) => onGraph({ ...graph, nodes: graph.nodes.map((n) => (n.id === node!.id ? { ...n, ...patch } : n)) })
  const setCfg = (k: string, v: number | string | boolean) => setNode({ cfg: { ...node!.cfg, [k]: v } })
  const setEdge = (patch: Partial<EdgeDef>) => onGraph({ ...graph, edges: graph.edges.map((e) => (e.id === edge!.id ? { ...e, ...patch } : e)) })

  const nodeFault = (k: FaultKind) => {
    const t0 = Math.max(500, Math.round(end * 0.25 / 100) * 100)
    const f: Fault = { id: `u${Date.now().toString(36)}`, kind: k, node: node!.id, t0, t1: k === 'restart' ? t0 + 10 : t0 + 3000, factor: k === 'slow' ? 4 : 1 }
    onFaults([...faults, f])
  }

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
    <>
      <div className="panel">
        <div className="ph">
          {node ? (
            <>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: KIND_COLOR[node.kind] }} />
              {KIND_FA[node.kind]}
            </>
          ) : edge ? (
            'اتصال'
          ) : (
            'بازرس'
          )}
        </div>
        <div className="pad">
          {!node && !edge && <div style={{ color: 'var(--mute)' }}>یک گره یا اتصال را روی بوم انتخاب کن تا تنظیماتش را ببینی.</div>}
          {node && (
            <>
              <div style={{ color: 'var(--mute)', fontSize: 12, marginBottom: 8 }}>{KIND_HINT[node.kind]}</div>
              <div className="field">
                <label>نام</label>
                <input type="text" style={{ direction: 'rtl', textAlign: 'right' }} value={node.label} onChange={(e) => setNode({ label: e.target.value })} />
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
          )}
          {edge && (
            <>
              <div className="field">
                <label>نوع ارتباط</label>
                <select value={edge.mode} onChange={(e) => setEdge({ mode: e.target.value as EdgeDef['mode'] })}>
                  <option value="sync">همگام با تأیید</option>
                  <option value="fire">آتش‌وفراموشی</option>
                </select>
              </div>
              <div className="field">
                <label>تأخیر شبکه (ms)</label>
                <input type="number" min={1} max={500} value={edge.lat} onChange={(e) => setEdge({ lat: Math.max(1, Number(e.target.value) || 1) })} />
              </div>
              <div className="field">
                <label>احتمال گم‌شدن</label>
                <input type="number" min={0} max={1} step={0.01} value={edge.loss} onChange={(e) => setEdge({ loss: Math.min(1, Math.max(0, Number(e.target.value) || 0)) })} />
              </div>
              <div className="field">
                <label>احتمال تکثیر</label>
                <input type="number" min={0} max={1} step={0.01} value={edge.dup} onChange={(e) => setEdge({ dup: Math.min(1, Math.max(0, Number(e.target.value) || 0)) })} />
              </div>
              {graph.nodes.find((n) => n.id === edge.from)?.kind === 'router' && (
                <div className="field">
                  <label>شرط مسیر</label>
                  <input type="text" placeholder="vip==true" value={edge.when ?? ''} onChange={(e) => setEdge({ when: e.target.value })} />
                </div>
              )}
              <div style={{ color: 'var(--mute)', fontSize: 11.5 }}>
                شرط‌ها: amount&gt;500000 · region==تهران · vip==true · else
              </div>
            </>
          )}
        </div>
      </div>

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
                  {(f.t0 / 1000).toFixed(1)}–{(f.t1 / 1000).toFixed(1)}s{f.kind === 'slow' ? ` ×${f.factor.toFixed(1)}` : ''}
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
            <select value={kind} onChange={(e) => { setKind(e.target.value as FaultKind); setTarget('') }}>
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
                      {graph.nodes.find((n) => n.id === e.from)?.label} ← {graph.nodes.find((n) => n.id === e.to)?.label}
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
            <input type="number" min={0} step={0.5} value={a} onChange={(e) => setA(Number(e.target.value) || 0)} />
          </div>
          {kind !== 'restart' && (
            <div className="field">
              <label>تا ثانیه</label>
              <input type="number" min={0} step={0.5} value={b} onChange={(e) => setB(Number(e.target.value) || 0)} />
            </div>
          )}
          {(kind === 'slow' || kind === 'lossy') && (
            <div className="field">
              <label>{kind === 'slow' ? 'ضریب کندی' : 'گم‌شدن (از ۱۰)'}</label>
              <input type="number" min={1} max={10} step={1} value={fac} onChange={(e) => setFac(Number(e.target.value) || 1)} />
            </div>
          )}
          <button className="btn pri" style={{ width: '100%' }} onClick={addFault}>
            افزودن خطا
          </button>
        </div>
      </div>
    </>
  )
}
