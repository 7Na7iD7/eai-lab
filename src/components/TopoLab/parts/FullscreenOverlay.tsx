import { LEVELS } from '../constants'

export function FullscreenOverlay({
  level,
  setLevel,
  n,
  setN,
  esbPlay,
  setEsbPlay,
  esbT,
  setEsbT,
}: {
  level: number
  setLevel: (n: number) => void
  n: number
  setN: (n: number) => void
  esbPlay: boolean
  setEsbPlay: (f: (v: boolean) => boolean) => void
  esbT: number
  setEsbT: (n: number) => void
}) {
  return (
    <div className="topo-fs">
      <div className="topo-fs-head">
        <i>{level}</i>
        <div>
          <b>{LEVELS[level - 1].title}</b>
          <small>{LEVELS[level - 1].sub}</small>
        </div>
      </div>
      <div className="topo-fs-nav">
        <button disabled={level <= 1} onClick={() => setLevel(level - 1)}>
          ‹ قبلی
        </button>
        <button disabled={level >= 6} onClick={() => setLevel(level + 1)}>
          بعدی ›
        </button>
      </div>
      {level <= 4 ? (
        <label>
          تعداد سیستم‌ها: <b className="mono">{n}</b>
          <input
            type="range"
            min={2}
            max={12}
            step={1}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
          />
        </label>
      ) : null}
      {level === 5 ? (
        <label>
          <button onClick={() => setEsbPlay((v) => !v)}>{esbPlay ? 'توقف' : 'پخش'}</button>
          <input
            type="range"
            min={0}
            max={0.999}
            step={0.001}
            value={esbT}
            onChange={(e) => (setEsbPlay(() => false), setEsbT(Number(e.target.value)))}
          />
        </label>
      ) : null}
      <div className="topo-fs-keys">
        <kbd>←</kbd>
        <kbd>→</kbd> سطح
        <kbd>O</kbd> چرخش
        <kbd>F</kbd> خروج
      </div>
    </div>
  )
}
