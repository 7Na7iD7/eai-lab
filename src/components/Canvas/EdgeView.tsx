import type { EdgeDef, NodeDef, RunResult } from '../../engine/types'
import { clip, shorten } from './geometry'
import type { Sel } from './types'

interface Props {
  edge: EdgeDef
  a: NodeDef
  b: NodeDef
  selected: Sel
  result: RunResult
  time: number
  onSelect: (s: Sel) => void
}

export default function EdgeView({ edge: e, a, b, selected, result, time, onSelect }: Props) {
  const p1 = clip(a, b)
  const p2 = clip(b, a, 7)
  const sel = selected?.type === 'edge' && selected.id === e.id
  const mx = (p1.x + p2.x) / 2
  const my = (p1.y + p2.y) / 2
  const lossy =
    e.loss > 0 ||
    result.faults.some((f) => f.kind === 'lossy' && f.edge === e.id && time >= f.t0 && time < f.t1)
  return (
    <g
      style={{ cursor: 'pointer' }}
      onPointerDown={(ev) => {
        ev.stopPropagation()
        onSelect({ type: 'edge', id: e.id })
      }}
    >
      <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="transparent" strokeWidth={16} />
      <line
        x1={p1.x}
        y1={p1.y}
        x2={p2.x}
        y2={p2.y}
        stroke={sel ? 'var(--accent)' : lossy ? 'var(--warn)' : 'var(--mute)'}
        strokeOpacity={sel ? 1 : 0.7}
        strokeWidth={sel ? 2.4 : 1.6}
        strokeDasharray={e.mode === 'fire' ? '6 5' : undefined}
        markerEnd={sel ? 'url(#arrSel)' : 'url(#arr)'}
      />
      {(e.when || lossy || e.dup > 0) && (
        <g transform={`translate(${mx} ${my})`}>
          <rect x={-34} y={-9} width={68} height={17} rx={8} fill="var(--panel)" stroke="var(--line)" />
          <text
            textAnchor="middle"
            y={4}
            fontSize={10}
            fill={lossy ? 'var(--warn)' : 'var(--ink)'}
            style={{ direction: 'ltr' }}
          >
            {e.when
              ? shorten(e.when, 12)
              : e.loss > 0
                ? `loss ${Math.round(e.loss * 100)}%`
                : `dup ${Math.round(e.dup * 100)}%`}
          </text>
        </g>
      )}
    </g>
  )
}
