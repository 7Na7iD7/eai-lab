import type { NodeDef, Sample } from '../../engine/types'
import { KIND_FA } from '../../engine/util'
import { KIND_COLOR, KIND_GLYPH } from '../kinds'
import { H, W } from './constants'
import { shorten } from './geometry'

interface Props {
  node: NodeDef
  selected: boolean
  hot: boolean
  mode: boolean
  sample: Sample | null
  onDown: (e: React.PointerEvent, n: NodeDef) => void
}

export default function NodeView({ node: n, selected: sel, hot, mode, sample, onDown }: Props) {
  const c = KIND_COLOR[n.kind]
  const down = !!sample?.down[n.id]
  const depth = sample?.depth[n.id] ?? 0
  const busy = sample?.busy[n.id] ?? 0
  const br = sample?.breaker[n.id]
  const cap = n.kind === 'queue' ? 60 : n.kind === 'system' ? Number(n.cfg.inbox ?? 30) : 20
  return (
    <g
      transform={`translate(${n.x - W / 2} ${n.y - H / 2})`}
      style={{ cursor: mode ? 'crosshair' : 'grab' }}
      onPointerDown={(e) => onDown(e, n)}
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
        {n.kind === 'queue'
          ? n.cfg.durable
            ? `${KIND_FA[n.kind]} · پایدار`
            : `${KIND_FA[n.kind]} · ناپایدار`
          : KIND_FA[n.kind]}
      </text>
      {(n.kind === 'system' || n.kind === 'source') && (
        <g transform={`translate(8 ${H - 9})`}>
          <rect width={W - 16} height={4} rx={2} fill="var(--line)" />
          <rect
            width={Math.min(1, busy) * (W - 16)}
            height={4}
            rx={2}
            fill={busy > 0.85 ? 'var(--danger)' : c}
          />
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
          <rect
            width={34}
            height={17}
            rx={8.5}
            fill={n.kind === 'dlq' ? 'var(--danger)' : 'var(--accent2)'}
          />
          <text x={17} y={12.5} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#04121a">
            {depth}
          </text>
        </g>
      )}
      {n.kind === 'breaker' && br !== undefined && (
        <circle
          cx={14}
          cy={14}
          r={6}
          fill={br === 0 ? 'var(--good)' : br === 1 ? 'var(--danger)' : 'var(--warn)'}
          filter="url(#glow)"
        />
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
}
