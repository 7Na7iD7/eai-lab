import { useEffect, useMemo, type MutableRefObject } from 'react'
import { diagnoseCached, runCached } from '../engine/cache'
import type { Fault, Graph } from '../engine/types'
import { usePlayback } from '../hooks/usePlayback'

export function useSimulation(
  graph: Graph,
  faults: Fault[],
  seed: number,
  autoplay: MutableRefObject<boolean>,
) {
  const simKey = JSON.stringify({
    n: graph.nodes.map((n) => [n.id, n.kind, n.cfg]),
    e: graph.edges,
    f: faults,
    s: seed,
  })
  const result = useMemo(() => runCached(graph, { seed, faults }), [simKey])
  const findings = useMemo(() => diagnoseCached(result), [result])
  const pb = usePlayback(result.end + 200)

  useEffect(() => {
    if (autoplay.current) {
      autoplay.current = false
      pb.restart()
    } else pb.reset()
  }, [result])

  return { result, findings, pb }
}
