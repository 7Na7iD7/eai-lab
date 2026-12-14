import { useMemo } from 'react'
import { hash } from './hash'
import type { CardKind } from './types'

function layout(id: string) {
  let s = hash(id)
  const r = () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0
    return (s % 1000) / 1000
  }
  const pts = Array.from({ length: 7 }, () => ({ x: 14 + r() * 172, y: 12 + r() * 76 }))
  const links: [number, number][] = []
  for (let i = 1; i < pts.length; i++) links.push([i, Math.floor(r() * i)])
  if (r() > 0.4) links.push([0, pts.length - 1])
  return { pts, links }
}

export default function Thumb({ id, hue, kind }: { id: string; hue: number; kind: CardKind }) {
  const g = useMemo(() => layout(id), [id])
  const c = `hsl(${hue} 85% 62%)`
  return (
    <svg viewBox="0 0 200 100" className={`thumb ${kind}`} aria-hidden>
      <defs>
        <radialGradient id={`g${id}`} cx="50%" cy="50%" r="70%">
          <stop offset="0" stopColor={c} stopOpacity="0.28" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="100" fill={`url(#g${id})`} />
      {g.links.map(([a, b], i) => (
        <line
          key={i}
          x1={g.pts[a].x}
          y1={g.pts[a].y}
          x2={g.pts[b].x}
          y2={g.pts[b].y}
          stroke={c}
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          className="tl"
          style={{ animationDelay: `${i * 0.25}s` }}
        />
      ))}
      {g.pts.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={i === 0 ? 5 : 3.4}
          fill={c}
          className="tn"
          style={{ animationDelay: `${i * 0.3}s` }}
        />
      ))}
    </svg>
  )
}
