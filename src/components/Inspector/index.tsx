import type { Fault, Graph, EdgeDef, NodeDef } from '../../engine/types'
import { KIND_FA } from '../../engine/util'
import type { Sel } from '../Canvas'
import { KIND_COLOR } from '../kinds'
import EdgeEditor from './EdgeEditor'
import FaultsPanel from './FaultsPanel'
import NodeEditor from './NodeEditor'

interface Props {
  graph: Graph
  selected: Sel
  faults: Fault[]
  onGraph: (g: Graph) => void
  onFaults: (f: Fault[]) => void
  end: number
}

export default function Inspector({ graph, selected, faults, onGraph, onFaults, end }: Props) {
  const node = selected?.type === 'node' ? graph.nodes.find((n) => n.id === selected.id) : undefined
  const edge = selected?.type === 'edge' ? graph.edges.find((e) => e.id === selected.id) : undefined

  const setNode = (patch: Partial<NodeDef>) =>
    onGraph({ ...graph, nodes: graph.nodes.map((n) => (n.id === node!.id ? { ...n, ...patch } : n)) })
  const setEdge = (patch: Partial<EdgeDef>) =>
    onGraph({ ...graph, edges: graph.edges.map((e) => (e.id === edge!.id ? { ...e, ...patch } : e)) })

  return (
    <>
      <div className="panel">
        <div className="ph">
          {node ? (
            <>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: KIND_COLOR[node.kind] }} />
              {KIND_FA[node.kind]}
            </>
          ) : edge ? (
            'اتصال'
          ) : (
            'بازرس'
          )}
        </div>
        <div className="pad">
          {!node && !edge && (
            <div style={{ color: 'var(--mute)' }}>
              یک گره یا اتصال را روی بوم انتخاب کن تا تنظیماتش را ببینی.
            </div>
          )}
          {node && <NodeEditor node={node} faults={faults} end={end} onNode={setNode} onFaults={onFaults} />}
          {edge && <EdgeEditor graph={graph} edge={edge} onEdge={setEdge} />}
        </div>
      </div>
      <FaultsPanel graph={graph} faults={faults} onFaults={onFaults} />
    </>
  )
}
