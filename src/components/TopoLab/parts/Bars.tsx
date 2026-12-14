import type { TopoResult } from '../../../engine/topology'
import { COL } from '../constants'

export function Bars({ r }: { r: TopoResult }) {
  const mx = Math.max(1, ...r.series.map((s) => s.ok + s.bad))
  return (
    <svg viewBox="0 0 200 50" style={{ width: '100%', display: 'block' }} preserveAspectRatio="none">
      {r.series.map((s, i) => {
        const w = 200 / r.series.length
        const h1 = (s.ok / mx) * 46
        const h2 = (s.bad / mx) * 46
        return (
          <g key={i}>
            <rect x={i * w + 1} y={48 - h1} width={w - 2} height={h1} fill={COL[r.kind]} opacity={0.85} />
            <rect x={i * w + 1} y={48 - h1 - h2} width={w - 2} height={h2} fill="#ff4d5e" />
          </g>
        )
      })}
      <rect x={80} y={0} width={40} height={50} fill="#ff4d5e" opacity={0.08} />
    </svg>
  )
}
