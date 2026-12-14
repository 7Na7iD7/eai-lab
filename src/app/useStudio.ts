import { useCallback, useRef, useState } from 'react'
import { clone } from '../engine/util'
import { scenarioById } from '../engine/scenarios'
import type { Fault, Finding, Graph } from '../engine/types'
import type { Sel } from '../components/Canvas'
import { useSimulation } from './useSimulation'

export function useStudio() {
  const first = scenarioById('queue')
  const [sid, setSid] = useState(first.id)
  const [graph, setGraph] = useState<Graph>(() => clone(first.graph))
  const [faults, setFaults] = useState<Fault[]>(first.faults)
  const [seed, setSeed] = useState(first.seed)
  const [sel, setSel] = useState<Sel>(null)
  const [follow, setFollow] = useState<string | null>(null)
  const autoplay = useRef(true)
  const sim = useSimulation(graph, faults, seed, autoplay)

  const load = useCallback((id: string) => {
    const s = scenarioById(id)
    autoplay.current = true
    setSid(id)
    setGraph(clone(s.graph))
    setFaults(s.faults.map((f) => ({ ...f })))
    setSeed(s.seed)
    setSel(null)
    setFollow(null)
  }, [])

  const changeGraph = useCallback((g: Graph) => setGraph(g), [])

  const applyFix = (f: Finding) => {
    if (!f.fix) return
    autoplay.current = true
    setGraph(f.fix.apply(graph))
  }

  return {
    sid,
    graph,
    faults,
    sel,
    follow,
    autoplay,
    ...sim,
    setGraph,
    setFaults,
    setSel,
    setFollow,
    load,
    changeGraph,
    applyFix,
  }
}

export type Studio = ReturnType<typeof useStudio>
