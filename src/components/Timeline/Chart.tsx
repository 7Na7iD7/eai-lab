import { useRef } from 'react'
import type { Fault } from '../../engine/types'
import { FC } from './constants'
import type { Paths } from './paths'

interface Props {
  paths: Paths
  faults: Fault[]
  end: number
  t: number
  onSeek: (t: number) => void
}

const LINES: [keyof Paths, string, number, string?][] = [
  ['done', 'var(--accent)', 2],
  ['lost', '#ff4d5e', 1.6],
  ['rej', '#5aa9ff', 1.4, '4 3'],
  ['dup', '#ffb020', 1.4],
  ['dlq', '#c77dff', 1.4, '2 3'],
]

export default function Chart({ paths, faults, end, t, onSeek }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const X = (v: number) => (v / end) * 1000
  const click = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    onSeek(((e.clientX - r.left) / r.width) * end)
  }
  return (
    <div
      className="tl"
      ref={box}
      onPointerDown={(e) => {
        ;(e.target as Element).setPointerCapture?.(e.pointerId)
        click(e)
      }}
      onPointerMove={(e) => {
        if (e.buttons) click(e)
      }}
    >
      <svg viewBox="0 0 1000 64" preserveAspectRatio="none">
        <rect x="0" y="0" width="1000" height="64" fill="var(--bg2)" rx="6" />
        {faults.map((f) => (
          <rect
            key={f.id}
            x={X(f.t0)}
            y={0}
            width={Math.max(2, X(Math.min(f.t1, end)) - X(f.t0))}
            height={64}
            fill={FC[f.kind]}
            opacity={0.22}
          />
        ))}
        {LINES.map(([k, stroke, w, dash]) => (
          <path
            key={k}
            d={paths[k]}
            fill="none"
            stroke={stroke}
            strokeWidth={w}
            strokeDasharray={dash}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <line
          x1={X(t)}
          x2={X(t)}
          y1={0}
          y2={64}
          stroke="#fff"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  )
}
