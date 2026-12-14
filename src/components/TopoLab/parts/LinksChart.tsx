import { linkCount, type TopoKind } from '../../../engine/topology'
import { COL } from '../constants'

export function LinksChart({ n }: { n: number }) {
  const maxN = 20
  const mx = linkCount('p2p', maxN)
  const pts = (k: TopoKind) =>
    Array.from({ length: maxN - 1 }, (_, i) => i + 2)
      .map(
        (x, i) =>
          `${i ? 'L' : 'M'}${((x - 2) / (maxN - 2)) * 280 + 10} ${150 - (linkCount(k, x) / mx) * 130}`,
      )
      .join(' ')
  const cx = ((Math.min(n, maxN) - 2) / (maxN - 2)) * 280 + 10
  return (
    <svg viewBox="0 0 300 165" style={{ width: '100%', maxHeight: 190 }}>
      <path d={pts('p2p')} fill="none" stroke={COL.p2p} strokeWidth={2.4} />
      <path d={pts('hub')} fill="none" stroke={COL.hub} strokeWidth={2.4} />
      <line x1={10} x2={290} y1={150} y2={150} stroke="var(--line)" />
      <line x1={cx} x2={cx} y1={10} y2={150} stroke="var(--accent)" strokeDasharray="3 3" />
      <text x={12} y={16} fontSize={10} fill={COL.p2p}>
        n(n−1)/2 = {linkCount('p2p', n)}
      </text>
      <text x={12} y={30} fontSize={10} fill={COL.hub}>
        n = {n}
      </text>
    </svg>
  )
}
