import { useMemo } from 'react'
import type { Fault, RunResult } from '../../engine/types'
import Chart from './Chart'
import Controls from './Controls'
import Readout from './Readout'
import { buildPaths } from './paths'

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

export default function Timeline({
  result,
  faults,
  t,
  playing,
  speed,
  onSeek,
  onPlay,
  onPause,
  onRestart,
  onSpeed,
}: Props) {
  const end = Math.max(1, result.end)
  const paths = useMemo(() => buildPaths(result.samples, end), [result])
  return (
    <div className="transport">
      <Controls
        playing={playing}
        speed={speed}
        onPlay={onPlay}
        onPause={onPause}
        onRestart={onRestart}
        onSpeed={onSpeed}
      />
      <Chart paths={paths} faults={faults} end={end} t={t} onSeek={onSeek} />
      <Readout t={t} end={end} />
    </div>
  )
}
