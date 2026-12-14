import type { Graph, RunOptions, RunResult } from '../types'
import { arrive } from './arrive'
import { Ctx } from './context'
import { scheduleEmission } from './emission'
import { scheduleFaults } from './fault-events'
import { takeSample } from './sampling'
import { settle } from './settle'
import { summarize } from './summary'

export function run(graph: Graph, opts: RunOptions): RunResult {
  const c = new Ctx(graph, opts)
  c.arrive = (id, m, e) => arrive(c, id, m, e)
  c.settle = (tg, outcome) => settle(c, tg, outcome)
  const emitEnd = scheduleEmission(c, graph)
  const sampleEvery = opts.sample ?? 100
  const lastFault = c.faults.reduce((a, f) => Math.max(a, f.t1), 0)
  const hardEnd = Math.max(emitEnd, lastFault) + (opts.tail ?? 20000)
  scheduleFaults(c, graph)

  let sampleT = 0
  const sampleTick = () => {
    if (!c.lean) takeSample(c, graph, sampleT)
    sampleT += sampleEvery
    if (sampleT <= hardEnd) c.heap.push(sampleT, sampleTick)
  }
  c.heap.push(0, sampleTick)

  let endT = 0
  for (;;) {
    const ev = c.heap.pop()
    if (!ev) break
    c.now = ev.t
    if (c.now > hardEnd) break
    ev.v()
    endT = c.now
    if (c.real === 0 && c.now >= Math.max(emitEnd, lastFault)) break
  }
  if (!c.lean) takeSample(c, graph, Math.ceil(endT / sampleEvery) * sampleEvery + sampleEvery)
  return summarize(c, graph, opts, endT)
}
