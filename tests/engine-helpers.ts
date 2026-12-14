import { run } from '../src/engine/sim'
import { scenarioById } from '../src/engine/scenarios'

export const go = (id: string) => {
  const s = scenarioById(id)
  return run(s.graph, { seed: s.seed, faults: s.faults })
}
