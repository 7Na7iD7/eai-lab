import { RADAR_AXES, radarScores, type TopoResult } from '../../../engine/topology'
import { COL } from '../constants'

export function Radar({ res }: { res: TopoResult[] }) {
  const axes = RADAR_AXES
  const scores = radarScores(res)
  const val = (r: TopoResult) => scores[r.kind]
  const cx = 150
  const cy = 120
  const Rr = 88
  const pt = (i: number, v: number) => {
    const a = (i / axes.length) * Math.PI * 2 - Math.PI / 2
    return [cx + Math.cos(a) * Rr * v, cy + Math.sin(a) * Rr * v]
  }
  return (
    <svg viewBox="0 0 300 250" style={{ width: '100%', maxHeight: 290 }}>
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <polygon
          key={g}
          points={axes.map((_, i) => pt(i, g).join(',')).join(' ')}
          fill="none"
          stroke="var(--line)"
        />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pt(i, 1.16)
        return (
          <text key={a} x={x} y={y + 3} textAnchor="middle" fontSize={10} fill="var(--mute)">
            {a}
          </text>
        )
      })}
      {res.map((r) => (
        <polygon
          key={r.kind}
          points={val(r)
            .map((v, i) => pt(i, Math.max(0.04, v)).join(','))
            .join(' ')}
          fill={COL[r.kind]}
          fillOpacity={0.16}
          stroke={COL[r.kind]}
          strokeWidth={2}
        />
      ))}
    </svg>
  )
}
