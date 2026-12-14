import type { Graph } from '../types'
import { nodeOf } from '../util'

export const labelOf = (g: Graph, id: string) => nodeOf(g, id)?.label ?? id
