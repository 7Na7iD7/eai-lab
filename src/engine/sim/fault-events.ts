import type { Fault, Graph, NodeDef } from '../types'
import type { Ctx } from './context'
import { dropMsg } from './drops'
import { dispatch } from './nodes/queue'

function applyRestart(c: Ctx, node: NodeDef) {
  c.say(node.id, 'راه‌اندازی مجدد', 'warn')
  if (node.kind === 'queue') {
    const q = c.qs.get(node.id)!
    if (!node.cfg.durable) {
      q.epoch++
      for (const en of q.store) dropMsg(c, en.msg, 'restart', node.id)
      for (const en of q.pending.values()) dropMsg(c, en.msg, 'restart', node.id)
      q.store = []
      q.pending.clear()
      q.inflight.clear()
    }
  }
  if (node.kind === 'system') {
    const s = c.sys.get(node.id)!
    for (const w of s.waiting) dropMsg(c, w.msg, 'crash', node.id)
    s.waiting = []
  }
  if (node.kind === 'aggregator') c.aggs.get(node.id)!.clear()
  if (node.kind === 'idem' && !node.cfg.durable) c.idems.get(node.id)!.clear()
}

function scheduleFault(c: Ctx, graph: Graph, f: Fault) {
  if (f.kind === 'restart' && f.node) {
    c.at(f.t0, () => {
      const node = c.nodes.get(f.node!)
      if (node) applyRestart(c, node)
    })
  }
  if (f.kind === 'down' && f.node) {
    c.at(f.t0, () => c.say(f.node!, 'از کار افتاد', 'bad'))
    c.at(f.t1, () => {
      c.say(f.node!, 'دوباره برقرار شد', 'good')
      for (const n of graph.nodes) if (n.kind === 'queue') dispatch(c, n)
    })
  }
  if (f.kind === 'slow' && f.node) c.at(f.t0, () => c.say(f.node!, `کند شد (×${f.factor})`, 'warn'))
  if (f.kind === 'lossy' && f.edge)
    c.at(f.t0, () =>
      c.say(f.edge!.split('>')[0], `گم‌شدن بسته روی لینک ${Math.round(f.factor * 100)}٪`, 'warn'),
    )
}

export function scheduleFaults(c: Ctx, graph: Graph) {
  for (const f of c.faults) scheduleFault(c, graph, f)
}
