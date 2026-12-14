import { useMemo } from 'react'
import { activeHops, buildHopIndex, sampleIndex } from '../../three/math'
import Defs from './Defs'
import EdgeView from './EdgeView'
import HopView from './HopView'
import NodeView from './NodeView'
import Toolbar from './Toolbar'
import { computeView } from './geometry'
import type { CanvasProps } from './types'
import { useCanvasEditor } from './useCanvasEditor'

export type { Sel } from './types'

export default function Canvas(props: CanvasProps) {
  const { graph, result, time, selected, onSelect, followKey, onFollow } = props
  const ed = useCanvasEditor(props)
  const nodes = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph])
  const idsKey = graph.nodes.map((n) => n.id).join('|')
  const view = useMemo(() => computeView(graph), [idsKey])
  const idx = useMemo(() => buildHopIndex(result.hops), [result])
  const si = sampleIndex(result.samples, time)
  const sample = si >= 0 ? result.samples[si] : null
  const hops = activeHops(idx, time, 90).slice(0, 320)

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg
        ref={ed.svg}
        className="canvas-svg"
        viewBox={view.join(' ')}
        preserveAspectRatio="xMidYMid meet"
        onPointerMove={ed.move}
        onPointerUp={ed.up}
        onPointerLeave={ed.up}
        onPointerDown={ed.background}
      >
        <Defs />
        {graph.edges.map((e) => {
          const a = nodes.get(e.from)
          const b = nodes.get(e.to)
          if (!a || !b) return null
          return (
            <EdgeView
              key={e.id}
              edge={e}
              a={a}
              b={b}
              selected={selected}
              result={result}
              time={time}
              onSelect={onSelect}
            />
          )
        })}
        {graph.nodes.map((n) => (
          <NodeView
            key={n.id}
            node={n}
            selected={selected?.type === 'node' && selected.id === n.id}
            hot={ed.connect === n.id}
            mode={ed.mode}
            sample={sample}
            onDown={ed.onNodeDown}
          />
        ))}
        {hops.map((h) => {
          const a = nodes.get(h.from)
          const b = nodes.get(h.to)
          if (!a || !b) return null
          return (
            <HopView key={h.id} hop={h} a={a} b={b} time={time} followKey={followKey} onFollow={onFollow} />
          )
        })}
      </svg>
      <Toolbar
        mode={ed.mode}
        connect={ed.connect}
        menu={ed.menu}
        selected={selected}
        followKey={followKey}
        onToggleMenu={ed.toggleMenu}
        onToggleMode={ed.toggleMode}
        onRemove={ed.remove}
        onAdd={ed.addNode}
        onFollow={onFollow}
      />
      <div className="hint">گره را بکش · روی بسته‌ی در حال حرکت بزن تا در نمای سه‌بعدی دنبالش کنی</div>
    </div>
  )
}
