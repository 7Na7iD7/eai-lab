import type { Graph, NodeDef } from '../types'

export function clone(g: Graph): Graph {
  return JSON.parse(JSON.stringify(g)) as Graph
}

export function insertOnEdge(g: Graph, edgeId: string, node: NodeDef): Graph {
  const out = clone(g)
  const e = out.edges.find((x) => x.id === edgeId)
  if (!e) return out
  const a = out.nodes.find((n) => n.id === e.from)
  const b = out.nodes.find((n) => n.id === e.to)
  if (a && b) {
    node.x = (a.x + b.x) / 2
    node.y = (a.y + b.y) / 2
  }
  out.nodes.push(node)
  out.edges = out.edges.filter((x) => x.id !== edgeId)
  out.edges.push({ ...e, id: `${e.from}>${node.id}`, to: node.id, mode: 'sync', loss: 0 })
  out.edges.push({
    ...e,
    id: `${node.id}>${e.to}`,
    from: node.id,
    when: undefined,
    mode: 'sync',
    loss: e.loss,
    dup: e.dup,
  })
  return out
}

export function outEdges(g: Graph, id: string) {
  return g.edges.filter((e) => e.from === id)
}

export function inEdges(g: Graph, id: string) {
  return g.edges.filter((e) => e.to === id)
}

export function nodeOf(g: Graph, id: string) {
  return g.nodes.find((n) => n.id === id)
}
