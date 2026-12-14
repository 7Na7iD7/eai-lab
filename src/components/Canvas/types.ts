import type { Graph, RunResult } from '../../engine/types'

export type Sel = { type: 'node' | 'edge'; id: string } | null

export interface CanvasProps {
  graph: Graph
  result: RunResult
  time: number
  selected: Sel
  onSelect: (s: Sel) => void
  onChange: (g: Graph) => void
  followKey: string | null
  onFollow: (k: string | null) => void
}
