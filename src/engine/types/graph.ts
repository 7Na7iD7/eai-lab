export type Fmt = 'json' | 'xml' | 'soap' | 'fixed' | 'csv'

export type Kind =
  | 'source'
  | 'system'
  | 'queue'
  | 'topic'
  | 'router'
  | 'splitter'
  | 'aggregator'
  | 'translator'
  | 'enricher'
  | 'filter'
  | 'idem'
  | 'breaker'
  | 'dlq'

export type Cfg = Record<string, number | string | boolean>

export interface NodeDef {
  id: string
  kind: Kind
  label: string
  x: number
  y: number
  cfg: Cfg
}

export type Mode = 'sync' | 'fire'

export interface EdgeDef {
  id: string
  from: string
  to: string
  mode: Mode
  lat: number
  loss: number
  dup: number
  when?: string
}

export interface Graph {
  nodes: NodeDef[]
  edges: EdgeDef[]
}
