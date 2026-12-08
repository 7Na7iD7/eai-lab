import { useEffect, useMemo, useRef, useState } from 'react'
import type { EdgeDef, Graph, Kind, NodeDef, RunResult } from '../engine/types'
import { KIND_FA, makeEdge, makeNode } from '../engine/util'
import { activeHops, buildHopIndex, hopProgress, sampleIndex } from '../three/math'
import { FMT_COLOR, KIND_COLOR, KIND_GLYPH } from './kinds'

export type Sel = { type: 'node' | 'edge'; id: string } | null

interface Props {
  graph: Graph
  result: RunResult
  time: number
  selected: Sel
  onSelect: (s: Sel) => void
  onChange: (g: Graph) => void
  followKey: string | null
  onFollow: (k: string | null) => void
}

const W = 140
const H = 56
const ADD: Kind[] = ['source', 'system', 'queue', 'topic', 'router', 'splitter', 'aggregator', 'translator', 'enricher', 'filter', 'idem', 'breaker', 'dlq']

function clip(a: NodeDef, b: NodeDef, pad = 3) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (dx === 0 && dy === 0) return { x: a.x, y: a.y }
  const sx = dx === 0 ? Infinity : (W / 2 + pad) / Math.abs(dx)
  const sy = dy === 0 ? Infinity : (H / 2 + pad) / Math.abs(dy)
  const s = Math.min(sx, sy)
  return { x: a.x + dx * s, y: a.y + dy * s }
}

function shorten(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

export default function Canvas({ graph, result, time, selected, onSelect, onChange, followKey, onFollow }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null)
  const [connect, setConnect] = useState<string | null>(null)
  const [mode, setMode] = useState(false)
  const [menu, setMenu] = useState(false)
  const nodes = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph])
  const idsKey = graph.nodes.map((n) => n.id).join('|')
  const view = useMemo(() => {
    const xs = graph.nodes.map((n) => n.x)
    const ys = graph.nodes.map((n) => n.y)
    if (!xs.length) return [0, 0, 1000, 560]
    let x0 = Math.min(...xs) - W / 2 - 50
    let x1 = Math.max(...xs) + W / 2 + 50
    let y0 = Math.min(...ys) - H / 2 - 50
    let y1 = Math.max(...ys) + H / 2 + 50
    const w = Math.max(560, x1 - x0)
    const h = Math.max(340, y1 - y0)
    x0 -= (w - (x1 - x0)) / 2
    y0 -= (h - (y1 - y0)) / 2
    x1 = x0 + w
    y1 = y0 + h
    return [x0, y0, x1 - x0, y1 - y0]
  }, [idsKey])
  const idx = useMemo(() => buildHopIndex(result.hops), [result])
  const si = sampleIndex(result.samples, time)
  const sample = si >= 0 ? result.samples[si] : null

  const toSvg = (e: { clientX: number; clientY: number }) => {
    const el = svg.current!
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const m = el.getScreenCTM()!.inverse()
    const p = pt.matrixTransform(m)
    return { x: p.x, y: p.y }
  }

  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = toSvg(e)
    const x = Math.max(-200, Math.min(1200, p.x - d.dx))
    const y = Math.max(-100, Math.min(700, p.y - d.dy))
    d.moved = true
    onChange({ ...graph, nodes: graph.nodes.map((n) => (n.id === d.id ? { ...n, x, y } : n)) })
  }

  const up = () => {
    drag.current = null
  }

  const onNodeDown = (e: React.PointerEvent, n: NodeDef) => {
    e.stopPropagation()
    if (mode) {
      if (!connect) setConnect(n.id)
      else if (connect !== n.id) {
        const id = `${connect}>${n.id}`
        if (!graph.edges.some((x) => x.id === id)) {
          const toKind = n.kind
          const e2: EdgeDef = makeEdge(connect, n.id, { mode: toKind === 'dlq' ? 'fire' : 'sync' })
          onChange({ ...graph, edges: [...graph.edges, e2] })
        }
        setConnect(null)
      }
      return
    }
    const p = toSvg(e)
    drag.current = { id: n.id, dx: p.x - n.x, dy: p.y - n.y, moved: false }
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
    onSelect({ type: 'node', id: n.id })
  }

  const addNode = (k: Kind) => {
    const n = makeNode(k, KIND_FA[k], 480 + Math.random() * 80 - 40, 280 + Math.random() * 100 - 50)
    onChange({ ...graph, nodes: [...graph.nodes, n] })
    onSelect({ type: 'node', id: n.id })
    setMenu(false)
  }

  const remove = () => {
    if (!selected) return
    if (selected.type === 'node') {
      onChange({
        nodes: graph.nodes.filter((n) => n.id !== selected.id),
        edges: graph.edges.filter((e) => e.from !== selected.id && e.to !== selected.id),
      })
    } else onChange({ ...graph, edges: graph.edges.filter((e) => e.id !== selected.id) })
    onSelect(null)
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) remove()
      if (e.key === 'Escape') {
        setConnect(null)
        setMode(false)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  const hops = activeHops(idx, time, 90).slice(0, 320)

  const edgeGeom = (e: EdgeDef) => {
    const a = nodes.get(e.from)
    const b = nodes.get(e.to)
    if (!a || !b) return null
    const p1 = clip(a, b)
    const p2 = clip(b, a, 7)
    return { a, b, p1, p2 }
  }

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg
        ref={svg}
        className="canvas-svg"
        viewBox={view.join(' ')}
        preserveAspectRatio="xMidYMid meet"
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
        onPointerDown={() => {
          if (!mode) onSelect(null)
          setConnect(null)
          setMenu(false)
        }}
      >
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--mute)" />
          </marker>
          <marker id="arrSel" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
          </marker>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {graph.edges.map((e) => {
          const g = edgeGeom(e)
          if (!g) return null
          const sel = selected?.type === 'edge' && selected.id === e.id
          const mx = (g.p1.x + g.p2.x) / 2
          const my = (g.p1.y + g.p2.y) / 2
          const lossy = e.loss > 0 || result.faults.some((f) => f.kind === 'lossy' && f.edge === e.id && time >= f.t0 && time < f.t1)
          return (
            <g
              key={e.id}
              style={{ cursor: 'pointer' }}
              onPointerDown={(ev) => {
                ev.stopPropagation()
                onSelect({ type: 'edge', id: e.id })
              }}
            >
              <line x1={g.p1.x} y1={g.p1.y} x2={g.p2.x} y2={g.p2.y} stroke="transparent" strokeWidth={16} />
              <line
                x1={g.p1.x}
                y1={g.p1.y}
                x2={g.p2.x}
                y2={g.p2.y}
                stroke={sel ? 'var(--accent)' : lossy ? 'var(--warn)' : 'var(--mute)'}
                strokeOpacity={sel ? 1 : 0.7}
                strokeWidth={sel ? 2.4 : 1.6}
                strokeDasharray={e.mode === 'fire' ? '6 5' : undefined}
                markerEnd={sel ? 'url(#arrSel)' : 'url(#arr)'}
              />
              {(e.when || lossy || e.dup > 0) && (
                <g transform={`translate(${mx} ${my})`}>
                  <rect x={-34} y={-9} width={68} height={17} rx={8} fill="var(--panel)" stroke="var(--line)" />
                  <text textAnchor="middle" y={4} fontSize={10} fill={lossy ? 'var(--warn)' : 'var(--ink)'} style={{ direction: 'ltr' }}>
                    {e.when ? shorten(e.when, 12) : e.loss > 0 ? `loss ${Math.round(e.loss * 100)}%` : `dup ${Math.round(e.dup * 100)}%`}
                  </text>
                </g>
              )}
            </g>
          )
        })}

        {graph.nodes.map((n) => {
          const c = KIND_COLOR[n.kind]
          const sel = selected?.type === 'node' && selected.id === n.id
          const down = !!sample?.down[n.id]
          const depth = sample?.depth[n.id] ?? 0
          const busy = sample?.busy[n.id] ?? 0
          const br = sample?.breaker[n.id]
          const hot = connect === n.id
          const cap = n.kind === 'queue' ? 60 : n.kind === 'system' ? Number(n.cfg.inbox ?? 30) : 20
          return (
            <g
              key={n.id}
              transform={`translate(${n.x - W / 2} ${n.y - H / 2})`}
              style={{ cursor: mode ? 'crosshair' : 'grab' }}
              onPointerDown={(e) => onNodeDown(e, n)}
            >
              <rect
                width={W}
                height={H}
                rx={12}
                fill="var(--panel2)"
                stroke={down ? 'var(--danger)' : sel || hot ? 'var(--accent)' : c}
                strokeWidth={sel || hot ? 2.6 : 1.5}
                filter={sel ? 'url(#glow)' : undefined}
              />
              <rect width={5} height={H} x={W - 5} rx={2} fill={down ? 'var(--danger)' : c} />
              <g transform="translate(112 8)">
                <circle cx={0} cy={10} r={11} fill={c} opacity={0.18} />
                <text textAnchor="middle" y={15} fontSize={14} fill={c}>
                  {KIND_GLYPH[n.kind]}
                </text>
              </g>
              <text x={W - 34} y={22} textAnchor="end" fontSize={12} fontWeight={700} fill="var(--ink)">
                {shorten(n.label, 20)}
              </text>
              <text x={W - 34} y={38} textAnchor="end" fontSize={10} fill="var(--mute)">
                {n.kind === 'queue' ? (n.cfg.durable ? `${KIND_FA[n.kind]} · پایدار` : `${KIND_FA[n.kind]} · ناپایدار`) : KIND_FA[n.kind]}
              </text>
              {(n.kind === 'system' || n.kind === 'source') && (
                <g transform={`translate(8 ${H - 9})`}>
                  <rect width={W - 16} height={4} rx={2} fill="var(--line)" />
                  <rect width={Math.min(1, busy) * (W - 16)} height={4} rx={2} fill={busy > 0.85 ? 'var(--danger)' : c} />
                </g>
              )}
              {n.kind === 'queue' && (
                <g transform={`translate(8 ${H - 9})`}>
                  <rect width={W - 16} height={4} rx={2} fill="var(--line)" />
                  <rect width={Math.min(1, depth / cap) * (W - 16)} height={4} rx={2} fill={c} />
                </g>
              )}
              {depth > 0 && n.kind !== 'source' && (
                <g transform={`translate(10 -9)`}>
                  <rect width={34} height={17} rx={8.5} fill={n.kind === 'dlq' ? 'var(--danger)' : 'var(--accent2)'} />
                  <text x={17} y={12.5} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#04121a">
                    {depth}
                  </text>
                </g>
              )}
              {n.kind === 'breaker' && br !== undefined && (
                <circle cx={14} cy={14} r={6} fill={br === 0 ? 'var(--good)' : br === 1 ? 'var(--danger)' : 'var(--warn)'} filter="url(#glow)" />
              )}
              {down && (
                <g>
                  <rect width={W} height={H} rx={12} fill="var(--danger)" opacity={0.22} />
                  <text x={W / 2} y={H + 14} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--danger)">
                    خاموش
                  </text>
                </g>
              )}
            </g>
          )
        })}

        {hops.map((h) => {
          const a = nodes.get(h.from)
          const b = nodes.get(h.to)
          if (!a || !b) return null
          const dur = Math.max(h.t1 - h.t0, 80)
          const u = hopProgress({ t0: h.t0, t1: h.t0 + dur }, time)
          const u2 = h.status === 'lost' ? Math.min(u, 0.55) : u
          const p1 = clip(a, b)
          const p2 = clip(b, a, 0)
          const x = p1.x + (p2.x - p1.x) * u2
          const y = p1.y + (p2.y - p1.y) * u2
          const follow = followKey === h.key
          if (h.kind === 'msg') {
            const col = FMT_COLOR[h.fmt] ?? '#fff'
            if (h.status === 'lost') {
              return (
                <g key={h.id} opacity={1 - Math.max(0, (u - 0.5) * 2)}>
                  <circle cx={x} cy={y} r={5} fill={col} />
                  <path d={`M${x - 5} ${y - 5} L${x + 5} ${y + 5} M${x + 5} ${y - 5} L${x - 5} ${y + 5}`} stroke="var(--danger)" strokeWidth={2} />
                </g>
              )
            }
            return (
              <g key={h.id} style={{ cursor: 'pointer' }} onPointerDown={(e) => { e.stopPropagation(); onFollow(follow ? null : h.key) }}>
                <rect x={x - 5} y={y - 4} width={10} height={8} rx={2} fill={col} stroke={follow ? '#fff' : 'rgba(0,0,0,0.4)'} strokeWidth={follow ? 2 : 0.8} filter={follow ? 'url(#glow)' : undefined} />
                {h.status === 'dup' && <circle cx={x} cy={y} r={9} fill="none" stroke="var(--warn)" strokeDasharray="2 2" />}
                {h.attempt > 1 && <circle cx={x} cy={y} r={8} fill="none" stroke="var(--warn)" opacity={0.7} />}
              </g>
            )
          }
          const col = h.kind === 'ack' ? 'var(--good)' : 'var(--danger)'
          const q = clip(b, a)
          const xx = h.kind === 'ack' ? x : x
          void q
          return (
            <circle key={h.id} cx={xx} cy={y} r={3} fill={col} opacity={h.status === 'lost' ? 0.3 : 0.85} />
          )
        })}
      </svg>

      <div className="toolbar">
        <div className="tb">
          <button className="btn sm" onClick={(e) => { e.stopPropagation(); setMenu((m) => !m) }}>
            + افزودن گره
          </button>
          <button className={`btn sm ${mode ? 'on' : ''}`} onClick={() => { setMode((m) => !m); setConnect(null) }}>
            {mode ? (connect ? 'مقصد را بزن' : 'مبدأ را بزن') : 'اتصال'}
          </button>
          <button className="btn sm danger" disabled={!selected} onClick={remove}>
            حذف
          </button>
        </div>
        {followKey && (
          <div className="tb">
            <span className="pill mono" style={{ border: 0 }}>
              {followKey}
            </span>
            <button className="btn sm" onClick={() => onFollow(null)}>
              رها کن
            </button>
          </div>
        )}
        {menu && (
          <div className="tb" style={{ flexWrap: 'wrap', maxWidth: 520 }} onPointerDown={(e) => e.stopPropagation()}>
            {ADD.map((k) => (
              <button key={k} className="btn sm" style={{ color: KIND_COLOR[k] }} onClick={() => addNode(k)}>
                {KIND_GLYPH[k]} {KIND_FA[k]}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="hint">گره را بکش · روی بسته‌ی در حال حرکت بزن تا در نمای سه‌بعدی دنبالش کنی</div>
    </div>
  )
}
