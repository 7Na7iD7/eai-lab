import type { Cfg, EdgeDef, Fault, Graph, Kind, NodeDef, Scenario } from '../types'
import { makeEdge, makeNode } from '../util'

export const N = (kind: Kind, id: string, label: string, x: number, y: number, cfg: Cfg = {}): NodeDef =>
  makeNode(kind, label, x, y, cfg, id)
export const E = (from: string, to: string, o: Partial<EdgeDef> = {}): EdgeDef => makeEdge(from, to, o)
export const F = (
  id: string,
  kind: Fault['kind'],
  node: string | undefined,
  t0: number,
  t1: number,
  factor = 1,
  edge?: string,
): Fault => ({
  id,
  kind,
  node,
  edge,
  t0,
  t1,
  factor,
})
