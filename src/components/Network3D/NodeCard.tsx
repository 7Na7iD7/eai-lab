import { useMemo } from 'react'
import type { Graph, RunResult } from '../../engine/types'
import { sampleIndex } from '../../three/math'
import { KIND_FA } from './constants'

interface Props {
  graph: Graph
  result: RunResult | null
  time: number
  selected: string | null
}

export default function NodeCard({ graph, result, time, selected }: Props) {
  const card = useMemo(() => {
    if (!selected) return null
    const n = graph.nodes.find((x) => x.id === selected)
    if (!n) return null
    const st = result?.nodes[n.id]
    const sm = result && result.samples.length ? result.samples[sampleIndex(result.samples, time)] : null
    const down = sm ? sm.down[n.id] === 1 : false
    return { n, st, depth: sm ? (sm.depth[n.id] ?? 0) : 0, busy: sm ? (sm.busy[n.id] ?? 0) : 0, down }
  }, [selected, graph, result, time])
  if (!card) return null
  return (
    <div className={card.down ? 'n3d-card down' : 'n3d-card'}>
      <b>{card.n.label}</b>
      <span>
        نوع <i>{KIND_FA[card.n.kind] ?? card.n.kind}</i>
      </span>
      <span>
        وضعیت <i>{card.down ? 'قطع' : 'سالم'}</i>
      </span>
      <span>
        صف <i>{card.depth.toLocaleString('fa')}</i>
      </span>
      <span>
        در حال پردازش <i>{card.busy.toLocaleString('fa')}</i>
      </span>
      {card.st ? (
        <>
          <span>
            دریافتی <i>{card.st.received.toLocaleString('fa')}</i>
          </span>
          <span>
            پردازش‌شده <i>{card.st.processed.toLocaleString('fa')}</i>
          </span>
          <span>
            ازدست‌رفته <i>{card.st.dropped.toLocaleString('fa')}</i>
          </span>
        </>
      ) : null}
    </div>
  )
}
