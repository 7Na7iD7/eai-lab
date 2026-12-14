import type { Graph } from '../types'
import { clone, insertOnEdge, makeEdge, makeNode, nodeOf } from '../util'

export function addQueueOn(edgeId: string) {
  return (g: Graph) =>
    insertOnEdge(
      g,
      edgeId,
      makeNode('queue', 'صف پایدار', 0, 0, { durable: true, attempts: 20, vis: 600, backoff: 120 }),
    )
}

export function addIdemOn(edgeId: string) {
  return (g: Graph) => insertOnEdge(g, edgeId, makeNode('idem', 'حذف تکراری', 0, 0))
}

export function addDlqTo(queueId: string) {
  return (g: Graph) => {
    const out = clone(g)
    const q = nodeOf(out, queueId)
    if (!q) return out
    const d = makeNode('dlq', 'صف مرده', q.x, Math.min(520, q.y + 180))
    out.nodes.push(d)
    out.edges.push(makeEdge(queueId, d.id, { mode: 'fire', lat: 3 }))
    return out
  }
}

export function setDurable(queueId: string) {
  return (g: Graph) => {
    const out = clone(g)
    const q = nodeOf(out, queueId)
    if (q) q.cfg.durable = true
    return out
  }
}

export function addBreakerOn(edgeId: string) {
  return (g: Graph) => insertOnEdge(g, edgeId, makeNode('breaker', 'قطع‌کن مدار', 0, 0))
}

export function addTranslatorOn(edgeId: string, to: string) {
  return (g: Graph) =>
    insertOnEdge(g, edgeId, makeNode('translator', `مترجم به ${to.toUpperCase()}`, 0, 0, { to }))
}
