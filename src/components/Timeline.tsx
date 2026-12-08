import { useMemo, useRef } from 'react'
import type { Fault, RunResult } from '../engine/types'

interface Props {
  result: RunResult
  faults: Fault[]
  t: number
  playing: boolean
  speed: number
  onSeek: (t: number) => void
  onPlay: () => void
  onPause: () => void
  onRestart: () => void
  onSpeed: (s: number) => void
}

const FC: Record<string, string> = { down: '#ff4d5e', slow: '#ffb020', lossy: '#c77dff', restart: '#5aa9ff' }

export default function Timeline({ result, faults, t, playing, speed, onSeek, onPlay, onPause, onRestart, onSpeed }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const end = Math.max(1, result.end)
  const s = result.samples
  const maxDone = Math.max(1, ...s.map((x) => x.done))
  const maxBad = Math.max(1, ...s.map((x) => Math.max(x.lost, x.rejected, x.dup, x.dlq)))
  const X = (v: number) => (v / end) * 1000
  const paths = useMemo(() => {
    const line = (f: (x: (typeof s)[number]) => number, mx: number) =>
      s.map((x, i) => `${i ? 'L' : 'M'}${X(x.t).toFixed(1)} ${(60 - (f(x) / mx) * 52).toFixed(1)}`).join(' ')
    return {
      done: line((x) => x.done, maxDone),
      lost: line((x) => x.lost, maxBad),
      rej: line((x) => x.rejected, maxBad),
      dup: line((x) => x.dup, maxBad),
      dlq: line((x) => x.dlq, maxBad),
    }
  }, [result])

  const click = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    onSeek(((e.clientX - r.left) / r.width) * end)
  }

  return (
    <div className="transport">
      <div className="row">
        <button className="btn pri" onClick={playing ? onPause : onPlay} style={{ minWidth: 70 }}>
          {playing ? 'مکث' : 'پخش'}
        </button>
        <button className="btn" onClick={onRestart} title="از اول">
          ↺
        </button>
        <select className="btn" value={speed} onChange={(e) => onSpeed(Number(e.target.value))} style={{ direction: 'ltr' }}>
          {[0.25, 0.5, 1, 2, 4].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
      </div>
      <div className="tl" ref={box} onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); click(e) }} onPointerMove={(e) => { if (e.buttons) click(e) }}>
        <svg viewBox="0 0 1000 64" preserveAspectRatio="none">
          <rect x="0" y="0" width="1000" height="64" fill="var(--bg2)" rx="6" />
          {faults.map((f) => (
            <rect key={f.id} x={X(f.t0)} y={0} width={Math.max(2, X(Math.min(f.t1, end)) - X(f.t0))} height={64} fill={FC[f.kind]} opacity={0.22} />
          ))}
          <path d={paths.done} fill="none" stroke="var(--accent)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          <path d={paths.lost} fill="none" stroke="#ff4d5e" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
          <path d={paths.rej} fill="none" stroke="#5aa9ff" strokeWidth={1.4} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
          <path d={paths.dup} fill="none" stroke="#ffb020" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
          <path d={paths.dlq} fill="none" stroke="#c77dff" strokeWidth={1.4} strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
          <line x1={X(t)} x2={X(t)} y1={0} y2={64} stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div style={{ minWidth: 150 }}>
        <div className="mono" style={{ fontWeight: 700 }}>
          {(t / 1000).toFixed(2)} / {(end / 1000).toFixed(1)} s
        </div>
        <div className="legend">
          <span><i style={{ background: 'var(--accent)' }} />رسیده</span>
          <span><i style={{ background: '#ff4d5e' }} />افت</span>
          <span><i style={{ background: '#ffb020' }} />تکراری</span>
          <span><i style={{ background: '#5aa9ff' }} />ردشده</span>
        </div>
      </div>
    </div>
  )
}
