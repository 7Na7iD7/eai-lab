import Insights from '../components/Insights'
import Inspector from '../components/Inspector'
import type { Studio } from './useStudio'

export default function InsightsPanel({ studio: s }: { studio: Studio }) {
  return (
    <aside className="col r">
      <div className="scroll">
        <Inspector
          graph={s.graph}
          selected={s.sel}
          faults={s.faults}
          onGraph={s.changeGraph}
          onFaults={s.setFaults}
          end={s.result.end}
        />
        <Insights result={s.result} findings={s.findings} onFix={s.applyFix} onSeek={s.pb.seek} seekable />
      </div>
    </aside>
  )
}
