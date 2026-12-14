import type { NodeDef } from '../../engine/types'
import type { activeHops } from '../../three/math'
import { hopProgress } from '../../three/math'
import { FMT_COLOR } from '../kinds'
import { clip } from './geometry'

type Hop = ReturnType<typeof activeHops>[number]

interface Props {
  hop: Hop
  a: NodeDef
  b: NodeDef
  time: number
  followKey: string | null
  onFollow: (k: string | null) => void
}

export default function HopView({ hop: h, a, b, time, followKey, onFollow }: Props) {
  const dur = Math.max(h.t1 - h.t0, 80)
  const u = hopProgress({ t0: h.t0, t1: h.t0 + dur }, time)
  const u2 = h.status === 'lost' ? Math.min(u, 0.55) : u
  const p1 = clip(a, b)
  const p2 = clip(b, a, 0)
  const x = p1.x + (p2.x - p1.x) * u2
  const y = p1.y + (p2.y - p1.y) * u2
  const follow = followKey === h.key
  if (h.kind !== 'msg') {
    const col = h.kind === 'ack' ? 'var(--good)' : 'var(--danger)'
    return <circle cx={x} cy={y} r={3} fill={col} opacity={h.status === 'lost' ? 0.3 : 0.85} />
  }
  const col = FMT_COLOR[h.fmt] ?? '#fff'
  if (h.status === 'lost')
    return (
      <g opacity={1 - Math.max(0, (u - 0.5) * 2)}>
        <circle cx={x} cy={y} r={5} fill={col} />
        <path
          d={`M${x - 5} ${y - 5} L${x + 5} ${y + 5} M${x + 5} ${y - 5} L${x - 5} ${y + 5}`}
          stroke="var(--danger)"
          strokeWidth={2}
        />
      </g>
    )
  return (
    <g
      style={{ cursor: 'pointer' }}
      onPointerDown={(e) => {
        e.stopPropagation()
        onFollow(follow ? null : h.key)
      }}
    >
      <rect
        x={x - 5}
        y={y - 4}
        width={10}
        height={8}
        rx={2}
        fill={col}
        stroke={follow ? '#fff' : 'rgba(0,0,0,0.4)'}
        strokeWidth={follow ? 2 : 0.8}
        filter={follow ? 'url(#glow)' : undefined}
      />
      {h.status === 'dup' && (
        <circle cx={x} cy={y} r={9} fill="none" stroke="var(--warn)" strokeDasharray="2 2" />
      )}
      {h.attempt > 1 && <circle cx={x} cy={y} r={8} fill="none" stroke="var(--warn)" opacity={0.7} />}
    </g>
  )
}
